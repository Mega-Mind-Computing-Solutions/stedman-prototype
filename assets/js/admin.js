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

  const RAIL = 'stedman.staff.rail';
  const railed = () => { try { return localStorage.getItem(RAIL) === '1'; } catch (e) { return false; } };
  const PANEL = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>';
  let memoryRole = null;
  const role = () => { let r = memoryRole; try { r = sessionStorage.getItem(SESSION); } catch (e) {} return ROLES[r] ? r : null; };
  const setRole = r => { memoryRole = r; try { if (r) sessionStorage.setItem(SESSION, r); else sessionStorage.removeItem(SESSION); } catch (e) {} };
  const can = screen => !!role() && (!ROLES[role()].screens || ROLES[role()].screens.includes(screen));

  /* ---------- Small helpers ---------- */
  // Icon paths from Lucide (lucide.dev), ISC licence.
  SP.addIcons({
    dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    swap: '<path d="m3 16 4 4 4-4"/><path d="M7 20V4"/><path d="m21 8-4-4-4 4"/><path d="M17 4v16"/>',
    clipboard: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><path d="M7.5 7.5h.01"/>',
    truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
    logout: '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    eyeoff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    rupee: '<path d="M6 3h12"/><path d="M6 8h12"/><path d="m6 13 8.5 8"/><path d="M6 13h3"/><path d="M9 13c6.667 0 6.667-10 0-10"/>',
    download: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>'
  });
  const icon = SP.icon;
  // Cells are HTML, so callers escape any text they put in them. attrs adds attributes to each row.
  const table = (heads, rows, numeric, attrs) => {
    const cls = i => ((numeric || []).includes(i) ? ' class="num"' : heads[i] === 'Actions' ? ' class="act"' : '');
    return '<div class="table-wrap"><table class="stackable"><thead><tr>' + heads.map((h, i) => '<th scope="col"' + cls(i) + '>' + h + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map((r, n) => '<tr' + (attrs ? ' ' + attrs[n] : '') + '>' + r.map((c, i) => '<td data-label="' + esc(heads[i]) + '"' + cls(i) + '>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  };
  const options = (list, chosen) => list.map(([v, label]) => '<option value="' + esc(v) + '"' + (String(v) === String(chosen) ? ' selected' : '') + '>' + esc(label) + '</option>').join('');
  const input = (name, label, value, attrs) => '<label>' + label + '<input name="' + name + '" value="' + esc(value) + '" ' + (attrs || '') + '></label>';
  const area = (name, label, value, attrs) => '<label class="wide">' + label + '<textarea name="' + name + '" ' + (attrs || '') + '>' + esc(value) + '</textarea></label>';
  const button = (act, id, label, cls) => '<button type="button" class="btn ' + (cls || 'secondary') + '" data-act="' + act + '" data-id="' + esc(id) + '">' + label + '</button>';
  const card = (title, body, extra) => '<section class="card stack">' + (title ? '<div class="adm-card-head"><h2>' + title + '</h2>' + (extra || '') + '</div>' : '') + body + '</section>';
  const badge = (text, cls) => '<span class="badge ' + (cls || '') + '">' + esc(text) + '</span>';
  const statusBadge = s => badge(s, 'dot ' + (s === 'Delivered' ? 'ok' : s === 'Cancelled' ? 'danger' : s === 'Refunded' ? 'warn' : s === 'Received' ? 'new' : ''));
  const count = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
  const link = (to, label, cls) => '<a class="btn ' + (cls || 'secondary') + '" href="#' + to + '">' + label + '</a>';
  // A search box, optional filter and a running count above a table. The search is typed by staff, so it is only ever read as text.
  const search = (label, value, attrs) => '<label class="search-box adm-search"><span class="sr-only">' + label + '</span>' + icon('search') + '<input type="search" placeholder="' + label + '" value="' + esc(value || '') + '" ' + attrs + '></label>';
  const none = (title, text) => '<div class="empty" data-none hidden>' + icon('search') + '<h2>' + title + '</h2><p class="muted">' + text + '</p></div>';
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
  // What a screen adds to the page heading: its own title (text), a line under it and buttons (HTML), and a way back.
  let page = {};
  let importText = '', report = { from: '', to: '', samples: true }, orderFilter = { status: '', q: '' }, reviewTab = 'pending', customerQuery = '', seoPage = 'home', seoProduct = '';
  const OPEN = ['Received', 'Confirmed', 'Packed'];

  const sampleButton = () => button('seed', '', 'Load sample orders');
  const tile = (label, value, ico, to) => (to ? '<a class="adm-tile" href="#' + to + '">' : '<div class="adm-tile">') + '<span class="adm-tile-ico">' + icon(ico) + '</span><span class="adm-tile-label">' + label + '</span><strong>' + value + '</strong>' + (to ? '<span class="adm-tile-go">Open' + icon('chev') + '</span></a>' : '</div>');
  const section = (title, help, body) => '<section class="card stack"><div><h2>' + title + '</h2>' + (help ? '<p class="small muted">' + help + '</p>' : '') + '</div>' + body + '</section>';
  const toolbar = (label, picks, total, noun) => '<div class="adm-toolbar">' + search(label, '', 'data-filter') + '<label class="adm-pick"><span class="sr-only">Show</span><select data-filter>' + options(picks, '') + '</select></label>' +
    '<p class="adm-count small muted" data-count role="status">' + total + ' of ' + total + ' ' + noun + '</p></div>';

  // One series of bars drawn with CSS. Every bar is also a list item that states its figures, and the line under the chart repeats the one pointed at.
  const niceMax = v => { const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
  function dayChart(days) {
    const top = niceMax(Math.max(...days.map(d => d.net)));
    const say = d => d.date + ': ' + money(sum([d], x => x.net)) + ' from ' + count(d.orders, 'order');
    const total = 'Total ' + money(sum(days, d => d.net)) + ' from ' + count(days.reduce((s, d) => s + d.orders, 0), 'order');
    return '<div class="adm-chart"><div class="adm-plot"><div class="adm-axis" aria-hidden="true"><span>' + money(top) + '</span><span>' + money(top / 2) + '</span><span>' + money(0) + '</span></div>' +
      '<ol class="adm-bars' + (days.length > 8 ? ' dense' : '') + '">' + days.map(d => '<li data-tip="' + esc(say(d)) + '"><span class="adm-bar" style="height:' + (d.net ? Math.max(2, Math.round(d.net / top * 100)) : 0) + '%"></span><span class="sr-only">' + esc(say(d)) + '</span><span class="adm-x" aria-hidden="true">' + esc(d.date.slice(0, 6)) + '</span></li>').join('') + '</ol></div>' +
      '<p class="adm-readout small" data-default="' + esc(total) + '">' + esc(total) + '</p></div>';
  }
  function lastDays(orders, n) {
    const now = new Date(), days = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      days.push({ key: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), date: String(d.getDate()).padStart(2, '0') + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(), orders: 0, net: 0, sample: false });
    }
    orders.forEach(o => { const d = days.find(x => x.key === isoDay(o.date)); if (d) { d.orders++; d.net += net(o); d.sample = d.sample || !!o.sample; } });
    return days;
  }

  view.dashboard = () => {
    const orders = retailOrders(), products = SP.allProducts;
    const open = orders.filter(o => OPEN.includes(o.status)).length, pending = shop.data.reviews.filter(r => r.status === 'pending').length;
    const out = products.filter(p => p.stock < 1).length, low = products.filter(p => p.stock < LOW_STOCK).length;
    page.sub = 'Signed in as ' + ROLES[role()].name + '.';
    // The first four figures a role may see are the headline tiles; the others sit in a short list.
    const figures = [['reports', 'Net sales', money(sum(orders, net)), 'rupee'], ['orders', 'Orders', orders.length, 'clipboard'], ['orders', 'To fulfil', open, 'box'], ['reviews', 'Reviews to approve', pending, 'star'],
      ['coupons', 'Active coupons', shop.data.coupons.filter(c => c.active).length, 'tag'], ['stock', 'Low stock (under ' + LOW_STOCK + ')', low, 'alert'], ['products', 'Hidden products', products.filter(p => p.hidden).length, 'eyeoff']].filter(f => can(f[0]));
    const todo = [['orders', open, count(open, 'order') + ' to confirm, pack or send', 'clipboard'], ['stock', out, count(out, 'product') + ' out of stock', 'alert'],
      ['stock', low - out, count(low - out, 'product') + ' low on stock (under ' + LOW_STOCK + ' packs)', 'box'], ['reviews', pending, count(pending, 'review') + ' waiting for approval', 'star']].filter(t => can(t[0]) && t[1] > 0);
    const row = (to, ico, text, value) => '<li><a href="#' + to + '">' + icon(ico) + '<span>' + text + '</span>' + (value == null ? '' : '<strong>' + value + '</strong>') + icon('chev') + '</a></li>';
    const attention = card('Needs attention', todo.length ? '<ul class="adm-list">' + todo.map(t => row(t[0], t[3], t[2])).join('') + '</ul>' : '<p class="adm-clear">' + icon('check') + 'Nothing needs attention right now.</p>');
    const glance = figures.length > 4 ? card('At a glance', '<ul class="adm-list">' + figures.slice(4).map(f => row(f[0], f[3], f[1], f[2])).join('') + '</ul>') : '';
    const days = lastDays(orders, 14);
    const chart = !can('reports') ? '' : card('Net sales, last 14 days', days.some(d => d.net > 0) ? dayChart(days) : SP.empty('chart', 'No sales in the last 14 days', 'Sales appear here after an order is placed in the shop.'),
      (days.some(d => d.sample) ? badge('Includes sample orders', 'plain') : '') + '<a class="adm-more" href="#reports">Sales reports</a>');
    const most = Math.max(1, ...SP.statuses.map(s => orders.filter(o => o.status === s).length));
    const byStatus = !can('orders') || !orders.length ? '' : card('Orders by status', '<ul class="adm-hbars">' + SP.statuses.map(s => {
      const n = orders.filter(o => o.status === s).length;
      return '<li>' + statusBadge(s) + '<span class="adm-hbar" aria-hidden="true"><span style="width:' + Math.round(n / most * 100) + '%"></span></span><strong>' + n + '</strong></li>';
    }).join('') + '</ul>');
    const recent = orders.slice().sort((a, b) => isoDay(b.date).localeCompare(isoDay(a.date))).slice(0, 5);
    const latest = !can('orders') ? '' : card('Recent orders', recent.length ? table(['Order', 'Date', 'Customer', 'Status', 'Total'], recent.map(o => [orderLink(o), esc(o.date), esc(buyerName(o)), statusBadge(o.status), money(o.total)]), [4])
      : SP.empty('clipboard', 'No orders yet', 'Place an order in the shop, or load sample orders.', sampleButton()), recent.length ? '<a class="adm-more" href="#orders">All orders</a>' : '');
    return '<div class="adm-tiles">' + figures.slice(0, 4).map(f => tile(f[1], f[2], f[3], f[0])).join('') + '</div>' +
      '<div class="adm-cols' + (chart || latest ? '' : ' even') + '">' + (chart || latest ? '<div class="stack">' + chart + latest + '</div>' : '') + '<div class="stack">' + attention + byStatus + glance + '</div></div>' +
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
    const r = reportData(), live = r.orders.filter(o => !stopped(o));
    page.sub = 'Sales, products and order status for the dates you choose.';
    page.actions = sampleButton() + button('report-csv', '', icon('download') + 'Export CSV') + button('print', '', icon('print') + 'Print');
    const filters = '<form data-form="report" class="card adm-filter no-print">' + input('from', 'From', report.from, 'type="date"') + input('to', 'To', report.to, 'type="date"') +
      '<label class="check"><input type="checkbox" name="samples"' + (report.samples ? ' checked' : '') + '>Include sample orders</label><button class="btn">Show</button></form>';
    if (!r.orders.length) return filters + SP.empty('chart', 'No orders in this range', 'Change the dates, or load sample orders.', sampleButton());
    const days = r.days.slice(0, 31).reverse();
    return filters + '<div class="adm-tiles">' + tile('Orders', r.orders.length, 'clipboard') + tile('Net sales', money(sum(r.orders, net)), 'rupee') + tile('Average order', money(live.length ? Math.round(sum(live, net) / live.length * 100) / 100 : 0), 'chart') +
      tile('Refunded', money(sum(r.orders, o => (o.refund ? o.refund.amount : 0))), 'swap') + tile('Cancelled', r.orders.filter(o => o.status === 'Cancelled').length, 'close') + '</div>' +
      card('Sales by day', (days.length > 1 && days.some(d => d.net > 0) ? dayChart(days) + (r.days.length > 31 ? '<p class="small muted">The chart shows the latest 31 days with orders. The table lists them all.</p>' : '') : '') +
        table(['Date', 'Orders', 'Net sales'], r.days.map(d => [esc(d.date), d.orders, money(sum([d], x => x.net))]), [1, 2]), r.orders.some(o => o.sample) ? badge('Includes sample orders', 'plain') : '') +
      '<div class="adm-two">' + card('Sales by product', table(['Product', 'Packs sold', 'Value'], r.products.map(p => [esc(p.name), p.qty, money(p.value)]), [1, 2]) + '<p class="small muted">Product value is before coupons and delivery, and leaves out cancelled and refunded orders.</p>') +
      card('Orders by status', table(['Status', 'Orders', 'Order value'], SP.statuses.map(s => [s, r.orders.filter(o => o.status === s)]).filter(x => x[1].length).map(([s, list]) => [statusBadge(s), list.length, money(sum(list, o => o.total))]), [1, 2])) + '</div>';
  };

  view.products = () => {
    const list = SP.allProducts;
    page.sub = count(list.length, 'product') + ', ' + list.filter(p => p.hidden).length + ' hidden from the shop.';
    page.actions = link('product/new', icon('plus') + 'Add product', 'primary');
    return '<div data-noun="products">' + toolbar('Search products', [['', 'All products'], ['shown', 'Shown in shop'], ['hidden', 'Hidden']], list.length, 'products') +
      '<div class="card flush">' + table(['Product', 'Brand', 'Segment', 'MRP', 'Shown in shop', 'Actions'], list.map(p => [
        '<a href="#product/' + p.id + '"><strong>' + esc(p.name) + '</strong></a>' + (p.offer ? ' ' + badge(p.offer, 'ok') : ''), esc(p.brand || '—'), esc(p.segment ? SP.segmentName(p.segment) : '—'),
        retailPacks(p).map(k => money(k.mrp)).join(' / ') || '—', p.hidden ? badge('Hidden', 'dot warn') : badge('Shown', 'dot ok'), link('product/' + p.id, 'Edit<span class="sr-only"> ' + esc(p.name) + '</span>', 'ghost')]), [3], list.map(p => 'data-tag="' + (p.hidden ? 'hidden' : 'shown') + '"')) +
      none('No products match', 'Try another search or filter.') + '</div></div>';
  };

  view.product = id => {
    const isNew = id === 'new', p = isNew ? { needs: [], packs: [] } : find(id);
    if (!p) return SP.empty('pill', 'Product not found', 'It may have been removed.', '<a class="btn" href="#products">All products</a>');
    const brands = SP.brands.concat(p.brand && !SP.brands.includes(p.brand) ? [p.brand] : []);
    page.title = isNew ? 'New product' : p.name;
    page.back = ['products', 'Back to products'];
    page.sub = isNew ? '' : p.hidden ? badge('Hidden from the shop', 'dot warn') : badge('Shown in the shop', 'dot ok');
    return '<form data-form="product" data-id="' + esc(id) + '" class="adm-form" novalidate><div class="adm-cols"><div class="stack">' +
      section('Basics', '', '<div class="fields">' + input('name', 'Name', p.name, 'required') +
        (isNew ? input('id', 'Web address id (optional)', '', 'placeholder="made from the name"') + input('form', 'Form, such as Tablets', '') : '') +
        '<label>Brand<select name="brand">' + options([['', 'No brand']].concat(brands.map(b => [b, b])), p.brand || '') + '</select></label>' +
        '<label>Segment<select name="segment">' + options([['', 'Not stated']].concat(SP.segments.map(s => [s.id, s.name])), p.segment || '') + '</select></label></div>') +
      section('Price and pack', '', '<div class="fields">' + (isNew ? input('pack', 'Pack label, such as 100 ml bottle', '') + input('mrp', 'MRP (₹)', '', 'type="number" min="0.01" step="0.01"') + input('stock', 'Stock (packs)', 0, 'type="number" min="0" step="1"')
        : retailPacks(p).map(k => input('mrp-' + k.id, 'MRP (₹), ' + esc(k.label), k.mrp, 'type="number" min="0.01" step="0.01"')).join('')) +
        input('offer', 'Offer label (shown only, price unchanged)', p.offer || '', 'maxlength="30"') + '</div>') +
      section('Product text', 'Enter only text approved by Stedman. Leave a field blank while approved text is awaited.', '<div class="fields">' + (isNew ? '<div class="wide">' + input('ingredients', 'Ingredients, separated by ;', '') + '</div>' : '') +
        area('desc', 'Description', p.desc || '') + area('warnings', 'Warnings', p.warnings || '') + area('usage', 'Usage', p.usage || '') + area('storage', 'Storage', p.storage || '') + '</div>') +
      '</div><div class="stack">' +
      section('Visibility', '', '<label class="check"><input type="checkbox" name="hidden"' + (p.hidden ? ' checked' : '') + '>Hide from the shop</label>') +
      section('Needs', 'Where the product appears under Shop by need.', '<fieldset class="stack"><legend class="sr-only">Needs</legend>' + SP.needs.map(n => '<label class="check"><input type="checkbox" name="need-' + n.id + '"' + (p.needs.includes(n.id) ? ' checked' : '') + '>' + esc(n.name) + '</label>').join('') + '</fieldset>') +
      '</div></div><div class="adm-save"><button class="btn">' + (isNew ? 'Add product' : 'Save changes') + '</button><a class="btn ghost" href="#products">Cancel</a></div></form>';
  };

  view.stock = () => {
    const list = SP.allProducts, level = p => (p.stock < 1 ? 'out' : p.stock < LOW_STOCK ? 'low' : 'ok');
    page.sub = 'Sample quantities, counted in packs of any size. Only the numbers you change are saved.';
    return '<div data-noun="products">' + toolbar('Search products', [['', 'All stock levels'], ['out', 'Out of stock'], ['low', 'Low (under ' + LOW_STOCK + ')'], ['ok', 'In stock']], list.length, 'products') +
      '<form data-form="stock" class="adm-form" novalidate><div class="card flush">' + table(['Product', 'Status', 'Stock'], list.map(p => ['<strong>' + esc(p.name) + '</strong>', p.stock < 1 ? badge('Out of stock', 'dot danger') : p.stock < LOW_STOCK ? badge('Low', 'dot warn') : badge('In stock', 'dot ok'),
        '<input type="number" min="0" step="1" name="' + p.id + '" value="' + p.stock + '" aria-label="Stock of ' + esc(p.name) + '">']), null, list.map(p => 'data-tag="' + level(p) + '"')) +
      none('No products match', 'Try another search or stock level.') + '</div><div class="adm-save"><button class="btn">Save stock</button></div></form></div>';
  };

  view.import = () => {
    const step = (n, title) => '<span class="adm-step" aria-hidden="true">' + n + '</span>' + title;
    let preview = '';
    if (importText) {
      const plan = planImport(importText);
      preview = plan.error ? '<p class="alert error" role="alert">' + esc(plan.error) + '</p>'
        : card(step(3, 'Preview'), '<p role="status">' + plan.rows.length + ' rows read, ' + plan.rows.filter(r => r.errors.length).length + ' with errors, ' + plan.changes.length + ' products to add or update.</p>' +
          table(['Line', 'Id', 'Result'], plan.rows.map(r => [r.line, esc(r.id || '—'), r.errors.length ? '<span class="field-error">' + esc(r.result) + '</span>' : esc(r.result)])) +
          '<div class="row">' + (plan.changes.length ? button('apply-import', '', 'Apply ' + plan.changes.length + ' change' + (plan.changes.length === 1 ? '' : 's'), 'primary') : '') + button('clear-import', '', 'Clear') + '</div>');
    }
    page.sub = 'Move the product list to a spreadsheet and back.';
    return card(step(1, 'Export'), '<p class="small muted">One row for each retail pack. Edit in a spreadsheet and import it again.</p><div class="row">' + button('export', '', icon('download') + 'Download product CSV') + '</div>') +
      '<form data-form="import" class="card stack"><div class="adm-card-head"><h2>' + step(2, 'Import') + '</h2></div><p class="small muted">Columns: ' + COLUMNS.join(', ') + '. A blank cell leaves the value unchanged. Separate needs and ingredients with ;. Nothing changes until you apply the preview.</p>' +
      '<label>CSV file<input type="file" id="csv-file" accept=".csv,text/csv"></label>' + area('csv', 'Or paste CSV text', importText, 'class="code" spellcheck="false"') +
      '<div class="row"><button class="btn">Preview</button></div></form>' + preview;
  };

  const orderRows = () => {
    const all = retailOrders(), q = orderFilter.q.toLowerCase();
    const list = all.filter(o => (!orderFilter.status || o.status === orderFilter.status) && (o.id + ' ' + buyerName(o)).toLowerCase().includes(q));
    if (!all.length) return SP.empty('clipboard', 'No orders yet', 'Place an order in the shop, or load sample orders.', sampleButton());
    if (!list.length) return SP.empty('search', 'No orders match', 'Try another search or status.', button('clear-filters', '', 'Clear filters'));
    return '<p class="adm-count small muted" role="status">' + list.length + ' of ' + all.length + ' orders</p>' +
      table(['Order', 'Date', 'Customer', 'Payment', 'Status', 'Total', 'Actions'], list.map(o => [orderLink(o), esc(o.date), esc(buyerName(o)), esc(o.payment || '—'), statusBadge(o.status), money(o.total),
        link('order/' + encodeURIComponent(o.id), 'View<span class="sr-only"> order ' + esc(o.id) + '</span>', 'ghost')]), [5]);
  };
  view.orders = () => {
    page.sub = 'Find an order, then open it to change its status, print or refund.';
    page.actions = sampleButton();
    return '<form data-form="filter" class="adm-toolbar">' + search('Search by order number or customer', orderFilter.q, 'name="q" data-live="order-q"') +
      '<label class="adm-pick"><span class="sr-only">Status</span><select name="status" data-live="order-status">' + options([['', 'All statuses']].concat(SP.statuses.map(s => [s, s])), orderFilter.status) + '</select></label></form>' +
      '<div class="card flush" id="rows">' + orderRows() + '</div>' + (store.allOrders().length > retailOrders().length ? '<p class="small muted">Trade orders are not shown: the trade portal is out of scope.</p>' : '');
  };

  function invoice(o) {
    const goods = o.subtotal - (o.discount || 0), taxable = goods / (1 + SP.rules.gstRate), b = o.buyer;
    const line = (k, v, cls) => '<div class="sum ' + (cls || '') + '"><span>' + k + '</span><span>' + v + '</span></div>';
    return '<section class="card stack" id="invoice"><div class="adm-card-head"><h2>Invoice</h2>' + badge((o.sample ? 'Sample, ' : 'Prototype, ') + 'not a valid tax invoice' + (stopped(o) ? ' · ' + o.status : ''), 'warn') + '</div>' +
      '<div class="fields small"><div><strong>' + esc(SP.company.name) + '</strong><br>' + esc(SP.company.address) + '<br>GSTIN ' + esc(SP.company.gstin) + ' (to be confirmed)<br>Drug licence ' + esc(SP.company.licence) + ' (to be confirmed)</div>' +
      '<div><strong>Bill to</strong><br>' + (b ? [b.name || b.contact, b.street, (b.city || '') + ' ' + (b.pin || '')].filter(x => x && x.trim()).map(esc).join('<br>') : esc(o.sample ? 'Sample customer (not a real person)' : 'Customer details were not saved')) + '</div>' +
      '<div><strong>Reference</strong> ' + esc(o.id) + '<br><strong>Date</strong> ' + esc(o.date) + '<br><strong>Payment choice</strong> ' + esc(o.payment || 'Not recorded') + '</div></div>' +
      table(['Item', 'HSN', 'Qty', 'MRP', 'Amount'], o.lines.map(l => [esc(l.name) + '<br><span class="small muted">' + esc(l.packLabel) + '</span>', esc((find(l.productId) || {}).hsn || 'Awaited'), l.qty, money(l.unit), money(l.unit * l.qty)]), [2, 3, 4]) +
      '<div class="stack adm-sums">' + line('Subtotal', money(o.subtotal)) + (o.discount ? line('Coupon ' + esc(o.coupon), '−' + money(o.discount)) : '') + (o.delivery != null ? line('Delivery', money(o.delivery)) : '') + line('Total', money(o.total), 'total') +
      line('Goods value before tax (included above)', money(Math.round(taxable * 100) / 100), 'small muted') + line('GST at ' + SP.rules.gstRate * 100 + '%, sample rate to be confirmed', money(Math.round((goods - taxable) * 100) / 100), 'small muted') +
      (o.refund ? line('Refund recorded', money(o.refund.amount)) : '') + '</div></section>';
  }

  view.order = id => {
    const o = retailOrders().find(x => x.id === id);
    if (!o) return SP.empty('clipboard', 'Order not found', 'It is not saved in this browser.', '<a class="btn" href="#orders">All orders</a>');
    const b = o.buyer || {};
    const flow = SP.statuses.filter(s => s !== 'Cancelled' && s !== 'Refunded');
    page.title = 'Order ' + o.id;
    page.back = ['orders', 'Back to orders'];
    page.sub = statusBadge(o.status) + (o.sample ? ' ' + badge('Sample', 'plain') : '') + ' <span>' + esc(o.date) + ' · ' + esc(buyerName(o)) + ' · ' + money(o.total) + '</span>';
    page.actions = button('print-invoice', o.id, icon('print') + 'Print invoice') + (stopped(o) ? '' : button('print-label', o.id, icon('print') + 'Print shipping label'));
    const manage = card('Manage', '<p class="row">Status ' + statusBadge(o.status) + '</p>' +
      (o.status === 'Refunded' ? '' : '<form data-form="status" data-id="' + esc(o.id) + '" class="stack"><label>' + (o.status === 'Cancelled' ? 'Reopen as' : 'Change status to') + '<select name="status">' + options(flow.map(s => [s, s]), o.status) + '</select></label><button class="btn">Update status</button></form>') +
      (o.history && o.history.length ? '<h3>History</h3><ol class="timeline small">' + o.history.map(h => '<li class="done"><strong>' + esc(h.status) + '</strong><br><span class="muted">' + esc(h.date) + '</span></li>').join('') + '</ol>' : '') +
      (stopped(o) || o.status === 'Delivered' ? '' : '<div class="adm-danger-zone">' + button('cancel', o.id, 'Cancel order', 'secondary danger') + '</div>')) +
      (o.refund ? card('Refund', '<p>' + money(o.refund.amount) + ' recorded on ' + esc(o.refund.date) + '. Reason: ' + esc(o.refund.reason) + '</p><p class="small muted">No money has moved.</p>')
        : '<form data-form="refund" data-id="' + esc(o.id) + '" class="card stack" novalidate><h2>Refund</h2>' + input('amount', 'Amount (₹)', o.total, 'type="number" min="0.01" step="0.01"') + input('reason', 'Reason', '', 'maxlength="200"') + '<p class="small muted">Records the refund only. No payment gateway is connected.</p><button class="btn secondary">Record refund</button></form>');
    const label = '<section class="card stack" id="label"><h2 class="no-print">Shipping label</h2><div class="label-sheet"><p class="small"><strong>From</strong><br>' + esc(SP.company.name) + '<br>' + esc(SP.company.address) + '</p><p><strong>To</strong><br>' +
      (o.buyer ? [b.name || b.contact, b.street, b.city, b.pin && 'PIN ' + b.pin, b.phone && 'Phone ' + b.phone].filter(Boolean).map(esc).join('<br>') : 'No delivery address saved (' + (o.sample ? 'sample order' : 'order ' + esc(o.id)) + ')') +
      '</p><p><strong>Order ' + esc(o.id) + '</strong><br><span class="small">' + o.lines.reduce((s, l) => s + l.qty, 0) + ' packs · ' + esc(o.payment || '') + ' · Sample label, no courier booked</span></p></div></section>';
    return '<div class="adm-cols"><div class="stack">' + invoice(o) + (stopped(o) ? '' : label) + '</div><div class="stack no-print">' + manage + '</div></div>';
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
    const all = customers(), q = customerQuery.toLowerCase();
    const list = all.filter(c => (c.name + ' ' + c.contact).toLowerCase().includes(q));
    if (!all.length) return SP.empty('users', 'No customers yet', 'Customers appear after an order or a sign-in in this browser.');
    if (!list.length) return SP.empty('search', 'No customers match', 'Try another name, phone number or email.', button('clear-filters', '', 'Clear search'));
    return '<p class="adm-count small muted" role="status">' + list.length + ' of ' + all.length + ' customers</p>' +
      table(['Name', 'Phone or email', 'Account', 'Orders', 'Spent'], list.map(c => ['<strong>' + esc(c.name || 'Not given') + '</strong>', esc(c.contact || '—'), c.account ? badge('Signed up', 'dot ok') : badge('Guest', 'plain'),
        '<div>' + (c.orders.map(orderLink).join('<br>') || 'None') + '</div>', money(sum(c.orders, net))]), [4]);
  };
  view.customers = () => {
    page.sub = 'People who ordered or signed in, in this browser.';
    return '<form data-form="filter" class="adm-toolbar">' + search('Search by name, phone or email', customerQuery, 'name="q" data-live="customer-q"') + '</form><div class="card flush" id="rows">' + customerRows() + '</div>';
  };

  view.coupons = () => {
    page.sub = 'Codes that shoppers can enter in the cart.';
    return '<div class="adm-cols"><div class="card flush">' + (shop.data.coupons.length ? table(['Code', 'Discount', 'Minimum order', 'State', 'Actions'], shop.data.coupons.map(c => [
      '<strong class="adm-code">' + esc(c.code) + '</strong>' + (c.sample ? ' ' + badge('Sample', 'plain') : ''), c.type === 'percent' ? c.value + '%' : money(c.value), money(c.min || 0),
      c.active ? badge('Active', 'dot ok') : badge('Off', 'dot warn'), '<div class="adm-acts">' + button('coupon-toggle', c.code, (c.active ? 'Turn off' : 'Turn on') + '<span class="sr-only"> ' + esc(c.code) + '</span>') + button('coupon-delete', c.code, 'Delete<span class="sr-only"> ' + esc(c.code) + '</span>', 'ghost danger') + '</div>']), [1, 2])
      : SP.empty('tag', 'No coupons', 'Add one with the form.')) + '</div>' +
      '<form data-form="coupon" class="card stack" novalidate><h2>New coupon</h2><div class="fields">' + input('code', 'Code', '', 'maxlength="20" autocapitalize="characters"') +
      '<label>Type<select name="type"><option value="percent">Percent off</option><option value="flat">Rupees off</option></select></label>' + input('value', 'Value', '', 'type="number" min="0.01" step="0.01"') + input('min', 'Minimum order (₹)', 0, 'type="number" min="0" step="1"') + '</div><div class="row"><button class="btn">Add coupon</button></div></form></div>';
  };

  view.delivery = () => {
    const s = shop.data.shipping;
    page.sub = 'Sample rates. No shipping partner is connected.';
    return '<div class="adm-cols"><form data-form="delivery" class="card stack" novalidate><h2>Rates and areas</h2><div class="fields">' +
      input('fee', 'Delivery fee (₹), blank for "confirmed with order"', s.fee == null ? '' : s.fee, 'type="number" min="0" step="1"') + input('freeOver', 'Free delivery above (₹)', s.freeOver, 'type="number" min="0" step="1"') +
      area('pins', 'PIN code prefixes you deliver to, separated by commas. Blank accepts every PIN code.', s.pinPrefixes.join(', '), 'inputmode="numeric"') + '</div><div class="row"><button class="btn">Save delivery settings</button></div></form>' +
      '<form data-form="pin" class="card stack" novalidate><h2>Check a PIN code</h2><p class="small muted">See whether the saved areas cover an address.</p>' + input('pin', 'PIN code', '', 'inputmode="numeric" maxlength="6"') + '<div class="row"><button class="btn secondary">Check</button></div><p id="pin-result" role="status"></p></form></div>';
  };

  view.reviews = () => {
    const list = shop.data.reviews.filter(r => r.status === reviewTab);
    page.sub = 'A review shows in the shop only after it is approved.';
    return '<div class="adm-seg" role="group" aria-label="Show reviews">' + [['pending', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([k, label]) =>
      '<button type="button" aria-pressed="' + (k === reviewTab) + '" data-act="review-tab" data-id="' + k + '">' + label + ' <span class="adm-pill">' + shop.data.reviews.filter(r => r.status === k).length + '</span></button>').join('') + '</div>' +
      (list.length ? list.map(r => { const n = Math.max(0, Math.min(5, Math.round(Number(r.rating)) || 0)); return '<article class="card stack"><div class="adm-card-head"><div><strong>' + esc((find(r.productId) || {}).name || r.productId) + '</strong><div class="small muted">' + esc(r.name || 'No name') + ' · ' + esc(r.date) + '</div></div>' +
        '<span class="adm-stars"><span aria-hidden="true">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span> ' + Number(r.rating) + ' out of 5</span></div><p>' + esc(r.text) + '</p><div class="row">' +
        (r.status === 'approved' ? '' : button('approve', r.id, icon('check') + 'Approve', 'primary')) + (r.status === 'rejected' ? '' : button('reject', r.id, 'Reject')) + '</div></article>'; }).join('')
        : SP.empty('star', 'Nothing here', 'Reviews that shoppers send from this browser appear here.'));
  };

  view.seo = () => {
    const d = shop.data, pg = d.seo[seoPage] || {};
    if (!find(seoProduct)) seoProduct = SP.allProducts[0].id;
    const p = find(seoProduct), set = Object.keys(d.seo);
    const preview = '<span class="badge warn">Preview only</span>';
    page.sub = 'Search titles and descriptions, redirects and the robots file.';
    return '<div class="adm-two"><form data-form="seo-page" class="card stack"><h2>Page titles and descriptions</h2><label>Page<select name="page" data-live="seo-page">' + options(Object.entries(PAGES), seoPage) + '</select></label>' +
      input('title', 'Title (blank keeps the built-in one)', pg.title || '', 'maxlength="70"') + area('description', 'Meta description', pg.description || '', 'maxlength="160"') +
      '<div class="row"><button class="btn">Save page</button></div>' + (set.length ? '<p class="small muted">Changed pages: ' + set.map(k => esc(PAGES[k] || k)).join(', ') + '</p>' : '') +
      '<p class="small muted">Applied in this browser only. Search engines read the built files, not these settings.</p></form>' +
      '<form data-form="seo-product" class="card stack"><h2>Product titles and descriptions</h2><label>Product<select name="product" data-live="seo-product">' + options(SP.allProducts.map(x => [x.id, x.name]), seoProduct) + '</select></label>' +
      input('seoTitle', 'Search title', p.seoTitle, 'maxlength="70"') + area('seoDesc', 'Search description', p.seoDesc, 'maxlength="160"') + '<div class="row"><button class="btn">Save product</button></div></form></div>' +
      '<div class="adm-two"><section class="card stack"><div class="adm-card-head"><h2>301 redirects</h2>' + preview + '</div><p class="small muted">A static site cannot send redirects. The list is stored for the real build.</p>' +
      (d.redirects.length ? table(['From', 'To', 'Actions'], d.redirects.map((r, i) => [esc(r.from), esc(r.to), button('redirect-delete', i, 'Remove<span class="sr-only"> redirect from ' + esc(r.from) + '</span>', 'ghost danger')])) : '<p class="adm-clear">No redirects yet.</p>') +
      '<form data-form="redirect" class="fields" novalidate>' + input('from', 'Old address, such as /old-page', '') + input('to', 'New address', '') + '<div class="row wide"><button class="btn secondary">Add redirect</button></div></form></section>' +
      '<form data-form="tech" class="card stack" novalidate><div class="adm-card-head"><h2>Robots file and analytics</h2>' + preview + '</div><p class="small muted">Stored only. This prototype keeps its own robots.txt, which blocks search engines, and sends nothing to any analytics service.</p>' +
      area('robots', 'robots.txt', d.robots, 'class="code" spellcheck="false"') + input('analytics', 'Analytics ID', d.analytics, 'maxlength="40" autocomplete="off"') + '<div class="row"><button class="btn secondary">Save</button></div></form></div>';
  };

  /* ---------- Frame, routing and actions ---------- */
  const GROUPS = [['Overview', ['dashboard', 'reports']], ['Catalogue', ['products', 'stock', 'import']], ['Sales', ['orders', 'customers', 'delivery']], ['Marketing', ['coupons', 'reviews', 'seo']]];
  const ICON = { dashboard: 'dashboard', reports: 'chart', products: 'pill', stock: 'box', import: 'swap', orders: 'clipboard', customers: 'users', delivery: 'truck', coupons: 'tag', reviews: 'star', seo: 'globe' };
  const ROLE_ICON = { admin: 'shield', catalogue: 'pill', orders: 'clipboard', marketing: 'tag' };
  const brand = '<img src="assets/img/stedman-s.png" alt="" width="46" height="32"><span><strong>Stedman</strong><small>Staff admin</small></span>';

  function render(moved) {
    const root = $('#admin');
    store.refresh(); shop.refresh();
    let [screen, id] = location.hash.slice(1).split('/');
    screen = screen || 'dashboard';
    try { id = id && decodeURIComponent(id); } catch (e) { id = ''; }
    const parent = screen === 'product' ? 'products' : screen === 'order' ? 'orders' : screen;
    if (!role()) {
      document.title = 'Staff sign-in · Stedman admin';
      root.innerHTML = '<div class="adm-signin"><div class="adm-signin-card"><div class="adm-signin-brand on-navy"><div class="adm-brand">' + brand + '</div><p>Products, stock, orders, customers, coupons, reviews and search settings for the online shop.</p>' + badge('Prototype', 'warn') + '</div>' +
        '<form data-form="signin" class="stack"><h1>Staff sign-in</h1><p class="alert warn small">Demonstration only. There is no password and no real security: choose a role to see what it can open. Changes stay in this browser.</p><fieldset class="stack"><legend>Role</legend>' +
        Object.entries(ROLES).map(([k, r], i) => '<label class="option"><input type="radio" name="role" value="' + k + '"' + (i ? '' : ' checked') + '><span>' + r.name + '<br><span class="small muted">' + r.note + '</span></span>' + icon(ROLE_ICON[k]) + '</label>').join('') +
        '</fieldset><button class="btn block">Enter the demo admin' + icon('arrow') + '</button><a class="btn ghost" href="index.html">Back to the shop</a></form></div></div>';
      return;
    }
    const known = Object.prototype.hasOwnProperty.call(SCREENS, parent) && Object.prototype.hasOwnProperty.call(view, screen);
    page = { title: '', sub: '', actions: '', back: null };
    const body = !known ? SP.empty('search', 'No such screen', 'Choose one from the menu.', '<a class="btn" href="#dashboard">Dashboard</a>')
      : !can(parent) ? SP.empty('shield', 'Not allowed for your role', ROLES[role()].name + ' cannot open ' + SCREENS[parent] + '.', '<a class="btn" href="#dashboard">Dashboard</a>')
        : view[screen](id);
    const title = page.title || (known ? SCREENS[parent] : 'Page not found');
    document.title = title + ' · Stedman admin';
    const orders = retailOrders();
    const waiting = { orders: orders.filter(o => OPEN.includes(o.status)).length, reviews: shop.data.reviews.filter(r => r.status === 'pending').length, stock: SP.allProducts.filter(p => p.stock < LOW_STOCK).length };
    const item = k => '<li><a href="#' + k + '"' + (k === parent ? ' aria-current="page"' : '') + ' title="' + SCREENS[k] + '">' + icon(ICON[k]) + '<span>' + SCREENS[k] + '</span>' + (waiting[k] ? '<span class="adm-pill">' + waiting[k] + '<span class="sr-only"> to look at</span></span>' : '') + '</a></li>';
    const nav = label => '<nav class="adm-nav" aria-label="' + label + '">' + GROUPS.map(([name, keys]) => (keys.some(can) ? '<p>' + name + '</p><ul>' + keys.filter(can).map(item).join('') + '</ul>' : '')).join('') + '</nav>';
    const who = '<div class="adm-who">' + icon(ROLE_ICON[role()]) + '<span><strong>' + ROLES[role()].name + '</strong><small>' + ROLES[role()].note + '</small></span></div>';
    const group = (GROUPS.find(g => g[1].includes(parent)) || ['Admin'])[0];
    const tabs = ['dashboard', 'orders', 'products', 'stock', 'reviews', 'coupons', 'customers', 'reports'].filter(can).slice(0, 3);
    root.innerHTML = '<div class="adm' + (railed() ? ' rail' : '') + '">' +
      '<aside class="adm-side on-navy no-print"><a class="adm-brand" href="#dashboard">' + brand + '</a>' + nav('Admin') + who + '</aside>' +
      '<div class="adm-main"><div class="adm-top no-print"><a class="adm-brand" href="#dashboard" aria-label="Stedman staff admin, dashboard"><img src="assets/img/stedman-s.png" alt="" width="46" height="32"></a>' +
      '<button type="button" class="icon-btn adm-rail-btn" data-act="rail" aria-expanded="' + !railed() + '" aria-label="' + (railed() ? 'Expand' : 'Collapse') + ' sidebar" title="' + (railed() ? 'Expand' : 'Collapse') + ' sidebar">' + PANEL + '</button>' +
      '<nav class="adm-crumb" aria-label="Breadcrumb"><ol><li>' + group + '</li>' + (page.title && known ? '<li><a href="#' + parent + '">' + SCREENS[parent] + '</a></li>' : '') + '<li aria-current="page">' + esc(title) + '</li></ol></nav>' +
      badge('Prototype', 'warn') + '<a class="btn ghost adm-wide" href="index.html">' + icon('external') + 'View shop</a><span class="adm-wide">' + button('signout', '', icon('logout') + 'Sign out') + '</span></div>' +
      '<div class="adm-page' + (moved ? ' enter' : '') + '">' + (page.back ? '<a class="adm-back no-print" href="#' + page.back[0] + '">' + icon('back') + page.back[1] + '</a>' : '') +
      '<div class="adm-head"><div><h1 tabindex="-1">' + esc(title) + '</h1>' + (page.sub ? '<p class="adm-sub muted">' + page.sub + '</p>' : '') + '</div>' + (page.actions ? '<div class="row no-print">' + page.actions + '</div>' : '') + '</div>' + body + '</div></div>' +
      '<nav class="bottom-nav adm-tabs no-print" aria-label="Quick links">' + tabs.map(k => '<a href="#' + k + '"' + (k === parent ? ' aria-current="page"' : '') + '>' + icon(ICON[k]) + SCREENS[k] + '</a>').join('') +
      '<button type="button" data-act="menu" aria-haspopup="dialog">' + icon('menu') + 'Menu</button></nav>' +
      '<dialog class="drawer" id="adm-menu" aria-label="Admin menu"><div class="head"><h2>Menu</h2><button type="button" class="icon-btn" data-act="menu-close" aria-label="Close menu">' + icon('close') + '</button></div>' +
      '<div class="body">' + nav('All screens') + '</div><div class="tail stack">' + who + '<div class="row"><a class="btn secondary" href="index.html">' + icon('external') + 'View shop</a>' + button('signout', '', icon('logout') + 'Sign out') + '</div></div></dialog></div>';
    if (moved) { window.scrollTo(0, 0); $('h1', root).focus({ preventScroll: true }); }
  }
  // Redraw after a change, keeping the place on the page.
  const done = message => { const y = window.scrollY; render(); window.scrollTo(0, y); const h = $('#admin h1'); if (h) h.focus({ preventScroll: true }); if (message) SP.toast(message); };

  // Asks before something that cannot be undone. A script that has replaced window.confirm (the browser tests do) is asked through it instead.
  function ask(q, yes) {
    const go = () => { store.refresh(); shop.refresh(); yes(); };
    const box = $('#adm-confirm');
    if (!box || !box.showModal || !/\[native code\]/.test(Function.prototype.toString.call(window.confirm))) { if (window.confirm(q.title + ' ' + q.text)) go(); return; }
    $('h2', box).textContent = q.title; $('p', box).textContent = q.text;
    $('[value=no]', box).textContent = q.no; $('[value=yes]', box).textContent = q.yes;
    box.returnValue = '';
    box.onclose = () => { if (box.returnValue === 'yes') go(); };
    box.showModal();
  }
  function filterRows(el) {
    const box = el.closest('[data-noun]'), q = $('input[data-filter]', box).value.trim().toLowerCase(), tag = $('select[data-filter]', box).value, rows = $$('tbody tr', box);
    const shown = rows.filter(r => { const hit = $('td', r).textContent.toLowerCase().includes(q) && (!tag || r.dataset.tag === tag); r.hidden = !hit; return hit; }).length;
    $('[data-count]', box).textContent = shown + ' of ' + rows.length + ' ' + box.dataset.noun;
    $('[data-none]', box).hidden = shown > 0;
    $('.table-wrap', box).hidden = !shown;
  }

  // The sidebar can shrink to icons; the choice is remembered. Nothing is redrawn, so typed fields stay.
  const actions = {
    rail: () => {
      const on = !railed(), b = $('.adm-rail-btn');
      try { localStorage.setItem(RAIL, on ? '1' : ''); } catch (e) {}
      $('.adm').classList.toggle('rail', on);
      b.setAttribute('aria-expanded', String(!on));
      b.title = (on ? 'Expand' : 'Collapse') + ' sidebar';
      b.setAttribute('aria-label', b.title);
    },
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
    cancel: id => ask({ title: 'Cancel order ' + id + '?', text: 'Stock for a real order goes back on the shelf.', yes: 'Cancel order', no: 'Keep order' }, () => { store.updateOrder(id, { status: 'Cancelled' }); done('Order cancelled'); }),
    menu: () => $('#adm-menu').showModal(),
    'menu-close': () => $('#adm-menu').close(),
    'clear-filters': () => { orderFilter = { status: '', q: '' }; customerQuery = ''; done(); },
    'coupon-toggle': code => { shop.update(d => { const c = d.coupons.find(x => x.code === code); if (c) c.active = !c.active; }); done('Coupon updated'); },
    'coupon-delete': code => ask({ title: 'Delete coupon ' + code + '?', text: 'Shoppers will no longer be able to use this code.', yes: 'Delete coupon', no: 'Keep coupon' }, () => { shop.update(d => { d.coupons = d.coupons.filter(x => x.code !== code); }); done('Coupon deleted'); }),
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
      const reason = v.reason.trim();
      ask({ title: 'Record a refund of ' + money(amount) + ' for ' + id + '?', text: 'The order is marked Refunded. No money moves in this prototype.', yes: 'Record refund', no: 'Go back' }, () => {
        store.updateOrder(id, { status: 'Refunded', refund: { amount, reason, date: shop.today() } });
        done('Refund recorded');
      });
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
      const menu = $('#adm-menu');
      if (menu && menu.open && (e.target === menu || e.target.closest('#adm-menu a'))) menu.close(); // a tap outside the panel, or on a link to the screen already open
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
      if ('filter' in e.target.dataset) return filterRows(e.target);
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
    // The line under a chart names the bar under the pointer or finger.
    root.addEventListener('pointerover', e => {
      const bar = e.target.closest('[data-tip]');
      $$('.adm-readout', root).forEach(line => { line.textContent = bar && line.parentNode.contains(bar) ? bar.dataset.tip : line.dataset.default; });
    });
    window.addEventListener('hashchange', () => { if (location.hash !== '#main') render(true); });
    render();
  };
})();
