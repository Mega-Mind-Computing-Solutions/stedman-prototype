// Staff screens. A prototype: roles are chosen, not verified, and everything stays in this browser.
(function () {
  const SP = window.SP;
  const { $, $$, esc, money, store, shop } = SP;
  const SESSION = 'stedman.staff';
  const ROLES = {
    admin: { name: 'Administrator', note: 'Every screen', screens: null },
    catalogue: { name: 'Catalogue manager', note: 'Products, stock and import', screens: ['dashboard', 'products', 'stock', 'import'] },
    orders: { name: 'Order desk', note: 'Orders, customers, delivery and reports', screens: ['dashboard', 'reports', 'orders', 'customers', 'delivery'] },
    marketing: { name: 'Marketing and SEO', note: 'Coupons, reviews and SEO', screens: ['dashboard', 'coupons', 'reviews', 'seo'] }
  };
  const SCREENS = { dashboard: 'Dashboard', reports: 'Sales reports', products: 'Products', stock: 'Stock', import: 'Import and export', orders: 'Orders', customers: 'Customers', coupons: 'Coupons', delivery: 'Delivery', reviews: 'Reviews', seo: 'SEO' };
  const PAGES = { home: 'Home', products: 'Products', product: 'Product (default)', brands: 'Brands', needs: 'Shop by need', cart: 'Cart', checkout: 'Checkout', orders: 'Orders', login: 'Sign in', account: 'My account', about: 'About', quality: 'Quality', contact: 'Contact', faq: 'Questions', 'side-effects': 'Report a side effect', privacy: 'Privacy', terms: 'Terms', returns: 'Returns and refunds', shipping: 'Shipping', disclaimer: 'Medical disclaimer' };
  const LOW_STOCK = 10;

  let memoryRole = null;
  const role = () => { let r = memoryRole; try { r = sessionStorage.getItem(SESSION); } catch (e) {} return ROLES[r] ? r : null; };
  const setRole = r => { memoryRole = r; try { if (r) sessionStorage.setItem(SESSION, r); else sessionStorage.removeItem(SESSION); } catch (e) {} };
  const can = screen => !!role() && (!ROLES[role()].screens || ROLES[role()].screens.includes(screen));

  /* ---------- Small helpers ---------- */
  // Cells are HTML, so callers escape any text they put in them.
  const table = (heads, rows, numeric) => '<div class="table-wrap"><table class="stackable"><thead><tr>' + heads.map((h, i) => '<th' + ((numeric || []).includes(i) ? ' class="num"' : '') + '>' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr>' + r.map((c, i) => '<td data-label="' + esc(heads[i]) + '"' + ((numeric || []).includes(i) ? ' class="num"' : '') + '>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  const options = (list, chosen) => list.map(([v, label]) => '<option value="' + esc(v) + '"' + (String(v) === String(chosen) ? ' selected' : '') + '>' + esc(label) + '</option>').join('');
  const input = (name, label, value, attrs) => '<label>' + label + '<input name="' + name + '" value="' + esc(value) + '" ' + (attrs || '') + '></label>';
  const area = (name, label, value, attrs) => '<label class="wide">' + label + '<textarea name="' + name + '" ' + (attrs || '') + '>' + esc(value) + '</textarea></label>';
  const button = (act, id, label, cls) => '<button type="button" class="btn ' + (cls || 'secondary') + '" data-act="' + act + '" data-id="' + esc(id) + '">' + label + '</button>';
  const card = (title, body) => '<section class="card stack">' + (title ? '<h2>' + title + '</h2>' : '') + body + '</section>';
  const badge = (text, cls) => '<span class="badge ' + (cls || '') + '">' + esc(text) + '</span>';
  const statusBadge = s => badge(s, s === 'Delivered' ? 'ok' : s === 'Cancelled' || s === 'Refunded' ? 'warn' : '');
  const find = id => SP.allProducts.find(p => p.id === id);
  const retailPacks = p => p.packs.filter(k => k.mrp != null);
  const orderLink = o => '<a href="#order/' + encodeURIComponent(o.id) + '">' + esc(o.id) + '</a>' + (o.sample ? ' ' + badge('Sample', 'plain') : '');
  const buyerName = o => (o.buyer && (o.buyer.name || o.buyer.contact)) || (o.sample ? 'Sample customer' : 'Not recorded');
  const retailOrders = () => store.allOrders().filter(o => o.mode !== 'trade'); // trade prices are never shown
  const stopped = o => o.status === 'Cancelled' || o.status === 'Refunded';
  const net = o => (o.status === 'Cancelled' && !o.refund ? 0 : Math.max(0, o.total - (o.refund ? o.refund.amount : o.status === 'Refunded' ? o.total : 0)));
  const sum = (list, fn) => Math.round(list.reduce((s, x) => s + fn(x), 0) * 100) / 100;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const isoDay = text => { const [d, m, y] = String(text).split(' '); return y ? y + '-' + String(MONTHS.indexOf(String(m).slice(0, 3)) + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0') : ''; };
  const phoneKey = v => String(v || '').toLowerCase().replace(/[\s-]/g, '').replace(/^\+91/, '');

  /* ---------- CSV ---------- */
  // A cell that a spreadsheet would run as a formula gets a leading quote; import removes it.
  const csvCell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const toCsv = rows => rows.map(r => r.map(csvCell).join(',')).join('\r\n');
  function parseCsv(text) {
    const rows = []; let row = [], cell = '', quoted = false;
    const s = String(text).replace(/^\uFEFF/, '');
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else if (c === '"' && !cell) quoted = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return { rows, unclosed: quoted };
  }
  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const COLUMNS = ['id', 'name', 'brand', 'segment', 'form', 'pack_id', 'pack_label', 'mrp', 'stock', 'offer', 'hidden', 'needs', 'description', 'ingredients'];
  const exportProducts = () => toCsv([COLUMNS].concat(...SP.allProducts.map(p => retailPacks(p).map(k =>
    [p.id, p.name, p.brand, p.segment, p.form, k.id, k.label, k.mrp, p.stock, p.offer, p.hidden ? 'yes' : 'no', p.needs.join(';'), p.desc, (p.ingredients || []).join(';')]))));

  // Checks a file and says what it would change. A product with any bad row is left alone.
  function planImport(text) {
    const parsed = parseCsv(text);
    const head = (parsed.rows[0] || []).map(h => h.trim().toLowerCase());
    const unknown = head.filter(h => h && !COLUMNS.includes(h));
    if (parsed.unclosed) return { error: 'A quoted value is never closed. Check the quotation marks.' };
    if (!head.includes('id')) return { error: 'The first line must be a header with an "id" column. Export the list to get the layout.' };
    if (unknown.length) return { error: 'Unknown columns: ' + unknown.join(', ') };
    const list = v => v.split(';').map(x => x.trim()).filter(Boolean);
    const groups = new Map(), rows = [];
    parsed.rows.slice(1).forEach((cells, i) => {
      if (!cells.some(c => c.trim())) return;
      const v = {}; head.forEach((h, n) => { v[h] = String(cells[n] || '').trim().replace(/^'(?=[=+\-@])/, ''); });
      const row = { line: i + 2, id: v.id || '', v, errors: [] };
      rows.push(row);
      if (cells.length > head.length) row.errors.push('More values than columns');
      if (!/^[a-z0-9-]+$/.test(row.id)) row.errors.push('Id must use small letters, numbers and hyphens');
      if (v.mrp && !(/^\d+(\.\d{1,2})?$/.test(v.mrp) && Number(v.mrp) > 0)) row.errors.push('MRP must be a number above 0');
      if (v.stock && !/^\d{1,6}$/.test(v.stock)) row.errors.push('Stock must be a whole number, 0 or more');
      if (v.brand && !SP.brands.includes(v.brand)) row.errors.push('Unknown brand (use ' + SP.brands.join(', ') + ')');
      if (v.segment && !SP.segments.some(s => s.id === v.segment)) row.errors.push('Unknown segment id');
      if (v.needs && list(v.needs).some(n => !SP.needs.some(x => x.id === n))) row.errors.push('Unknown need id');
      if (v.hidden && !/^(yes|no)$/i.test(v.hidden)) row.errors.push('Hidden must be yes or no');
      if (!groups.has(row.id)) groups.set(row.id, []);
      groups.get(row.id).push(row);
    });
    const changes = [];
    groups.forEach((group, id) => {
      const p = find(id), patch = {}, mrp = {}, packs = [], seen = new Set();
      group.forEach(row => {
        const v = row.v;
        const set = (key, value, now) => {
          if (value === '' || value == null) return;
          if (key in patch && String(patch[key]) !== String(value)) row.errors.push('Rows for this product disagree on ' + key);
          else if (!p || String(value) !== String(now == null ? '' : now)) patch[key] = value;
        };
        set('name', v.name, p && p.name);
        set('brand', v.brand, p && p.brand);
        set('segment', v.segment, p && p.segment);
        set('form', v.form, p && p.form);
        set('offer', v.offer, p && p.offer);
        set('desc', v.description && v.description.replace(/\r/g, ''), p && p.desc);
        if (v.stock) set('stock', Number(v.stock), p && p.stock);
        if (v.hidden) set('hidden', v.hidden.toLowerCase() === 'yes', p && p.hidden);
        if (v.needs) set('needs', list(v.needs), p && p.needs);
        if (v.ingredients) set('ingredients', list(v.ingredients), p && p.ingredients);
        if (p) {
          const own = retailPacks(p);
          const k = v.pack_id ? own.find(x => x.id === v.pack_id) : own.length === 1 ? own[0] : null;
          if (!k) { if (v.mrp || v.pack_id) row.errors.push(v.pack_id ? 'This product has no pack "' + v.pack_id + '"; packs cannot be added here' : 'Give pack_id: this product has several packs'); return; }
          if (seen.has(k.id)) row.errors.push('The same pack appears twice');
          seen.add(k.id);
          if (v.pack_label && v.pack_label !== k.label) row.errors.push('Pack labels cannot be changed by import');
          if (v.mrp && Number(v.mrp) !== k.mrp) mrp[k.id] = Number(v.mrp);
        } else {
          const packId = v.pack_id || 'unit';
          if (!/^[a-z0-9-]+$/i.test(packId)) row.errors.push('pack_id must use letters, numbers and hyphens');
          if (seen.has(packId)) row.errors.push('The same pack appears twice');
          seen.add(packId);
          if (!v.mrp) row.errors.push('A new product needs an MRP');
          if (!v.pack_label) row.errors.push('A new product needs a pack_label');
          packs.push({ id: packId, label: v.pack_label, mrp: Number(v.mrp), ptr: null, moq: 1 });
        }
      });
      if (!p && !patch.name) group[0].errors.push('A new product needs a name');
      if (!p && !patch.form) group[0].errors.push('A new product needs a form, such as Tablets');
      if (Object.keys(mrp).length) patch.mrp = mrp;
      const bad = group.some(r => r.errors.length);
      const fields = Object.keys(patch);
      group.forEach(r => {
        r.result = r.errors.length ? r.errors.join('. ') : bad ? 'Skipped: another row for this product has an error' : !p ? 'Add new product' : fields.length ? 'Update ' + fields.join(', ') : 'No change';
      });
      if (!bad && (!p || fields.length)) changes.push(p ? { id, patch } : { id, add: Object.assign({ id, packs }, patch) });
    });
    return { rows, changes };
  }

  /* ---------- Screens ---------- */
  const view = {};
  let importText = '', report = { from: '', to: '', samples: true }, orderFilter = { status: '', q: '' }, reviewTab = 'pending', customerQuery = '', seoPage = 'home', seoProduct = '';

  const sampleButton = () => button('seed', '', 'Load sample orders');

  view.dashboard = () => {
    const orders = retailOrders(), pending = shop.data.reviews.filter(r => r.status === 'pending').length;
    const kpi = (label, value, to) => '<div class="card"><span class="small muted">' + label + '</span><strong>' + value + '</strong>' + (to ? '<a class="btn ghost" href="#' + to + '">Open<span class="sr-only"> ' + label + '</span></a>' : '') + '</div>';
    let kpis = '';
    if (can('reports')) kpis += kpi('Net sales', money(sum(orders, net)), 'reports');
    if (can('orders')) kpis += kpi('Orders', orders.length, 'orders') + kpi('To fulfil', orders.filter(o => ['Received', 'Confirmed', 'Packed'].includes(o.status)).length, 'orders');
    if (can('stock')) kpis += kpi('Low stock (under ' + LOW_STOCK + ')', SP.allProducts.filter(p => p.stock < LOW_STOCK).length, 'stock');
    if (can('products')) kpis += kpi('Hidden products', SP.allProducts.filter(p => p.hidden).length, 'products');
    if (can('reviews')) kpis += kpi('Reviews to approve', pending, 'reviews');
    if (can('coupons')) kpis += kpi('Active coupons', shop.data.coupons.filter(c => c.active).length, 'coupons');
    const recent = orders.slice().sort((a, b) => isoDay(b.date).localeCompare(isoDay(a.date))).slice(0, 5);
    return '<div class="kpis">' + kpis + '</div>' +
      (can('orders') ? card('Recent orders', (recent.length ? table(['Order', 'Date', 'Customer', 'Status', 'Total'], recent.map(o => [orderLink(o), esc(o.date), esc(buyerName(o)), statusBadge(o.status), money(o.total)]), [4]) : SP.empty('box', 'No orders yet', 'Place an order in the shop, or load sample orders.')) + '<div class="row">' + sampleButton() + '</div>') : '') +
      '<p class="small muted">Figures come only from orders saved in this browser, including any marked Sample. Stock quantities are sample figures until Stedman supplies real ones.</p>';
  };

  function reportData() {
    const orders = retailOrders().filter(o => {
      const day = isoDay(o.date);
      return (report.samples || !o.sample) && (!report.from || day >= report.from) && (!report.to || day <= report.to);
    });
    const days = new Map(), products = new Map();
    orders.forEach(o => {
      const day = isoDay(o.date), d = days.get(day) || { date: o.date, orders: 0, net: 0 };
      d.orders++; d.net += net(o); days.set(day, d);
      if (!stopped(o)) o.lines.forEach(l => {
        const p = products.get(l.productId) || { name: l.name, qty: 0, value: 0 };
        p.qty += l.qty; p.value += l.unit * l.qty; products.set(l.productId, p);
      });
    });
    return { orders, days: Array.from(days).sort((a, b) => b[0].localeCompare(a[0])).map(x => x[1]), products: Array.from(products.values()).sort((a, b) => b.value - a.value) };
  }

  view.reports = () => {
    const r = reportData(), live = r.orders.filter(o => !stopped(o)), top = Math.max(1, ...r.days.map(d => d.net));
    const filters = '<form data-form="report" class="card fields no-print">' + input('from', 'From', report.from, 'type="date"') + input('to', 'To', report.to, 'type="date"') +
      '<label class="check"><input type="checkbox" name="samples"' + (report.samples ? ' checked' : '') + '>Include sample orders</label><div class="row wide"><button class="btn">Show</button>' + sampleButton() + button('report-csv', '', 'Export CSV') + button('print', '', 'Print') + '</div></form>';
    if (!r.orders.length) return filters + SP.empty('box', 'No orders in this range', 'Change the dates, or load sample orders.');
    return filters + '<div class="kpis">' + [['Orders', r.orders.length], ['Net sales', money(sum(r.orders, net))], ['Average order', money(live.length ? Math.round(sum(live, net) / live.length * 100) / 100 : 0)], ['Refunded', money(sum(r.orders, o => (o.refund ? o.refund.amount : 0)))], ['Cancelled', r.orders.filter(o => o.status === 'Cancelled').length]]
      .map(([k, v]) => '<div class="card"><span class="small muted">' + k + '</span><strong>' + v + '</strong></div>').join('') + '</div>' +
      card('Sales by day', table(['Date', 'Orders', 'Net sales'], r.days.map(d => [esc(d.date) + '<span class="bar-line" style="width:' + Math.round(d.net / top * 100) + '%"></span>', d.orders, money(sum([d], x => x.net))]), [1, 2])) +
      card('Sales by product', table(['Product', 'Packs sold', 'Value'], r.products.map(p => [esc(p.name), p.qty, money(p.value)]), [1, 2]) + '<p class="small muted">Product value is before coupons and delivery, and leaves out cancelled and refunded orders.</p>') +
      card('Orders by status', table(['Status', 'Orders', 'Order value'], SP.statuses.map(s => [s, r.orders.filter(o => o.status === s)]).filter(x => x[1].length).map(([s, list]) => [statusBadge(s), list.length, money(sum(list, o => o.total))]), [1, 2]));
  };

  view.products = () => '<div class="row"><a class="btn" href="#product/new">Add product</a></div>' +
    card('', table(['Product', 'Brand', 'Segment', 'MRP', 'Shown in shop'], SP.allProducts.map(p => [
      '<a href="#product/' + p.id + '">' + esc(p.name) + '</a>' + (p.offer ? ' ' + badge(p.offer, 'ok') : ''), esc(p.brand || '—'), esc(p.segment ? SP.segmentName(p.segment) : '—'),
      retailPacks(p).map(k => money(k.mrp)).join(' / ') || '—', p.hidden ? badge('Hidden', 'warn') : badge('Shown', 'ok')])));

  view.product = id => {
    const isNew = id === 'new', p = isNew ? { needs: [], packs: [] } : find(id);
    if (!p) return SP.empty('box', 'Product not found', 'It may have been removed.', '<a class="btn" href="#products">All products</a>');
    const brands = SP.brands.concat(p.brand && !SP.brands.includes(p.brand) ? [p.brand] : []);
    return '<p><a href="#products">Back to products</a></p><form data-form="product" data-id="' + esc(id) + '" class="card stack" novalidate><h2>' + (isNew ? 'New product' : esc(p.name)) + '</h2><div class="fields">' +
      input('name', 'Name', p.name, 'required') +
      (isNew ? input('id', 'Web address id (optional)', '', 'placeholder="made from the name"') + input('form', 'Form, such as Tablets', '') + input('ingredients', 'Ingredients, separated by ;', '') : '') +
      '<label>Brand<select name="brand">' + options([['', 'No brand']].concat(brands.map(b => [b, b])), p.brand || '') + '</select></label>' +
      '<label>Segment<select name="segment">' + options([['', 'Not stated']].concat(SP.segments.map(s => [s.id, s.name])), p.segment || '') + '</select></label>' +
      (isNew ? input('pack', 'Pack label, such as 100 ml bottle', '') + input('mrp', 'MRP (₹)', '', 'type="number" min="0.01" step="0.01"') + input('stock', 'Stock (packs)', 0, 'type="number" min="0" step="1"')
        : retailPacks(p).map(k => input('mrp-' + k.id, 'MRP (₹), ' + esc(k.label), k.mrp, 'type="number" min="0.01" step="0.01"')).join('')) +
      input('offer', 'Offer label (shown only, price unchanged)', p.offer || '', 'maxlength="30"') +
      area('desc', 'Description', p.desc || '') + area('warnings', 'Warnings', p.warnings || '') + area('usage', 'Usage', p.usage || '') + area('storage', 'Storage', p.storage || '') +
      '</div><p class="small muted">Enter only text approved by Stedman. Leave a field blank while approved text is awaited.</p>' +
      '<fieldset><legend>Needs</legend><div class="row">' + SP.needs.map(n => '<label class="check"><input type="checkbox" name="need-' + n.id + '"' + (p.needs.includes(n.id) ? ' checked' : '') + '>' + esc(n.name) + '</label>').join('') + '</div></fieldset>' +
      '<label class="check"><input type="checkbox" name="hidden"' + (p.hidden ? ' checked' : '') + '>Hide from the shop</label>' +
      '<div class="row"><button class="btn">' + (isNew ? 'Add product' : 'Save changes') + '</button></div></form>';
  };

  view.stock = () => '<form data-form="stock" class="card stack" novalidate><p class="small muted">Sample quantities, counted in packs of any size. Only the numbers you change are saved.</p>' +
    table(['Product', 'Status', 'Stock'], SP.allProducts.map(p => [esc(p.name), p.stock < 1 ? badge('Out of stock', 'warn') : p.stock < LOW_STOCK ? badge('Low', 'warn') : badge('In stock', 'ok'),
      '<input type="number" min="0" step="1" name="' + p.id + '" value="' + p.stock + '" aria-label="Stock of ' + esc(p.name) + '">'])) +
    '<div class="row"><button class="btn">Save stock</button></div></form>';

  view.import = () => {
    let preview = '';
    if (importText) {
      const plan = planImport(importText);
      preview = plan.error ? '<p class="alert error" role="alert">' + esc(plan.error) + '</p>'
        : card('Preview', '<p role="status">' + plan.rows.length + ' rows read, ' + plan.rows.filter(r => r.errors.length).length + ' with errors, ' + plan.changes.length + ' products to add or update.</p>' +
          table(['Line', 'Id', 'Result'], plan.rows.map(r => [r.line, esc(r.id || '—'), r.errors.length ? '<span class="field-error">' + esc(r.result) + '</span>' : esc(r.result)])) +
          '<div class="row">' + (plan.changes.length ? button('apply-import', '', 'Apply ' + plan.changes.length + ' change' + (plan.changes.length === 1 ? '' : 's'), 'primary') : '') + button('clear-import', '', 'Clear') + '</div>');
    }
    return card('Export', '<p class="small muted">One row for each retail pack. Edit in a spreadsheet and import it again.</p><div class="row">' + button('export', '', 'Download product CSV') + '</div>') +
      '<form data-form="import" class="card stack"><h2>Import</h2><p class="small muted">Columns: ' + COLUMNS.join(', ') + '. A blank cell leaves the value unchanged. Separate needs and ingredients with ;. Nothing changes until you apply the preview.</p>' +
      '<label>CSV file<input type="file" id="csv-file" accept=".csv,text/csv"></label>' + area('csv', 'Or paste CSV text', importText, 'class="code" spellcheck="false"') +
      '<div class="row"><button class="btn">Preview</button></div></form>' + preview;
  };

  const orderRows = () => {
    const q = orderFilter.q.toLowerCase();
    const list = retailOrders().filter(o => (!orderFilter.status || o.status === orderFilter.status) && (o.id + ' ' + buyerName(o)).toLowerCase().includes(q));
    return list.length ? table(['Order', 'Date', 'Customer', 'Payment', 'Status', 'Total'], list.map(o => [orderLink(o), esc(o.date), esc(buyerName(o)), esc(o.payment || '—'), statusBadge(o.status), money(o.total)]), [5])
      : SP.empty('box', 'No orders to show', 'Place an order in the shop, load sample orders, or clear the filters.');
  };
  view.orders = () => '<form data-form="filter" class="card fields">' + input('q', 'Order number or customer', orderFilter.q, 'type="search" data-live="order-q"') +
    '<label>Status<select name="status" data-live="order-status">' + options([['', 'All statuses']].concat(SP.statuses.map(s => [s, s])), orderFilter.status) + '</select></label><div class="row wide">' + sampleButton() + '</div></form>' +
    '<div class="card" id="rows">' + orderRows() + '</div>' + (store.allOrders().length > retailOrders().length ? '<p class="small muted">Trade orders are not shown: the trade portal is out of scope.</p>' : '');

  function invoice(o) {
    const goods = o.subtotal - (o.discount || 0), taxable = goods / (1 + SP.rules.gstRate), b = o.buyer;
    const line = (k, v, cls) => '<div class="sum ' + (cls || '') + '"><span>' + k + '</span><span>' + v + '</span></div>';
    return '<section class="card stack" id="invoice"><div class="row between"><h2>Invoice</h2>' + badge((o.sample ? 'Sample, ' : 'Prototype, ') + 'not a valid tax invoice' + (stopped(o) ? ' · ' + o.status : ''), 'warn') + '</div>' +
      '<div class="fields small"><div><strong>' + esc(SP.company.name) + '</strong><br>' + esc(SP.company.address) + '<br>GSTIN ' + esc(SP.company.gstin) + ' (to be confirmed)<br>Drug licence ' + esc(SP.company.licence) + ' (to be confirmed)</div>' +
      '<div><strong>Bill to</strong><br>' + (b ? [b.name || b.contact, b.street, (b.city || '') + ' ' + (b.pin || '')].filter(x => x && x.trim()).map(esc).join('<br>') : esc(o.sample ? 'Sample customer (not a real person)' : 'Customer details were not saved')) + '</div>' +
      '<div><strong>Reference</strong> ' + esc(o.id) + '<br><strong>Date</strong> ' + esc(o.date) + '<br><strong>Payment choice</strong> ' + esc(o.payment || 'Not recorded') + '</div></div>' +
      table(['Item', 'HSN', 'Qty', 'MRP', 'Amount'], o.lines.map(l => [esc(l.name) + '<br><span class="small muted">' + esc(l.packLabel) + '</span>', esc((find(l.productId) || {}).hsn || 'Awaited'), l.qty, money(l.unit), money(l.unit * l.qty)]), [2, 3, 4]) +
      '<div class="stack">' + line('Subtotal', money(o.subtotal)) + (o.discount ? line('Coupon ' + esc(o.coupon), '−' + money(o.discount)) : '') + (o.delivery != null ? line('Delivery', money(o.delivery)) : '') + line('Total', money(o.total), 'total') +
      line('Goods value before tax (included above)', money(Math.round(taxable * 100) / 100), 'small muted') + line('GST at ' + SP.rules.gstRate * 100 + '%, sample rate to be confirmed', money(Math.round((goods - taxable) * 100) / 100), 'small muted') +
      (o.refund ? line('Refund recorded', money(o.refund.amount)) : '') + '</div></section>';
  }

  view.order = id => {
    const o = retailOrders().find(x => x.id === id);
    if (!o) return SP.empty('box', 'Order not found', 'It is not saved in this browser.', '<a class="btn" href="#orders">All orders</a>');
    const b = o.buyer || {};
    const flow = SP.statuses.filter(s => s !== 'Cancelled' && s !== 'Refunded');
    const manage = card('Manage', '<p>Status ' + statusBadge(o.status) + '</p>' +
      (o.status === 'Refunded' ? '' : '<form data-form="status" data-id="' + esc(o.id) + '" class="stack"><label>' + (o.status === 'Cancelled' ? 'Reopen as' : 'Change status to') + '<select name="status">' + options(flow.map(s => [s, s]), o.status) + '</select></label><button class="btn">Update status</button></form>') +
      (stopped(o) || o.status === 'Delivered' ? '' : button('cancel', o.id, 'Cancel order')) +
      (o.history && o.history.length ? '<ul class="small muted">' + o.history.map(h => '<li>' + esc(h.date) + ': ' + esc(h.status) + '</li>').join('') + '</ul>' : '')) +
      (o.refund ? card('Refund', '<p>' + money(o.refund.amount) + ' recorded on ' + esc(o.refund.date) + '. Reason: ' + esc(o.refund.reason) + '</p><p class="small muted">No money has moved.</p>')
        : '<form data-form="refund" data-id="' + esc(o.id) + '" class="card stack" novalidate><h2>Refund</h2>' + input('amount', 'Amount (₹)', o.total, 'type="number" min="0.01" step="0.01"') + input('reason', 'Reason', '', 'maxlength="200"') + '<p class="small muted">Records the refund only. No payment gateway is connected.</p><button class="btn secondary">Record refund</button></form>');
    const label = '<section class="card stack" id="label"><h2 class="no-print">Shipping label</h2><div class="label-sheet"><p class="small"><strong>From</strong><br>' + esc(SP.company.name) + '<br>' + esc(SP.company.address) + '</p><p><strong>To</strong><br>' +
      (o.buyer ? [b.name || b.contact, b.street, b.city, b.pin && 'PIN ' + b.pin, b.phone && 'Phone ' + b.phone].filter(Boolean).map(esc).join('<br>') : 'No delivery address saved (' + (o.sample ? 'sample order' : 'order ' + esc(o.id)) + ')') +
      '</p><p><strong>Order ' + esc(o.id) + '</strong><br><span class="small">' + o.lines.reduce((s, l) => s + l.qty, 0) + ' packs · ' + esc(o.payment || '') + ' · Sample label, no courier booked</span></p></div></section>';
    return '<p class="no-print"><a href="#orders">Back to orders</a></p><div class="row no-print">' + button('print-invoice', o.id, 'Print invoice') + (stopped(o) ? '' : button('print-label', o.id, 'Print shipping label')) + '</div>' +
      invoice(o) + (stopped(o) ? '' : label) + '<div class="fields no-print">' + manage + '</div>';
  };

  function customers() {
    const list = new Map();
    const get = key => { if (!list.has(key)) list.set(key, { name: '', contact: '', account: false, orders: [] }); return list.get(key); };
    Object.entries(store.state.profiles).forEach(([id, pr]) => Object.assign(get(id), { name: pr.name || '', contact: pr.phone || pr.email || id, account: true }));
    retailOrders().forEach(o => {
      const b = o.buyer || {}, owner = String(o.owner || '');
      const c = get(owner.startsWith('c:') ? owner.slice(2) : phoneKey(b.phone || b.email) || (o.sample ? 'sample' : 'order:' + o.id));
      c.name = c.name || buyerName(o);
      c.contact = c.contact || b.phone || b.email || '';
      c.orders.push(o);
    });
    return Array.from(list.values());
  }
  const customerRows = () => {
    const q = customerQuery.toLowerCase();
    const list = customers().filter(c => (c.name + ' ' + c.contact).toLowerCase().includes(q));
    return list.length ? table(['Name', 'Phone or email', 'Account', 'Orders', 'Spent'], list.map(c => [esc(c.name || 'Not given'), esc(c.contact || '—'), c.account ? badge('Signed up', 'ok') : badge('Guest', 'plain'),
      c.orders.map(orderLink).join('<br>') || 'None', money(sum(c.orders, net))]), [4]) : SP.empty('user', 'No customers to show', 'Customers appear after an order or a sign-in in this browser.');
  };
  view.customers = () => '<form data-form="filter" class="card">' + input('q', 'Search by name, phone or email', customerQuery, 'type="search" data-live="customer-q"') + '</form><div class="card" id="rows">' + customerRows() + '</div>';

  view.coupons = () => card('', shop.data.coupons.length ? table(['Code', 'Discount', 'Minimum order', 'State', 'Actions'], shop.data.coupons.map(c => [
    '<strong>' + esc(c.code) + '</strong>' + (c.sample ? ' ' + badge('Sample', 'plain') : ''), c.type === 'percent' ? c.value + '%' : money(c.value), money(c.min || 0),
    c.active ? badge('Active', 'ok') : badge('Off', 'warn'), '<div>' + button('coupon-toggle', c.code, c.active ? 'Turn off' : 'Turn on') + ' ' + button('coupon-delete', c.code, 'Delete', 'ghost') + '</div>'])) : SP.empty('box', 'No coupons', 'Add one below.')) +
    '<form data-form="coupon" class="card stack" novalidate><h2>New coupon</h2><div class="fields">' + input('code', 'Code', '', 'maxlength="20" autocapitalize="characters"') +
    '<label>Type<select name="type"><option value="percent">Percent off</option><option value="flat">Rupees off</option></select></label>' + input('value', 'Value', '', 'type="number" min="0.01" step="0.01"') + input('min', 'Minimum order (₹)', 0, 'type="number" min="0" step="1"') + '</div><div class="row"><button class="btn">Add coupon</button></div></form>';

  view.delivery = () => {
    const s = shop.data.shipping;
    return '<form data-form="delivery" class="card stack" novalidate><h2>Rates and areas</h2><p class="small muted">Sample rates. No shipping partner is connected.</p><div class="fields">' +
      input('fee', 'Delivery fee (₹), blank for "confirmed with order"', s.fee == null ? '' : s.fee, 'type="number" min="0" step="1"') + input('freeOver', 'Free delivery above (₹)', s.freeOver, 'type="number" min="0" step="1"') +
      area('pins', 'PIN code prefixes you deliver to, separated by commas. Blank accepts every PIN code.', s.pinPrefixes.join(', '), 'inputmode="numeric"') + '</div><div class="row"><button class="btn">Save delivery settings</button></div></form>' +
      '<form data-form="pin" class="card stack" novalidate><h2>Check a PIN code</h2>' + input('pin', 'PIN code', '', 'inputmode="numeric" maxlength="6"') + '<div class="row"><button class="btn secondary">Check</button></div><p id="pin-result" role="status"></p></form>';
  };

  view.reviews = () => {
    const list = shop.data.reviews.filter(r => r.status === reviewTab);
    return '<div class="row" role="group" aria-label="Show reviews">' + [['pending', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([k, label]) =>
      '<button type="button" class="btn ' + (k === reviewTab ? '' : 'secondary') + '" aria-pressed="' + (k === reviewTab) + '" data-act="review-tab" data-id="' + k + '">' + label + ' (' + shop.data.reviews.filter(r => r.status === k).length + ')</button>').join('') + '</div>' +
      (list.length ? list.map(r => card('', '<p><strong>' + esc((find(r.productId) || {}).name || r.productId) + '</strong> · ' + Number(r.rating) + ' out of 5 · ' + esc(r.name || 'No name') + ' · ' + esc(r.date) + '</p><p>' + esc(r.text) + '</p><div class="row">' +
        (r.status === 'approved' ? '' : button('approve', r.id, 'Approve', 'primary')) + (r.status === 'rejected' ? '' : button('reject', r.id, 'Reject')) + '</div>')).join('')
        : SP.empty('check', 'Nothing here', 'Reviews that shoppers send from this browser appear here.'));
  };

  view.seo = () => {
    const d = shop.data, page = d.seo[seoPage] || {};
    if (!find(seoProduct)) seoProduct = SP.allProducts[0].id;
    const p = find(seoProduct), set = Object.keys(d.seo);
    const preview = '<span class="badge warn">Preview only</span>';
    return '<form data-form="seo-page" class="card stack"><h2>Page titles and descriptions</h2><label>Page<select name="page" data-live="seo-page">' + options(Object.entries(PAGES), seoPage) + '</select></label>' +
      input('title', 'Title (blank keeps the built-in one)', page.title || '', 'maxlength="70"') + area('description', 'Meta description', page.description || '', 'maxlength="160"') +
      '<div class="row"><button class="btn">Save page</button></div>' + (set.length ? '<p class="small muted">Changed pages: ' + set.map(k => esc(PAGES[k] || k)).join(', ') + '</p>' : '') +
      '<p class="small muted">Applied in this browser only. Search engines read the built files, not these settings.</p></form>' +
      '<form data-form="seo-product" class="card stack"><h2>Product titles and descriptions</h2><label>Product<select name="product" data-live="seo-product">' + options(SP.allProducts.map(x => [x.id, x.name]), seoProduct) + '</select></label>' +
      input('seoTitle', 'Search title', p.seoTitle, 'maxlength="70"') + area('seoDesc', 'Search description', p.seoDesc, 'maxlength="160"') + '<div class="row"><button class="btn">Save product</button></div></form>' +
      '<section class="card stack"><h2>301 redirects</h2>' + preview + '<p class="small muted">A static site cannot send redirects. The list is stored for the real build.</p>' +
      (d.redirects.length ? table(['From', 'To', 'Action'], d.redirects.map((r, i) => [esc(r.from), esc(r.to), button('redirect-delete', i, 'Remove', 'ghost')])) : '<p>No redirects yet.</p>') +
      '<form data-form="redirect" class="fields" novalidate>' + input('from', 'Old address, such as /old-page', '') + input('to', 'New address', '') + '<div class="row wide"><button class="btn secondary">Add redirect</button></div></form></section>' +
      '<form data-form="tech" class="card stack" novalidate><h2>Robots file and analytics</h2>' + preview + '<p class="small muted">Stored only. This prototype keeps its own robots.txt, which blocks search engines, and sends nothing to any analytics service.</p>' +
      area('robots', 'robots.txt', d.robots, 'class="code" spellcheck="false"') + input('analytics', 'Analytics ID', d.analytics, 'maxlength="40" autocomplete="off"') + '<div class="row"><button class="btn secondary">Save</button></div></form>';
  };

  /* ---------- Frame, routing and actions ---------- */
  function render(moved) {
    const root = $('#admin');
    store.refresh(); shop.refresh();
    let [screen, id] = location.hash.slice(1).split('/');
    screen = screen || 'dashboard';
    try { id = id && decodeURIComponent(id); } catch (e) { id = ''; }
    const parent = screen === 'product' ? 'products' : screen === 'order' ? 'orders' : screen;
    if (!role()) {
      document.title = 'Staff sign-in · Stedman admin';
      root.innerHTML = '<form data-form="signin" class="card stack signin"><h1>Staff sign-in</h1><p class="alert warn small">Demonstration only. There is no password and no real security: choose a role to see what it can open. Changes stay in this browser.</p><fieldset class="stack"><legend>Role</legend>' +
        Object.entries(ROLES).map(([k, r], i) => '<label class="option"><input type="radio" name="role" value="' + k + '"' + (i ? '' : ' checked') + '><span>' + r.name + '<br><span class="small muted">' + r.note + '</span></span></label>').join('') +
        '</fieldset><button class="btn block">Enter the demo admin</button><a class="btn ghost" href="index.html">Back to the shop</a></form>';
      return;
    }
    const known = Object.prototype.hasOwnProperty.call(SCREENS, parent) && Object.prototype.hasOwnProperty.call(view, screen);
    const title = known ? SCREENS[parent] : 'Page not found';
    document.title = title + ' · Stedman admin';
    const body = !known ? SP.empty('search', 'No such screen', 'Choose one from the menu.', '<a class="btn" href="#dashboard">Dashboard</a>')
      : !can(parent) ? SP.empty('shield', 'Not allowed for your role', ROLES[role()].name + ' cannot open ' + title + '.', '<a class="btn" href="#dashboard">Dashboard</a>')
        : view[screen](id);
    root.innerHTML = '<div class="row between admin-top"><div><strong>Stedman admin</strong> ' + badge(ROLES[role()].name) + ' ' + badge('Prototype', 'warn') + '</div><div class="row"><a class="btn ghost" href="index.html">View shop</a>' + button('signout', '', 'Sign out') + '</div></div>' +
      '<div class="admin-grid"><nav class="admin-nav" aria-label="Admin">' + Object.keys(SCREENS).filter(can).map(k => '<a href="#' + k + '"' + (k === parent ? ' aria-current="page"' : '') + '>' + SCREENS[k] + '</a>').join('') + '</nav>' +
      '<div class="stack"><h1 tabindex="-1">' + title + '</h1>' + body + '</div></div>';
    const current = $('.admin-nav [aria-current]', root), nav = $('.admin-nav', root);
    if (current) nav.scrollLeft = current.offsetLeft - nav.offsetLeft - 8;
    if (moved) { window.scrollTo(0, 0); $('h1', root).focus({ preventScroll: true }); }
  }
  // Redraw after a change, keeping the place on the page.
  const done = message => { const y = window.scrollY; render(); window.scrollTo(0, y); const h = $('#admin h1'); if (h) h.focus({ preventScroll: true }); if (message) SP.toast(message); };

  const actions = {
    signout: () => { setRole(null); history.replaceState(null, '', location.pathname); render(); },
    seed: () => { const before = store.allOrders().length; store.seedSamples(); done(store.allOrders().length > before ? 'Sample orders loaded' : 'Sample orders are already loaded'); },
    print: () => window.print(),
    'print-invoice': () => printOnly('print-invoice'),
    'print-label': () => printOnly('print-label'),
    'report-csv': () => download('sales-report.csv', toCsv([['order', 'date', 'status', 'total', 'refunded', 'net', 'sample']].concat(reportData().orders.map(o => [o.id, o.date, o.status, o.total, o.refund ? o.refund.amount : 0, net(o), o.sample ? 'yes' : 'no'])))),
    export: () => download('products.csv', exportProducts()),
    'clear-import': () => { importText = ''; done(); },
    'apply-import': () => {
      const plan = planImport(importText);
      if (plan.error) return done();
      let n = 0;
      plan.changes.forEach(c => { if (c.add ? shop.addProduct(c.add) : shop.editProduct(c.id, c.patch)) n++; });
      importText = '';
      done(n + ' product' + (n === 1 ? '' : 's') + ' saved');
    },
    cancel: id => {
      if (!confirm('Cancel order ' + id + '? Stock for a real order goes back on the shelf.')) return;
      store.updateOrder(id, { status: 'Cancelled' }); done('Order cancelled');
    },
    'coupon-toggle': code => { shop.update(d => { const c = d.coupons.find(x => x.code === code); if (c) c.active = !c.active; }); done('Coupon updated'); },
    'coupon-delete': code => { if (!confirm('Delete coupon ' + code + '?')) return; shop.update(d => { d.coupons = d.coupons.filter(x => x.code !== code); }); done('Coupon deleted'); },
    'review-tab': tab => { reviewTab = tab; done(); $('[data-act="review-tab"][data-id="' + tab + '"]').focus({ preventScroll: true }); },
    approve: id => { shop.moderate(id, 'approved'); done('Review approved'); },
    reject: id => { shop.moderate(id, 'rejected'); done('Review rejected'); },
    'redirect-delete': i => { shop.update(d => { d.redirects.splice(Number(i), 1); }); done('Redirect removed'); }
  };
  function printOnly(cls) {
    document.body.classList.add(cls);
    window.addEventListener('afterprint', () => document.body.classList.remove(cls), { once: true });
    window.print();
  }

  const num = v => (String(v).trim() === '' ? NaN : Number(v));
  const whole = v => Number.isInteger(num(v)) && num(v) >= 0;
  const forms = {
    signin: (form, v) => { setRole(v.role); render(true); },
    report: (form, v) => { report = { from: v.from, to: v.to, samples: !!v.samples }; done(); },
    filter: () => {},
    product: (form, v, id) => {
      if (!can('products')) return;
      const isNew = id === 'new', p = isNew ? null : find(id), errors = {};
      const text = k => String(v[k] || '').trim();
      if (!text('name')) errors.name = 'Enter the product name.';
      const patch = { name: text('name'), brand: text('brand') || null, segment: text('segment') || null, desc: text('desc') || null, warnings: text('warnings') || null, usage: text('usage') || null, storage: text('storage') || null, offer: text('offer') || null, needs: SP.needs.filter(n => v['need-' + n.id]).map(n => n.id), hidden: !!v.hidden };
      if (isNew) {
        const slug = (text('id') || text('name')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        if (!slug) errors[text('id') ? 'id' : 'name'] = 'Use letters or numbers.';
        else if (find(slug)) errors.id = 'Another product already uses this id.';
        if (!text('form')) errors.form = 'Enter the form.';
        if (!text('pack')) errors.pack = 'Enter the pack label.';
        if (!(num(v.mrp) > 0)) errors.mrp = 'Enter a price above 0.';
        if (!whole(v.stock)) errors.stock = 'Enter a whole number.';
        if (!SP.errors(form, errors)) return;
        const ingredients = text('ingredients').split(';').map(x => x.trim()).filter(Boolean);
        if (!shop.addProduct(Object.assign(patch, { id: slug, form: text('form'), ingredients: ingredients.length ? ingredients : null, stock: num(v.stock), packs: [{ id: 'unit', label: text('pack'), mrp: num(v.mrp), ptr: null, moq: 1 }] }))) return SP.toast('The product could not be added.');
        history.replaceState(null, '', '#product/' + slug);
        return done('Product added');
      }
      if (!p) return done();
      patch.mrp = {};
      retailPacks(p).forEach(k => {
        const value = num(v['mrp-' + k.id]);
        if (!(value > 0)) errors['mrp-' + k.id] = 'Enter a price above 0.';
        patch.mrp[k.id] = value;
      });
      if (!SP.errors(form, errors)) return;
      shop.editProduct(id, patch); done('Product saved');
    },
    stock: (form, v) => {
      const changed = $$('input[type=number]', form).filter(i => i.value !== i.defaultValue);
      const bad = changed.filter(i => !whole(i.value));
      if (!SP.errors(form, Object.fromEntries(bad.map(i => [i.name, 'Whole number, 0 or more.'])))) return;
      changed.forEach(i => shop.editProduct(i.name, { stock: num(i.value) }));
      done(changed.length ? 'Stock saved' : 'Nothing was changed');
    },
    import: (form, v) => { importText = v.csv.trim(); done(importText ? '' : 'Choose a file or paste CSV text first'); },
    status: (form, v, id) => { store.updateOrder(id, { status: v.status }); done('Status updated'); },
    refund: (form, v, id) => {
      const o = retailOrders().find(x => x.id === id), amount = num(v.amount), errors = {};
      if (!o || o.refund) return done();
      if (!(amount > 0 && amount <= o.total)) errors.amount = 'Enter an amount up to ' + money(o.total) + '.';
      if (!v.reason.trim()) errors.reason = 'Enter the reason.';
      if (!SP.errors(form, errors)) return;
      if (!confirm('Record a refund of ' + money(amount) + ' for ' + id + '?')) return;
      store.updateOrder(id, { status: 'Refunded', refund: { amount, reason: v.reason.trim(), date: shop.today() } });
      done('Refund recorded');
    },
    coupon: (form, v) => {
      const code = v.code.trim().toUpperCase(), value = num(v.value), min = num(v.min || 0), errors = {};
      if (!/^[A-Z0-9]{3,20}$/.test(code)) errors.code = '3 to 20 letters or numbers.';
      else if (shop.data.coupons.some(c => c.code === code)) errors.code = 'This code already exists.';
      if (!(value > 0) || (v.type === 'percent' && value > 100)) errors.value = v.type === 'percent' ? 'Enter 1 to 100.' : 'Enter an amount above 0.';
      if (!(min >= 0)) errors.min = 'Enter 0 or more.';
      if (!SP.errors(form, errors)) return;
      shop.update(d => { d.coupons.push({ code, type: v.type, value, min, active: true, sample: true }); });
      done('Coupon added');
    },
    delivery: (form, v) => {
      const fee = v.fee.trim() === '' ? null : num(v.fee), freeOver = num(v.freeOver), pins = v.pins.split(/[\s,]+/).filter(Boolean), errors = {};
      if (fee !== null && !(fee >= 0)) errors.fee = 'Enter 0 or more, or leave blank.';
      if (!(freeOver >= 0)) errors.freeOver = 'Enter 0 or more.';
      if (pins.some(x => !/^[1-9]\d{0,5}$/.test(x))) errors.pins = 'Each prefix is 1 to 6 digits and does not start with 0.';
      if (!SP.errors(form, errors)) return;
      shop.update(d => { d.shipping = { fee, freeOver, pinPrefixes: pins }; });
      done('Delivery settings saved');
    },
    pin: (form, v) => {
      shop.refresh();
      const pin = v.pin.trim();
      $('#pin-result').textContent = !/^[1-9]\d{5}$/.test(pin) ? 'Enter a 6-digit PIN code.' : store.delivers(pin) ? 'Delivery is available to ' + pin + '.' : 'No delivery to ' + pin + '.';
    },
    'seo-page': (form, v) => {
      const title = v.title.trim(), description = v.description.trim();
      shop.update(d => { if (title || description) d.seo[v.page] = { title, description }; else delete d.seo[v.page]; });
      done('Page saved');
    },
    'seo-product': (form, v) => { shop.editProduct(v.product, { seoTitle: v.seoTitle.trim(), seoDesc: v.seoDesc.trim() }); done('Product saved'); },
    redirect: (form, v) => {
      const from = v.from.trim(), to = v.to.trim(), errors = {};
      if (!/^\/\S*$/.test(from)) errors.from = 'Start with / and use no spaces.';
      else if (shop.data.redirects.some(r => r.from === from)) errors.from = 'This address already has a redirect.';
      if (!/^(\/|https:\/\/)\S*$/.test(to) || to === from) errors.to = 'Start with / or https://, and differ from the old address.';
      if (!SP.errors(form, errors)) return;
      shop.update(d => { d.redirects.push({ from, to }); });
      done('Redirect stored');
    },
    tech: (form, v) => { shop.update(d => { d.robots = v.robots; d.analytics = v.analytics.trim(); }); done('Saved (preview only)'); }
  };
  // Which screen each form and button belongs to, so a role change cannot be bypassed by a stale page.
  const OWNER = { product: 'products', stock: 'stock', import: 'import', 'apply-import': 'import', export: 'import', status: 'orders', refund: 'orders', cancel: 'orders', coupon: 'coupons', 'coupon-toggle': 'coupons', 'coupon-delete': 'coupons', delivery: 'delivery', approve: 'reviews', reject: 'reviews', 'seo-page': 'seo', 'seo-product': 'seo', redirect: 'seo', 'redirect-delete': 'seo', tech: 'seo', 'report-csv': 'reports' };
  const allowed = name => !OWNER[name] || can(OWNER[name]);

  SP.pages.admin = () => {
    const root = $('#admin');
    root.addEventListener('click', e => {
      const t = e.target.closest('[data-act]');
      if (!t || !allowed(t.dataset.act)) return;
      store.refresh(); shop.refresh();
      actions[t.dataset.act](t.dataset.id);
    });
    root.addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target, name = form.dataset.form;
      if (!allowed(name)) return render();
      store.refresh(); shop.refresh();
      forms[name](form, SP.values(form), form.dataset.id);
    });
    root.addEventListener('input', e => {
      const live = e.target.dataset.live;
      if (live === 'order-q') orderFilter.q = e.target.value;
      else if (live === 'customer-q') customerQuery = e.target.value;
      else return;
      $('#rows').innerHTML = live === 'order-q' ? orderRows() : customerRows();
    });
    root.addEventListener('change', e => {
      const el = e.target, live = el.dataset.live;
      if (el.id === 'csv-file' && el.files[0]) {
        const file = el.files[0];
        if (file.size > 1e6) return SP.toast('Choose a CSV file under 1 MB.');
        file.text().then(text => { importText = text; done(); }, () => SP.toast('The file could not be read.'));
      } else if (live === 'order-status') { orderFilter.status = el.value; $('#rows').innerHTML = orderRows(); }
      else if (live === 'seo-page' || live === 'seo-product') {
        if (live === 'seo-page') seoPage = el.value; else seoProduct = el.value;
        done(); $('[data-live="' + live + '"]').focus({ preventScroll: true });
      }
    });
    window.addEventListener('hashchange', () => { if (location.hash !== '#main') render(true); });
    render();
  };
})();
