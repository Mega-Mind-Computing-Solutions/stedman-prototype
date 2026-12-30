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
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    save: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>'
  };
  SP.icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  // An .ic element is a tinted tile, so the icon goes inside it; anything else is replaced.
  SP.icons = el => $$('[data-icon]', el).forEach(n => { if (!n.classList.contains('ic')) { n.outerHTML = SP.icon(n.dataset.icon); return; } n.innerHTML = SP.icon(n.dataset.icon); delete n.dataset.icon; });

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

  // Badges come only from real data: an offer set by staff, the featured picks, and staff-added products.
  const badgesFor = p => [
    p.offer ? ['sale', p.offer] : null,
    (SP.featured || []).includes(p.id) ? ['featured', 'Featured'] : null,
    SP.shop.data.added.some(x => x.id === p.id) ? ['new', 'New'] : null
  ].filter(Boolean).map(([kind, label]) => '<span class="pc-badge ' + kind + '">' + esc(label) + '</span>').join('');

  // Approved reviews only; a product without any shows no rating.
  function ratingFor(p) {
    const list = SP.shop.reviews(p.id);
    if (!list.length) return '';
    const average = Math.round(list.reduce((s, r) => s + r.rating, 0) / list.length * 10) / 10;
    return '<span class="pc-rating"><span aria-hidden="true">★ ' + average + ' (' + list.length + ')</span><span class="sr-only">Rated ' + average + ' out of 5 from ' + list.length + ' review' + (list.length > 1 ? 's' : '') + '</span></span>';
  }

  // The price, redrawn when another pack is chosen. A higher earlier price (pack.was) shows the saving.
  function cardPrice(k) {
    const price = store.price(k), was = store.mode() !== 'trade' && k.was > price ? k.was : 0;
    return '<span class="price">' + SP.money(price) + '</span>' +
      (was ? '<s class="pc-was"><span class="sr-only">Was </span>' + SP.money(was) + '</s><span class="pc-off">' + Math.round((1 - price / was) * 100) + '% off</span>' : '');
  }
  const cardUnit = k => k.label + (store.mode() === 'trade' ? ' · excl. GST' : ' · MRP') + (store.minQty(k) > 1 ? ' · min ' + store.minQty(k) : '');

  // Said once above each list of cards, since the photos are not of the actual packs.
  SP.repNote = '<p class="rep-note">Representative images</p>';

  // Strength is shown only for a single ingredient with a figure. With several, a bare number would not
  // say which ingredient it belongs to, so the reader is sent to the composition.
  const FIGURE = /\d[\d.,]*\s*(?:%(?:\s*[wv]\/[wv])?|(?:IU|mg|mcg)(?:\s*\/\s*[\d.]*\s*ml)?)/i;
  SP.strength = p => {
    const list = p.ingredients || [];
    if (list.length === 1) return (FIGURE.exec(list[0]) || [null])[0];
    return list.some(i => FIGURE.test(i)) ? 'See composition' : null;
  };
  SP.enquiryUrl = p => 'contact.html?subject=trade&p=' + p.id;
  const spec = (term, value) => '<div><dt>' + term + '</dt><dd' + (value ? ' title="' + esc(value) + '">' + esc(value) : ' class="none">Not provided') + '</dd></div>';

  SP.card = p => {
    const packs = store.packsFor(p), k = packs[0], trade = store.mode() === 'trade';
    const saved = store.state.saved.includes(p.id), out = SP.shop.stock(p.id) < 1;
    // Short labels for the pack buttons: "100 ml bottle" becomes "100 ml" when that still tells the packs apart.
    let names = packs.map(x => (x.label.match(/^\d[\d.]*\s*(ml|g|mg|l)\b/i) || [x.label])[0]);
    if (new Set(names).size < names.length) names = packs.map(x => x.label);
    return '<article class="card lift product"><div class="media">' + SP.photo(p, '(max-width: 479px) 45vw, 280px', false) +
      '<div class="pc-badges">' + badgesFor(p) + '</div>' +
      '<button type="button" class="card-btn save" data-save="' + p.id + '" aria-pressed="' + saved + '" aria-label="Save ' + esc(p.name) + '" title="Save for later">' + SP.icon('save') + '</button>' +
      '<button type="button" class="card-btn look" data-quick="' + p.id + '" aria-haspopup="dialog" aria-label="Quick view of ' + esc(p.name) + '">' + SP.icon('eye') + 'Quick view</button></div>' +
      '<div class="pc-body">' + '<div class="pc-meta"><span class="pc-cat">' + esc(p.segment ? SP.segmentName(p.segment) : p.form) + '</span>' + ratingFor(p) + '</div>' +
      '<h3><a href="' + SP.productUrl(p) + '" title="' + esc(p.name) + '">' + esc(p.name) + '</a></h3>' +
      '<p class="pc-brand">' + (p.brand ? 'Brand: ' + esc(p.brand) : 'Brand not provided') + '</p>' +
      '<dl class="pc-specs">' + spec('Composition', p.ingredients && p.ingredients.join(', ')) + spec('Strength', SP.strength(p)) + spec('Form', p.form) + '</dl>' +
      (packs.length > 1 ? '<div class="pc-packs" role="group" aria-label="Pack size for ' + esc(p.name) + '">' + packs.map((x, i) =>
        '<button type="button" data-cardpack="' + esc(x.id) + '" data-product="' + p.id + '" aria-pressed="' + !i + '" title="' + esc(x.label) + '">' + esc(names[i]) + '</button>').join('') + '</div>' : '') +
      // Products without a trade case pack (JusDee so far) cannot be ordered from a trade account.
      '<div class="foot-row">' + (!k ? '<span class="small muted">' + (trade ? 'No case pack listed' : 'Not available') + '</span>'
        : '<span class="pc-unit">' + esc(cardUnit(k)) + '</span><div class="pc-price" aria-live="polite">' + cardPrice(k) + '</div>' + (out ? '<span class="badge warn">Out of stock</span>'
          : '<button type="button" class="btn" data-add="' + p.id + '" data-pack="' + k.id + '" aria-label="Add ' + esc(p.name) + ', ' + esc(k.label) + ' to cart">' + SP.icon('plus') + 'Add</button>')) +
      '</div><div class="pc-links"><a href="' + SP.productUrl(p) + '">View details<span class="sr-only"> of ' + esc(p.name) + '</span></a><a data-trade href="' + SP.enquiryUrl(p) + '">Trade enquiry<span class="sr-only"> for ' + esc(p.name) + '</span></a></div></div></article>';
  };

  // Choosing a pack on a card changes its price and what "Add to cart" adds.
  function pickPack(button) {
    const card = button.closest('.product'), p = SP.product(button.dataset.product);
    const k = p && store.packsFor(p).find(x => x.id === button.dataset.cardpack);
    if (!k) return;
    $$('[data-cardpack]', card).forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    $('.pc-price', card).innerHTML = cardPrice(k);
    $('.pc-unit', card).textContent = cardUnit(k);
    const add = $('[data-add]', card);
    if (add) { add.dataset.pack = k.id; add.setAttribute('aria-label', 'Add ' + p.name + ', ' + k.label + ' to cart'); }
  }

  // One dialog, filled for whichever product was asked for. Escape closes it and focus goes back to the card.
  const quickPrice = k => '<span class="price">' + SP.money(store.price(k)) + '</span> <span class="small muted">' + (store.mode() === 'trade' ? 'excl. GST' : 'MRP') + (store.minQty(k) > 1 ? ' · min ' + store.minQty(k) : '') + '</span>';
  SP.quickView = id => {
    const p = SP.product(id);
    if (!p) return;
    let box = $('#quick');
    if (!box) {
      document.body.insertAdjacentHTML('beforeend', '<dialog id="quick" aria-labelledby="quick-name"></dialog>');
      box = $('#quick');
      box.addEventListener('change', e => {
        const shown = SP.product(box.dataset.product), k = store.packsFor(shown).find(x => x.id === e.target.value);
        $('.quick-price', box).innerHTML = quickPrice(k);
        const add = $('[data-add]', box);
        if (add) { add.dataset.pack = k.id; add.setAttribute('aria-label', 'Add ' + shown.name + ', ' + k.label + ' to cart'); }
        $('[role=status]', box).textContent = '';
      });
    }
    const packs = store.packsFor(p), k = packs[0], out = SP.shop.stock(p.id) < 1;
    box.dataset.product = p.id;
    box.innerHTML = '<div class="head"><h2 id="quick-name">' + esc(p.name) + '</h2><button type="button" class="icon-btn" data-close aria-label="Close quick view">' + SP.icon('close') + '</button></div>' +
      '<div class="body stack">' + SP.photo(p, '(max-width: 479px) 90vw, 520px') +
      '<p class="small muted">' + esc(p.ingredients ? p.ingredients.join(', ') : p.form) + '</p>' + (p.desc ? '<p>' + esc(p.desc) + '</p>' : '') +
      (k ? '<fieldset class="quick-packs"><legend>Pack size</legend>' + packs.map((x, i) => '<label><input type="radio" name="quick-pack" value="' + x.id + '"' + (i ? '' : ' checked') + '> ' + esc(x.label) + '</label>').join('') + '</fieldset><div class="quick-price">' + quickPrice(k) + '</div>' : '<p class="muted">' + (store.mode() === 'trade' ? 'No case pack listed' : 'Not available') + '</p>') +
      (k && out ? '<span class="badge warn">Out of stock</span>' : '') +
      (k && !out ? '<button type="button" class="btn block" data-add="' + p.id + '" data-pack="' + k.id + '" aria-label="Add ' + esc(p.name) + ', ' + esc(k.label) + ' to cart">' + SP.icon('plus') + 'Add to cart</button>' : '') +
      '<p class="small" role="status"></p><a href="' + SP.productUrl(p) + '">View full details</a></div>';
    box.showModal();
    $$('.photo img', box).forEach(img => { if (img.complete) settle(img); });
  };

  // Product photos. Thumbnails, arrows and swipe appear when a product has more than one (p.img plus p.gallery).
  SP.gallery = (box, p) => {
    const shots = p.img ? [p.img].concat(p.gallery || []) : [], many = shots.length > 1;
    const photo = (img, sizes, note) => SP.photo(Object.assign({}, p, { img }), sizes, note);
    let at = 0;
    box.innerHTML = '<div class="stage"><div class="shot"></div>' + (many ? '<button type="button" class="slide-btn prev" data-go="-1" aria-label="Previous photo">' + SP.icon('arrow') + '</button><button type="button" class="slide-btn next" data-go="1" aria-label="Next photo">' + SP.icon('arrow') + '</button>' : '') + '</div>' +
      (many ? '<div class="thumbs" role="group" aria-label="Photos">' + shots.map((img, i) => '<button type="button" data-shot="' + i + '" aria-label="Photo ' + (i + 1) + ' of ' + shots.length + '"><img src="assets/img/' + img + '-320.webp" alt="" width="64" height="64"></button>').join('') + '</div>' : '') +
      (shots.length ? '<p class="small muted zoom-hint">Point at the photo to zoom, or click it to open it.</p><button type="button" class="btn ghost" data-larger aria-haspopup="dialog">View larger image</button>' : '');
    const shot = box.querySelector('.shot');
    const show = i => {
      at = (i + shots.length) % shots.length || 0;
      shot.innerHTML = photo(shots[at], '(min-width: 900px) 560px, 100vw');
      $$('.photo img', shot).forEach(img => { if (img.complete) settle(img); });
      $$('[data-shot]', box).forEach((b, n) => b.setAttribute('aria-current', String(n === at)));
    };
    const larger = () => { $('#zoom-body').innerHTML = photo(shots[at], '1440px', false); $('#zoom-body').classList.remove('big'); $('#zoom').showModal(); };
    const zoom = e => {
      const img = shot.querySelector('img');
      if (!img || e.pointerType !== 'mouse') return;
      const r = shot.getBoundingClientRect();
      img.style.transformOrigin = (e.clientX - r.left) / r.width * 100 + '% ' + (e.clientY - r.top) / r.height * 100 + '%';
      img.style.transform = 'scale(2.4)';
    };
    if (!shots.length) { shot.innerHTML = SP.photo(p); return; }
    shot.onpointermove = zoom;
    shot.onpointerleave = () => { const img = shot.querySelector('img'); if (img) img.style.transform = ''; };
    let from = null, swiped = false;
    shot.onpointerdown = e => { from = e.pointerType === 'mouse' ? null : e.clientX; swiped = false; };
    shot.onpointerup = e => { if (from !== null && many && Math.abs(e.clientX - from) > 40) { swiped = true; show(at + (e.clientX < from ? 1 : -1)); } from = null; };
    shot.onclick = () => { if (!swiped) larger(); };
    box.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.go) show(at + Number(b.dataset.go));
      else if (b.dataset.shot) show(Number(b.dataset.shot));
      else if (b.hasAttribute('data-larger')) larger();
    };
    // In the larger view a tap zooms in, and the picture can then be scrolled around.
    $('#zoom-body').onclick = e => { if (e.target.tagName === 'IMG') $('#zoom-body').classList.toggle('big'); };
    show(0);
  };

  // Arrow buttons for a sideways row of product cards; they hide when everything already fits.
  SP.carousel = rail => {
    if (!rail || rail.parentNode.classList.contains('carousel')) return;
    const box = document.createElement('div');
    box.className = 'carousel';
    rail.before(box);
    box.innerHTML = '<button type="button" class="slide-btn prev" aria-label="Previous products">' + SP.icon('arrow') + '</button><button type="button" class="slide-btn next" aria-label="Next products">' + SP.icon('arrow') + '</button>';
    box.prepend(rail);
    const prev = box.querySelector('.prev'), next = box.querySelector('.next');
    const update = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      prev.hidden = next.hidden = max < 8;
      prev.disabled = rail.scrollLeft < 8;
      next.disabled = rail.scrollLeft > max - 8;
    };
    const move = by => rail.scrollBy({ left: by * rail.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    rail.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(rail);
    update();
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

  // What goes inside a round avatar: initials from the name, else the email, else a person icon.
  SP.avatar = p => {
    const words = String((p && p.name) || '').trim().split(/\s+/).filter(Boolean);
    if (words.length > 1) words.splice(1, words.length - 2);
    const email = p && p.id.includes('@') ? p.id : '';
    const text = (words.length ? words : email ? [email] : []).map(w => Array.from(w)[0]).join('').toUpperCase();
    return text ? esc(text) : SP.icon('user');
  };

  function drawChrome() {
    const n = store.count(), trade = store.mode() === 'trade';
    $$('.count').forEach(c => { c.textContent = n || ''; });
    $$('[data-cart-open]').forEach(b => b.setAttribute('aria-label', 'Cart, ' + n + ' item' + (n === 1 ? '' : 's')));
    const pending = SP.rules.trade && !!store.state.trade && !trade;
    $$('[data-account]').forEach(a => { a.textContent = trade ? 'Trade account' : pending ? 'Application pending' : 'Trade login'; });
    $$('[data-customer]').forEach(a => { const inn = !!store.state.customer; a.setAttribute('href', inn ? 'account.html' : 'login.html'); a.querySelector('span').textContent = inn ? 'My account' : 'Sign in'; a.setAttribute('aria-label', inn ? 'My account' : 'Sign in'); const ava = a.querySelector('.ava'); if (ava) ava.innerHTML = SP.avatar(store.profile()); });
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

  // The header's segment list: closes on Escape, on a click outside, and when focus leaves it.
  function segmentMenu() {
    const box = $('.seg'), btn = box && $('.seg-btn', box), list = box && $('.seg-menu', box);
    if (!btn) return;
    const show = on => { list.hidden = !on; btn.setAttribute('aria-expanded', String(on)); };
    btn.addEventListener('click', () => show(list.hidden));
    box.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { show(false); btn.focus(); } });
    box.addEventListener('focusout', e => { if (e.relatedTarget && !box.contains(e.relatedTarget)) show(false); });
    document.addEventListener('click', e => { if (!box.contains(e.target)) show(false); });
    window.addEventListener('pageshow', () => show(false));
  }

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
      else if (t.dataset.quick) SP.quickView(t.dataset.quick);
      else if (t.dataset.cardpack) pickPack(t);
      else if (t.dataset.save) {
        const on = store.toggleSaved(t.dataset.save);
        $$('[data-save="' + t.dataset.save + '"]').forEach(b => b.setAttribute('aria-pressed', String(on)));
        SP.toast(on ? 'Saved on this device' : 'Removed from saved', on ? { href: 'orders.html#saved', label: 'View saved' } : null);
      } else if (t.dataset.add) {
        const n = store.add(t.dataset.add, t.dataset.pack, Number(t.dataset.qty) || 1);
        if (n) { SP.toast('Added ' + n + ' × ' + SP.product(t.dataset.add).name, { href: 'cart.html', label: 'View cart' }); SP.added(t); SP.track('add_to_cart', { id: t.dataset.add, qty: n }); }
        else SP.toast('No more stock is available for ' + SP.product(t.dataset.add).name + '.');
        // The toast sits behind an open dialog, so quick view says the result itself.
        const status = t.closest('#quick') && $('#quick [role=status]');
        if (status) status.textContent = n ? 'Added ' + n + ' to your cart.' : 'No more stock is available.';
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

    segmentMenu();
    if (page) page();
    SP.icons();
    if (SP.effects) SP.effects();
  };
  SP.pages = {};
})();
