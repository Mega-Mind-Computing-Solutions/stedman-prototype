// Shared components: icons, header state, toast, drawers, search, product cards, cart lines, forms.
(function () {
  const SP = window.SP;
  const store = SP.store = SP.createStore(window.localStorage);
  const $ = SP.$ = (sel, el) => (el || document).querySelector(sel);
  const $$ = SP.$$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const esc = SP.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  SP.addIcons = set => Object.assign(ICONS, set);
  SP.money = n => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  SP.param = name => new URLSearchParams(location.search).get(name);
  SP.segmentName = id => (SP.segments.find(s => s.id === id) || {}).name || 'Segment not stated';
  SP.product = id => SP.products.find(p => p.id === id);
  // Events for a future analytics tool; nothing is sent anywhere.
  SP.track = (event, detail) => (window.dataLayer = window.dataLayer || []).push(Object.assign({ event }, detail));
  SP.productUrl = p => 'product.html?p=' + p.id;

  // Icon paths from Lucide (lucide.dev), ISC licence.
  const ICONS = {
    search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    cart: '<path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/>',
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    building: '<path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M12 6h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/><path d="M8 6h.01"/><path d="M9 22v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><rect x="4" y="2" width="16" height="20" rx="2"/>',
    box: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    menu: '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    filter: '<path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"/>',
    bookmark: '<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    flask: '<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    mail: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
    print: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7"/><path d="m8.5 8.5 7 7"/>',
    hospital: '<path d="M12 7v4"/><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M14 9h-4"/><path d="M18 11h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2"/><path d="M18 21V5a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16"/>',
    sparkles: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
    baby: '<path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M15 12h.01"/><path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/><path d="M9 12h.01"/>',
    heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/><path d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
    bone: '<path d="M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z"/>',
    leaf: '<path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'
  };
  SP.icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  SP.icons = el => $$('[data-icon]', el).forEach(n => { n.outerHTML = SP.icon(n.dataset.icon); });

  let toastTimer;
  SP.toast = (text, link) => {
    const box = $('#toast');
    box.innerHTML = esc(text) + (link ? '<a href="' + link.href + '">' + esc(link.label) + '</a>' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.textContent = ''; }, Math.max(4500, text.length * 70));
  };

  SP.empty = (icon, title, text, action) => '<div class="empty">' + SP.icon(icon) + '<h2>' + esc(title) + '</h2><p class="muted">' + esc(text) + '</p>' + (action || '') + '</div>';

  SP.photo = (p, sizes, note) => p.img
    ? '<div class="photo"><img src="assets/img/' + p.img + '-720.webp" srcset="assets/img/' + p.img + '-320.webp 320w, assets/img/' + p.img + '-720.webp 720w" sizes="' + sizes + '" alt="Representative image for ' + esc(p.name) + '" width="720" height="720" loading="lazy">' + (note === false ? '' : '<span class="note">Representative image</span>') + '</div>'
    : '<div class="photo"><span class="small">No image supplied</span></div>';

  SP.card = p => {
    const k = store.packsFor(p)[0], trade = store.mode() === 'trade';
    return '<article class="card lift product">' + SP.photo(p, '(max-width: 479px) 45vw, 280px') +
      (p.segment ? '<span class="badge plain">' + esc(SP.segmentName(p.segment)) + '</span>' : '') +
      '<h3><a href="' + SP.productUrl(p) + '">' + esc(p.name) + '</a></h3>' +
      '<p class="small muted">' + esc(p.ingredients ? p.ingredients.join(', ') : p.form) + '</p>' +
      // Products without a trade case pack (JusDee so far) cannot be ordered from a trade account.
      (p.offer ? '<span class="badge ok">' + esc(p.offer) + '</span>' : '') +
      (!k ? '<div class="foot-row"><span class="small muted">' + (trade ? 'No case pack listed' : 'Not available') + '</span></div></article>' :
      '<div class="foot-row"><div><span class="price">' + SP.money(store.price(k)) + '</span><span class="small muted">' + esc(k.label) + (trade ? ' · excl. GST' : ' · MRP') + (store.minQty(k) > 1 ? ' · min ' + store.minQty(k) : '') + '</span></div>' +
      (SP.shop.stock(p.id) < 1 ? '<span class="badge warn">Out of stock</span></div></article>' :
      '<button type="button" class="btn" data-add="' + p.id + '" data-pack="' + k.id + '" aria-label="Add ' + esc(p.name) + ', ' + esc(k.label) + ' to cart">' + SP.icon('plus') + 'Add</button></div></article>'));
  };

  SP.search = q => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return SP.products.filter(p => {
      const hay = [p.name, p.sku, p.form, p.desc, SP.segmentName(p.segment), (p.ingredients || []).join(' ')].join(' ').toLowerCase();
      return words.every(w => hay.includes(w));
    });
  };

  // Autocomplete for a text input, following the ARIA combobox pattern.
  SP.autocomplete = (input, list, onEnter) => {
    let active = -1;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'false');
    list.setAttribute('role', 'listbox');
    const close = () => { list.innerHTML = ''; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const draw = () => {
      const q = input.value.trim();
      if (!q) return close();
      const hits = SP.search(q).slice(0, 6);
      active = -1;
      list.innerHTML = hits.length
        ? hits.map((p, i) => '<a role="option" id="' + list.id + '-' + i + '" tabindex="-1" aria-selected="false" href="' + SP.productUrl(p) + '"><strong>' + esc(p.name) + '</strong><br><span class="small muted">' + esc(p.ingredients ? p.ingredients.join(', ') : p.form) + '</span></a>').join('')
        : '<div class="empty">' + SP.icon('search') + '<p>No product matches “' + esc(q) + '”.</p><a class="btn secondary" href="products.html">Browse all products</a></div>';
      input.setAttribute('aria-expanded', String(!!hits.length));
    };
    input.addEventListener('input', draw);
    input.addEventListener('keydown', e => {
      const items = $$('[role=option]', list);
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) {
        e.preventDefault();
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach((a, i) => a.setAttribute('aria-selected', String(i === active)));
        items[active].scrollIntoView({ block: 'nearest' });
        input.setAttribute('aria-activedescendant', items[active].id);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (active >= 0 && items[active]) location.href = items[active].href;
        else if (onEnter) { close(); onEnter(input.value.trim()); }
      } else if (e.key === 'Escape' && list.innerHTML) { e.preventDefault(); close(); }
    });
    input.addEventListener('blur', () => setTimeout(() => { if (!list.contains(document.activeElement)) close(); }, 200));
    return { close };
  };

  SP.lineList = () => store.lines().map(l => {
    const p = SP.product(l.productId), id = 'data-line="' + l.productId + '|' + l.packId + '"';
    return '<li class="line">' + SP.photo(p, '64px', false) + '<div><a href="' + SP.productUrl(p) + '"><strong>' + esc(l.name) + '</strong></a><div class="small muted">' + esc(l.packLabel) + ' · ' + SP.money(l.unit) + ' each' + (l.moq > 1 ? ' · minimum ' + l.moq : '') + '</div>' +
      '<div class="controls"><div class="stepper" role="group" aria-label="Quantity of ' + esc(l.name) + '">' +
      '<button type="button" ' + id + ' data-step="-1" aria-label="Decrease quantity"' + (l.qty <= l.moq ? ' disabled' : '') + '>' + SP.icon('minus') + '</button><output>' + l.qty + '</output>' +
      '<button type="button" ' + id + ' data-step="1" aria-label="Increase quantity">' + SP.icon('plus') + '</button></div>' +
      '<strong>' + SP.money(l.unit * l.qty) + '</strong><button type="button" class="btn ghost" ' + id + ' data-step="remove" aria-label="Remove ' + esc(l.name) + '">Remove</button></div></div></li>';
  }).join('');

  SP.summary = (totals, mode) => '<div class="stack"><div class="sum"><span>Subtotal</span><span>' + SP.money(totals.subtotal) + '</span></div>' +
    (totals.discount ? '<div class="sum"><span>Coupon ' + esc(totals.coupon) + '</span><span>−' + SP.money(totals.discount) + '</span></div>' : '') +
    (mode === 'trade' ? '<div class="sum"><span>GST (' + SP.rules.gstRate * 100 + '%, to be confirmed)</span><span>' + SP.money(totals.gst) + '</span></div>' : '<div class="sum small muted"><span>MRP includes taxes</span><span></span></div>') +
    '<div class="sum"><span>Delivery</span><span>' + (totals.delivery ? SP.money(totals.delivery) : totals.delivery === 0 || totals.subtotal > SP.shop.data.shipping.freeOver ? 'Free' : 'Confirmed with order') + '</span></div>' +
    '<div class="sum total"><span>Total</span><span>' + SP.money(totals.total) + '</span></div></div>';

  SP.errors = (form, errors) => {
    $$('.field-error', form).forEach(n => n.remove());
    $$('[aria-invalid]', form).forEach(n => { n.removeAttribute('aria-invalid'); n.removeAttribute('aria-describedby'); });
    Object.keys(errors).forEach(name => {
      let field = form.elements[name];
      if (!field) return;
      if (field instanceof RadioNodeList) { // a radio group: mark the fieldset
        const box = field[0].closest('fieldset');
        field[0].setAttribute('aria-invalid', 'true');
        box.insertAdjacentHTML('beforeend', '<span class="field-error">' + esc(errors[name]) + '</span>');
        return;
      }
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', 'err-' + name);
      field.insertAdjacentHTML('afterend', '<span class="field-error" id="err-' + name + '">' + esc(errors[name]) + '</span>');
    });
    const first = $('[aria-invalid]', form);
    if (first) first.focus();
    return !first;
  };
  SP.values = form => Object.fromEntries(new FormData(form));
  SP.check = (form, keys) => SP.errors(form, SP.validate(SP.values(form), keys));

  function drawChrome() {
    const n = store.count(), trade = store.mode() === 'trade';
    $$('.count').forEach(c => { c.textContent = n || ''; });
    $$('[data-cart-open]').forEach(b => b.setAttribute('aria-label', 'Cart, ' + n + ' item' + (n === 1 ? '' : 's')));
    const pending = SP.rules.trade && !!store.state.trade && !trade;
    $$('[data-account]').forEach(a => { a.textContent = trade ? 'Trade account' : pending ? 'Application pending' : 'Trade login'; });
    $$('[data-customer]').forEach(a => { const inn = !!store.state.customer; a.setAttribute('href', inn ? 'account.html' : 'login.html'); a.querySelector('span').textContent = inn ? 'My account' : 'Sign in'; a.setAttribute('aria-label', inn ? 'My account' : 'Sign in'); });
    $$('[data-mode-label]').forEach(a => { a.textContent = trade ? 'Signed in to a trade account: case prices, excl. GST' : 'Retail prices (MRP)'; });
    const body = $('#cart-body'), tail = $('#cart-tail');
    if (!body) return;
    body.innerHTML = n ? '<ul>' + SP.lineList() + '</ul>' : SP.empty('cart', 'Your cart is empty', 'Products you add appear here.', '<a class="btn" href="products.html">Browse products</a>');
    tail.innerHTML = n ? SP.summary(store.totals(), store.mode()) + '<div class="stack" style="margin-top:12px"><a class="btn block" href="checkout.html">Checkout</a><a class="btn secondary block" href="cart.html">View cart</a></div>' : '';
    tail.hidden = !n;
  }

  // A button shows that its click worked, then returns to normal.
  SP.added = button => {
    if (button.classList.contains('added')) return;
    const before = button.innerHTML;
    button.classList.add('added');
    button.innerHTML = SP.icon('check') + 'Added';
    setTimeout(() => { button.classList.remove('added'); button.innerHTML = before; }, 1200);
  };

  // Photos fade in when they arrive; a photo that cannot load says so.
  const settle = img => { if (img.closest && img.closest('.photo')) img.classList.add(img.naturalWidth ? 'in' : 'failed'); };
  document.addEventListener('load', e => settle(e.target), true);
  document.addEventListener('error', e => settle(e.target), true);

  SP.boot = () => {
    const page = SP.pages[document.body.dataset.page];
    // Page titles and descriptions set in admin.
    const seo = SP.shop.data.seo[document.body.dataset.page];
    if (seo && seo.title) document.title = seo.title;
    if (seo && seo.description) $('meta[name="description"]').content = seo.description;
    // Admin has its own layout: none of the shop's header, drawers or search.
    if (document.body.dataset.layout === 'admin') {
      // Take in what the shop saved in another tab, so the next staff change does not overwrite it.
      window.addEventListener('storage', () => { store.refresh(); SP.shop.refresh(); });
      if (page) page(); SP.icons(); return;
    }
    document.querySelectorAll('.photo img').forEach(img => { if (img.complete) settle(img); });
    window.addEventListener('pageshow', () => $$('.btn.busy').forEach(b => b.classList.remove('busy')));
    SP.icons();
    drawChrome();
    store.subscribe(drawChrome);
    const cart = $('#cart-drawer'), find = $('#search-dialog'), menu = $('#menu-drawer');
    const search = SP.autocomplete($('#site-search'), $('#site-search-list'), q => { location.href = 'products.html?q=' + encodeURIComponent(q); });
    const openSearch = () => { find.showModal(); $('#site-search').focus(); };
    find.addEventListener('close', () => { $('#site-search').value = ''; search.close(); });
    // A search field uses Esc to clear itself; once the suggestions are closed, the next Esc closes the dialog.
    $('#site-search').addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); find.close(); } });

    document.addEventListener('click', e => {
      const t = e.target.closest('button, a, dialog');
      if (!t) return;
      if (t.tagName === 'DIALOG') { if (e.target === t) t.close(); return; } // click on the backdrop
      if (t.hasAttribute('data-close')) t.closest('dialog').close();
      else if (t.hasAttribute('data-cart-open') && document.body.dataset.page !== 'cart') { e.preventDefault(); cart.showModal(); }
      else if (t.hasAttribute('data-search-open')) openSearch();
      else if (t.hasAttribute('data-menu-open')) menu.showModal();
      else if (t.dataset.add) {
        const n = store.add(t.dataset.add, t.dataset.pack, Number(t.dataset.qty) || 1);
        if (n) { SP.toast('Added ' + n + ' × ' + SP.product(t.dataset.add).name, { href: 'cart.html', label: 'View cart' }); SP.added(t); SP.track('add_to_cart', { id: t.dataset.add, qty: n }); }
        else SP.toast('No more stock is available for ' + SP.product(t.dataset.add).name + '.');
      } else if (t.dataset.step) {
        const [p, k] = t.dataset.line.split('|');
        const line = store.lines().find(l => l.productId === p && l.packId === k);
        const root = t.closest('#cart-body') ? '#cart-body' : '#cart-page'; // the list is redrawn, so look it up again
        if (t.dataset.step === 'remove') store.remove(p, k); else store.setQty(p, k, line.qty + Number(t.dataset.step));
        const list = $(root);
        const again = list.querySelector('[data-line="' + p + '|' + k + '"][data-step="' + t.dataset.step + '"]:not(:disabled)');
        const fallback = list.querySelector('[data-line]:not(:disabled), a.btn');
        if (again || fallback) (again || fallback).focus();
      }
    });
    document.addEventListener('keydown', e => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        e.preventDefault();
        if (!find.open && !document.querySelector('dialog[open]')) openSearch();
      }
    });
    // Another tab changed something. A login or logout there changes prices, so start this page again.
    const signedIn = () => JSON.stringify([store.state.trade, store.state.customer]);
    window.addEventListener('storage', e => {
      if (e.key === SP.shop.key) { location.reload(); return; } // admin changed products or prices
      const before = signedIn(); store.refresh(); if (signedIn() !== before) location.reload();
    });

    if (page) page();
    SP.icons();
  };
  SP.pages = {};
})();
