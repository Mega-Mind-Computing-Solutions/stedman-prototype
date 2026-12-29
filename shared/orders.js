// Placing orders, order history and the GST invoice. Runs after store.js and uses what it shares.
// Orders live in this browser's localStorage next to the cart: nothing is sent anywhere.
(function () {
  const S = window.STEDMAN;
  const { state, save, money, here } = S;
  const $ = id => document.getElementById(id);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  const BUYER = {
    name: 'MedPlus Care Pharmacy', gstin: '33AABCM4821K1Z9', licence: 'TN-CHN-20B-004821',
    contact: 'Dr. Karthik Subramanian', phone: '+91 98401 22340',
    street: '42 Lattice Bridge Road, Adyar', city: 'Chennai, Tamil Nadu', pin: '600020'
  };

  // The three sample orders from the export.
  const sample = (id, date, status, mode, tracking, names) => ({
    id, date, status, mode, tracking, buyer: BUYER,
    items: names.map(n => {
      const p = S.P[n];
      return { name: n, qty: 1, b2c: p.b2c, b2b: p.b2b, img: p.img, pack: mode === 'b2b' ? p.packB2b : p.packB2c };
    })
  });
  if (!Array.isArray(state.orders)) {
    state.orders = [
      sample('#ST-2026-8841', '29 Dec 2026', 'In Transit', 'b2b', 'Cold-Chain Van • Arriving Chennai Adyar by 18:00', ['Drez 10% Solution', 'Aminorich Capsules']),
      sample('#ST-2026-8614', '14 Dec 2026', 'Delivered', 'b2b', 'Delivered & Signed • Batch COA Verified', ['ReDermin Bathing Bar', 'Dentasep Gel', 'Xputum LS Syrup']),
      sample('#ST-2026-8390', '28 Nov 2026', 'Delivered', 'b2c', 'Delivered • Express Courier', ['Drez 10% Solution', 'Senzof Mouth Wash', 'Xputum LS Syrup'])
    ];
    save();
  }

  // Visitors see only retail orders; trade orders belong to the trade account.
  const mine = () => state.orders.filter(o => state.trade || o.mode === 'b2c');

  function totals(o) {
    const sub = o.items.reduce((s, i) => s + (o.mode === 'b2b' ? i.b2b : i.b2c) * i.qty, 0);
    const gst = o.mode === 'b2b' ? sub * 0.12 : 0;
    return { sub, gst, total: sub + gst };
  }

  const snapshot = () => state.items.map(i => ({ name: i.name, qty: i.qty, b2c: i.b2c, b2b: i.b2b, img: i.img, pack: S.pack(i) }));

  function placeOrder(buyer, payment) {
    const last = Math.max(8841, ...state.orders.map(o => Number(o.id.split('-').pop())));
    const order = {
      id: '#ST-2026-' + (last + 1),
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'Processing', tracking: 'Order received • Awaiting dispatch',
      mode: state.mode, items: snapshot(), buyer, payment
    };
    state.orders.unshift(order);
    state.buyer = buyer;
    state.items = [];
    save();
    return order;
  }

  // One invoice for every screen, built from the order it is asked about.
  const style = document.createElement('style');
  style.textContent =
    '#st-invoice{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:12px}' +
    '#st-invoice .card{background:#fff;color:#1a1c1b;border-radius:16px;width:100%;max-width:640px;max-height:100%;overflow:auto;padding:20px;font-size:13px;line-height:1.5}' +
    '#st-invoice h2{font-size:18px;font-weight:700;margin:2px 0 12px}' +
    '#st-invoice .two{display:flex;flex-wrap:wrap;gap:16px;margin-bottom:12px}#st-invoice .two>div{flex:1;min-width:200px}' +
    '#st-invoice table{width:100%;border-collapse:collapse}#st-invoice th,#st-invoice td{border-top:1px solid #dde3df;padding:6px 4px;text-align:right;vertical-align:top}' +
    '#st-invoice th:first-child,#st-invoice td:first-child{text-align:left}#st-invoice small{color:#55605a}' +
    '#st-invoice .sum{margin:12px 0 0 auto;max-width:280px}#st-invoice .sum div{display:flex;justify-content:space-between;gap:12px}' +
    '#st-invoice .actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:16px}' +
    '#st-invoice button{border:1px solid #00452f;border-radius:999px;padding:8px 16px;color:#00452f;font-weight:600}' +
    '#st-invoice button.primary{background:#00452f;color:#fff}' +
    '@media print{body>*:not(#st-invoice){display:none!important}#st-invoice{position:static;background:none;padding:0}' +
    '#st-invoice .card{max-height:none;overflow:visible;max-width:none}#st-invoice .actions{display:none}}';
  document.head.appendChild(style);

  const closeInvoice = () => { const el = $('st-invoice'); if (el) el.remove(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') closeInvoice(); });

  function showInvoice(order, preview) {
    closeInvoice();
    const b2b = order.mode === 'b2b', b = order.buyer, t = totals(order);
    const ref = preview ? 'PREVIEW' : 'INV-' + order.id.slice(1);
    const rows = order.items.map(i => {
      const value = (b2b ? i.b2b : i.b2c) * i.qty;
      const hsn = S.P[i.name] && S.P[i.name].hsn;
      return '<tr><td>' + esc(i.name) + '<br><small>' + esc(i.pack) + ' • HSN ' + esc(hsn || 'not provided') + '</small></td><td>' + i.qty +
        '</td><td>' + money(value) + '</td><td>' + (b2b ? money(value * 0.12) : 'Incl.') + '</td></tr>';
    }).join('');
    const sum = (label, value) => '<div><span>' + label + '</span><span>' + value + '</span></div>';
    const box = document.createElement('div');
    box.id = 'st-invoice';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<div class="card"><small>' + (b2b ? 'TAX INVOICE' : 'RETAIL RECEIPT') + ' • ' + esc(ref) +
      (preview ? ' • order not placed yet' : ' • ' + esc(order.date)) + '</small><h2>Stedman Pharmaceuticals Pvt Ltd</h2>' +
      '<div class="two"><div><b>Supplier</b><br>Kottivakkam, Chennai – 600 041<br>GSTIN: 33AABCS1429B1Z5</div>' +
      '<div><b>Billed To</b><br>' + esc(b2b ? b.name : b.contact) + '<br>' + esc(b.street) + ', ' + esc(b.city) + ' ' + esc(b.pin) +
      '<br>' + esc(b.phone) + (b2b ? '<br>GSTIN: ' + esc(b.gstin) + '<br>DL: ' + esc(b.licence) : '') + '</div></div>' +
      '<table><thead><tr><th>Item</th><th>Qty</th><th>' + (b2b ? 'Taxable' : 'Amount') + '</th><th>GST (12%)</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="sum">' + sum('Subtotal', money(t.sub)) + sum('GST', b2b ? money(t.gst) : 'Incl. in MRP') + '<b>' + sum('Total', money(t.total)) + '</b>' +
      (order.payment ? sum('Payment', esc(order.payment)) : '') + '</div>' +
      '<p><small>Prototype document, not a valid tax invoice.</small></p>' +
      '<div class="actions"><button type="button" data-do="print" class="primary">Print / Save PDF</button><button type="button" data-do="close">Close</button></div></div>';
    box.addEventListener('click', e => {
      if (e.target === box || e.target.dataset.do === 'close') closeInvoice();
      else if (e.target.dataset.do === 'print') print();
    });
    document.body.appendChild(box);
  }

  // Checkout forms: returns a message for the first bad field, after outlining every bad one.
  function check(fields, b2b) {
    if (!state.items.length) return 'Your order is empty. Add a product first.';
    const rules = [
      ['name', b2b, /\S/, 'Enter the pharmacy name.'],
      ['gstin', b2b, /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i, 'Enter a 15-character GSTIN.'],
      ['licence', b2b, /\S/, 'Enter the drug licence number.'],
      ['contact', true, /\S/, 'Enter a contact name.'],
      ['phone', true, /^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/, 'Enter a 10-digit mobile number.'],
      ['street', true, /\S/, 'Enter the street address.'],
      ['city', true, /\S/, 'Enter the city.'],
      ['pin', true, /^[1-9]\d{5}$/, 'Enter a 6-digit PIN code.']
    ];
    let message = '', first = null;
    rules.forEach(([key, needed, pattern, text]) => {
      const bad = needed && !pattern.test(fields[key].value.trim());
      fields[key].style.borderColor = bad ? '#ba1a1a' : '';
      fields[key].setAttribute('aria-invalid', bad);
      if (bad && !first) { first = fields[key]; message = text; }
    });
    if (first) first.focus();
    return message;
  }
  const values = fields => Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f.value.trim()]));
  const fillIn = fields => Object.entries(fields).forEach(([k, f]) => { f.value = (state.buyer || BUYER)[k]; });

  function errorLine(before) {
    const p = document.createElement('p');
    p.setAttribute('role', 'alert');
    p.style.cssText = 'color:#ba1a1a;font-size:14px;margin:4px 0;text-align:center';
    before.parentElement.insertBefore(p, before);
    return p;
  }

  if (here === 'TradeCheckout') {
    const inputs = [...$('trade-fields').querySelectorAll('input')];
    const section = [...document.querySelectorAll('h2')].find(h => h.textContent.includes('Delivery Address')).closest('section');
    const address = [...section.querySelectorAll('input')];
    const fields = {};
    ['name', 'gstin', 'licence'].forEach((k, i) => { fields[k] = inputs[i]; });
    ['contact', 'phone', 'street', 'city', 'pin'].forEach((k, i) => { fields[k] = address[i]; });
    fillIn(fields);

    // Trade credit and NEFT are offered to trade buyers only.
    const cards = [...document.querySelectorAll('button[onclick^="selectPayment"]')];
    const title = c => c.querySelector('p').textContent.trim();
    const tradeOnly = () => cards.forEach(c => {
      const hide = state.mode !== 'b2b' && /Trade/.test(title(c));
      c.style.display = hide ? 'none' : '';
      if (hide && c.classList.contains('border-2')) selectPayment(cards[0]);
    });
    const setMode = setCheckoutMode;
    setCheckoutMode = mode => { setMode(mode); tradeOnly(); };
    tradeOnly();

    const button = document.querySelector('button[onclick="placeOrder()"]');
    const error = errorLine(button);
    const banner = $('order-success');
    let placed = null;
    window.placeOrder = () => {
      const message = check(fields, state.mode === 'b2b');
      error.textContent = message;
      if (message) return;
      const chosen = cards.find(c => c.classList.contains('border-2'));
      placed = placeOrder(values(fields), chosen ? title(chosen) : '');
      setCheckoutMode(state.mode);
      banner.querySelector('h2').textContent = 'Order Confirmed • ' + placed.id;
      banner.querySelector('p').textContent = 'Saved to your order history. This is a prototype: nothing is charged or dispatched.';
      const home = banner.querySelector('a');
      home.href = '../order-history/OrderHistory.html';
      home.textContent = 'View Order History';
      banner.hidden = false;
      banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    toggleInvoiceModal = open => {
      if (!open) return closeInvoice();
      if (placed && !state.items.length) return showInvoice(placed);
      showInvoice({ id: '', mode: state.mode, items: snapshot(), buyer: values(fields) }, true);
    };
  }

  if (here === 'TradeCheckoutMobile') {
    const gstin = [...$('mob-gst-fields').querySelectorAll('input')];
    const section = [...document.querySelectorAll('main h2')].find(h => h.textContent.trim() === 'Delivery Address').closest('section');
    section.querySelector('p').remove();
    const fields = { gstin: gstin[0], licence: gstin[1] };
    [['name', 'Pharmacy name'], ['contact', 'Contact name'], ['phone', 'Mobile number'],
     ['street', 'Street address'], ['city', 'City'], ['pin', 'PIN code']].forEach(([key, label]) => {
      const wrap = document.createElement('label');
      wrap.style.cssText = 'display:block;margin-top:8px;font-size:13px';
      wrap.textContent = label;
      const input = document.createElement('input');
      input.type = key === 'phone' ? 'tel' : 'text';
      input.className = gstin[0].className;
      input.style.cssText = 'display:block;width:100%';
      wrap.appendChild(input);
      section.appendChild(wrap);
      if (key === 'name' && !state.trade) wrap.style.display = 'none';
      fields[key] = input;
    });
    fillIn(fields);

    const button = document.querySelector('button[onclick*="mob-order-done"]');
    const error = errorLine(button);
    const banner = $('mob-order-done');
    let placed = null;
    button.removeAttribute('onclick');
    button.onclick = () => {
      const message = check(fields, state.mode === 'b2b');
      error.textContent = message;
      if (message) return;
      placed = placeOrder(values(fields), '');
      setMobChk(state.mode);
      const ps = banner.querySelectorAll('p');
      ps[0].textContent = 'Order Confirmed • ' + placed.id;
      ps[1].innerHTML = 'Saved to <a href="../order-history-mobile/OrderHistoryMobile.html" style="text-decoration:underline">your orders</a>. Nothing is charged.';
      banner.hidden = false;
      banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    toggleMobInvoice = open => {
      if (!open) return closeInvoice();
      if (placed && !state.items.length) return showInvoice(placed);
      showInvoice({ id: '', mode: state.mode, items: snapshot(), buyer: values(fields) }, true);
    };
  }

  if (here === 'OrderHistory') {
    ORDERS.splice(0, ORDERS.length, ...mine().map(o => Object.assign({}, o, {
      mode: o.mode === 'b2b' ? 'Trade (B2B GST)' : 'Retail (OTC)', total: totals(o).total, order: o
    })));
    const all = document.querySelector('button[onclick^="setOrderFilter(\'All\'"]');
    all.textContent = 'All Orders (' + ORDERS.length + ')';
    // The same filter the screen applies, so a button's position maps back to the right order.
    const visible = () => {
      const q = $('order-search').value.trim().toLowerCase();
      return ORDERS.filter(o => (activeFilter === 'All' || o.status === activeFilter) &&
        (!q || o.id.toLowerCase().includes(q) || o.items.some(i => i.name.toLowerCase().includes(q))));
    };
    const reorder = reorderAll;
    reorderAll = index => reorder(ORDERS.indexOf(visible()[index]));
    $('orders-list').addEventListener('click', e => {
      const link = e.target.closest('a[href*="TradeCheckout"]');
      if (!link) return;
      e.preventDefault();
      const article = link.closest('article');
      showInvoice(visible()[[...$('orders-list').querySelectorAll('article')].indexOf(article)].order);
    });
    renderOrders();
  }

  if (here === 'OrderHistoryMobile') {
    MOB_ORDERS.splice(0, MOB_ORDERS.length, ...mine().map(o => ({
      id: o.id, date: o.date, status: o.status, total: money(totals(o).total), count: o.items.length,
      summary: o.items.map(i => i.name + ' × ' + i.qty).join(' + ')
    })));
    document.querySelector('button[onclick^="setMobOrdFilter(\'All\'"]').textContent = 'All (' + MOB_ORDERS.length + ')';
    const find = id => state.orders.find(o => o.id === id);
    const render = renderMobOrders;
    renderMobOrders = () => {
      render();
      const shown = MOB_ORDERS.filter(o => mobFilter === 'All' || o.status === mobFilter);
      $('mob-orders-list').querySelectorAll('article').forEach((article, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = 'View invoice';
        b.style.cssText = 'align-self:flex-start;text-decoration:underline;font-size:14px;padding:6px 0';
        b.onclick = () => showInvoice(find(shown[i].id));
        article.appendChild(b);
      });
    };
    renderMobOrders();
    window.reorderMob = id => {
      find(id).items.forEach(i => S.add(i.name, i.qty, S.P[i.name] ? undefined : i));
      S.badge();
    };
  }
})();
