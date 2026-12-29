// Prototype wiring: one cart and Retail/Trade mode shared by all screens, plus segment links.
// build-app.ps1 adds this after each screen's own script. Data lives in this browser's localStorage.
(function () {
  const KEY = 'stedman.proto.v1';
  const img = k => '../product-images/' + k + '.png';
  const P = {
    'Drez 10% Solution':    { b2c: 165, b2b: 2840, packB2c: '100 ml Bottle',    packB2b: 'Case of 24 x 100 ml', img: img('avgfil5Y'), hsn: '30049099' },
    'Aminorich Capsules':   { b2c: 245, b2b: 1890, packB2c: "1 x 15's Strip",   packB2b: "10 x 15's Box",       img: img('B-yVcedQ'), hsn: '30045020' },
    'Contus 650 Tablets':   { b2c: 34,  b2b: 245,  packB2c: "1 x 10's Strip",   packB2b: "10 x 10's Box",       img: img('B-yVcedQ') },
    'Dentasep Gel':         { b2c: 98,  b2b: 1420, packB2c: '15 g Tube',        packB2b: 'Box of 20 x 15 g',    img: img('qt1NL2Gs') },
    'Drez Surgical Scrub':  { b2c: 420, b2b: 3680, packB2c: '500 ml Dispenser', packB2b: 'Case of 12 x 500 ml', img: img('avgfil5Y') },
    'ReDermin Bathing Bar': { b2c: 155, b2b: 3960, packB2c: '75 g Bar',         packB2b: 'Carton of 36 Bars',   img: img('Eyib73cI') },
    'Senzof Mouth Wash':    { b2c: 140, b2b: 2410, packB2c: '150 ml Bottle',    packB2b: 'Case of 24 x 150 ml', img: img('4bnenI2g') },
    'Xputum LS Syrup':      { b2c: 132, b2b: 2290, packB2c: '100 ml Bottle',    packB2b: 'Case of 24 x 100 ml', img: img('fazAy4pE') }
  };

  const $ = id => document.getElementById(id);
  const money = n => '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.items)) return s;
    } catch (e) { /* storage blocked or corrupt: start fresh */ }
    return { mode: 'b2c', items: [line('Drez 10% Solution'), line('Aminorich Capsules')] };
  }
  const state = load();
  // Case pricing only for a signed-in trade account (account.js).
  state.mode = state.trade ? 'b2b' : 'b2c';
  // Case lines added from the Drez page are priced for trade only, so they leave with the login.
  if (!state.trade) state.items = state.items.filter(i => !i.name.includes('(Case'));
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  function line(name, qty, extra) {
    const p = P[name] || {};
    return Object.assign({ name, b2c: p.b2c, b2b: p.b2b, pack: p.packB2c, img: p.img, qty: qty || 1 }, extra);
  }
  function merge(items) {
    const out = [];
    items.forEach(i => {
      const hit = out.find(o => o.name === i.name);
      if (hit) hit.qty += i.qty; else out.push(Object.assign({}, i));
    });
    return out;
  }
  function add(name, qty, extra) {
    state.items = merge(state.items.concat([line(name, qty, extra)]));
    save();
  }
  const count = () => state.items.reduce((s, i) => s + i.qty, 0);
  const unit = i => (state.mode === 'b2b' ? i.b2b : i.b2c);
  const subtotal = () => state.items.reduce((s, i) => s + unit(i) * i.qty, 0);
  const pack = i => (P[i.name] ? (state.mode === 'b2b' ? P[i.name].packB2b : P[i.name].packB2c) : i.pack);

  function stepper(item, redraw) {
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;align-items:center;gap:10px;width:100%;margin-top:6px';
    const button = (text, label, qty) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.setAttribute('aria-label', label + ' ' + item.name);
      b.style.cssText = 'min-width:36px;height:36px;border:1px solid #bfc9c1;border-radius:999px;padding:0 10px;background:#fff';
      b.onclick = () => {
        const next = qty();
        if (next > 0) item.qty = next; else state.items = state.items.filter(i => i !== item);
        save();
        redraw();
      };
      return b;
    };
    const count = document.createElement('span');
    count.textContent = item.qty;
    const remove = button('Remove', 'Remove', () => 0);
    remove.style.marginLeft = 'auto';
    bar.append(button('−', 'Decrease quantity of', () => item.qty - 1), count,
      button('+', 'Increase quantity of', () => item.qty + 1), remove);
    return bar;
  }

  // Repeat an existing row once per cart line, keeping the screen's own styling.
  function rows(container, template, fill) {
    container.replaceChildren(...state.items.map(i => {
      const row = template.cloneNode(true);
      fill(row, i);
      return row;
    }));
    if (!state.items.length) container.textContent = 'Your order is empty.';
  }

  const here = location.pathname.split('/').pop().replace('.html', '');
  const segment = new URLSearchParams(location.search).get('segment');
  const query = new URLSearchParams(location.search).get('q');
  const hasDrawerCart = typeof cart !== 'undefined' && Array.isArray(cart);

  // The mobile lists in the export leave out two products the desktop has.
  const extra = [['ST-118', 'Contus 650 Tablets', 'Paracetamol IP 650 mg', 'General Med'],
                 ['Hospital', 'Drez Surgical Scrub', 'Surgical scrub', 'Hospital']]
    .map(([sku, name, comp, seg]) => Object.assign({ sku, name, comp, seg, pack: P[name].packB2c }, { b2c: P[name].b2c, b2b: P[name].b2b, img: P[name].img }));

  // Desktop screens with a slide-out cart
  if (hasDrawerCart) {
    const render = renderCart, setMode = setBuyerMode;
    renderCart = function () {
      const items = merge(cart);
      items.forEach(i => { if (P[i.name]) i.pack = state.mode === 'b2b' ? P[i.name].packB2b : P[i.name].packB2c; });
      cart.splice(0, cart.length, ...items);
      state.items = cart.map(i => Object.assign({}, i));
      save();
      render();
    };
    setBuyerMode = function (mode) { state.mode = mode; save(); setMode(mode); };
    cart.splice(0, cart.length, ...state.items);
    setBuyerMode(state.mode);
    renderCart();
  }

  if (here === 'ProductCatalog') {
    PRODUCTS.forEach(p => {
      const k = QUICK_SKUS.find(q => q.name === p.name);
      p.keys = k ? (k.comp + ' ' + k.sku).toLowerCase() : '';
    });
    applyFilters();
  }

  if (here === 'ProductCatalog' && segment) {
    activeSegment = segment;
    const chips = [...document.querySelectorAll('.seg-chip')];
    const chip = chips.find(c => (c.getAttribute('onclick') || '').includes("'" + segment + "'"));
    if (chip) setSegment(segment, chip);
    else {
      chips.forEach(c => { c.className = chips[1].className; });
      applyFilters();
    }
  }

  if (here === 'ProductCatalog' && query) {
    $('catalog-search').value = query;
    applyFilters();
  }

  // Saved kits: the export's button always added one case of Drez. Add what each card lists.
  // The card prices are trade case prices, so the kit switches to Trade.
  if (here === 'OrderHistory') {
    const KITS = {
      'Monthly Clinic Antiseptic Kit': ['Drez 10% Solution', 'Drez Surgical Scrub'],
      'Dental & Oral Care Restock': ['Dentasep Gel', 'Senzof Mouth Wash']
    };
    addKit = kit => {
      KITS[kit].forEach(n => cart.push(line(n)));
      setBuyerMode('b2b');
      renderCart();
      showToast('Added ' + kit + ' at trade case prices');
    };
  }

  if (here === 'TradeCheckout') {
    const itemRow = $('item1-pack').parentElement.parentElement;
    const list = itemRow.parentElement;
    const itemTemplate = itemRow.cloneNode(true);
    itemTemplate.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    const setMode = setCheckoutMode;
    // The screen's own function writes into rows that get replaced, so keep detached copies for it.
    const stubs = ['item1-pack', 'item1-price', 'item2-pack', 'item2-price'];
    const spare = {};
    stubs.forEach(id => { spare[id] = document.createElement('span'); });
    const byId = document.getElementById.bind(document);
    const draw = () => {
      const b2b = state.mode === 'b2b', sub = subtotal(), gst = b2b ? sub * 0.12 : 0, total = sub + gst;
      rows(list, itemTemplate, (row, i) => {
        const image = row.querySelector('img');
        image.src = i.img; image.alt = i.name;
        const ps = row.querySelectorAll('p');
        ps[0].textContent = i.name;
        ps[1].textContent = pack(i) + ' • Qty ' + i.qty;
        row.lastElementChild.textContent = money(unit(i) * i.qty);
      });
      $('summary-badge').textContent = count() + (b2b ? ' Case Lots' : ' Retail Packs');
      $('sum-subtotal').textContent = money(sub);
      $('sum-gst').textContent = money(gst);
      $('sum-total').textContent = money(total);
      $('cta-label').textContent = (b2b ? 'Confirm Trade Order • ' : 'Place Retail Order • ') + money(total);
    };
    setCheckoutMode = function (mode) {
      state.mode = mode; save();
      document.getElementById = id => spare[id] || byId(id);
      try { setMode(mode); } finally { document.getElementById = byId; }
      draw();
    };
    setCheckoutMode(state.mode);
  }

  // Mobile screens
  const badge = () => {
    const el = $('mob-cart-count') || $('mob-pdp-badge');
    if (el) el.textContent = count();
  };

  if (here === 'StorefrontHomeMobile') {
    QUICK_SKUS.push(...extra);
    const list = $('mob-cart-list');
    const template = list.firstElementChild.cloneNode(true);
    const total = document.createElement('p');
    total.style.cssText = 'display:flex;justify-content:space-between;font-weight:700;padding:8px 0';
    list.after(total);
    const draw = () => {
      badge();
      rows(list, template, (row, i) => {
        row.children[0].textContent = i.name;
        row.children[1].textContent = money(unit(i) * i.qty);
        row.style.flexWrap = 'wrap';
        row.appendChild(stepper(i, draw));
      });
      total.innerHTML = '<span>Subtotal</span><span>' + money(subtotal()) + '</span>';
    };
    const flip = toggleMode;
    toggleMode = function () { flip(); state.mode = mode; save(); draw(); };
    addToCart = name => { add(name); draw(); };
    if (mode !== state.mode) toggleMode();
    draw();
  }

  if (here === 'ProductCatalogMobile') {
    const flip = toggleMode;
    toggleMode = function () { flip(); state.mode = mode; save(); };
    addMob = name => { add(name); badge(); };
    if (mode !== state.mode) toggleMode();
    const chip = segment && [...document.querySelectorAll('.seg-chip')]
      .find(c => (c.getAttribute('onclick') || '').includes("'" + segment + "'"));
    ITEMS.push(...extra);
    ITEMS.find(i => i.name === 'Xputum LS Syrup').seg = 'Paediatrics'; // as on desktop
    if (chip) setSeg(segment, chip);
    else if (segment) { seg = segment; document.querySelectorAll('.seg-chip').forEach(c => { c.className = document.querySelectorAll('.seg-chip')[1].className; }); }
    const list = $('mob-catalog-list');
    const none = () => { if (!list.children.length) list.innerHTML = '<p class="font-body text-body-md text-light-on-surface-variant text-center py-12">No matching formulations.</p>'; };
    new MutationObserver(none).observe(list, { childList: true });
    if (state.trade) ITEMS.forEach(i => { i.pack = P[i.name].packB2b; });
    filterMob();
    if (query) { $('mob-search').value = query; filterMob(); }
    badge();
  }

  if (here === 'ProductDetailMobile') {
    addMobPdp = function () {
      const label = $('mob-pdp-pack').textContent.trim();
      const price = Number($('mob-pdp-price').textContent.replace(/[^\d.]/g, ''));
      // A product-page pack keeps the price the page showed, as its own cart line.
      add('Drez 10% (' + label + ')', 1, { b2c: price, b2b: price, pack: label, img: img('avgfil5Y') });
      badge();
    };
    badge();
  }

  if (here === 'OrderHistoryMobile') {
    // The header label is fixed text in the export; show the shared mode instead.
    const label = [...document.querySelectorAll('header *')].find(e => !e.children.length && e.textContent.trim() === 'B2B Mode');
    if (label) label.textContent = state.mode === 'b2b' ? 'B2B Mode' : 'OTC Mode';
    badge();
  }

  if (here === 'TradeCheckoutMobile') {
    const subRow = $('mob-sum-sub').parentElement;
    const lines = document.createElement('div');
    lines.className = 'flex flex-col gap-2';
    const template = subRow.cloneNode(true);
    template.lastElementChild.removeAttribute('id');
    subRow.parentElement.insertBefore(lines, subRow);
    subRow.firstElementChild.textContent = 'Subtotal';

    const setMode = setMobChk;
    setMobChk = function (mode) {
      state.mode = mode; save();
      setMode(mode);
      const b2b = mode === 'b2b', sub = subtotal(), gst = b2b ? sub * 0.12 : 0, total = sub + gst;
      rows(lines, template, (row, i) => {
        row.firstElementChild.textContent = i.name;
        row.lastElementChild.textContent = money(unit(i) * i.qty);
        row.style.flexWrap = 'wrap';
        row.appendChild(stepper(i, () => setMobChk(state.mode)));
      });
      $('mob-sum-sub').textContent = money(sub);
      $('mob-gst-row').lastElementChild.textContent = money(gst);
      $('mob-sum-tot').textContent = money(total);
      $('mob-cta-text').textContent = (b2b ? 'Confirm Trade Order • ' : 'Place Retail Order • ') + money(total);
    };
    setMobChk(state.mode);
  }

  // Product pages: the export has one page, written for Drez. Links carry the product name,
  // and the page is refilled for any other product. Text comes from the export's product lists;
  // usage and storage details it does not have are marked as not provided, not made up.
  const INFO = {
    'Aminorich Capsules':   { seg: 'General Medicine',  comp: 'Essential Amino Acids + Multivitamins', desc: 'Essential amino acids & multivitamin recovery formula.' },
    'Contus 650 Tablets':   { seg: 'General Medicine',  comp: 'Paracetamol IP 650 mg', desc: 'Trusted antipyretic & analgesic 650 mg tablet formulation.' },
    'Dentasep Gel':         { seg: 'Dentistry',         comp: 'Chlorhexidine Gluconate + Metronidazole', desc: 'Targeted antiseptic oral gel for gum & mucosal care.' },
    'Drez Surgical Scrub':  { seg: 'Hospital Products', desc: 'Pre-operative antiseptic hand & skin surgical scrub.' },
    'ReDermin Bathing Bar': { seg: 'Dermatology',       comp: 'pH 5.5 Syndet + Oat Protein', desc: 'pH-balanced dermatological cleanser for sensitive skin.' },
    'Senzof Mouth Wash':    { seg: 'Dentistry',         comp: 'Potassium Nitrate + Sodium Fluoride', desc: 'Desensitizing fluoride oral rinse for daily protection.' },
    'Xputum LS Syrup':      { seg: 'Paediatrics',       comp: 'Levosalbutamol + Ambroxol + Guaiphenesin', desc: 'Mucolytic bronchodilator relief for productive cough.' }
  };

  // Point each product link at the product named on its card.
  const namesIn = el => Object.keys(P).filter(n =>
    el.textContent.includes(n) || [...el.querySelectorAll('img')].concat(el).some(i => i.alt === n));
  function tagLinks() {
    document.querySelectorAll('a[href*="ProductDetail"]').forEach(a => {
      if (a.closest('nav')) return;
      let el = a, found = [];
      while (el && el !== document.body && !(found = namesIn(el)).length) el = el.parentElement;
      if (found.length !== 1) return;
      const href = a.getAttribute('href').split('?')[0] + '?p=' + encodeURIComponent(found[0]);
      if (a.getAttribute('href') !== href) a.setAttribute('href', href);
    });
  }
  tagLinks();
  new MutationObserver(tagLinks).observe(document.body, { childList: true, subtree: true });

  const name = new URLSearchParams(location.search).get('p');
  const info = INFO[name], product = P[name];
  const setText = (el, text) => { if (el) el.textContent = text; };
  const show = (el, on) => { if (el) el.style.display = on ? '' : 'none'; };
  const byHeading = (root, title) => [...root.querySelectorAll('h2')].find(h => h.textContent.trim() === title);
  const missing = what => what + ' for this product has not been provided yet.';

  function fillHeading(main, img) {
    const h1 = main.querySelector('h1');
    setText(h1, name);
    const comp = h1.nextElementSibling;
    setText(comp, info.comp ? 'Active Ingredient: ' + info.comp : missing('Composition'));
    setText(comp.nextElementSibling, info.desc);
    setText(h1.previousElementSibling.firstElementChild, info.seg);
    setText(h1.previousElementSibling.lastElementChild, 'In Stock');
    img.src = product.img; img.alt = name;
    document.title = name + ' — Stedman Pharmaceuticals';
  }

  function packButtons(buttons, pick) {
    const on = buttons[0].className, off = buttons[1].className;
    const paint = () => buttons.slice(0, 2).forEach((b, i) => { b.className = (i === 1) === (state.mode === 'b2b') ? on : off; });
    buttons.slice(0, 2).forEach((b, i) => {
      b.dataset.pack = i ? 'b2b' : 'b2c';
      b.removeAttribute('onclick');
      b.onclick = () => pick(i ? 'b2b' : 'b2c');
    });
    show(buttons[2], false);
    return paint;
  }

  if (here === 'ProductDetail') {
    const main = document.querySelector('main'), image = $('main-product-img');
    const thumbs = [...main.querySelectorAll('button[onclick^="swapGallery"]')];
    // The export's thumbnails and companion cards point at image files it does not include.
    thumbs.forEach(b => { b.removeAttribute('onclick'); b.onclick = () => { image.src = b.querySelector('img').src; }; });
    const addLine = addToCart;
    addToCart = (n, b2c, b2b, packName, src) => {
      const card = main.querySelector('article img[alt="' + n + '"]');
      addLine(n, b2c, b2b, packName, card ? '../product-detail/' + card.getAttribute('src') : src);
    };

    if (info) {
      fillHeading(main, image);
      const crumbs = main.querySelector('nav[aria-label="Breadcrumb"]');
      const crumb = crumbs.querySelectorAll('a')[1];
      crumb.textContent = info.seg;
      crumb.href = '../product-catalog/ProductCatalog.html?segment=' + encodeURIComponent(info.seg);
      crumbs.lastElementChild.textContent = name;
      thumbs.forEach(b => show(b, false));

      const buttons = [...main.querySelectorAll('button[onclick^="selectPack"]')];
      [product.packB2c, product.packB2b].forEach((text, i) => {
        const ps = buttons[i].querySelectorAll('p');
        ps[0].textContent = text; ps[1].textContent = i ? 'Trade Case' : 'Retail Pack';
      });
      const paint = packButtons(buttons, mode => setBuyerMode(mode));
      const setMode = setBuyerMode;
      setBuyerMode = mode => {
        selectedPack = { label: mode === 'b2b' ? product.packB2b : product.packB2c, b2c: product.b2c, b2b: product.b2b };
        setMode(mode);
        updatePdpPrice();
        paint();
      };
      setBuyerMode(state.mode);
      addPdpToCart = () => {
        for (let i = 0; i < pdpQty; i++) addToCart(name, product.b2c, product.b2b, selectedPack.label, product.img);
      };
      const save = main.querySelector('[aria-label="Save for quick reorder"]');
      save.removeAttribute('onclick');
      save.onclick = () => showToast('Saved ' + name + ' to your Reorder List');

      setText(byHeading(main, 'Composition').nextElementSibling, info.comp || missing('Composition'));
      setText(byHeading(main, 'Indications & Application').nextElementSibling, missing('Usage guidance'));
      setText(byHeading(main, 'Storage Conditions').nextElementSibling, missing('Storage guidance'));
      const body = main.querySelector('#tab-tier tbody');
      const template = body.rows[0];
      body.replaceChildren(...[[product.packB2c, product.b2c, null], [product.packB2b, null, product.b2b]].map(([text, mrp, trade]) => {
        const row = template.cloneNode(true);
        [text, '—', mrp ? money(mrp) : '—', trade ? money(trade) + ' / case' : '—']
          .forEach((value, i) => { row.cells[i].textContent = value; });
        return row;
      }));
      show(byHeading(main, 'Companion Formulations').closest('section'), false);
    }
  }

  if (here === 'ProductDetailMobile' && info) {
    const main = document.querySelector('main');
    fillHeading(main, main.querySelector('img'));
    main.querySelector('h1').nextElementSibling.textContent = info.comp || missing('Composition');
    const header = [...document.querySelectorAll('header *')].find(e => !e.children.length && e.textContent.trim() === 'Drez 10% Solution');
    setText(header, name);
    const buttons = [...main.querySelectorAll('button[onclick^="setMobPack"]')];
    [product.packB2c, product.packB2b].forEach((text, i) => {
      const ps = buttons[i].querySelectorAll('p');
      ps[0].textContent = text; ps[1].textContent = money(i ? product.b2b : product.b2c);
    });
    const draw = () => {
      const b2b = state.mode === 'b2b';
      $('mob-pdp-price').textContent = money(b2b ? product.b2b : product.b2c);
      $('mob-pdp-pack').textContent = b2b ? product.packB2b : product.packB2c;
      paint();
    };
    const paint = packButtons(buttons, mode => { state.mode = mode; save(); draw(); });
    draw();
    const storage = byHeading(main, 'Composition & Storage');
    setText(storage.nextElementSibling, (info.comp ? info.comp + '. ' : '') + missing('Storage guidance'));
    addMobPdp = () => { add(name); badge(); };
  }

  // The export froze screen-relative heights as pixels (max-h-[724px] for max-h-[82vh]), so popups
  // and the phone cart ran off short screens. It recorded the originals; put them back.
  document.querySelectorAll('[data-stitch-vh]').forEach(el => {
    el.getAttribute('data-stitch-vh').split('|||').forEach(pair => {
      const [fixed, original] = pair.split('===');
      if (original && el.classList.contains(fixed)) el.classList.replace(fixed, original);
    });
  });
  const fit = document.createElement('style');
  fit.textContent = '#cart-items, #mob-cart-list, #quick-search-results { min-height: 0; overflow-y: auto; }' +
    '@media (max-height: 500px) {' +
    '#quick-search-modal { padding-top: 8px !important; }' +
    '#quick-search-modal > div { max-height: calc(100vh - 16px) !important; }' +
    '#cart-drawer > div { padding-top: 10px; padding-bottom: 10px; } }';
  document.head.appendChild(fit);

  // The exported desktop header is too wide below about 1210px and pushes the cart off screen.
  if (document.querySelector('header nav[aria-label="Primary"]')) {
    const style = document.createElement('style');
    style.textContent = '@media (max-width: 1279px) {' +
      'header > div { flex-wrap: wrap; height: auto !important; padding-top: 12px; padding-bottom: 12px; row-gap: 8px !important; }' +
      'header > div > div:last-child { flex-wrap: wrap; justify-content: flex-end; margin-left: auto; }' +
      'header nav[aria-label="Primary"] { order: 3; width: 100%; justify-content: center; } }' +
      // A phone held sideways is too short for a header that stays put.
      '@media (max-height: 500px) { header { position: static !important; } }';
    document.head.appendChild(style);
  }

  window.STEDMAN = { state, save, money, P, pack, add, badge, here };

  // Coming back with the browser's Back button must show the current cart.
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
})();
