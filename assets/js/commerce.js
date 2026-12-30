// Trade account, cart, checkout, payment, confirmation and orders.
(function () {
  const SP = window.SP, { $, $$, esc, store, money } = SP;
  const DRAFT = 'stedman.checkout';
  const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT)); } catch (e) { return null; } };
  const writeDraft = d => { try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch (e) {} };
  const trade = () => store.mode() === 'trade';
  const accountTag = () => store.mode() + ':' + (trade() ? store.state.trade.gstin : store.state.customer ? store.state.customer.id : '');
  // A guest's typed details carry over if they sign in part way, never the other way round.
  const draftBuyer = () => { const d = readDraft(); return d && (d.account === accountTag() || (!trade() && d.account === 'retail:')) ? d.buyer : null; };

  const field = (name, label, value, attrs, wide) => '<label' + (wide ? ' class="wide"' : '') + '>' + label + '<input name="' + name + '" value="' + esc(value || '') + '" ' + (attrs || '') + '></label>';
  const steps = current => '<ol class="steps" aria-label="Order progress">' + ['Cart', 'Delivery', 'Payment', 'Confirmation'].map((s, i) => '<li' + (i === current ? ' aria-current="step"' : '') + '>' + s + '</li>').join('') + '</ol>';
  const emptyCart = () => SP.empty('cart', 'Your cart is empty', 'Add a product before checking out.', '<a class="btn" href="products.html">Browse products</a>');
  const orderItems = lines => '<ul>' + lines.map(l => '<li class="sum" style="padding:6px 0"><span>' + l.qty + ' × ' + esc(l.name) + '<br><span class="small muted">' + esc(l.packLabel) + '</span></span><span>' + money(l.unit * l.qty) + '</span></li>').join('') + '</ul>';

  // Coupons apply to retail carts only. The same box sits on the cart and checkout pages.
  function couponBox(el) {
    if (!el) return;
    if (trade() || !store.count()) { el.innerHTML = ''; return; }
    const code = store.state.coupon, typed = ($('input', el) || {}).value || '';
    if (code) {
      const rule = SP.shop.data.coupons.find(c => c.code === code && c.active);
      el.innerHTML = '<div class="row between"><p class="small" style="margin:0">' + (store.totals().coupon === code ? 'Coupon <strong>' + esc(code) + '</strong> applied.' :
        'Coupon <strong>' + esc(code) + '</strong> does not apply to this cart' + (rule && rule.min ? '. It needs items worth at least ' + money(rule.min) + '.' : '.')) +
        '</p><button type="button" class="btn ghost" data-coupon-remove>Remove<span class="sr-only"> coupon ' + esc(code) + '</span></button></div>';
      return;
    }
    const samples = SP.shop.data.coupons.filter(c => c.sample && c.active).map(c => c.code);
    el.innerHTML = '<form novalidate data-coupon><label for="coupon-code">Coupon code</label><div class="coupon-row"><input id="coupon-code" name="code" value="' + esc(typed) + '" autocomplete="off" autocapitalize="characters" maxlength="30"><button type="submit" class="btn secondary">Apply</button></div>' +
      (samples.length ? '<p class="small muted" style="margin:4px 0 0">Sample code to try: ' + esc(samples.join(', ')) + '</p>' : '') + '</form>';
  }
  function couponEvents(root) {
    root.addEventListener('submit', e => {
      const f = e.target.closest('[data-coupon]');
      if (!f) return;
      e.preventDefault();
      const error = store.applyCoupon(f.elements.code.value);
      if (error) { SP.errors(f, { code: error }); return; }
      SP.toast('Coupon applied');
      const next = $('[data-coupon-remove]', root);
      if (next) next.focus();
    });
    root.addEventListener('click', e => {
      if (!e.target.closest('[data-coupon-remove]')) return;
      store.removeCoupon();
      const next = $('#coupon-code', root);
      if (next) { next.value = ''; next.focus(); }
    });
  }

  // What a saved order says about delivery. Orders without a stored fee follow the cart summary's wording.
  const deliveryText = o => typeof o.delivery === 'number' ? (o.delivery ? money(o.delivery) : 'Free') : o.subtotal > SP.shop.data.shipping.freeOver ? 'Free' : 'Confirmed with order';
  const sumRow = (label, value) => '<div class="sum"><span>' + label + '</span><span>' + value + '</span></div>';
  const orderTotals = o => sumRow('Subtotal', money(o.subtotal)) +
    (o.discount ? sumRow('Coupon ' + esc(o.coupon || ''), '−' + money(o.discount)) : '') +
    (o.mode === 'trade' ? sumRow('GST ' + Math.round(o.gst / o.subtotal * 100) + '% (to be confirmed)', money(o.gst)) : sumRow('Delivery', deliveryText(o))) +
    '<div class="sum total"><span>Total</span><span>' + money(o.total) + '</span></div>';

  const kitList = () => '<div class="grid">' + SP.kits.map(k => {
    const rows = k.lines.map(([p, pk]) => ({ p: SP.product(p), k: SP.product(p).packs.find(x => x.id === pk) }));
    return '<div class="card stack"><h3>' + esc(k.name) + '</h3><ul class="small">' + rows.map(r => '<li>' + esc(r.p.name) + ', ' + esc(r.k.label) + '</li>').join('') + '</ul><strong>' + money(rows.reduce((s, r) => s + r.k.ptr, 0)) + ' <span class="small muted">excl. GST</span></strong><button type="button" class="btn secondary" data-kit="' + k.id + '">Add kit to cart</button></div>';
  }).join('') + '</div>';
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-kit]');
    if (b && store.addKit(b.dataset.kit)) SP.toast('Kit added to your cart', { href: 'cart.html', label: 'View cart' });
  });

  SP.pages.trade = () => {
    if (!SP.rules.trade) { location.replace('index.html'); return; }
    const root = $('#trade');
    const draw = () => {
      const account = store.state.trade;
      if (!account) {
        const who = [['pharmacy', 'building', 'Pharmacy', 'Retail pharmacies and chemists'], ['distributor', 'box', 'Distributor', 'Stockists and wholesale distributors'], ['clinic', 'hospital', 'Clinic or hospital', 'Clinics, nursing homes and hospitals']];
        root.innerHTML = '<p class="lead">Case packs, trade prices and GST invoices after your drug licence and GSTIN are checked.</p>' +
          '<ul class="cap-grid">' + [['box', 'Case packs and saved kits'], ['check', 'Bulk ordering in one table'], ['print', 'Invoices and one-click reorder']].map(([i, t]) => '<li class="card"><span class="ic">' + SP.icon(i) + '</span><h3>' + t + '</h3></li>').join('') + '</ul>' +
          '<section class="band"><h2>Who it is for</h2><ul class="cap-grid">' + who.map(([, i, t, n]) => '<li class="card"><span class="ic">' + SP.icon(i) + '</span><h3>' + t + '</h3><p class="muted">' + n + '</p></li>').join('') + '</ul></section>' +
          '<section><h2>How registration works</h2><ol class="journey">' + [['Choose your account type', 'Pharmacy, distributor, clinic or hospital.'], ['Send business details', 'GSTIN and drug licence number.'], ['Verification', 'Licence and GSTIN are checked. Simulated here.'], ['Order at trade prices', 'Case packs and GST invoices.']].map(([t, n]) => '<li><strong>' + t + '</strong><span class="small muted">' + n + '</span></li>').join('') + '</ol></section>' +
          '<div class="two-col"><form id="apply" class="card stack" novalidate><h2>Apply for a trade account</h2><p class="muted small">For pharmacies, clinics, hospitals and distributors. In this prototype the details stay in this browser and nothing is verified. Do not enter real licence numbers.</p><fieldset class="stack"><legend>Account type</legend>' + who.map(([v, , t], i) => '<label class="option"><input type="radio" name="type" value="' + v + '"' + (i ? '' : ' checked') + '><span>' + t + '</span></label>').join('') + '</fieldset><div class="fields">' +
          field('name', 'Business name', '', 'autocomplete="organization"', true) + field('gstin', 'GSTIN', '', 'autocapitalize="characters" maxlength="15"') + field('licence', 'Drug licence number (Form 20B / 21B)', '') + field('phone', 'Mobile number', '', 'type="tel" autocomplete="tel"') + field('email', 'Email (optional)', '', 'type="email" autocomplete="email"') +
          '</div><label>Drug licence or GST certificate (optional, demo)<input type="file" id="doc" accept=".pdf,.jpg,.jpeg,.png"></label><p class="small muted" id="doc-note" role="status" style="margin:0">The file stays on your device: it is not read, uploaded or saved.</p><button class="btn" type="submit">Submit application</button></form>' +
          '<aside class="stack"><div class="card stack"><h2 style="font-size:1.1rem">Already approved?</h2><p class="muted small">Try the trade experience with a fictional account.</p><button type="button" class="btn secondary block" id="demo">Log in as demo pharmacy</button></div>' +
          '<div class="card"><h2 style="font-size:1.1rem">Retail or trade?</h2><dl class="facts-list small"><dt>Retail</dt><dd>MRP, single packs, personal delivery</dd><dt>Trade</dt><dd>PTR excl. GST, case packs, minimum quantities, GST invoice, NEFT or credit</dd></dl></div></aside></div>';
        $('#doc').addEventListener('change', e => { const f = e.target.files[0]; $('#doc-note').textContent = f ? 'Selected: ' + f.name + '. It is not read, uploaded or saved.' : 'No file selected.'; });
        $('#demo').addEventListener('click', () => { store.demoLogin(); draw(); SP.toast('Signed in to the demo trade account'); });
        $('#apply').addEventListener('submit', e => {
          e.preventDefault();
          const f = e.target;
          if (!SP.check(f, ['name', 'gstin', 'licence', 'phone', 'email'])) return;
          const v = SP.values(f);
          store.apply({ name: v.name.trim(), gstin: v.gstin.trim().toUpperCase(), licence: v.licence.trim(), phone: v.phone.trim(), email: v.email.trim(), type: v.type });
          draw(); $('#main').focus();
        });
        return;
      }
      const details = '<dl class="facts-list"><dt>Business</dt><dd>' + esc(account.name) + '</dd><dt>GSTIN</dt><dd>' + esc(account.gstin) + '</dd><dt>Drug licence</dt><dd>' + esc(account.licence) + '</dd><dt>Mobile</dt><dd>' + esc(account.phone) + '</dd></dl>';
      if (account.status !== 'approved') {
        root.innerHTML = '<div class="card stack" style="max-width:640px"><span class="badge warn">Pending verification</span><h2>Application received</h2><ol class="timeline" aria-label="Application status (demonstration)"><li class="done">Submitted</li><li class="done">Verification <span class="small muted">(current, simulated)</span></li><li>Approved<span class="sr-only"> (not yet)</span></li></ol><p>Trade prices appear after your drug licence and GSTIN are verified. Until then you can shop at MRP.</p>' + details +
          '<div class="alert warn"><strong>Demonstration only.</strong> No one receives this application. Use the button below to see the approved experience.</div>' +
          '<div class="row"><button type="button" class="btn" id="approve">Simulate approval (demo)</button><button type="button" class="btn secondary" id="out">Withdraw application</button></div></div>';
        $('#approve').addEventListener('click', () => { store.approve(); draw(); $('#main').focus(); });
      } else {
        const rows = SP.products.flatMap(p => store.packsFor(p).map(k => ({ p, k })));
        root.innerHTML = '<div class="two-col"><div class="card"><div class="row between"><h2>Account</h2><span class="badge ok">Approved' + (account.demo ? ' · demo' : '') + '</span></div>' + details + '</div>' +
          '<aside class="card stack"><h2 style="font-size:1.1rem">Payment and credit</h2><p class="small muted">Approved accounts can choose NEFT / RTGS, 30-day credit or UPI. Credit limits and balances are not available in this prototype.</p><a class="btn secondary" href="orders.html">Orders and invoices</a><button type="button" class="btn ghost" id="out">Log out</button></aside></div>' +
          '<section class="band"><h2>Saved kits</h2>' + kitList() + '</section>' +
          '<section><h2>Bulk order</h2><p class="muted">Enter quantities, then add them all at once. A quantity below the minimum is raised to the minimum.</p><form id="bulk" novalidate><div class="table-wrap"><table><thead><tr><th>Product and pack</th><th class="num">PTR</th><th>Quantity</th></tr></thead><tbody>' +
          rows.map((r, i) => '<tr><td><a href="' + SP.productUrl(r.p) + '">' + esc(r.p.name) + '</a><br><span class="small muted">' + esc(r.k.label) + (r.k.moq > 1 ? ' · min ' + r.k.moq : '') + '</span></td><td class="num">' + money(r.k.ptr) + '</td><td><input type="number" min="0" max="999" inputmode="numeric" name="q' + i + '" style="width:90px;margin:0" aria-label="Quantity of ' + esc(r.p.name + ', ' + r.k.label) + '"></td></tr>').join('') +
          '</tbody></table></div><button class="btn" type="submit" style="margin-top:16px">Add to cart</button></form></section>';
        $('#bulk').addEventListener('submit', e => {
          e.preventDefault();
          let added = 0;
          rows.forEach((r, i) => { const el = e.target.elements['q' + i], n = Math.floor(Number(el.value)); if (n > 0 && store.add(r.p.id, r.k.id, n)) { added++; el.value = ''; } });
          SP.toast(added ? added + ' product line' + (added > 1 ? 's' : '') + ' added' : 'Enter a quantity first', added ? { href: 'cart.html', label: 'View cart' } : null);
        });
      }
      $('#out').addEventListener('click', () => { store.logout(); draw(); $('#main').focus(); });
    };
    draw();
  };

  SP.pages.cart = () => {
    const root = $('#cart-page');
    const draw = () => {
      if (!store.count()) { root.innerHTML = emptyCart(); return; }
      const typed = ($('#coupon-code', root) || {}).value;
      root.innerHTML = steps(0) + '<div class="two-col"><ul>' + SP.lineList() + '</ul><aside class="card stack"><h2 style="font-size:1.1rem">Order summary</h2><div id="coupon"></div>' + SP.summary(store.totals(), store.mode()) + '<a class="btn block" href="checkout.html">Checkout</a><a class="btn ghost" href="products.html">Continue shopping</a></aside></div>';
      couponBox($('#coupon'));
      if (typed && $('#coupon-code', root)) $('#coupon-code', root).value = typed;
    };
    couponEvents(root);
    store.subscribe(draw);
    draw();
  };

  const ADDRESS = ['contact', 'phone', 'street', 'city', 'pin'];
  const sameAddress = (a, b) => ADDRESS.every(k => String(a[k] || '').trim() === String(b[k] || '').trim());

  SP.pages.checkout = () => {
    const root = $('#checkout');
    if (!store.count()) { root.innerHTML = emptyCart(); return; }
    const account = trade() ? store.state.trade : {};
    const profile = !trade() && store.profile();
    const saved = profile ? store.addresses() : [];
    const own = profile ? { contact: profile.name, phone: profile.phone, email: profile.email } : {};
    const draft = draftBuyer();
    const first = saved.find(a => a.isDefault || a.default) || saved[0];
    const v = Object.assign({ name: account.name, gstin: account.gstin, licence: account.licence, phone: account.phone, email: account.email }, own, draft ? null : first, draft);
    const picked = saved.find(a => sameAddress(a, v));
    const choice = (id, html, on) => '<label class="option"><input type="radio" name="saved" value="' + esc(id) + '"' + (on ? ' checked' : '') + '><span class="address">' + html + '</span></label>';
    const signIn = trade() || profile ? '' : '<p class="small">Checking out as a guest. <a class="signin" href="login.html?next=checkout.html">Sign in</a> to use saved addresses (optional).</p>';
    const picker = saved.length ? '<fieldset class="stack"><legend>Saved addresses</legend>' + saved.map(a => choice(a.id, esc(a.contact) + ', ' + esc(a.phone) + '<br><span class="small muted">' + esc(a.street) + ', ' + esc(a.city) + ' ' + esc(a.pin) + '</span>', a === picked)).join('') + choice('', 'Use a new address', !picked) + '</fieldset>' : '';
    root.innerHTML = steps(1) + '<div class="two-col"><form id="delivery" class="card stack" novalidate><h2>' + (trade() ? 'Business and delivery details' : 'Delivery details') + '</h2><p class="small muted">Prototype: these details stay in this browser and are not sent anywhere.</p>' + signIn + picker + '<div class="fields">' +
      (trade() ? field('name', 'Business name', v.name, 'autocomplete="organization"', true) + field('gstin', 'GSTIN', v.gstin, 'maxlength="15"') + field('licence', 'Drug licence number', v.licence) : '') +
      field('contact', 'Contact person', v.contact, 'autocomplete="name"') + field('phone', 'Mobile number', v.phone, 'type="tel" autocomplete="tel"') + field('email', 'Email (optional)', v.email, 'type="email" autocomplete="email"', true) +
      field('street', 'Street address', v.street, 'autocomplete="street-address"', true) + field('city', 'City and state', v.city, 'autocomplete="address-level2"') + field('pin', 'PIN code', v.pin, 'inputmode="numeric" maxlength="6" autocomplete="postal-code"') +
      '</div><p class="small muted" id="pin-note" role="status"></p>' +
      (profile ? '<label class="check"><input type="checkbox" name="save" value="1"' + (saved.length ? '' : ' checked') + '>Save this address to my account</label>' : '') +
      '<button class="btn" type="submit">Continue to payment</button></form><aside class="card stack"><h2 style="font-size:1.1rem">Your order</h2><div class="stack" id="order-summary"></div><div id="coupon"></div><a class="btn ghost" href="cart.html">Edit cart</a></aside></div>';
    const form = $('#delivery');
    // The cart drawer works on this page too: redraw only the summary, so typed details stay.
    const summary = () => {
      if (!store.count()) { root.innerHTML = emptyCart(); return; }
      if (!$('#order-summary')) return;
      $('#order-summary').innerHTML = orderItems(store.lines()) + SP.summary(store.totals(), store.mode());
      couponBox($('#coupon'));
    };
    store.subscribe(summary);
    summary();
    couponEvents($('#coupon').parentNode);
    const pinNote = () => {
      const pin = form.elements.pin.value.trim();
      $('#pin-note').textContent = /^[1-9]\d{5}$/.test(pin) ? 'PIN ' + pin + (store.delivers(pin) ? ' is inside' : ' is outside') + ' the sample delivery area.' : '';
    };
    // The address choice and the save box are not part of the order.
    const buyer = () => { const b = SP.values(form); delete b.saved; delete b.save; return b; };
    const keep = () => writeDraft({ account: accountTag(), buyer: buyer() });
    pinNote();
    form.addEventListener('input', () => { keep(); pinNote(); });
    form.addEventListener('change', e => {
      if (e.target.name !== 'saved') return;
      const a = saved.find(x => x.id === e.target.value) || { contact: own.contact, phone: own.phone };
      ADDRESS.forEach(k => { form.elements[k].value = a[k] || ''; });
      SP.errors(form, {});
      keep(); pinNote();
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const keys = (trade() ? ['name', 'gstin', 'licence'] : []).concat(['contact', 'phone', 'email', 'street', 'city', 'pin']);
      if (!SP.check(form, keys)) return;
      const b = buyer();
      if (!store.delivers(b.pin.trim())) { SP.errors(form, { pin: 'Delivery is not available to this PIN code.' }); return; }
      if (profile && form.elements.save.checked && !saved.some(a => sameAddress(a, b))) store.saveAddress(Object.fromEntries(ADDRESS.map(k => [k, b[k].trim()])));
      writeDraft({ account: accountTag(), buyer: b, ready: true });
      form.querySelector('[type=submit]').classList.add('busy');
      location.href = 'payment.html';
    });
  };

  // Also the choices for the preferred payment method on My account.
  SP.retailMethods = [['UPI', 'Pay from any UPI app'], ['Card', 'Card details are not collected in this prototype'], ['Net banking', 'No bank is chosen and no login details are collected in this prototype'], ['Wallet', 'No wallet details are collected in this prototype'], ['Cash on delivery', 'Pay when the order arrives']];

  SP.pages.payment = () => {
    const root = $('#payment');
    if (!store.count()) { root.innerHTML = emptyCart(); return; }
    const draft = readDraft();
    if (!draft || !draft.ready || draft.account !== accountTag() || Object.keys(SP.validate(draft.buyer, ADDRESS)).length || !store.delivers(String(draft.buyer.pin).trim())) { location.replace('checkout.html'); return; }
    const b = draft.buyer;
    const methods = trade()
      ? [['NEFT / RTGS', 'Bank details are sent with the order confirmation'], ['30-day trade credit', 'Subject to approval of your credit limit'], ['UPI', 'Pay from any UPI app']]
      : SP.retailMethods;
    const preferred = !trade() && (store.profile() || {}).pay;
    root.innerHTML = steps(2) + '<div class="two-col"><form id="pay" class="card stack" novalidate><h2>Payment</h2><div class="alert warn">No payment is taken. This step records your choice only.</div><fieldset class="stack"><legend>Payment method</legend>' +
      methods.map(([name, note]) => '<label class="option"><input type="radio" name="method" value="' + name + '"' + (name === preferred ? ' checked' : '') + '><span>' + name + '<br><span class="small muted">' + note + '</span></span></label>').join('') +
      '</fieldset><button class="btn" type="submit" id="place"></button></form><aside class="card stack"><h2 style="font-size:1.1rem">Deliver to</h2><p>' + esc(b.name || b.contact) + '<br>' + esc(b.street) + '<br>' + esc(b.city) + ' ' + esc(b.pin) + '<br>' + esc(b.phone) + '</p><a class="btn ghost" href="checkout.html">Change</a><div id="pay-summary"></div></aside></div>';
    let placed = false;
    const total = () => {
      if (placed) return;
      if (!store.count()) { root.innerHTML = emptyCart(); return; }
      if (!$('#place')) return;
      $('#place').textContent = 'Place order · ' + money(store.totals().total);
      $('#pay-summary').innerHTML = SP.summary(store.totals(), store.mode());
    };
    store.subscribe(total);
    total();
    $('#pay').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target, method = SP.values(f).method;
      if (!method) { SP.errors(f, { method: 'Choose a payment method.' }); return; }
      f.querySelector('[type=submit]').disabled = true;
      f.querySelector('[type=submit]').classList.add('busy');
      placed = true;
      const order = store.placeOrder(b, method);
      if (!order) { root.innerHTML = SP.empty('cart', 'These items are out of stock', 'No order was placed.', '<a class="btn" href="products.html">Browse products</a>'); return; }
      try { sessionStorage.removeItem(DRAFT); } catch (err) {}
      location.replace('confirmation.html?id=' + order.id);
    });
  };

  const notFound = () => '<h1 class="sr-only">Order not found</h1>' + SP.empty('box', 'Order not found', 'It may belong to another account, or this browser’s data was cleared.', '<a class="btn" href="orders.html">Your orders</a>');

  SP.pages.confirmation = () => {
    const root = $('#confirmation'), o = store.order(SP.param('id'));
    if (!o) { root.innerHTML = notFound(); return; }
    root.innerHTML = steps(3) + '<div class="card stack" style="max-width:680px;margin:0 auto"><span class="badge ok">Order saved</span><h1>Thank you. Order #' + esc(o.id) + '</h1><p class="muted">This is a prototype: the order is saved in this browser only, and nothing has been sent, charged or dispatched.</p>' + orderItems(o.lines) +
      '<div class="stack">' + orderTotals(o) + '</div><p class="small">Payment choice: ' + esc(o.payment || 'Not recorded') + '</p><div class="row"><a class="btn" href="order.html?id=' + o.id + '">Track and view invoice</a><a class="btn secondary" href="products.html">Continue shopping</a></div></div>';
  };

  const stopped = s => s === 'Cancelled' || s === 'Refunded';
  // Cancelled and refunded orders show what happened; others show the usual path with recorded dates.
  function trackSteps(o) {
    const history = o.history || [];
    if (stopped(o.status)) {
      const list = [{ status: 'Received', date: o.date }].concat(history.filter((h, i) => i || h.status !== 'Received'));
      if (list[list.length - 1].status !== o.status) list.push({ status: o.status });
      return list.map((h, i) => ({ status: h.status, date: h.date, done: true, current: i === list.length - 1 }));
    }
    const flow = SP.statuses.filter(s => !stopped(s)), at = Math.max(0, flow.indexOf(o.status));
    return flow.map((s, i) => {
      const hit = history.filter(h => h.status === s).pop();
      return { status: s, date: i > at ? '' : hit ? hit.date : i === 0 ? o.date : '', done: i <= at, current: i === at };
    });
  }
  const timeline = o => '<ol class="timeline">' + trackSteps(o).map(t => '<li' + (t.done ? ' class="done"' : '') + '>' + esc(t.status) + (t.current ? ' <span class="small muted">(current)</span>' : t.done ? '' : '<span class="sr-only"> (not yet)</span>') + (t.date ? '<br><span class="small muted">' + esc(t.date) + '</span>' : '') + '</li>').join('') + '</ol>';
  function refundDetails(o) {
    const r = o.refund;
    if (!r && !stopped(o.status)) return '';
    const d = typeof r === 'object' && r ? r : typeof r === 'number' ? { amount: r } : { note: r };
    const hit = (o.history || []).filter(h => h.status === 'Refunded').pop();
    const rows = r ? [['Amount', d.amount != null && d.amount !== '' && !isNaN(d.amount) ? money(Number(d.amount)) : d.amount], ['Date', d.date || (hit && hit.date)], ['Method', d.method], ['Reference', d.reference || d.ref], ['Reason', d.reason], ['Note', d.note]].filter(x => x[1]) : [];
    return '<div class="alert warn" id="refund"><h2 style="font-size:1.1rem">' + (r || o.status === 'Refunded' ? 'Refund details' : 'Order cancelled') + '</h2>' +
      (rows.length ? '<dl class="facts-list small">' + rows.map(([k, val]) => '<dt>' + k + '</dt><dd>' + esc(val) + '</dd>').join('') + '</dl>' : '<p class="small">' + (o.status === 'Refunded' ? 'Refund details have not been recorded.' : 'No refund is recorded.') + '</p>') +
      '<p class="small" style="margin:8px 0 0">Prototype: no money is taken or returned.</p></div>';
  }

  const statusBadge = o => '<span class="badge ' + (o.status === 'Delivered' ? 'ok' : o.status === 'In transit' ? '' : o.status === 'Refunded' ? 'plain' : 'warn') + '">' + esc(o.status) + '</span>' + (o.sample ? ' <span class="badge plain">Sample order</span>' : '');
  const reorder = id => {
    const r = store.reorder(id);
    if (!r) return;
    const notes = [r.added ? r.added + ' line' + (r.added > 1 ? 's' : '') + ' added at current prices.' : 'Nothing was added.'];
    if (r.raised.length) notes.push('Raised to the minimum: ' + r.raised.join(', ') + '.');
    if (r.skipped.length) notes.push('Not sold in that pack to this account: ' + r.skipped.join(', ') + '.');
    SP.toast(notes.join(' '), r.added ? { href: 'cart.html', label: 'View cart' } : null);
  };

  // Made-up orders shown, clearly labelled, when this account has none. They are never saved.
  const DEMO_ORDERS = [['DEMO-1003', 'Received', '28 Dec 2026', [['drez-10-solution', '100ml', 2]]], ['DEMO-1002', 'In transit', '22 Dec 2026', [['jusdee-400-drops', 'unit', 1], ['drez-10-ointment', 'unit', 3]]], ['DEMO-1001', 'Delivered', '10 Dec 2026', [['jusdee-1000-tablets', 'unit', 2]]]];
  const demoOrders = () => DEMO_ORDERS.map(([id, status, date, items]) => {
    const lines = items.map(([p, k, qty]) => { const prod = SP.product(p), pk = prod && prod.packs.find(x => x.id === k); return pk && { productId: p, name: prod.name, packLabel: pk.label, qty, unit: pk.mrp }; }).filter(Boolean);
    return { id, status, date, lines, sample: true, total: lines.reduce((s, l) => s + l.unit * l.qty, 0) };
  }).filter(o => o.lines.length);
  const summaryCards = all => '<dl class="order-stats">' + [['Orders', all.length], ['Open', all.filter(o => !['Delivered', 'Cancelled', 'Refunded'].includes(o.status)).length], ['Delivered', all.filter(o => o.status === 'Delivered').length]].map(([t, v]) => '<div class="card"><dt>' + t + '</dt><dd>' + v + '</dd></div>').join('') + '</dl>';
  function orderModal(o) {
    let box = $('#order-dialog');
    if (!box) { document.body.insertAdjacentHTML('beforeend', '<dialog id="order-dialog" aria-labelledby="od-title"></dialog>'); box = $('#order-dialog'); }
    box.innerHTML = '<div class="head"><h2 id="od-title">Order #' + esc(o.id) + '</h2><button type="button" class="icon-btn" data-close aria-label="Close order details">' + SP.icon('close') + '</button></div><div class="body stack"><div class="row">' + statusBadge(o) + '<span class="small muted">' + esc(o.date) + '</span></div>' +
      (o.sample ? '<p class="alert warn small">Sample data. No real order exists or is being processed.</p>' : '') + orderItems(o.lines) + '<div class="sum total"><span>Total</span><span>' + money(o.total) + '</span></div><h3>Progress</h3>' + timeline(o) +
      (store.order(o.id) ? '<a class="btn" href="order.html?id=' + o.id + '">Full order and invoice</a>' : '') + '</div>';
    box.showModal();
  }

  SP.pages.orders = () => {
    let status = 'All', query = '';
    const list = $('#order-list');
    $('#order-filters').innerHTML = ['All'].concat(SP.statuses).map(s => '<button type="button" data-status="' + s + '">' + s + '</button>').join('');
    const draw = () => {
      const all = store.orders();
      const hits = all.filter(o => (status === 'All' || o.status === status) && (o.id + ' ' + o.lines.map(l => l.name).join(' ')).toLowerCase().includes(query));
      $('#order-count').textContent = hits.length + ' order' + (hits.length === 1 ? '' : 's');
      $('#order-stats').innerHTML = all.length ? summaryCards(all) : '';
      const demo = all.length ? [] : demoOrders();
      $('#order-samples').innerHTML = demo.length ? '<h2>Sample orders</h2><p class="alert warn small">Made-up examples to show the layout. No order was placed or is being processed.</p>' + summaryCards(demo) + '<div class="stack">' + demo.map(o => '<article class="card stack"><div class="row between"><div><h3 style="margin:0">Order #' + o.id + '</h3><span class="small muted">' + o.date + '</span></div><div class="row">' + statusBadge(o) + '</div></div><p class="small" style="margin:0">' + o.lines.map(l => l.qty + ' × ' + esc(l.name)).join(', ') + '</p><div class="row between"><strong>' + money(o.total) + '</strong><button type="button" class="btn secondary" data-peek="' + o.id + '">Order details<span class="sr-only"> ' + o.id + '</span></button></div></article>').join('') + '</div>' : '';
      list.innerHTML = hits.map(o => '<article class="card stack"><div class="row between"><div><h3 style="margin:0">Order #' + esc(o.id) + '</h3><span class="small muted">' + esc(o.date) + '</span></div><div class="row">' + statusBadge(o) + '</div></div><p class="small" style="margin:0">' + o.lines.map(l => l.qty + ' × ' + esc(l.name)).join(', ') + '</p>' + (o.mode === 'trade' ? '' : '<p class="small muted" style="margin:0">Delivery: ' + deliveryText(o) + (o.discount ? ' · Coupon ' + esc(o.coupon || '') + ' −' + money(o.discount) : '') + '</p>') + '<div class="row between"><strong>' + money(o.total) + '</strong><div class="row"><button type="button" class="btn ghost" data-peek="' + o.id + '">Quick look<span class="sr-only"> ' + esc(o.id) + '</span></button><a class="btn secondary" href="order.html?id=' + o.id + '">View<span class="sr-only"> order ' + esc(o.id) + '</span></a><button type="button" class="btn" data-reorder="' + o.id + '">Reorder<span class="sr-only"> ' + esc(o.id) + '</span></button></div></div></article>').join('') ||
        (all.length ? SP.empty('search', 'No orders match', 'Change the search or the status filter.') : SP.empty('box', 'No orders yet', 'Orders you place in this browser appear here.', '<a class="btn" href="products.html">Browse products</a>'));
      $$('[data-status]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.status === status)); b.className = 'btn ' + (b.dataset.status === status ? '' : 'secondary'); });
    };
    $('#order-search').addEventListener('input', e => { query = e.target.value.trim().toLowerCase().replace('#', ''); draw(); });
    $('main').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.status) { status = b.dataset.status; draw(); }
      if (b.dataset.reorder) reorder(b.dataset.reorder);
      if (b.dataset.peek) { const o = store.order(b.dataset.peek) || demoOrders().find(x => x.id === b.dataset.peek); if (o) orderModal(o); }
    });
    $('#kits').innerHTML = trade() ? '<h2>Saved kits</h2>' + kitList() : '';
    const saved = store.state.saved.map(SP.product).filter(Boolean);
    $('#saved-list').innerHTML = saved.length ? SP.repNote + '<div class="grid products">' + saved.map(SP.card).join('') + '</div>' : SP.empty('bookmark', 'Nothing saved yet', 'Use “Save for later” on a product page to keep it here.', '<a class="btn secondary" href="products.html">Browse products</a>');
    draw();
  };

  SP.pages.order = () => {
    const root = $('#order'), o = store.order(SP.param('id'));
    if (!o) { root.innerHTML = notFound(); return; }
    const isTrade = o.mode === 'trade', b = o.buyer || {};
    const billTo = o.buyer ? [b.name || b.contact, b.street, (b.city || '') + ' ' + (b.pin || ''), b.gstin && 'GSTIN ' + b.gstin, b.licence && 'Drug licence ' + b.licence] : [o.sample ? 'Sample account (no real customer)' : 'Customer details were not saved'];
    root.innerHTML = '<div class="row between no-print"><h1>Order #' + esc(o.id) + '</h1><div class="row">' + statusBadge(o) + '</div></div>' + refundDetails(o) +
      '<div class="two-col"><section class="card stack" id="invoice"><div class="row between"><h2 style="margin:0">' + (isTrade ? 'Invoice preview' : 'Order receipt') + '</h2><span class="badge warn">' + (o.sample ? 'Sample, ' : 'Prototype, ') + 'not a valid tax invoice</span></div>' +
      '<div class="fields small"><div><strong>' + SP.company.name + '</strong><br>' + SP.company.address + (isTrade ? '<br>GSTIN ' + SP.company.gstin + ' (to be confirmed)' : '') + '</div><div><strong>Bill to</strong><br>' + billTo.filter(x => x && x.trim()).map(esc).join('<br>') + '</div><div><strong>Reference</strong> ' + esc(o.id) + '<br><strong>Date</strong> ' + esc(o.date) + '<br><strong>Payment</strong> ' + esc(o.payment || 'Not recorded') + '</div></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>' + o.lines.map(l => '<tr><td>' + esc(l.name) + '<br><span class="small muted">' + esc(l.packLabel) + (isTrade ? ' · HSN ' + esc((SP.product(l.productId) || {}).hsn || 'not provided') : '') + '</span></td><td class="num">' + l.qty + '</td><td class="num">' + money(l.unit) + '</td><td class="num">' + money(l.unit * l.qty) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<div class="stack" style="margin-left:auto;width:min(100%,280px)">' + orderTotals(o) + '</div></section>' +
      '<aside class="stack no-print"><div class="card"><h2 style="font-size:1.1rem">Tracking</h2>' + timeline(o) + '<p class="small muted">' + (o.sample ? 'Sample status for demonstration.' : 'Courier tracking is not connected, so this stays at the recorded status.') + '</p></div>' +
      '<div class="card stack"><button type="button" class="btn" data-reorder="' + o.id + '">Reorder</button><button type="button" class="btn secondary" id="print">' + SP.icon('print') + 'Print or save PDF</button><button type="button" class="btn secondary" id="copy">Copy reference</button><a class="btn ghost" href="orders.html">All orders</a></div></aside></div>';
    $('#print').addEventListener('click', () => window.print());
    $('#copy').addEventListener('click', () => {
      const failed = () => SP.toast('Copy this reference: ' + o.id);
      if (navigator.clipboard) navigator.clipboard.writeText(o.id).then(() => SP.toast('Reference copied'), failed); else failed();
    });
    $('[data-reorder]').addEventListener('click', () => reorder(o.id));
  };
})();
