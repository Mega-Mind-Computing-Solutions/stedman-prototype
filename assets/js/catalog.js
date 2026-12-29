// Home, catalogue and product pages.
(function () {
  const SP = window.SP, { $, $$, esc, store } = SP;

  const SEGMENT_ICONS = { 'general-medicine': 'pill', 'hospital-care': 'hospital', dermatology: 'sparkles', dentistry: 'shield', paediatrics: 'baby', gynaecology: 'heart', orthopaedics: 'bone', wellness: 'leaf' };
  SP.pages.home = () => {
    $('#home-segments').innerHTML = SP.segments.map(s => {
      const n = SP.products.filter(p => p.segment === s.id).length;
      return '<a class="card lift tile" href="products.html?segment=' + s.id + '">' + SP.icon(SEGMENT_ICONS[s.id]) + '<h3>' + esc(s.name) + '</h3><span class="small muted">' + (n ? n + ' product' + (n > 1 ? 's' : '') + ' listed' : 'Enquire about this range') + '</span></a>';
    }).join('');
    const featured = () => { $('#featured').innerHTML = ['drez-10-solution', 'jusdee-400-drops', 'jusdee-1000-tablets', 'drez-10-ointment'].map(id => SP.card(SP.product(id))).join(''); };
    featured();
    $('#lines').innerHTML = SP.published.lines.map(l => '<li class="row"><span data-icon="check"></span>' + esc(l) + '</li>').join('');
    $('#markets').innerHTML = SP.published.markets.map(m => '<li class="badge plain">' + esc(m) + '</li>').join('');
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
  const unique = list => Array.from(new Set(list)).sort((a, b) => a.localeCompare(b));

  SP.pages.products = () => {
    const params = new URLSearchParams(location.search);
    const wanted = params.getAll('segment').map(v => v.toLowerCase()).filter(v => v !== 'all').map(v => SEGMENT_ALIASES[v] || v);
    const filters = {
      segment: new Set(wanted.filter(v => SP.segments.some(s => s.id === v))),
      form: new Set(params.getAll('form')), ingredient: new Set(params.getAll('ingredient'))
    };
    let query = params.get('q') || '', sort = params.get('sort') || 'featured', page = 1;

    const group = (key, legend, options) => '<fieldset><legend>' + legend + '</legend>' + options.map(([value, label]) =>
      '<label class="check"><input type="checkbox" name="' + key + '" value="' + esc(value) + '"' + (filters[key].has(value) ? ' checked' : '') + '>' + esc(label) + '</label>').join('') + '</fieldset>';
    const form = $('#filters');
    form.innerHTML = group('segment', 'Segment', SP.segments.map(s => [s.id, s.name])) +
      group('form', 'Dosage form', unique(SP.products.map(p => p.form)).map(v => [v, v])) +
      group('ingredient', 'Active ingredient', unique(SP.products.flatMap(p => p.ingredients || [])).map(v => [v, v]));

    const price = p => { const k = store.packsFor(p)[0]; return k ? store.price(k) : Infinity; };
    const sorters = { featured: (a, b) => !!b.img - !!a.img, // real photos first
      name: (a, b) => a.name.localeCompare(b.name), 'price-up': (a, b) => price(a) - price(b), 'price-down': (a, b) => price(b) - price(a) };

    function draw() {
      let hits = SP.search(query).filter(p =>
        (!filters.segment.size || filters.segment.has(p.segment)) &&
        (!filters.form.size || filters.form.has(p.form)) &&
        (!filters.ingredient.size || (p.ingredients || []).some(i => filters.ingredient.has(i))));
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
      const active = Object.entries(filters).flatMap(([key, set]) => Array.from(set).map(v => [key, v, key === 'segment' ? SP.segmentName(v) : v]));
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

  SP.pages.product = () => {
    // ?p= holds an id; the first prototype used the product name.
    const wanted = SP.param('p') || 'drez-10-solution';
    const p = SP.product(wanted) || SP.products.find(x => x.name.toLowerCase() === wanted.toLowerCase());
    const root = $('#product');
    if (!p) { root.innerHTML = '<div style="padding:48px 0"><h1 class="sr-only">Product not found</h1>' + SP.empty('box', 'Product not found', 'The address may be out of date.', '<a class="btn" href="products.html">Browse products</a>') + '</div>'; return; }
    document.title = p.name + ' · Stedman Pharmaceuticals';
    const trade = store.mode() === 'trade';
    const packs = store.packsFor(p);
    if (!packs.length) { root.innerHTML = '<div style="padding:48px 0"><h1 class="sr-only">' + esc(p.name) + '</h1>' + SP.empty('box', p.name + ' has no case pack listed', 'It is sold in retail packs only for now.', '<a class="btn" href="products.html">Browse products</a>') + '</div>'; return; }
    let chosen = packs[0], qty = store.minQty(chosen);
    const fact = (term, value) => '<dt>' + term + '</dt><dd>' + (value ? esc(value) : '<span class="muted">Not provided yet</span>') + '</dd>';
    const related = (p.companions || []).map(SP.product).concat(SP.products.filter(x => x.id !== p.id && x.segment && x.segment === p.segment && !(p.companions || []).includes(x.id))).slice(0, 4);
    const doc = name => '<li class="row between"><span>' + name + '</span><a class="btn ghost" href="mailto:' + SP.company.email + '?subject=' + encodeURIComponent(name + ' request: ' + p.name) + '">Request document</a></li>';

    root.innerHTML =
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="products.html">Products</a>' +
      (p.segment ? '<span aria-hidden="true">/</span><a href="products.html?segment=' + p.segment + '">' + esc(SP.segmentName(p.segment)) + '</a>' : '') +
      '<span aria-hidden="true">/</span><span aria-current="page">' + esc(p.name) + '</span></nav>' +
      '<div class="pdp"><div>' + SP.photo(p, '(min-width: 900px) 560px, 100vw') + (p.img ? '<button type="button" class="btn ghost" id="zoom-open">View larger image</button>' : '') + '</div>' +
      '<div class="stack"><div class="row"><span class="badge">' + esc(p.form) + '</span><span class="badge warn">Availability confirmed with order</span></div>' +
      '<h1>' + esc(p.name) + '</h1>' + (p.desc ? '<p class="muted">' + esc(p.desc) + '</p>' : '') +
      (p.ingredients ? '<p><strong>Active ingredients:</strong> ' + esc(p.ingredients.join(', ')) + '</p>' : '') +
      '<section class="card stack" aria-label="Price and order"><fieldset class="stack"><legend>Pack size</legend>' + packs.map((k, i) =>
        '<label class="option"><input type="radio" name="pack" value="' + k.id + '"' + (i ? '' : ' checked') + '><span style="flex:1">' + esc(k.label) + (store.minQty(k) > 1 ? '<br><span class="small muted">Minimum ' + k.moq + '</span>' : '') + '</span><strong>' + SP.money(store.price(k)) + '</strong></label>').join('') + '</fieldset>' +
      '<p class="small muted">' + (trade ? 'Trade price to retailer (PTR), excluding GST.' : 'MRP, including taxes. <a data-trade href="trade.html">Pharmacy or clinic? Sign in for trade prices.</a>') + '</p>' +
      '<div class="row"><div class="stepper" role="group" aria-label="Quantity"><button type="button" id="less" aria-label="Decrease quantity">' + SP.icon('minus') + '</button><input id="qty" inputmode="numeric" aria-label="Quantity" value="' + qty + '"><button type="button" id="more" aria-label="Increase quantity">' + SP.icon('plus') + '</button></div>' +
      '<button type="button" class="btn" id="buy" style="flex:1"></button></div>' +
      '<button type="button" class="btn secondary" id="save" aria-pressed="false"></button></section>' +
      '<form class="card stack" id="pin-form" novalidate><h2 style="font-size:1.05rem">Delivery</h2><label>PIN code<input name="pin" inputmode="numeric" autocomplete="postal-code" maxlength="6"></label><button class="btn secondary" type="submit">Check</button><p class="small" id="pin-result" role="status" style="margin:0"></p></form>' +
      '</div></div>' +
      '<section class="band" aria-labelledby="clinical"><h2 id="clinical">Product information</h2><div class="split" style="align-items:start">' +
      '<div class="card"><h3>Composition and use</h3><dl class="facts-list">' + fact('Composition', p.composition || (p.ingredients && p.ingredients.join(', '))) + fact('Dosage form', p.form) + fact('Directions', p.usage) + fact('Storage', p.storage) + fact('Prescription', null) + '</dl><p class="small muted" style="margin-top:12px">Read the pack label and follow your doctor’s or pharmacist’s advice.</p></div>' +
      '<div class="card"><h3>Manufacturer and documents</h3><dl class="facts-list">' + fact('Manufacturer', SP.company.name) + fact('SKU', p.sku) + '</dl><ul class="stack" style="margin-top:12px">' + doc('Package insert') + doc('Certificate of analysis') + doc('Safety data sheet') + '</ul></div></div></section>' +
      (trade ? '<section class="band" aria-labelledby="tiers"><h2 id="tiers">Trade price list for this product</h2><div class="table-wrap"><table><thead><tr><th>Pack</th><th class="num">Minimum</th><th class="num">MRP</th><th class="num">PTR, excl. GST</th></tr></thead><tbody>' +
        packs.map(k => '<tr><td>' + esc(k.label) + '</td><td class="num">' + k.moq + '</td><td class="num">' + (k.mrp == null ? '—' : SP.money(k.mrp)) + '</td><td class="num">' + SP.money(k.ptr) + '</td></tr>').join('') + '</tbody></table></div></section>' : '') +
      (related.length ? '<section class="band"><h2>Related products</h2><div class="grid products">' + related.map(SP.card).join('') + '</div></section>' : '') +
      '<div class="buy-bar no-print"><div><strong id="bar-price"></strong><div class="small muted" id="bar-pack"></div></div><button type="button" class="btn" id="bar-buy">Add to cart</button></div>';

    const input = $('#qty');
    function draw() {
      const min = store.minQty(chosen);
      qty = Math.min(999, Math.max(min, Math.floor(qty) || min));
      input.value = qty;
      $('#less').disabled = qty <= min;
      $('#buy').textContent = 'Add to cart · ' + SP.money(store.price(chosen) * qty);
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
    const buy = () => { const n = store.add(p.id, chosen.id, qty); if (n) SP.toast('Added ' + n + ' × ' + p.name, { href: 'cart.html', label: 'View cart' }); };
    $('#buy').addEventListener('click', buy);
    $('#bar-buy').addEventListener('click', buy);
    $('#less').addEventListener('click', () => { qty--; draw(); });
    $('#more').addEventListener('click', () => { qty++; draw(); });
    $('#save').addEventListener('click', () => { const on = store.toggleSaved(p.id); draw(); SP.toast(on ? 'Saved on this device' : 'Removed from saved', on ? { href: 'orders.html#saved', label: 'View saved' } : null); });
    $('#pin-form').addEventListener('submit', e => {
      e.preventDefault();
      $('#pin-result').textContent = '';
      if (SP.check(e.target, ['pin'])) $('#pin-result').textContent = 'PIN ' + e.target.pin.value + ' noted. Delivery time and charge are confirmed with your order; live courier lookup is not connected.';
    });
    if (p.img) $('#zoom-open').addEventListener('click', () => { $('#zoom-body').innerHTML = SP.photo(p, '560px', false); $('#zoom').showModal(); });
    draw();
  };
})();
