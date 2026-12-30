// Home, catalogue, brand, shop-by-need and product pages.
(function () {
  const SP = window.SP, { $, $$, esc, store } = SP;

  const SEGMENT_ICONS = { 'general-medicine': 'pill', 'hospital-care': 'hospital', dermatology: 'sparkles', dentistry: 'shield', paediatrics: 'baby', gynaecology: 'heart', orthopaedics: 'bone', wellness: 'leaf' };
  const unique = list => Array.from(new Set(list.filter(Boolean))).sort((a, b) => a.localeCompare(b));
  const FEATURED = SP.featured = ['drez-10-solution', 'jusdee-400-drops', 'jusdee-1000-tablets', 'drez-10-ointment'];
  const NEED_ICONS = { vitamins: 'pill', 'first-aid': 'heart', nutrition: 'leaf', 'baby-child': 'baby' };
  const counted = n => (n ? n + ' product' + (n > 1 ? 's' : '') + ' listed' : 'No products listed yet');
  const tile = (href, icon, name, note) => '<a class="card lift tile" href="' + href + '">' + SP.icon(icon) + '<h3>' + esc(name) + '</h3><span class="small muted">' + note + '</span></a>';

  // The two ways of grouping products that have their own pages.
  const GROUPS = {
    brands: {
      param: 'b', noun: 'Brand', all: 'Brands', page: 'brands.html',
      list: () => SP.brands.concat(unique(SP.products.map(p => p.brand)).filter(b => !SP.brands.includes(b))).map(b => ({ id: b, name: b })),
      has: (p, id) => p.brand === id, icon: () => 'box',
      note: 'Approved brand text from Stedman is awaited.'
    },
    needs: {
      param: 'n', noun: 'Need', all: 'Shop by need', page: 'needs.html',
      list: () => SP.needs, has: (p, id) => (p.needs || []).includes(id), icon: id => NEED_ICONS[id] || 'box',
      note: 'Sample grouping for this prototype, to be confirmed by Stedman. It is not medical advice.'
    }
  };
  const tiles = g => g.list().map(x => {
    const found = SP.products.filter(p => g.has(p, x.id));
    const shot = g === GROUPS.brands && found.find(p => p.img && /^[\w-]+$/.test(p.img));
    const html = tile(g.page + '?' + g.param + '=' + encodeURIComponent(x.id), g.icon(x.id), x.name, counted(found.length));
    return shot ? html.replace(SP.icon(g.icon(x.id)), '<img src="assets/img/' + shot.img + '-320.webp" alt="" width="120" height="120" loading="lazy">') : html;
  }).join('');

  // Compact rows for the home page: a pack photo where the group has one, otherwise an icon.
  const thumb = img => '<img src="assets/img/' + esc(img) + '-320.webp" alt="" width="44" height="44" loading="lazy">';
  const linkRow = (href, art, name, note) => '<a href="' + href + '">' + art + '<span><strong>' + esc(name) + '</strong><small>' + note + '</small></span></a>';
  const linkRows = g => g.list().map(x => {
    const found = SP.products.filter(p => g.has(p, x.id));
    const shot = g === GROUPS.brands && found.find(p => p.img && /^[\w-]+$/.test(p.img));
    return linkRow(g.page + '?' + g.param + '=' + encodeURIComponent(x.id), shot ? thumb(shot.img) : SP.icon(g.icon(x.id)), x.name, counted(found.length));
  }).join('');

  function groupPage(g) {
    const wanted = SP.param(g.param), root = $('#group');
    if (!wanted) { root.innerHTML = '<p class="muted">' + g.note + '</p><div class="tiles">' + tiles(g) + '</div>'; return; }
    const hit = g.list().find(x => x.id.toLowerCase() === wanted.toLowerCase());
    const title = hit ? hit.name : g.noun + ' not found';
    $('#group-title').textContent = title;
    $('#group-crumb').innerHTML = '<a href="' + g.page + '">' + g.all + '</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(title) + '</span>';
    document.title = title + ' · Stedman Pharmaceuticals';
    if (!hit) { root.innerHTML = SP.empty('search', 'Nothing at this address', 'The address may be out of date.', '<a class="btn" href="' + g.page + '">See all</a>'); return; }
    const found = SP.products.filter(p => g.has(p, hit.id));
    root.innerHTML = '<p class="muted">' + g.note + '</p>' + (found.length
      ? '<p class="small muted">' + counted(found.length) + '</p>' + SP.repNote + '<div class="grid products">' + found.map(SP.card).join('') + '</div>'
      : SP.empty('box', 'No products listed here yet', 'Browse the other products instead.', '<a class="btn" href="products.html">Browse products</a>'));
  }
  SP.pages.brands = () => groupPage(GROUPS.brands);
  SP.pages.needs = () => groupPage(GROUPS.needs);

  SP.pages.home = () => {
    $('#home-segments').innerHTML = SP.segments.map(s => {
      const n = SP.products.filter(p => p.segment === s.id).length;
      return linkRow('products.html?segment=' + s.id, SP.icon(SEGMENT_ICONS[s.id]), s.name, n ? n + ' product' + (n > 1 ? 's' : '') + ' listed' : 'Enquire about this range');
    }).join('');
    $('#home-brands').innerHTML = linkRows(GROUPS.brands);
    $('#home-needs').innerHTML = linkRows(GROUPS.needs);
    // A hidden product loses its photo, and a range with none left loses its tile.
    $$('.bento .feature').forEach(box => {
      $$('img[data-p]', box).forEach(img => { if (!SP.product(img.dataset.p)) img.remove(); });
      if (!$('img[data-p]', box)) box.remove();
    });
    // Staff can hide any product, so the list is topped up from the others.
    const picks = FEATURED.map(SP.product).filter(Boolean);
    const featured = picks.concat(SP.products.filter(p => !picks.includes(p))).slice(0, 8);
    $('#featured').innerHTML = featured.length ? featured.map(SP.card).join('') : '<div style="grid-column:1/-1">' + SP.empty('box', 'No products listed yet', 'Products will appear here.') + '</div>';
    SP.carousel($('#featured'));
    $('#enquiry').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target;
      if (!SP.check(f, ['contact', 'message'])) return;
      const v = SP.values(f);
      location.href = 'mailto:' + SP.company.email + '?subject=' + encodeURIComponent(v.subject) + '&body=' + encodeURIComponent(v.message + '\n\n' + v.contact);
      SP.toast('If no email app opened, write to ' + SP.company.email);
    });
  };

  const PER_PAGE = 9;
  // The first prototype's segment names, desktop and mobile, so shared links keep working.
  const SEGMENT_ALIASES = { 'general medicine': 'general-medicine', 'general med': 'general-medicine', 'hospital products': 'hospital-care', hospital: 'hospital-care', 'hospital care': 'hospital-care', 'wellness division': 'wellness' };
  const AVAILABILITY = { in: 'In stock', out: 'Out of stock' };
  // One filter entry per ingredient, whatever the strength: "Cholecalciferol 400 IU/ml" is "Cholecalciferol".
  const baseName = i => i.replace(/\s+(?:(?:IP|BP|USP)\s+)?\d[\d.,]*\s*(?:IU|mg|%)(?:[\s/].*)?$/, '');
  const ingredientsOf = p => unique((p.ingredients || []).map(baseName));

  SP.pages.products = () => {
    const params = new URLSearchParams(location.search);
    const wanted = params.getAll('segment').map(v => v.toLowerCase()).filter(v => v !== 'all').map(v => SEGMENT_ALIASES[v] || v);
    const filters = {
      segment: new Set(wanted.filter(v => SP.segments.some(s => s.id === v))),
      form: new Set(params.getAll('form')), ingredient: new Set(params.getAll('ingredient').map(baseName)),
      brand: new Set(params.getAll('brand')), availability: new Set(params.getAll('availability').filter(v => Object.keys(AVAILABILITY).includes(v)))
    };
    let query = params.get('q') || '', sort = params.get('sort') || 'featured', page = 1;

    // Each group folds away. Segment, dosage form and any group already in use start open.
    const matches = (p, key, value) => key === 'ingredient' ? ingredientsOf(p).includes(value)
      : key === 'availability' ? (SP.shop.stock(p.id) > 0 ? 'in' : 'out') === value : p[key] === value;
    const group = (key, legend, options) => '<details' + (key === 'segment' || key === 'form' || filters[key].size ? ' open' : '') + '><summary>' + legend + '</summary><fieldset><legend class="sr-only">' + legend + '</legend>' + options.map(([value, label]) =>
      '<label class="check"><input type="checkbox" name="' + key + '" value="' + esc(value) + '"' + (filters[key].has(value) ? ' checked' : '') + '><span>' + esc(label) + '</span><small>' + SP.products.filter(p => matches(p, key, value)).length + '</small></label>').join('') + '</fieldset></details>';
    const form = $('#filters');
    form.innerHTML = group('segment', 'Segment', SP.segments.map(s => [s.id, s.name])) +
      group('form', 'Dosage form', unique(SP.products.map(p => p.form)).map(v => [v, v])) +
      group('ingredient', 'Active ingredient', unique(SP.products.flatMap(ingredientsOf)).map(v => [v, v])) +
      group('brand', 'Brand', GROUPS.brands.list().map(b => [b.id, b.name])) +
      group('availability', 'Availability (sample stock)', Object.entries(AVAILABILITY));

    const price = p => { const k = store.packsFor(p)[0]; return k ? store.price(k) : Infinity; };
    const sorters = { featured: (a, b) => !!b.img - !!a.img, // real photos first
      name: (a, b) => a.name.localeCompare(b.name), 'price-up': (a, b) => price(a) - price(b), 'price-down': (a, b) => price(b) - price(a) };

    function draw() {
      let hits = SP.search(query).filter(p =>
        (!filters.segment.size || filters.segment.has(p.segment)) &&
        (!filters.form.size || filters.form.has(p.form)) &&
        (!filters.brand.size || filters.brand.has(p.brand)) &&
        (!filters.availability.size || filters.availability.has(SP.shop.stock(p.id) > 0 ? 'in' : 'out')) &&
        (!filters.ingredient.size || ingredientsOf(p).some(i => filters.ingredient.has(i))));
      if (sorters[sort]) hits = hits.slice().sort(sorters[sort]);
      const pages = Math.max(1, Math.ceil(hits.length / PER_PAGE));
      page = Math.min(page, pages);
      const emptySegment = filters.segment.size === 1 && !SP.products.some(p => filters.segment.has(p.segment));

      $('#result-count').textContent = hits.length + ' product' + (hits.length === 1 ? '' : 's') + (pages > 1 ? ', page ' + page + ' of ' + pages : '');
      $('#results').innerHTML = hits.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(SP.card).join('');
      if (!hits.length) {
        $('#results').innerHTML = '<div style="grid-column:1/-1">' + (emptySegment
          ? SP.empty('box', 'No ' + SP.segmentName(Array.from(filters.segment)[0]) + ' products listed here', 'This site lists none yet. You can ask the company about this range.', '<a class="btn" href="index.html#contact">Send an enquiry</a>')
          : SP.empty('search', 'No products match', 'Try another spelling, or remove a filter.', '<button type="button" class="btn" data-clear>Clear search and filters</button>')) + '</div>';
      }
      const active = Object.entries(filters).flatMap(([key, set]) => Array.from(set).map(v => [key, v, key === 'segment' ? SP.segmentName(v) : key === 'availability' ? AVAILABILITY[v] : v]));
      $('#chips').innerHTML = active.map(([key, v, label]) => '<button type="button" class="chip" data-chip="' + key + '" data-value="' + esc(v) + '" aria-label="Remove filter ' + esc(label) + '">' + esc(label) + SP.icon('close') + '</button>').join('') +
        (active.length || query ? '<button type="button" class="btn ghost" data-clear>Clear all</button>' : '');
      $('#pager').innerHTML = pages > 1 ? Array.from({ length: pages }, (_, i) => '<button type="button" class="btn ' + (i + 1 === page ? '' : 'secondary') + '" data-page-no="' + (i + 1) + '"' + (i + 1 === page ? ' aria-current="page"' : '') + '>' + (i + 1) + '</button>').join('') : '';
      $('#show-results').textContent = 'Show ' + hits.length + ' result' + (hits.length === 1 ? '' : 's');

      const next = new URLSearchParams();
      if (query) next.set('q', query);
      if (sort !== 'featured') next.set('sort', sort);
      filters.segment.forEach(v => next.append('segment', v));
      filters.form.forEach(v => next.append('form', v));
      filters.ingredient.forEach(v => next.append('ingredient', v));
      filters.brand.forEach(v => next.append('brand', v));
      filters.availability.forEach(v => next.append('availability', v));
      history.replaceState(null, '', location.pathname + (next.toString() ? '?' + next : ''));
    }

    const q = $('#q');
    q.value = query;
    $('#sort').value = sort;
    SP.autocomplete(q, $('#q-list'), () => {});
    q.addEventListener('input', () => { query = q.value.trim(); page = 1; draw(); });
    $('#sort').addEventListener('change', e => { sort = e.target.value; draw(); });
    form.addEventListener('change', e => {
      const box = e.target;
      filters[box.name][box.checked ? 'add' : 'delete'](box.value);
      page = 1; draw();
    });

    // The one filter form moves into the drawer on small screens and back again.
    const drawer = $('#filter-drawer'), side = $('.side');
    $('#open-filters').addEventListener('click', () => { $('#filter-slot').appendChild(form); drawer.showModal(); });
    drawer.addEventListener('close', () => side.appendChild(form));
    matchMedia('(min-width: 900px)').addEventListener('change', m => { if (m.matches && drawer.open) drawer.close(); });

    $('main').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-clear')) { Object.values(filters).forEach(s => s.clear()); query = q.value = ''; form.reset(); $$('input', form).forEach(i => { i.checked = false; }); page = 1; draw(); q.focus(); }
      else if (b.dataset.chip) {
        filters[b.dataset.chip].delete(b.dataset.value);
        $$('input[name="' + b.dataset.chip + '"]', form).forEach(i => { if (i.value === b.dataset.value) i.checked = false; });
        page = 1; draw(); q.focus();
      } else if (b.dataset.pageNo) { page = Number(b.dataset.pageNo); draw(); $('#result-count').scrollIntoView({ block: 'center' }); }
    });
    draw();
  };

  SP.addIcons({ share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/>' });
  Object.assign(SP.rulesFor, {
    reviewName: [/\S/, 'Enter a name to show with your review.'],
    reviewRating: [/^[1-5]$/, 'Choose a rating.'],
    reviewText: [/\S/, 'Write your review.']
  });

  // Only approved reviews are shown; an average appears only when there is at least one.
  function reviewSection(p) {
    const list = SP.shop.reviews(p.id);
    const average = list.length ? Math.round(list.reduce((s, r) => s + r.rating, 0) / list.length * 10) / 10 : 0;
    return '<section class="band" aria-labelledby="reviews"><h2 id="reviews">Customer reviews</h2><div class="split" style="align-items:start"><div class="stack">' +
      (list.length ? '<p><strong>' + average + ' out of 5</strong> from ' + list.length + ' review' + (list.length > 1 ? 's' : '') + '</p><ul class="stack">' + list.map(r =>
        '<li class="card"><strong>' + esc(r.rating) + ' out of 5</strong> <span class="small muted">' + esc(r.name) + ' · ' + esc(r.date) + '</span><p class="lines">' + esc(r.text) + '</p></li>').join('') + '</ul>'
        : SP.empty('mail', 'No reviews yet', 'Approved customer reviews appear here.')) +
      '</div><details class="review-box"><summary class="btn secondary">Write a review</summary><form class="card stack" id="review-form" novalidate><h3>Write a review</h3><p class="small muted">Reviews are checked before they appear. Prototype: yours is saved in this browser only.</p>' +
      '<label>Your name<input name="reviewName" maxlength="60" autocomplete="name"></label>' +
      '<label>Rating<select name="reviewRating"><option value="">Choose a rating</option>' + [5, 4, 3, 2, 1].map(n => '<option value="' + n + '">' + n + ' out of 5</option>').join('') + '</select></label>' +
      '<label>Review<textarea name="reviewText" maxlength="1000"></textarea></label>' +
      '<button class="btn" type="submit">Send review</button><p class="small" id="review-done" role="status" style="margin:0"></p></form></details></div></section>';
  }

  // The system share sheet where there is one, otherwise copy the address.
  function share(p) {
    const url = location.href;
    const show = () => SP.toast('Copy this address: ' + url);
    const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(url).then(() => SP.toast('Link copied'), show) : show());
    if (navigator.share) navigator.share({ title: p.name, url }).catch(e => { if (e.name !== 'AbortError') copy(); });
    else copy();
  }

  // schema.org Product data with retail prices only.
  function structuredData(p) {
    const offers = (p.packs || []).filter(k => k.mrp != null).map(k => ({ '@type': 'Offer', name: k.label, price: k.mrp, priceCurrency: 'INR',
      availability: 'https://schema.org/' + (SP.shop.stock(p.id) > 0 ? 'InStock' : 'OutOfStock') }));
    const tag = document.createElement('script');
    tag.type = 'application/ld+json';
    tag.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku || undefined, description: p.desc || undefined,
      brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined, image: p.img ? new URL('assets/img/' + p.img + '-720.webp', location.href).href : undefined,
      offers: offers.length ? offers : undefined });
    document.head.appendChild(tag);
  }

  SP.pages.product = () => {
    // ?p= holds an id; the first prototype used the product name.
    const wanted = SP.param('p') || (SP.product('drez-10-solution') || SP.products[0] || {}).id || '';
    const p = SP.product(wanted) || SP.products.find(x => x.name.toLowerCase() === wanted.toLowerCase());
    const root = $('#product');
    if (!p) { root.innerHTML = '<div style="padding:48px 0"><h1 class="sr-only">Product not found</h1>' + SP.empty('box', 'Product not found', 'The address may be out of date.', '<a class="btn" href="products.html">Browse products</a>') + '</div>'; return; }
    document.title = p.seoTitle || p.name + ' · Stedman Pharmaceuticals';
    const description = p.seoDesc || p.desc;
    if (description) $('meta[name="description"]').content = description;
    structuredData(p);
    const trade = store.mode() === 'trade';
    const packs = store.packsFor(p);
    if (!packs.length) { root.innerHTML = '<div style="padding:48px 0"><h1 class="sr-only">' + esc(p.name) + '</h1>' + SP.empty('box', p.name + (trade ? ' has no case pack listed' : ' has no price listed'), trade ? 'It is sold in retail packs only for now.' : 'It cannot be ordered online for now.', '<a class="btn" href="products.html">Browse products</a>') + '</div>'; return; }
    let chosen = packs[0], qty = store.minQty(chosen);
    const fact = (term, value) => '<dt>' + term + '</dt><dd>' + (value ? esc(value) : '<span class="muted">Not provided yet</span>') + '</dd>';
    const related = (p.companions || []).map(SP.product).filter(Boolean).concat(SP.products.filter(x => x.id !== p.id && x.segment && x.segment === p.segment && !(p.companions || []).includes(x.id))).slice(0, 4);
    const doc = name => '<li class="row between"><span>' + name + '</span><a class="btn ghost" href="mailto:' + SP.company.email + '?subject=' + encodeURIComponent(name + ' request: ' + p.name) + '">Request document</a></li>';

    root.innerHTML =
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="products.html">Products</a>' +
      (p.segment ? '<span aria-hidden="true">/</span><a href="products.html?segment=' + encodeURIComponent(p.segment) + '">' + esc(SP.segmentName(p.segment)) + '</a>' : '') +
      '<span aria-hidden="true">/</span><span aria-current="page">' + esc(p.name) + '</span></nav>' +
      '<div class="pdp"><div><div class="gallery" id="gallery"></div></div>' +
      '<div class="stack"><div class="row">' + (p.form ? '<span class="badge">' + esc(p.form) + '</span>' : '') + '<span class="badge" id="stock" role="status"></span>' + (p.offer ? '<span class="badge ok">' + esc(p.offer) + '</span>' : '') + '</div>' +
      '<h1>' + esc(p.name) + '</h1>' + (p.desc ? '<p class="muted">' + esc(p.desc) + '</p>' : '') +
      '<dl class="spec-table">' + fact('Brand', p.brand) + fact('Composition', p.ingredients && p.ingredients.join(', ')) + fact('Strength', SP.strength(p)) + fact('Dosage form', p.form) + fact('Pack size', packs.map(k => k.label).join(' · ')) + '</dl>' +
      '<a class="btn secondary" data-trade href="' + SP.enquiryUrl(p) + '">Trade enquiry</a>' +
      '<section class="card stack" aria-label="Price and order"><fieldset class="stack"><legend>Pack size</legend>' + packs.map((k, i) =>
        '<label class="option"><input type="radio" name="pack" value="' + k.id + '"' + (i ? '' : ' checked') + '><span style="flex:1">' + esc(k.label) + (store.minQty(k) > 1 ? '<br><span class="small muted">Minimum ' + k.moq + '</span>' : '') + '</span><strong>' + SP.money(store.price(k)) + '</strong></label>').join('') + '</fieldset>' +
      '<p class="small muted">' + (trade ? 'Trade price to retailer (PTR), excluding GST.' : 'MRP, including taxes. <a data-trade href="trade.html">Pharmacy or clinic? Sign in for trade prices.</a>') + '</p>' +
      '<div class="row"><div class="stepper" role="group" aria-label="Quantity"><button type="button" id="less" aria-label="Decrease quantity">' + SP.icon('minus') + '</button><input id="qty" inputmode="numeric" aria-label="Quantity" value="' + qty + '"><button type="button" id="more" aria-label="Increase quantity">' + SP.icon('plus') + '</button></div>' +
      '<button type="button" class="btn" id="buy" style="flex:1"></button></div>' +
      '<p class="small muted" id="stock-note" style="margin:0"></p><div class="row"><button type="button" class="btn secondary" id="save" aria-pressed="false"></button><button type="button" class="btn secondary" id="share">' + SP.icon('share') + 'Share</button></div></section>' +
      '<form class="card stack" id="pin-form" novalidate><h2 style="font-size:1.05rem">Delivery</h2><label>PIN code<input name="pin" inputmode="numeric" autocomplete="postal-code" maxlength="6"></label><button class="btn secondary" type="submit">Check</button><p class="small" id="pin-result" role="status" style="margin:0"></p></form>' +
      '</div></div>' +
      '<section class="band" aria-labelledby="clinical"><h2 id="clinical">Product information</h2><div class="split" style="align-items:start">' +
      '<div class="card"><h3>Composition and use</h3><dl class="facts-list">' + fact('Composition', p.composition || (p.ingredients && p.ingredients.join(', '))) + fact('Dosage form', p.form) + fact('Directions', p.usage) + fact('Storage', p.storage) + fact('Prescription', null) + '</dl><p class="small muted" style="margin-top:12px">Read the pack label and follow your doctor’s or pharmacist’s advice.</p></div>' +
      '<div class="card"><h3>Manufacturer and documents</h3><dl class="facts-list">' + fact('Manufacturer', SP.company.name) + (p.brand ? '<dt>Brand</dt><dd><a href="brands.html?b=' + encodeURIComponent(p.brand) + '">' + esc(p.brand) + '</a></dd>' : '') + fact('SKU', p.sku) + '</dl><ul class="stack" style="margin-top:12px">' + doc('Package insert') + doc('Certificate of analysis') + doc('Safety data sheet') + '</ul></div>' +
      '<div class="card"><h3>Warnings</h3><p class="lines">' + (p.warnings ? esc(p.warnings) : '<span class="muted">Approved warnings text from Stedman is awaited.</span>') + '</p></div>' +
      '</div><p class="small muted" style="margin-top:12px">Approved questions and answers about this product are awaited from Stedman.</p></section>' +
      reviewSection(p) +
      (trade ? '<section class="band" aria-labelledby="tiers"><h2 id="tiers">Trade price list for this product</h2><div class="table-wrap"><table><thead><tr><th>Pack</th><th class="num">Minimum</th><th class="num">MRP</th><th class="num">PTR, excl. GST</th></tr></thead><tbody>' +
        packs.map(k => '<tr><td>' + esc(k.label) + '</td><td class="num">' + k.moq + '</td><td class="num">' + (k.mrp == null ? '—' : SP.money(k.mrp)) + '</td><td class="num">' + SP.money(k.ptr) + '</td></tr>').join('') + '</tbody></table></div></section>' : '') +
      (related.length ? '<section class="band"><h2>Related products</h2>' + SP.repNote + '<div class="rail" id="related" role="region" aria-label="Related products" tabindex="0">' + related.map(SP.card).join('') + '</div></section>' : '') +
      '<div class="buy-bar no-print"><div><strong id="bar-price"></strong><div class="small muted" id="bar-pack"></div></div><button type="button" class="btn" id="bar-buy">Add to cart</button></div>';

    const input = $('#qty');
    function draw() {
      const min = store.minQty(chosen);
      // Stock is shared by every pack of a product, so what is already in the cart counts.
      const stock = SP.shop.stock(p.id);
      const room = stock - store.lines().filter(l => l.productId === p.id).reduce((s, l) => s + l.qty, 0);
      const need = store.lines().some(l => l.productId === p.id && l.packId === chosen.id) ? 1 : min;
      const blocked = stock < 1 ? 'Out of stock' : room < 1 ? 'All available stock is in your cart' : room < need ? 'Not enough stock for the minimum of ' + need : '';
      const max = Math.max(min, Math.min(999, room));
      qty = Math.min(max, Math.max(min, Math.floor(qty) || min));
      input.value = qty;
      input.disabled = !!blocked;
      $('#less').disabled = !!blocked || qty <= min;
      $('#more').disabled = !!blocked || qty >= max;
      $('#buy').disabled = $('#bar-buy').disabled = !!blocked;
      $('#stock').textContent = stock < 1 ? 'Out of stock' : 'In stock';
      $('#stock').className = 'badge ' + (stock < 1 ? 'warn' : 'ok');
      $('#stock-note').textContent = blocked && stock > 0 ? blocked + '.' : 'Stock is a sample figure in this prototype.';
      $('#buy').textContent = blocked ? (stock < 1 ? 'Out of stock' : 'Cannot add more') : 'Add to cart · ' + SP.money(store.price(chosen) * qty);
      $('#bar-buy').textContent = blocked ? 'Unavailable' : 'Add to cart';
      $('#bar-price').textContent = SP.money(store.price(chosen) * qty);
      $('#bar-pack').textContent = qty + ' × ' + chosen.label;
      const saved = store.state.saved.includes(p.id);
      $('#save').setAttribute('aria-pressed', String(saved));
      $('#save').innerHTML = SP.icon('bookmark') + (saved ? 'Saved' : 'Save for later');
    }
    root.addEventListener('change', e => {
      if (e.target.name === 'pack') { chosen = packs.find(k => k.id === e.target.value); qty = store.minQty(chosen); }
      else if (e.target === input) qty = Number(input.value);
      else return;
      draw();
    });
    const buy = () => { const n = store.add(p.id, chosen.id, qty); if (n) SP.toast('Added ' + n + ' × ' + p.name, { href: 'cart.html', label: 'View cart' }); else SP.toast('No more stock is available for ' + p.name + '.'); };
    $('#buy').addEventListener('click', buy);
    $('#bar-buy').addEventListener('click', buy);
    new IntersectionObserver(([e]) => $('.buy-bar').classList.toggle('off', e.isIntersecting), { rootMargin: '0px 0px -61px 0px' }).observe($('#buy'));
    $('#less').addEventListener('click', () => { qty--; draw(); });
    $('#more').addEventListener('click', () => { qty++; draw(); });
    $('#save').addEventListener('click', () => { const on = store.toggleSaved(p.id); draw(); SP.toast(on ? 'Saved on this device' : 'Removed from saved', on ? { href: 'orders.html#saved', label: 'View saved' } : null); });
    $('#pin-form').addEventListener('submit', e => {
      e.preventDefault();
      $('#pin-result').textContent = '';
      if (!SP.check(e.target, ['pin'])) return;
      const pin = e.target.pin.value.trim();
      $('#pin-result').textContent = store.delivers(pin)
        ? 'PIN ' + pin + ' noted. Delivery time and charge are confirmed with your order; live courier lookup is not connected.'
        : 'PIN ' + pin + ' is outside the sample delivery areas set for this prototype.';
    });
    $('#share').addEventListener('click', () => share(p));
    $('#review-form').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target;
      if (!SP.check(f, ['reviewName', 'reviewRating', 'reviewText'])) return;
      const v = SP.values(f);
      if (!SP.shop.addReview({ productId: p.id, name: v.reviewName.trim(), rating: v.reviewRating, text: v.reviewText.trim() })) return;
      f.reset();
      $('#review-done').textContent = 'Thank you. Your review waits for approval before it appears here.';
    });
    store.subscribe(draw);
    SP.gallery($('#gallery'), p);
    SP.carousel($('#related'));
    draw();
  };
})();
