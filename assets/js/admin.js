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
  const SCREENS = { dashboard: 'Dashboard', reports: 'Sales reports', products: 'Products', stock: 'Stock', import: 'Import and export', orders: 'Orders', customers: 'Customers', coupons: 'Coupons', delivery: 'Delivery', reviews: 'Reviews', seo: 'SEO', staff: 'Staff', profile: 'Profile' };
  const PAGES = { home: 'Home', products: 'Products', product: 'Product (default)', brands: 'Brands', needs: 'Shop by need', cart: 'Cart', checkout: 'Checkout', orders: 'Orders', login: 'Sign in', account: 'My account', about: 'About', quality: 'Quality', contact: 'Contact', faq: 'Questions', 'side-effects': 'Report a side effect', privacy: 'Privacy', terms: 'Terms', returns: 'Returns and refunds', shipping: 'Shipping', disclaimer: 'Medical disclaimer' };
  const LOW_STOCK = 10;

  const RAIL = 'stedman.staff.rail', FOLDED = 'stedman.staff.folded';
  const railed = () => { try { return localStorage.getItem(RAIL) === '1'; } catch (e) { return false; } };
  const PANEL = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>';
  const DENSITY = 'stedman.staff.density', THEME = 'stedman.staff.theme';
  const saved = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const keep = (key, value) => { try { localStorage.setItem(key, value); } catch (e) {} };
  const osDark = window.matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (saved(THEME) ? saved(THEME) === 'dark' : osDark.matches);
  const isCompact = () => saved(DENSITY) === 'compact';
  // Demo staff accounts, kept in this browser only. New and reset passwords are made by the app and are readable;
  // one a person chooses is kept only as a salted hash. Anyone using the browser can still change these records:
  // this shows the flow and protects nothing.
  const STAFF = 'stedman.staff.users';
  const newPass = () => 'demo-' + (1000 + crypto.getRandomValues(new Uint16Array(1))[0] % 9000);
  const seedStaff = () => Object.keys(ROLES).map(k => ({ id: k, name: ROLES[k].name, user: k, role: k, active: true, pass: newPass() }));
  let memoryStaff = null;
  const saveStaff = list => { memoryStaff = list; keep(STAFF, JSON.stringify(list)); };
  const staffList = () => {
    try {
      const list = JSON.parse(localStorage.getItem(STAFF));
      if (Array.isArray(list) && list.some(u => u && u.active && u.role === 'admin')) return list.filter(u => u && ROLES[u.role]);
    } catch (e) {}
    if (!memoryStaff) memoryStaff = seedStaff();
    keep(STAFF, JSON.stringify(memoryStaff));
    return memoryStaff;
  };
  const changeStaff = (id, patch) => saveStaff(staffList().map(u => (u.id === id ? Object.assign({}, u, patch) : u)));
  const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  const hashPass = async (pass, salt) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']), 256));
  const matches = async (u, typed) => (u.hash ? await hashPass(typed, u.salt) === u.hash : u.pass === typed.trim());
  let memoryRole = null;
  // The session holds a staff id. A deactivated or removed account is signed out on the next screen.
  const me = () => { let id = memoryRole; try { id = sessionStorage.getItem(SESSION); } catch (e) {} return id ? staffList().find(u => u.id === id && u.active) || null : null; };
  const role = () => (me() || {}).role || null;
  const setRole = id => { memoryRole = id; try { if (id) sessionStorage.setItem(SESSION, id); else sessionStorage.removeItem(SESSION); } catch (e) {} };
  const can = screen => !!role() && (screen === 'profile' || !ROLES[role()].screens || ROLES[role()].screens.includes(screen));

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
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    logout: '<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    eyeoff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    rupee: '<path d="M6 3h12"/><path d="M6 8h12"/><path d="m6 13 8.5 8"/><path d="M6 13h3"/><path d="M9 13c6.667 0 6.667-10 0-10"/>',
    download: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    rows: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M21 9H3"/><path d="M21 15H3"/>'
  });
  const icon = SP.icon;
  // Cells are HTML, so callers escape any text they put in them. attrs adds attributes to each row.
  // list makes the table sortable and paged: { key, values: sort values per row (null uses the cell text), ids, names and bulk: rows can be picked }.
  const slug = h => h.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const pickBox = (id, name) => '<label class="adm-tick"><input type="checkbox" data-pick value="' + esc(id) + '" aria-label="Select ' + esc(name) + '"></label>';
  const allBox = label => '<label class="adm-tick"><input type="checkbox" data-all aria-label="' + label + '"></label>';
  const bulkBar = acts => '<div class="adm-bulk no-print" data-bulk role="group" aria-label="Actions for selected rows" hidden><strong data-picked role="status"></strong>' +
    '<button type="button" class="btn ghost" data-act="pick-all" hidden></button>' + acts.map(([act, label]) => '<button type="button" class="btn secondary" data-act="' + act + '">' + label + '</button>').join('') +
    '<button type="button" class="btn ghost" data-act="pick-none">Clear selection</button></div>';
  const pager = '<nav class="adm-pager no-print" aria-label="Pages" hidden><button type="button" class="btn secondary" data-act="page" data-id="-1">Previous</button><span class="small muted" role="status"></span><button type="button" class="btn secondary" data-act="page" data-id="1">Next</button></nav>';
  const table = (heads, rows, numeric, attrs, list) => {
    const cls = i => ((numeric || []).includes(i) ? ' class="num"' : heads[i] === 'Actions' ? ' class="act"' : '');
    const sortable = i => !!list && heads[i] !== 'Actions';
    const pick = !!list && !!list.ids;
    const head = (h, i) => '<th scope="col"' + cls(i) + (sortable(i) ? ' aria-sort="none"' : '') + '>' + (pick && !i ? allBox('Select all on this page') : '') +
      (sortable(i) ? '<button type="button" class="adm-sort" data-act="sort" data-id="' + slug(h) + '">' + h + '<span aria-hidden="true"></span></button>' : h) + '</th>';
    const cell = (c, i, n) => {
      const v = list && list.values && list.values[n][i];
      return '<td data-label="' + esc(heads[i]) + '"' + cls(i) + (v == null ? '' : ' data-v="' + esc(v) + '"') + '>' + (pick && !i ? pickBox(list.ids[n], list.names[n]) : '') + c + '</td>';
    };
    const html = '<div class="table-wrap"><table class="stackable"><thead><tr>' + heads.map(head).join('') + '</tr></thead><tbody>' +
      rows.map((r, n) => '<tr' + (attrs ? ' ' + attrs[n] : '') + '>' + r.map((c, i) => cell(c, i, n)).join('') + '</tr>').join('') + '</tbody></table></div>';
    if (!list) return html;
    // A phone has no column headings, so it gets a list to sort with.
    const orders = heads.filter((h, i) => sortable(i)).flatMap(h => [[slug(h) + ':asc', h + ', ascending'], [slug(h) + ':desc', h + ', descending']]);
    const phone = '<div class="adm-phone no-print">' + (pick ? '<label class="check"><input type="checkbox" data-all>Select page</label>' : '') +
      '<label class="adm-pick"><span class="sr-only">Sort by</span><select data-sortpick>' + options([['', 'Default order']].concat(orders), '') + '</select></label></div>';
    return '<div class="adm-box" data-list="' + list.key + '">' + phone + (pick ? bulkBar(list.bulk) : '') + html + pager + '</div>';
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

  /* ---------- Address state and lists ---------- */
  // #screen/id?q=&f=&sort=&dir=&page= : filters, sort and page travel with the address, so a view can be shared and Back works.
  const PAGE_SIZE = 10;
  const address = () => {
    const hash = location.hash.slice(1), cut = hash.indexOf('?');
    return { path: (cut < 0 ? hash : hash.slice(0, cut)) || 'dashboard', params: new URLSearchParams(cut < 0 ? '' : hash.slice(cut + 1)) };
  };
  let here = 'dashboard', query = new URLSearchParams();
  const picked = new Set();
  const lastQuery = {}; // so the menu returns to a list as it was left
  const hrefTo = screen => '#' + screen + (lastQuery[screen] ? '?' + lastQuery[screen] : '');
  const q = () => query.get('q') || '';
  const param = (box, k) => query.get((box.dataset.list ? box.dataset.list + '.' : '') + k);
  const paramName = (box, k) => (box.dataset.list ? box.dataset.list + '.' : '') + k;
  const itemsOf = box => { const body = $('tbody', box); return body ? Array.from(body.rows) : $$(':scope > article', box); };
  const shownItems = box => itemsOf(box).filter(r => !r.hidden && !r.classList.contains('adm-off'));
  const compare = (a, b) => (a !== '' && b !== '' && !isNaN(a) && !isNaN(b) ? a - b : a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' }));

  // Sorts, filters and pages one list where it stands, so anything typed in a row is kept.
  function arrange(box) {
    const items = itemsOf(box);
    items.forEach((r, i) => { if (!r.dataset.i) r.dataset.i = i; });
    const sorts = $$('[data-act=sort]', box), by = sorts.find(b => b.dataset.id === param(box, 'sort')), dir = param(box, 'dir') === 'desc' ? -1 : 1;
    if ($('tbody', box)) {
      const value = r => { const c = r.cells[by.closest('th').cellIndex]; return c.dataset.v != null ? c.dataset.v : c.textContent.trim(); };
      items.sort((a, b) => (by ? compare(value(a), value(b)) * dir : 0) || a.dataset.i - b.dataset.i);
      items.forEach(r => r.parentNode.appendChild(r));
    }
    sorts.forEach(b => b.closest('th').setAttribute('aria-sort', b !== by ? 'none' : dir > 0 ? 'ascending' : 'descending'));
    const order = $('[data-sortpick]', box);
    if (order) order.value = by ? by.dataset.id + ':' + (dir > 0 ? 'asc' : 'desc') : '';
    const scope = box.closest('[data-noun]');
    if (scope) {
      const words = q().trim().toLowerCase(), pick = $('select[data-filter]', scope);
      const tag = pick ? pick.value : '';
      items.forEach(r => { r.hidden = !($('td', r).textContent.toLowerCase().includes(words) && (!tag || r.dataset.tag === tag)); });
    }
    const matched = items.filter(r => !r.hidden);
    const pages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE)), at = Math.min(pages, Math.max(1, parseInt(param(box, 'page'), 10) || 1));
    items.forEach(r => r.classList.remove('adm-off'));
    matched.forEach((r, i) => r.classList.toggle('adm-off', i < (at - 1) * PAGE_SIZE || i >= at * PAGE_SIZE));
    const nav = $('.adm-pager', box);
    if (nav) {
      nav.hidden = pages < 2;
      $('span', nav).textContent = 'Page ' + at + ' of ' + pages + ' · ' + matched.length + ' in all';
      const [prev, next] = $$('button', nav), held = document.activeElement;
      nav.dataset.page = at;
      prev.disabled = at <= 1; next.disabled = at >= pages;
      if ((held === prev || held === next) && held.disabled) (held === prev ? next : prev).focus();
    }
    if (scope) {
      $('[data-count]', scope).textContent = matched.length + ' of ' + items.length + ' ' + scope.dataset.noun;
      $('[data-none]', scope).hidden = matched.length > 0;
      $('.table-wrap', box).hidden = !matched.length;
    }
    // A row that has left the list (approved from its own card, say) is no longer selected.
    if ($('[data-bulk]', box)) {
      const present = new Set($$('[data-pick]', box).map(c => c.value));
      picked.forEach(id => { if (!present.has(id)) picked.delete(id); });
    }
    syncPicks(box);
  }
  function syncPicks(box) {
    const bar = $('[data-bulk]', box);
    if (!bar) return;
    $$('[data-pick]', box).forEach(c => { c.checked = picked.has(c.value); });
    const shown = shownItems(box), on = shown.filter(r => $('[data-pick]', r).checked).length, matched = itemsOf(box).filter(r => !r.hidden).length;
    $$('[data-all]', box).forEach(c => { c.checked = on > 0 && on === shown.length; c.indeterminate = on > 0 && on < shown.length; });
    bar.hidden = !picked.size;
    $('[data-picked]', bar).textContent = picked.size + ' selected';
    const all = $('[data-act=pick-all]', bar);
    all.hidden = !(on && on === shown.length && picked.size < matched);
    all.textContent = 'Select all ' + matched;
  }
  // With no list left to pick from (an emptied review tab, say), nothing stays picked.
  const arrangeAll = () => { if (!$('#admin [data-bulk]')) picked.clear(); $$('#admin [data-list]').forEach(arrange); };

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
  let importText = '', seoPage = 'home', seoProduct = '';
  const isDate = v => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '');
  const reportFilter = () => ({ from: isDate(query.get('from')), to: isDate(query.get('to')), samples: query.get('samples') !== '0' });
  const orderStatus = () => (SP.statuses.includes(query.get('f')) ? query.get('f') : '');
  const reviewTab = () => (['approved', 'rejected'].includes(query.get('f')) ? query.get('f') : 'pending');
  const OPEN = ['Received', 'Confirmed', 'Packed'];

  const sampleButton = () => button('seed', '', 'Load sample orders');
  const tile = (label, value, ico, to) => (to ? '<a class="adm-tile" href="#' + to + '">' : '<div class="adm-tile">') + '<span class="adm-tile-ico">' + icon(ico) + '</span><span class="adm-tile-label">' + label + '</span><strong>' + value + '</strong>' + (to ? '<span class="adm-tile-go">Open' + icon('chev') + '</span></a>' : '</div>');
  const section = (title, help, body) => '<section class="card stack"><div><h2>' + title + '</h2>' + (help ? '<p class="small muted">' + help + '</p>' : '') + '</div>' + body + '</section>';
  const toolbar = (label, picks, total, noun) => '<div class="adm-toolbar">' + search(label, q(), 'data-filter') + (picks ? '<label class="adm-pick"><span class="sr-only">Show</span><select data-filter>' + options(picks, query.get('f') || '') + '</select></label>' : '') +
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

  // A new password is pointed out until the screen changes; the sign-in page also lists demo passwords.
  let issued = null;
  const issuedNote = () => (issued ? '<div class="alert ok adm-issued" role="status" tabindex="-1"><strong>New password for ' + esc(issued.user) + ': <code>' + esc(issued.pass) + '</code></strong><br><span class="small">The old one no longer works. Demonstration only.</span></div>' : '');
  const roleSelect = current => '<label>Role<select name="staffrole">' + Object.entries(ROLES).map(([k, r]) => '<option value="' + k + '"' + (k === current ? ' selected' : '') + '>' + r.name + '</option>').join('') + '</select></label>';
  // The buttons sit far down their screens, so the new password is brought into view.
  const showIssued = () => { const n = $('.adm-issued'); if (n) { n.scrollIntoView({ block: 'center' }); n.focus({ preventScroll: true }); } };
  const lastAdmin = u => u.role === 'admin' && u.active && !staffList().some(x => x.id !== u.id && x.active && x.role === 'admin');

  view.staff = id => {
    const list = staffList(), notice = '<p class="alert warn small">Demonstration only, not secure. Staff added here exist only in this browser and cannot sign in on another device. Real staff logins need a server.</p>';
    if (id) {
      const u = list.find(x => x.id === id);
      if (!u) return SP.empty('users', 'No such staff member', 'Choose one from the list.', '<a class="btn" href="#staff">All staff</a>');
      page.title = u.name;
      page.back = ['staff', 'All staff'];
      return notice + issuedNote() + '<form data-form="staff-edit" data-id="' + esc(u.id) + '" class="card stack" novalidate><h2>Details</h2><div class="fields">' + input('fullname', 'Full name', u.name, 'maxlength="40"') + roleSelect(u.role) + '</div><p class="small muted">Username: ' + esc(u.user) + '</p><div class="row"><button type="submit" class="btn">Save changes</button></div></form>' +
        card('Access', '<p>' + badge(u.active ? 'Active' : 'Deactivated', u.active ? 'ok' : 'plain') + '</p><div class="row">' + button('staff-reset', u.id, 'Reset password') + (u.id === me().id ? '' : button('staff-toggle', u.id, u.active ? 'Deactivate' : 'Reactivate')) + '</div>');
    }
    return notice + issuedNote() + '<div class="card flush">' + table(['Name', 'Username', 'Role', 'Status', 'Last sign-in'], list.map(u => ['<a href="#staff/' + encodeURIComponent(u.id) + '">' + esc(u.name) + '</a>', esc(u.user), ROLES[u.role].name, badge(u.active ? 'Active' : 'Deactivated', u.active ? 'ok' : 'plain'), esc(u.last || 'Never')]), []) + '</div>' +
      '<form data-form="staff-add" class="card stack" novalidate><h2>Add staff</h2><div class="fields">' + input('fullname', 'Full name', '', 'maxlength="40" autocomplete="off"') + input('username', 'Username', '', 'maxlength="20" autocomplete="off" autocapitalize="none"') + roleSelect('orders') + '</div><p class="small muted">A demo password is made for them. It is shown after adding and listed on the sign-in page.</p><div class="row"><button type="submit" class="btn">Add staff</button></div></form>';
  };

  // Self-entered, kept per account in this browser.
  const PROFILE = 'stedman.staff.profile';
  const profiles = () => { try { return JSON.parse(localStorage.getItem(PROFILE)) || {}; } catch (e) { return {}; } };
  const myProfile = () => profiles()[(me() || {}).id] || {};
  const myName = () => myProfile().name || me().name;
  const saveMine = patch => keep(PROFILE, JSON.stringify(Object.assign(profiles(), { [me().id]: Object.assign(myProfile(), patch) })));

  view.profile = () => {
    const mine = ROLES[role()], p = myProfile(), open = Object.keys(SCREENS).filter(k => k !== 'profile' && can(k));
    page.sub = 'Demonstration only: this sign-in is not secure.';
    const toggle = (act, on, ic, label) => '<button type="button" class="btn secondary" data-act="' + act + '" aria-pressed="' + on + '">' + icon(ic) + label + '</button>';
    return card('', '<div class="adm-profile"><b class="ava" aria-hidden="true">' + SP.avatar({ name: myName(), id: '' }) + '</b><div><h2>' + esc(myName()) + '</h2><p class="muted">' + mine.name + ': ' + mine.note + '<br>Username: ' + esc(me().user) + '</p></div></div>') + issuedNote() +
      card('Your details', '<form data-form="profile" class="stack" novalidate><div class="fields">' + input('display', 'Display name (optional)', p.name || '', 'maxlength="40" autocomplete="nickname"') +
        '<label>Start screen after sign-in<select name="start">' + open.map(k => '<option value="' + k + '"' + (k === p.start ? ' selected' : '') + '>' + SCREENS[k] + '</option>').join('') + '</select></label></div>' +
        '<p class="small muted">Kept for your account in this browser only.</p><div class="row"><button type="submit" class="btn">Save profile</button></div></form>') +
      card('Notifications', '<form data-form="notify" class="stack">' + [['orders', 'Orders to handle'], ['reviews', 'Reviews to approve'], ['stock', 'Low stock']].filter(n => can(n[0])).map(n => '<label class="check"><input type="checkbox" name="' + n[0] + '"' + ((p.notify || {})[n[0]] === false ? '' : ' checked') + '><span>' + n[1] + '</span></label>').join('') + '<p class="small muted">Chooses what the bell shows. Nothing is sent by email or message.</p><div class="row"><button type="submit" class="btn secondary">Save notifications</button></div></form>') +
      card('Change password', '<form data-form="password" class="stack" novalidate><p class="alert warn small">Demonstration only, not secure. Make up a password for this demo; never use a real one.</p><div class="fields">' + input('current', 'Current password', '', 'type="password" autocomplete="off" maxlength="64"') + input('next', 'New password (at least 8 characters)', '', 'type="password" autocomplete="off" maxlength="64"') + input('confirm', 'Confirm new password', '', 'type="password" autocomplete="off" maxlength="64"') + '</div><div class="row"><button type="submit" class="btn secondary">Change password</button></div></form>') +
      card('Display', '<div class="row">' + toggle('theme', isDark(), 'moon', 'Dark mode') + toggle('density', isCompact(), 'rows', 'Compact rows') + '</div>') +
      '<p class="muted">This role can open: ' + open.map(k => SCREENS[k]).join(', ') + '.</p>' +
      '<div class="row">' + button('signout', '', icon('logout') + 'Sign out') + '</div>';
  };

  view.dashboard = () => {
    const orders = retailOrders(), products = SP.allProducts;
    const open = orders.filter(o => OPEN.includes(o.status)).length, pending = shop.data.reviews.filter(r => r.status === 'pending').length;
    const out = products.filter(p => p.stock < 1).length, low = products.filter(p => p.stock < LOW_STOCK).length;
    page.sub = 'Signed in as ' + esc(myName()) + (myName() !== ROLES[role()].name ? ' (' + ROLES[role()].name + ')' : '') + '.';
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
    const quick = [['products', 'product/new', 'Add product'], ['stock', 'stock', 'Update stock'], ['orders', 'orders', 'Manage orders'], ['coupons', 'coupons', 'Coupons'], ['reviews', 'reviews', 'Review queue'], ['reports', 'reports', 'Sales reports']].filter(a => can(a[0]));
    const actions = quick.length ? card('Quick actions', '<div class="row">' + quick.map(a => '<a class="btn secondary" href="#' + a[1] + '">' + a[2] + '</a>').join('') + '</div>') : '';
    const events = (can('orders') ? orders.flatMap(o => (o.history || [{ status: o.status, date: o.date }]).map(h => ({ date: h.date, text: 'Order ' + o.id + ': ' + h.status, to: 'order/' + encodeURIComponent(o.id), icon: 'clipboard' }))) : [])
      .concat(can('reviews') ? shop.data.reviews.map(r => ({ date: r.date, text: 'Review from ' + r.name + ': ' + r.status, to: 'reviews', icon: 'star' })) : [])
      .filter(e => e.date).sort((a, b) => isoDay(b.date).localeCompare(isoDay(a.date))).slice(0, 6);
    const activity = card('Recent activity', events.length ? '<ul class="adm-list">' + events.map(e => row(e.to, e.icon, esc(e.text) + '<br><span class="small muted">' + esc(e.date) + '</span>')).join('') + '</ul>' : '<p class="muted">Order updates and reviews appear here.</p>');
    return actions + '<div class="adm-tiles">' + figures.slice(0, 4).map(f => tile(f[1], f[2], f[3], f[0])).join('') + '</div>' +
      '<div class="adm-cols' + (chart || latest ? '' : ' even') + '">' + (chart || latest ? '<div class="stack">' + chart + latest + '</div>' : '') + '<div class="stack">' + attention + byStatus + glance + activity + '</div></div>' +
      '<p class="small muted">Figures come only from orders saved in this browser, including any marked Sample. Stock quantities are sample figures until Stedman supplies real ones.</p>';
  };

  function reportData() {
    const report = reportFilter();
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
    const r = reportData(), report = reportFilter(), live = r.orders.filter(o => !stopped(o));
    const byStatus = SP.statuses.map(s => [s, r.orders.filter(o => o.status === s)]).filter(x => x[1].length);
    page.sub = 'Sales, products and order status for the dates you choose.';
    page.actions = sampleButton() + button('report-csv', '', icon('download') + 'Export CSV') + button('print', '', icon('print') + 'Print');
    const filters = '<form data-form="report" class="card adm-filter no-print">' + input('from', 'From', report.from, 'type="date"') + input('to', 'To', report.to, 'type="date"') +
      '<label class="check"><input type="checkbox" name="samples"' + (report.samples ? ' checked' : '') + '>Include sample orders</label><button class="btn">Show</button></form>';
    if (!r.orders.length) return filters + SP.empty('chart', 'No orders in this range', 'Change the dates, or load sample orders.', sampleButton());
    const days = r.days.slice(0, 31).reverse();
    return filters + '<div class="adm-tiles">' + tile('Orders', r.orders.length, 'clipboard') + tile('Net sales', money(sum(r.orders, net)), 'rupee') + tile('Average order', money(live.length ? Math.round(sum(live, net) / live.length * 100) / 100 : 0), 'chart') +
      tile('Refunded', money(sum(r.orders, o => (o.refund ? o.refund.amount : 0))), 'swap') + tile('Cancelled', r.orders.filter(o => o.status === 'Cancelled').length, 'close') + '</div>' +
      card('Sales by day', (days.length > 1 && days.some(d => d.net > 0) ? dayChart(days) + (r.days.length > 31 ? '<p class="small muted">The chart shows the latest 31 days with orders. The table lists them all.</p>' : '') : '') +
        table(['Date', 'Orders', 'Net sales'], r.days.map(d => [esc(d.date), d.orders, money(sum([d], x => x.net))]), [1, 2], null, { key: 'day', values: r.days.map(d => [isoDay(d.date), d.orders, d.net]) }), r.orders.some(o => o.sample) ? badge('Includes sample orders', 'plain') : '') +
      '<div class="adm-two">' + card('Sales by product', table(['Product', 'Packs sold', 'Value'], r.products.map(p => [esc(p.name), p.qty, money(p.value)]), [1, 2], null, { key: 'sold', values: r.products.map(p => [p.name, p.qty, p.value]) }) + '<p class="small muted">Product value is before coupons and delivery, and leaves out cancelled and refunded orders.</p>') +
      card('Orders by status', table(['Status', 'Orders', 'Order value'], byStatus.map(([s, list]) => [statusBadge(s), list.length, money(sum(list, o => o.total))]), [1, 2], null,
        { key: 'status', values: byStatus.map(([s, list]) => [SP.statuses.indexOf(s), list.length, sum(list, o => o.total)]) })) + '</div>';
  };

  view.products = () => {
    const list = SP.allProducts;
    page.sub = count(list.length, 'product') + ', ' + list.filter(p => p.hidden).length + ' hidden from the shop.';
    page.actions = link('product/new', icon('plus') + 'Add product', 'primary');
    return '<div data-noun="products">' + toolbar('Search products', [['', 'All products'], ['shown', 'Shown in shop'], ['hidden', 'Hidden']], list.length, 'products') +
      '<div class="card flush">' + table(['Product', 'Brand', 'Segment', 'MRP', 'Shown in shop', 'Actions'], list.map(p => [
        '<a href="#product/' + p.id + '"><strong>' + esc(p.name) + '</strong></a>' + (p.offer ? ' ' + badge(p.offer, 'ok') : ''), esc(p.brand || '—'), esc(p.segment ? SP.segmentName(p.segment) : '—'),
        retailPacks(p).map(k => money(k.mrp)).join(' / ') || '—', p.hidden ? badge('Hidden', 'dot warn') : badge('Shown', 'dot ok'), link('product/' + p.id, 'Edit<span class="sr-only"> ' + esc(p.name) + '</span>', 'ghost')]), [3], list.map(p => 'data-tag="' + (p.hidden ? 'hidden' : 'shown') + '"'),
        { key: '', values: list.map(p => [p.name, null, null, retailPacks(p).length ? retailPacks(p)[0].mrp : '', null]), ids: list.map(p => p.id), names: list.map(p => p.name), bulk: [['bulk-hide', 'Hide from shop'], ['bulk-show', 'Show in shop']] }) +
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
        '<input type="number" min="0" step="1" name="' + p.id + '" value="' + p.stock + '" aria-label="Stock of ' + esc(p.name) + '">']), null, list.map(p => 'data-tag="' + level(p) + '"'), { key: '', values: list.map(p => [p.name, p.stock < 1 ? 0 : p.stock < LOW_STOCK ? 1 : 2, p.stock]) }) +
      none('No products match', 'Try another search or stock level.') + '</div><div class="adm-save"><button class="btn">Save stock</button></div></form></div>';
  };

  view.import = () => {
    const step = (n, title) => '<span class="adm-step" aria-hidden="true">' + n + '</span>' + title;
    let preview = '';
    if (importText) {
      const plan = planImport(importText);
      preview = plan.error ? '<p class="alert error" role="alert">' + esc(plan.error) + '</p>'
        : card(step(3, 'Preview'), '<p role="status">' + plan.rows.length + ' rows read, ' + plan.rows.filter(r => r.errors.length).length + ' with errors, ' + plan.changes.length + ' products to add or update.</p>' +
          table(['Line', 'Id', 'Result'], plan.rows.map(r => [r.line, esc(r.id || '—'), r.errors.length ? '<span class="field-error">' + esc(r.result) + '</span>' : esc(r.result)]), null, null, { key: '' }) +
          '<div class="row">' + (plan.changes.length ? button('apply-import', '', 'Apply ' + plan.changes.length + ' change' + (plan.changes.length === 1 ? '' : 's'), 'primary') : '') + button('clear-import', '', 'Clear') + '</div>');
    }
    page.sub = 'Move the product list to a spreadsheet and back.';
    return card(step(1, 'Export'), '<p class="small muted">One row for each retail pack. Edit in a spreadsheet and import it again.</p><div class="row">' + button('export', '', icon('download') + 'Download product CSV') + '</div>') +
      '<form data-form="import" class="card stack"><div class="adm-card-head"><h2>' + step(2, 'Import') + '</h2></div><p class="small muted">Columns: ' + COLUMNS.join(', ') + '. A blank cell leaves the value unchanged. Separate needs and ingredients with ;. Nothing changes until you apply the preview.</p>' +
      '<label>CSV file<input type="file" id="csv-file" accept=".csv,text/csv"></label>' + area('csv', 'Or paste CSV text', importText, 'class="code" spellcheck="false"') +
      '<div class="row"><button class="btn">Preview</button></div></form>' + preview;
  };

  const orderRows = () => {
    const all = retailOrders(), words = q().toLowerCase(), status = orderStatus();
    const list = all.filter(o => (!status || o.status === status) && (o.id + ' ' + buyerName(o)).toLowerCase().includes(words));
    if (!all.length) return SP.empty('clipboard', 'No orders yet', 'Place an order in the shop, or load sample orders.', sampleButton());
    if (!list.length) return SP.empty('search', 'No orders match', 'Try another search or status.', button('clear-filters', '', 'Clear filters'));
    return '<p class="adm-count small muted" role="status">' + list.length + ' of ' + all.length + ' orders</p>' +
      table(['Order', 'Date', 'Customer', 'Payment', 'Status', 'Total', 'Actions'], list.map(o => [orderLink(o), esc(o.date), esc(buyerName(o)), esc(o.payment || '—'), statusBadge(o.status), money(o.total),
        link('order/' + encodeURIComponent(o.id), 'View<span class="sr-only"> order ' + esc(o.id) + '</span>', 'ghost')]), [5], null,
        { key: '', values: list.map(o => [o.id, isoDay(o.date), null, null, SP.statuses.indexOf(o.status), o.total]), ids: list.map(o => o.id), names: list.map(o => 'order ' + o.id), bulk: [['bulk-advance', 'Advance to next status']] });
  };
  view.orders = () => {
    page.sub = 'Find an order, then open it to change its status, print or refund.';
    page.actions = sampleButton();
    return '<form data-form="filter" class="adm-toolbar">' + search('Search by order number or customer', q(), 'name="q" data-live="order-q"') +
      '<label class="adm-pick"><span class="sr-only">Status</span><select name="status" data-live="order-status">' + options([['', 'All statuses']].concat(SP.statuses.map(s => [s, s])), orderStatus()) + '</select></label></form>' +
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
    const all = customers(), words = q().toLowerCase();
    const list = all.filter(c => (c.name + ' ' + c.contact).toLowerCase().includes(words));
    if (!all.length) return SP.empty('users', 'No customers yet', 'Customers appear after an order or a sign-in in this browser.');
    if (!list.length) return SP.empty('search', 'No customers match', 'Try another name, phone number or email.', button('clear-filters', '', 'Clear search'));
    return '<p class="adm-count small muted" role="status">' + list.length + ' of ' + all.length + ' customers</p>' +
      table(['Name', 'Phone or email', 'Account', 'Orders', 'Spent'], list.map(c => ['<strong>' + esc(c.name || 'Not given') + '</strong>', esc(c.contact || '—'), c.account ? badge('Signed up', 'dot ok') : badge('Guest', 'plain'),
        '<div>' + (c.orders.map(orderLink).join('<br>') || 'None') + '</div>', money(sum(c.orders, net))]), [4], null,
        { key: '', values: list.map(c => [c.name || 'Not given', null, null, c.orders.length, sum(c.orders, net)]) });
  };
  view.customers = () => {
    page.sub = 'People who ordered or signed in, in this browser.';
    return '<form data-form="filter" class="adm-toolbar">' + search('Search by name, phone or email', q(), 'name="q" data-live="customer-q"') + '</form><div class="card flush" id="rows">' + customerRows() + '</div>';
  };

  view.coupons = () => {
    page.sub = 'Codes that shoppers can enter in the cart.';
    const codes = shop.data.coupons;
    return '<div class="adm-cols"><div class="stack" data-noun="coupons">' + (codes.length ? toolbar('Search coupons', null, codes.length, 'coupons') : '') + '<div class="card flush">' + (codes.length ? table(['Code', 'Discount', 'Minimum order', 'State', 'Actions'], codes.map(c => [
      '<strong class="adm-code">' + esc(c.code) + '</strong>' + (c.sample ? ' ' + badge('Sample', 'plain') : ''), c.type === 'percent' ? c.value + '%' : money(c.value), money(c.min || 0),
      c.active ? badge('Active', 'dot ok') : badge('Off', 'dot warn'), '<div class="adm-acts">' + button('coupon-toggle', c.code, (c.active ? 'Turn off' : 'Turn on') + '<span class="sr-only"> ' + esc(c.code) + '</span>') + button('coupon-delete', c.code, 'Delete<span class="sr-only"> ' + esc(c.code) + '</span>', 'ghost danger') + '</div>']), [1, 2], null,
        { key: '', values: codes.map(c => [c.code, c.value, c.min || 0, null]), ids: codes.map(c => c.code), names: codes.map(c => c.code), bulk: [['bulk-enable', 'Turn on'], ['bulk-disable', 'Turn off']] }) + none('No coupons match', 'Try another code.')
      : SP.empty('tag', 'No coupons', 'Add one with the form.')) + '</div></div>' +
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
    const tab = reviewTab(), list = shop.data.reviews.filter(r => r.status === tab);
    page.sub = 'A review shows in the shop only after it is approved.';
    return '<div class="adm-seg" role="group" aria-label="Show reviews">' + [['pending', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([k, label]) =>
      '<button type="button" aria-pressed="' + (k === tab) + '" data-act="review-tab" data-id="' + k + '">' + label + ' <span class="adm-pill">' + shop.data.reviews.filter(r => r.status === k).length + '</span></button>').join('') + '</div>' +
      (list.length ? '<div class="adm-box stack" data-list=""><label class="check"><input type="checkbox" data-all>Select page</label>' + bulkBar(tab === 'pending' ? [['bulk-approve', 'Approve'], ['bulk-reject', 'Reject']] : tab === 'approved' ? [['bulk-reject', 'Reject']] : [['bulk-approve', 'Approve']]) +
      list.map(r => { const n = Math.max(0, Math.min(5, Math.round(Number(r.rating)) || 0)); return '<article class="card stack"><div class="adm-card-head"><div class="adm-picked">' + pickBox(r.id, 'review by ' + (r.name || 'no name')) + '<div><strong>' + esc((find(r.productId) || {}).name || r.productId) + '</strong><div class="small muted">' + esc(r.name || 'No name') + ' · ' + esc(r.date) + '</div></div></div>' +
        '<span class="adm-stars"><span aria-hidden="true">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span> ' + Number(r.rating) + ' out of 5</span></div><p>' + esc(r.text) + '</p><div class="row">' +
        (r.status === 'approved' ? '' : button('approve', r.id, icon('check') + 'Approve', 'primary')) + (r.status === 'rejected' ? '' : button('reject', r.id, 'Reject')) + '</div></article>'; }).join('') + pager + '</div>'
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
      (d.redirects.length ? table(['From', 'To', 'Actions'], d.redirects.map(r => [esc(r.from), esc(r.to), button('redirect-delete', r.from, 'Remove<span class="sr-only"> redirect from ' + esc(r.from) + '</span>', 'ghost danger')]), null, null, { key: 'redirect' }) : '<p class="adm-clear">No redirects yet.</p>') +
      '<form data-form="redirect" class="fields" novalidate>' + input('from', 'Old address, such as /old-page', '') + input('to', 'New address', '') + '<div class="row wide"><button class="btn secondary">Add redirect</button></div></form></section>' +
      '<form data-form="tech" class="card stack" novalidate><div class="adm-card-head"><h2>Robots file and analytics</h2>' + preview + '</div><p class="small muted">Stored only. This prototype keeps its own robots.txt, which blocks search engines, and sends nothing to any analytics service.</p>' +
      area('robots', 'robots.txt', d.robots, 'class="code" spellcheck="false"') + input('analytics', 'Analytics ID', d.analytics, 'maxlength="40" autocomplete="off"') + '<div class="row"><button class="btn secondary">Save</button></div></form></div>';
  };

  /* ---------- Frame, routing and actions ---------- */
  const GROUPS = [['Overview', ['dashboard', 'reports']], ['Catalogue', ['products', 'stock', 'import']], ['Sales', ['orders', 'customers', 'delivery']], ['Marketing', ['coupons', 'reviews', 'seo']], ['Admin', ['staff']]];
  const ICON = { dashboard: 'dashboard', reports: 'chart', products: 'pill', stock: 'box', import: 'swap', orders: 'clipboard', customers: 'users', delivery: 'truck', coupons: 'tag', reviews: 'star', seo: 'globe', staff: 'users', profile: 'users' };
  const brand = '<img src="assets/img/stedman-s.png" alt="" width="46" height="32"><span><strong>Stedman</strong><small>Staff admin</small></span>';

  function render(moved) {
    const root = $('#admin');
    store.refresh(); shop.refresh();
    const at = address();
    if (at.path !== here) { picked.clear(); issued = null; }
    here = at.path; query = at.params;
    let [screen, id] = here.split('/');
    try { id = id && decodeURIComponent(id); } catch (e) { id = ''; }
    const parent = screen === 'product' ? 'products' : screen === 'order' ? 'orders' : screen;
    applyLooks();
    if (!role()) {
      document.title = 'Staff sign-in · Stedman admin';
      root.innerHTML = '<div class="adm-signin"><div class="adm-signin-card"><div class="adm-signin-brand on-navy"><div class="adm-brand">' + brand + '</div><p>Products, stock, orders, customers, coupons, reviews and search settings for the online shop.</p>' + badge('Prototype', 'warn') + '</div>' +
        '<form data-form="signin" class="stack" novalidate><b class="ava adm-face" aria-hidden="true">' + SP.avatar(null) + '</b><h1>Staff sign-in</h1><p class="alert warn small">Demonstration only, not secure. Use a demo password or one made up for this demo; never a real one. Accounts stay in this browser.</p>' +
        input('username', 'Username', 'admin', 'autocomplete="off" autocapitalize="none"') + input('password', 'Password', (staffList().find(u => u.user === 'admin' && u.active) || {}).pass || '', 'type="password" autocomplete="off"') +
        '<button class="btn block">Sign in (demo)' + icon('arrow') + '</button>' +
        '<details class="adm-demo"><summary>Show demo passwords</summary><ul class="small">' + staffList().filter(u => u.active).map(u => '<li><strong>' + esc(u.user) + '</strong> ' + (u.pass ? esc(u.pass) : '<em>their own password</em>') + ' (' + ROLES[u.role].name + ')</li>').join('') + '</ul>' + button('staff-restore', '', 'Reset demo staff', 'ghost') + '</details>' +
        '<a class="btn ghost" href="index.html">Back to the shop</a></form></div></div>';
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
    const item = k => '<li><a href="' + esc(hrefTo(k)) + '"' + (k === parent ? ' aria-current="page"' : '') + ' title="' + SCREENS[k] + '">' + icon(ICON[k]) + '<span>' + SCREENS[k] + '</span>' + (waiting[k] ? '<span class="adm-pill">' + waiting[k] + '<span class="sr-only"> to look at</span></span>' : '') + '</a></li>';
    const folded = (saved(FOLDED) || '').split(',');
    const nav = label => '<nav class="adm-nav" aria-label="' + label + '">' + GROUPS.map(([name, keys]) => (keys.some(can) ? '<details data-group="' + name + '"' + (railed() || keys.includes(parent) || !folded.includes(name) ? ' open' : '') + '><summary>' + name + '</summary><ul>' + keys.filter(can).map(item).join('') + '</ul></details>' : '')).join('') + '</nav>';
    const face = SP.avatar({ name: myName(), id: '' });
    const who = '<a class="adm-who" href="#profile" title="Profile"' + (parent === 'profile' ? ' aria-current="page"' : '') + '><b class="ava" aria-hidden="true">' + face + '</b><span><strong>' + esc(myName()) + '</strong><small>' + (myName() !== ROLES[role()].name ? ROLES[role()].name : ROLES[role()].note) + '</small></span></a>';
    const group = (GROUPS.find(g => g[1].includes(parent)) || ['Admin'])[0];
    if (known && !id) lastQuery[screen] = query.toString();
    const looks = '<button type="button" class="icon-btn" data-act="theme" aria-pressed="' + isDark() + '" aria-label="Dark mode" title="Dark mode">' + icon('moon') + '</button>' +
      '<button type="button" class="icon-btn" data-act="density" aria-pressed="' + isCompact() + '" aria-label="Compact rows" title="Compact rows">' + icon('rows') + '</button>';
    const tabs = ['dashboard', 'orders', 'products', 'stock', 'reviews', 'coupons', 'customers', 'reports'].filter(can).slice(0, 3);
    const wants = myProfile().notify || {};
    const notes = [['orders', waiting.orders, count(waiting.orders, 'order') + ' to handle'], ['reviews', waiting.reviews, count(waiting.reviews, 'review') + ' to approve'], ['stock', waiting.stock, count(waiting.stock, 'product') + ' low on stock']].filter(n => can(n[0]) && n[1] > 0 && wants[n[0]] !== false);
    const bell = '<details class="adm-menu"><summary class="icon-btn" aria-label="Notifications, ' + notes.length + '">' + icon('bell') + (notes.length ? '<span class="count">' + notes.length + '</span>' : '') + '</summary><div class="adm-pop"><strong>Notifications</strong>' +
      (notes.length ? notes.map(n => '<a href="#' + n[0] + '">' + n[2] + '</a>').join('') : '<p class="small muted">Nothing needs attention.</p>') + '</div></details>';
    const account = '<details class="adm-menu"><summary class="icon-btn" aria-label="Account menu for ' + esc(myName()) + '"><b class="ava" aria-hidden="true">' + face + '</b></summary><div class="adm-pop"><strong>' + esc(myName()) + '</strong><span class="small muted">' + ROLES[role()].name + '</span><a href="#profile">Profile and settings</a><a href="index.html">View shop</a></div></details>';
    root.innerHTML = '<div class="adm' + (railed() ? ' rail' : '') + '">' +
      '<aside class="adm-side on-navy no-print"><a class="adm-brand" href="#dashboard">' + brand + '</a>' + nav('Admin') + who + '</aside>' +
      '<div class="adm-main"><div class="adm-top no-print"><a class="adm-brand" href="#dashboard" aria-label="Stedman staff admin, dashboard"><img src="assets/img/stedman-s.png" alt="" width="46" height="32"></a>' +
      '<button type="button" class="icon-btn adm-rail-btn" data-act="rail" aria-expanded="' + !railed() + '" aria-label="' + (railed() ? 'Expand' : 'Collapse') + ' sidebar" title="' + (railed() ? 'Expand' : 'Collapse') + ' sidebar">' + PANEL + '</button>' +
      '<nav class="adm-crumb" aria-label="Breadcrumb"><ol><li>' + group + '</li>' + (page.title && known ? '<li><a href="#' + parent + '">' + SCREENS[parent] + '</a></li>' : '') + '<li aria-current="page">' + esc(title) + '</li></ol></nav>' +
      badge('Prototype', 'warn') + '<button type="button" class="icon-btn" data-act="find" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" aria-label="Search everything" title="Search everything (Ctrl+K)">' + icon('search') + '</button><span class="adm-wide">' + looks + '</span><a class="btn ghost adm-wide" href="index.html">' + icon('external') + 'View shop</a>' + bell + account + '</div>' +
      '<div class="adm-page' + (moved ? ' enter' : '') + '">' + (page.back ? '<a class="adm-back no-print" href="' + esc(hrefTo(page.back[0])) + '">' + icon('back') + page.back[1] + '</a>' : '') +
      '<div class="adm-head"><div><h1 tabindex="-1">' + esc(title) + '</h1>' + (page.sub ? '<p class="adm-sub muted">' + page.sub + '</p>' : '') + '</div>' + (page.actions ? '<div class="row no-print">' + page.actions + '</div>' : '') + '</div>' + body + '</div></div>' +
      '<nav class="bottom-nav adm-tabs no-print" aria-label="Quick links">' + tabs.map(k => '<a href="#' + k + '"' + (k === parent ? ' aria-current="page"' : '') + '>' + icon(ICON[k]) + SCREENS[k] + '</a>').join('') +
      '<button type="button" data-act="menu" aria-haspopup="dialog">' + icon('menu') + 'Menu</button></nav>' +
      '<dialog class="drawer" id="adm-menu" aria-label="Admin menu"><div class="head"><h2>Menu</h2><button type="button" class="icon-btn" data-act="menu-close" aria-label="Close menu">' + icon('close') + '</button></div>' +
      '<div class="body">' + nav('All screens') + '</div><div class="tail stack">' + who + '<div class="row adm-looks">' + looks + '</div><div class="row"><a class="btn secondary" href="index.html">' + icon('external') + 'View shop</a></div></div></dialog></div>';
    arrangeAll();
    if (moved) { window.scrollTo(0, 0); $('h1', root).focus({ preventScroll: true }); }
  }
  // Theme and density sit on the page root, outside what is redrawn.
  function applyLooks() {
    document.documentElement.classList.toggle('adm-dark', isDark());
    document.body.classList.toggle('adm-compact', isCompact());
    $$('[data-act=theme]').forEach(b => b.setAttribute('aria-pressed', String(isDark())));
    $$('[data-act=density]').forEach(b => b.setAttribute('aria-pressed', String(isCompact())));
  }

  /* ---------- Unsaved changes ---------- */
  // Forms that only look something up have nothing to lose.
  const LOOKUPS = ['report', 'filter', 'signin', 'pin'];
  const fields = () => $$('#admin form[data-form] [name]').filter(el => !LOOKUPS.includes(el.closest('form').dataset.form) && !el.dataset.live && el.type !== 'file');
  const changedField = el => (el.type === 'checkbox' || el.type === 'radio' ? el.checked !== el.defaultChecked
    : el.tagName === 'SELECT' ? el.selectedIndex !== Math.max(0, Array.from(el.options).findIndex(o => o.defaultSelected))
      : el.value !== el.defaultValue);
  const dirty = () => fields().some(changedField);
  const DISCARD = { title: 'Discard unsaved changes?', text: 'What you typed on this screen has not been saved.', yes: 'Discard changes', no: 'Keep editing' };
  const fieldKey = el => [el.closest('form').dataset.form, el.closest('form').dataset.id, el.name].join('|');

  // Redraw after a change, keeping the place on the page and anything typed in other forms (skip names the form just used).
  const done = (message, skip) => {
    const y = window.scrollY;
    const drafts = new Map(fields().filter(el => el.closest('form').dataset.form !== skip && changedField(el)).map(el => [fieldKey(el), el.type === 'checkbox' ? el.checked : el.value]));
    render();
    fields().forEach(el => { const k = fieldKey(el); if (drafts.has(k)) el[el.type === 'checkbox' ? 'checked' : 'value'] = drafts.get(k); });
    window.scrollTo(0, y);
    const h = $('#admin h1'); if (h) h.focus({ preventScroll: true });
    if (message) SP.toast(message);
  };

  // Shows the address in the list already on screen; reports and review tabs are drawn again.
  function applyQuery(next) {
    const moved = k => (query.get(k) || '') !== (next.get(k) || '');
    const narrowed = ['q', 'f', 'from', 'to', 'samples'].some(moved), redraw = ['f', 'from', 'to', 'samples'].some(moved);
    query = next;
    if (narrowed) picked.clear();
    if (!role()) return;
    const screen = here.split('/')[0];
    if (lastQuery[screen] != null) lastQuery[screen] = query.toString();
    if ((screen === 'reports' && redraw) || (screen === 'reviews' && redraw)) return done();
    const text = $('#admin input[data-filter], #admin input[data-live]');
    if (text && text.value !== q()) text.value = q();
    const pick = $('#admin select[data-filter], #admin select[data-live="order-status"]');
    if (pick) { pick.value = query.get('f') || ''; if (pick.selectedIndex < 0) pick.selectedIndex = 0; }
    const rows = $('#rows');
    if (rows && narrowed) rows.innerHTML = screen === 'orders' ? orderRows() : customerRows();
    $$('#admin a[href^="#' + screen + '"]').forEach(a => { if (a.closest('.adm-nav, .adm-tabs')) a.setAttribute('href', hrefTo(screen)); });
    arrangeAll();
  }
  // at numbers the history entries, so a refused Back or link can be stepped back over.
  let at = 0, undoing = 0, forced = false;
  function setQuery(changes, push) {
    const next = new URLSearchParams(query);
    Object.entries(changes).forEach(([k, v]) => { if (v) next.set(k, v); else next.delete(k); });
    const hash = '#' + here + (next.toString() ? '?' + next : '');
    if (hash === location.hash) return;
    if (push) history.pushState({ n: ++at }, '', hash); else history.replaceState({ n: at }, '', hash);
    applyQuery(next);
  }
  function onAddress() {
    if (location.hash === '#main') return;
    let n = history.state && history.state.n;
    if (n == null) { n = at + 1; history.replaceState({ n }, ''); }
    if (undoing) {
      const step = undoing; undoing = 0;
      return ask(DISCARD, () => { forced = true; history.go(step); });
    }
    const next = address();
    if (next.path !== here && !forced && role() && dirty()) { undoing = n - at; return history.go(-undoing); }
    forced = false; at = n;
    if (next.path !== here) return render(true);
    if (next.params.toString() !== query.toString()) applyQuery(next.params);
  }

  /* ---------- Undo ---------- */
  // For changes that can be put back exactly. run puts them back and returns what to say.
  let undo = null, undoTimer;
  const hideUndo = () => { clearTimeout(undoTimer); undo = null; const bar = $('#adm-undo'); bar.classList.remove('on'); $('span', bar).textContent = ''; };
  const waitUndo = () => { clearTimeout(undoTimer); undoTimer = setTimeout(hideUndo, 10000); };
  function offerUndo(message, screen, run, byKeyboard) {
    done();
    const bar = $('#adm-undo');
    undo = { screen, run };
    $('#toast').textContent = '';
    $('span', bar).textContent = message;
    bar.classList.add('on');
    waitUndo();
    if (byKeyboard) $('[data-undo]', bar).focus({ preventScroll: true });
  }
  // Each change records only what it altered, so work saved meanwhile (here or in another tab) stays.
  function setHidden(ids, hidden, byKeyboard) {
    const before = ids.filter(id => find(id) && find(id).hidden !== hidden).map(id => { const e = shop.data.edits[id]; return { id, had: !!e && 'hidden' in e, was: e && e.hidden }; });
    if (!before.length) return done('Nothing to change');
    before.forEach(b => shop.editProduct(b.id, { hidden }));
    offerUndo(count(before.length, 'product') + (hidden ? ' hidden from the shop' : ' shown in the shop'), 'products', () => {
      shop.update(d => before.forEach(b => {
        const e = d.edits[b.id];
        if (!e || e.hidden !== hidden) return;
        if (b.had) e.hidden = b.was; else { delete e.hidden; if (!Object.keys(e).length) delete d.edits[b.id]; }
      }));
      return 'Undone';
    }, byKeyboard);
  }
  // Sets one field on the listed rows of a saved collection (reviews by id, coupons by code).
  function setField(screen, list, key, ids, field, value, said, byKeyboard) {
    const before = shop.data[list].filter(x => ids.includes(x[key]) && x[field] !== value).map(x => ({ id: x[key], was: x[field] }));
    if (!before.length) return done('Nothing to change');
    const write = pick => shop.update(d => before.forEach(b => { const x = d[list].find(y => y[key] === b.id); if (x) pick(x, b); }));
    write(x => { x[field] = value; });
    offerUndo(said(before), screen, () => { write((x, b) => { if (x[field] === value) x[field] = b.was; }); return 'Undone'; }, byKeyboard);
  }
  const setReviews = (ids, status, e) => setField('reviews', 'reviews', 'id', ids, 'status', status, b => (b.length === 1 ? 'Review ' : b.length + ' reviews ') + status, e && e.detail === 0);
  const setCoupons = (codes, active, e) => setField('coupons', 'coupons', 'code', codes, 'active', active, b => (b.length === 1 ? 'Coupon ' + b[0].id : b.length + ' coupons') + ' turned ' + (active ? 'on' : 'off'), e && e.detail === 0);
  function remove(screen, list, key, id, said, byKeyboard) {
    const index = shop.data[list].findIndex(x => x[key] === id);
    if (index < 0) return done();
    const row = shop.data[list][index];
    shop.update(d => { d[list] = d[list].filter(x => x[key] !== id); });
    picked.delete(id);
    offerUndo(said, screen, () => shop.update(d => {
      if (d[list].some(x => x[key] === id)) return 'Not restored: ' + id + ' has been added again';
      d[list].splice(index, 0, row);
      return 'Restored';
    }), byKeyboard);
  }
  function advance() {
    const flow = SP.statuses.filter(s => s !== 'Cancelled' && s !== 'Refunded');
    const nextOf = o => (flow.indexOf(o.status) < 0 ? null : flow[flow.indexOf(o.status) + 1] || null);
    const chosen = retailOrders().filter(o => picked.has(o.id)), ready = chosen.filter(nextOf).map(o => ({ id: o.id, from: o.status, to: nextOf(o) }));
    const skipped = chosen.length - ready.length;
    if (!ready.length) return SP.toast('None of the selected orders can move forward.');
    ask({ title: 'Advance ' + count(ready.length, 'order') + ' to the next status?', text: ready.map(r => r.id + ': ' + r.from + ' to ' + r.to).slice(0, 6).join('; ') + (ready.length > 6 ? '; and ' + (ready.length - 6) + ' more' : '') + '.' + (skipped ? ' ' + count(skipped, 'delivered, cancelled or refunded order') + ' will be skipped.' : '') + ' Each change is added to the order history.', yes: 'Advance', no: 'Go back', safe: true }, () => {
      let n = 0;
      ready.forEach(r => { const o = retailOrders().find(x => x.id === r.id); if (o && o.status === r.from && store.updateOrder(r.id, { status: r.to })) n++; });
      picked.clear();
      done(count(n, 'order') + ' advanced' + (skipped ? ', ' + skipped + ' skipped' : ''));
    });
  }

  /* ---------- Search everything ---------- */
  // Only what the signed-in role can open is searched.
  function findAll(text) {
    const words = text.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!words.length || !role()) return [];
    const hits = (list, hay) => list.filter(x => { const h = hay(x).toLowerCase(); return words.every(w => h.includes(w)); }).slice(0, 5);
    const out = [];
    const add = (screen, list, hay, row) => { if (can(screen)) hits(list(), hay).forEach(x => out.push(row(x))); };
    Object.keys(SCREENS).forEach(k => add(k, () => [k], () => SCREENS[k], () => ({ kind: 'Screen', title: SCREENS[k], sub: '', href: '#' + k })));
    add('products', () => SP.allProducts, p => [p.name, p.id, p.form, (p.ingredients || []).join(' ')].join(' '), p => ({ kind: 'Product', title: p.name, sub: p.hidden ? 'Hidden' : p.form || '', href: '#product/' + p.id }));
    add('orders', retailOrders, o => o.id + ' ' + buyerName(o), o => ({ kind: 'Order', title: o.id, sub: buyerName(o) + ' · ' + o.status, href: '#order/' + encodeURIComponent(o.id) }));
    add('customers', customers, c => c.name + ' ' + c.contact, c => ({ kind: 'Customer', title: c.name || c.contact || 'Not given', sub: c.contact, href: '#customers?' + new URLSearchParams({ q: c.contact || c.name }) }));
    add('coupons', () => shop.data.coupons, c => c.code, c => ({ kind: 'Coupon', title: c.code, sub: c.active ? 'Active' : 'Off', href: '#coupons?' + new URLSearchParams({ q: c.code }) }));
    return out;
  }
  let chosenHit = 0;
  function drawFind() {
    const box = $('#adm-find'), input = $('input', box), list = $('[role=listbox]', box), hits = findAll(input.value);
    chosenHit = Math.max(0, Math.min(chosenHit, hits.length - 1));
    list.innerHTML = hits.map((h, i) => '<a role="option" tabindex="-1" id="adm-hit-' + i + '" aria-selected="' + (i === chosenHit) + '" href="' + esc(h.href) + '"><span class="badge plain">' + h.kind + '</span><span><strong>' + esc(h.title) + '</strong>' + (h.sub ? '<span class="small muted">' + esc(h.sub) + '</span>' : '') + '</span></a>').join('');
    $('[data-found]', box).textContent = !input.value.trim() ? 'Type a screen, product, order, customer or coupon.' : hits.length ? count(hits.length, 'result') : 'Nothing matches.';
    input.setAttribute('aria-expanded', String(!!hits.length));
    if (hits.length) { input.setAttribute('aria-activedescendant', 'adm-hit-' + chosenHit); $('#adm-hit-' + chosenHit).scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
  }
  function openFind() {
    const box = $('#adm-find');
    if (!role() || box.open || $('dialog[open]')) return;
    store.refresh(); shop.refresh();
    $('input', box).value = ''; chosenHit = 0; drawFind();
    box.showModal(); $('input', box).focus();
  }

  // Asks before something that cannot be undone. A script that has replaced window.confirm (the browser tests do) is asked through it instead.
  function ask(q, yes) {
    const go = () => { store.refresh(); shop.refresh(); yes(); };
    const box = $('#adm-confirm');
    if (box && box.open) return;
    if (!box || !box.showModal || !/\[native code\]/.test(Function.prototype.toString.call(window.confirm))) { if (window.confirm(q.title + ' ' + q.text)) go(); return; }
    $('h2', box).textContent = q.title; $('p', box).textContent = q.text;
    $('[value=no]', box).textContent = q.no; $('[value=yes]', box).textContent = q.yes;
    $('[value=yes]', box).className = 'btn' + (q.safe ? '' : ' danger');
    box.returnValue = '';
    box.onclose = () => { if (box.returnValue === 'yes') go(); };
    box.showModal();
  }
  // The sidebar can shrink to icons; the choice is remembered. Nothing is redrawn, so typed fields stay.
  const actions = {
    rail: () => {
      const on = !railed(), b = $('.adm-rail-btn');
      try { localStorage.setItem(RAIL, on ? '1' : ''); } catch (e) {}
      $('.adm').classList.toggle('rail', on);
      // Icons only shows every screen; the folds come back when the sidebar widens.
      const folded = (saved(FOLDED) || '').split(',');
      $$('.adm-side details[data-group]').forEach(d => { d.open = on || !folded.includes(d.dataset.group) || !!$('[aria-current]', d); });
      b.setAttribute('aria-expanded', String(!on));
      b.title = (on ? 'Expand' : 'Collapse') + ' sidebar';
      b.setAttribute('aria-label', b.title);
    },
    signout: () => {
      const leave = () => {
        hideUndo(); picked.clear(); Object.keys(lastQuery).forEach(k => delete lastQuery[k]);
        setRole(null); history.replaceState({ n: at }, '', location.pathname); render();
      };
      const menu = $('#adm-menu');
      if (menu) menu.close();
      if (dirty()) ask(Object.assign({}, DISCARD, { title: 'Sign out and discard unsaved changes?', yes: 'Sign out' }), leave); else leave();
    },
    'staff-reset': id => {
      const u = staffList().find(x => x.id === id);
      if (u) ask({ title: 'Reset the password for ' + u.name + '?', text: 'Their current password stops working.', yes: 'Reset password', no: 'Keep it' }, () => {
        const pass = newPass();
        changeStaff(id, { pass, hash: undefined, salt: undefined });
        issued = { user: u.user, pass };
        done('Password reset');
        showIssued();
      });
    },
    'staff-toggle': id => {
      const u = staffList().find(x => x.id === id);
      if (!u || u.id === me().id) return;
      if (lastAdmin(u)) return SP.toast('Keep at least one active administrator.');
      if (!u.active) { changeStaff(id, { active: true }); return done(u.name + ' reactivated'); }
      ask({ title: 'Deactivate ' + u.name + '?', text: 'They can no longer sign in. You can reactivate them later.', yes: 'Deactivate', no: 'Keep active' }, () => { changeStaff(id, { active: false }); done(u.name + ' deactivated'); });
    },
    'staff-restore': () => role() ? null : ask({ title: 'Reset demo staff?', text: 'Staff you added are removed and the four demo accounts get new passwords.', yes: 'Reset', no: 'Cancel' }, () => { saveStaff(seedStaff()); render(); }),
    theme: () => { keep(THEME, isDark() ? 'light' : 'dark'); applyLooks(); },
    density: () => { keep(DENSITY, isCompact() ? '' : 'compact'); applyLooks(); },
    find: () => openFind(),
    sort: (key, el) => {
      const box = el.closest('[data-list]'), same = param(box, 'sort') === key, desc = param(box, 'dir') === 'desc';
      setQuery({ [paramName(box, 'sort')]: same && desc ? null : key, [paramName(box, 'dir')]: same && !desc ? 'desc' : null, [paramName(box, 'page')]: null }, true);
    },
    page: (step, el) => {
      const box = el.closest('[data-list]'), to = Number(el.closest('.adm-pager').dataset.page) + Number(step);
      setQuery({ [paramName(box, 'page')]: to > 1 ? String(to) : null }, true);
    },
    'pick-all': (id, el) => { const box = el.closest('[data-list]'); itemsOf(box).filter(r => !r.hidden).forEach(r => picked.add($('[data-pick]', r).value)); syncPicks(box); },
    'pick-none': (id, el) => { const box = el.closest('[data-list]'); picked.clear(); syncPicks(box); const all = $$('[data-all]', box).find(c => c.offsetParent); if (all) all.focus(); },
    'bulk-hide': (id, el, e) => { const ids = Array.from(picked); picked.clear(); setHidden(ids, true, e.detail === 0); },
    'bulk-show': (id, el, e) => { const ids = Array.from(picked); picked.clear(); setHidden(ids, false, e.detail === 0); },
    'bulk-advance': () => advance(),
    'bulk-approve': (id, el, e) => { const ids = Array.from(picked); picked.clear(); setReviews(ids, 'approved', e); },
    'bulk-reject': (id, el, e) => { const ids = Array.from(picked); picked.clear(); setReviews(ids, 'rejected', e); },
    'bulk-enable': (id, el, e) => { const ids = Array.from(picked); picked.clear(); setCoupons(ids, true, e); },
    'bulk-disable': (id, el, e) => { const ids = Array.from(picked); picked.clear(); setCoupons(ids, false, e); },
    seed: () => { const before = store.allOrders().length; store.seedSamples(); done(store.allOrders().length > before ? 'Sample orders loaded' : 'Sample orders are already loaded'); },
    print: () => window.print(),
    'print-invoice': () => printOnly('print-invoice'),
    'print-label': () => printOnly('print-label'),
    'report-csv': () => download('sales-report.csv', toCsv([['order', 'date', 'status', 'total', 'refunded', 'net', 'sample']].concat(reportData().orders.map(o => [o.id, o.date, o.status, o.total, o.refund ? o.refund.amount : 0, net(o), o.sample ? 'yes' : 'no'])))),
    export: () => download('products.csv', exportProducts()),
    'clear-import': () => { importText = ''; done('', 'import'); },
    'apply-import': () => {
      const plan = planImport(importText);
      if (plan.error) return done('', 'import');
      let n = 0;
      plan.changes.forEach(c => { if (c.add ? shop.addProduct(c.add) : shop.editProduct(c.id, c.patch)) n++; });
      importText = '';
      done(n + ' product' + (n === 1 ? '' : 's') + ' saved', 'import');
    },
    cancel: id => ask({ title: 'Cancel order ' + id + '?', text: 'Stock for a real order goes back on the shelf.', yes: 'Cancel order', no: 'Keep order' }, () => { store.updateOrder(id, { status: 'Cancelled' }); done('Order cancelled'); }),
    menu: () => $('#adm-menu').showModal(),
    'menu-close': () => $('#adm-menu').close(),
    'clear-filters': () => setQuery({ q: null, f: null, page: null }, true),
    'coupon-toggle': (code, el, e) => { const c = shop.data.coupons.find(x => x.code === code); if (c) setCoupons([code], !c.active, e); },
    'coupon-delete': (code, el, e) => remove('coupons', 'coupons', 'code', code, 'Coupon ' + code + ' deleted', e.detail === 0),
    'review-tab': tab => { setQuery({ f: tab === 'pending' ? null : tab, page: null }, true); $('[data-act="review-tab"][data-id="' + tab + '"]').focus({ preventScroll: true }); },
    approve: (id, el, e) => setReviews([id], 'approved', e),
    reject: (id, el, e) => setReviews([id], 'rejected', e),
    'redirect-delete': (from, el, e) => remove('seo', 'redirects', 'from', from, 'Redirect removed', e.detail === 0)
  };
  function printOnly(cls) {
    document.body.classList.add(cls);
    window.addEventListener('afterprint', () => document.body.classList.remove(cls), { once: true });
    window.print();
  }

  // A row in error may be on another page or filtered away; bring it into view.
  function reveal(field) {
    const row = field && field.closest('tr'), box = row && row.closest('[data-list]');
    if (!box) return;
    if (row.hidden) setQuery({ q: null, f: null, page: null }, false);
    const i = itemsOf(box).filter(r => !r.hidden).indexOf(row);
    setQuery({ [paramName(box, 'page')]: i >= PAGE_SIZE ? String(Math.floor(i / PAGE_SIZE) + 1) : null }, false);
    field.focus();
  }

  const num = v => (String(v).trim() === '' ? NaN : Number(v));
  const whole = v => Number.isInteger(num(v)) && num(v) >= 0;
  const forms = {
    signin: async (form, v) => {
      const name = String(v.username || '').trim().toLowerCase();
      const found = staffList().find(x => x.active && x.user.toLowerCase() === name);
      const u = found && await matches(found, String(v.password || '')) ? found : null;
      if (!SP.errors(form, u ? {} : { password: 'Wrong username or password, or the account is deactivated.' })) return;
      changeStaff(u.id, { last: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) });
      setRole(u.id);
      const start = myProfile().start;
      if (!location.hash && start && can(start)) history.replaceState(history.state, '', '#' + start);
      render(true);
    },
    password: async (form, v) => {
      const who = me(), current = String(v.current || ''), next = String(v.next || ''), errors = {};
      const send = $('[type=submit]', form);
      send.disabled = true;
      try {
        if (!(await matches(who, current))) errors.current = 'That is not your current password.';
        if (next.length < 8 || !next.trim()) errors.next = 'Use at least 8 characters.';
        else if (next === current) errors.next = 'Choose a password different from the current one.';
        if (v.confirm !== next) errors.confirm = 'The two new passwords do not match.';
        if (!SP.errors(form, errors)) return;
        const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
        changeStaff(who.id, { salt, hash: await hashPass(next, salt), pass: undefined });
        issued = null;
        done('Password changed', 'password');
      } catch (e) {
        SP.toast('The password could not be changed. Try again.');
      } finally { send.disabled = false; }
    },
    'staff-add': (form, v) => {
      const name = String(v.fullname || '').trim(), user = String(v.username || '').trim().toLowerCase(), errors = {};
      if (name.length < 2) errors.fullname = 'Enter at least 2 characters.';
      if (!/^[a-z0-9._-]{3,20}$/.test(user)) errors.username = 'Use 3 to 20 letters, numbers, dots, dashes or underscores.';
      else if (staffList().some(u => u.user.toLowerCase() === user)) errors.username = 'That username is already used.';
      if (!SP.errors(form, errors) || !ROLES[v.staffrole]) return;
      const pass = newPass();
      saveStaff(staffList().concat({ id: 'u' + Date.now().toString(36), name, user, role: v.staffrole, active: true, pass }));
      issued = { user, pass };
      done('Staff added', 'staff-add');
      showIssued();
    },
    'staff-edit': (form, v, id) => {
      const u = staffList().find(x => x.id === id), name = String(v.fullname || '').trim();
      if (!u || !ROLES[v.staffrole]) return done();
      if (!SP.errors(form, name.length < 2 ? { fullname: 'Enter at least 2 characters.' } : v.staffrole !== 'admin' && lastAdmin(u) ? { staffrole: 'Keep at least one active administrator.' } : {})) return;
      changeStaff(id, { name, role: v.staffrole });
      done('Staff saved', 'staff-edit');
    },
    profile: (form, v) => {
      const name = String(v.display || '').trim();
      if (!SP.errors(form, name.length === 1 ? { display: 'Use at least 2 characters, or leave it blank.' } : {})) return;
      saveMine({ name, start: v.start });
      done('Profile saved', 'profile');
    },
    notify: (form, v) => {
      const notify = { orders: !!v.orders, reviews: !!v.reviews, stock: !!v.stock };
      saveMine({ notify });
      done('Notifications saved', 'notify');
    },
    report: (form, v) => setQuery({ from: v.from, to: v.to, samples: v.samples ? null : '0', 'day.page': null, 'sold.page': null }, true),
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
        history.replaceState({ n: at }, '', '#product/' + slug);
        return done('Product added', 'product');
      }
      if (!p) return done();
      patch.mrp = {};
      retailPacks(p).forEach(k => {
        const value = num(v['mrp-' + k.id]);
        if (!(value > 0)) errors['mrp-' + k.id] = 'Enter a price above 0.';
        patch.mrp[k.id] = value;
      });
      if (!SP.errors(form, errors)) return;
      shop.editProduct(id, patch); done('Product saved', 'product');
    },
    stock: (form, v) => {
      const changed = $$('input[type=number]', form).filter(i => i.value !== i.defaultValue);
      const bad = changed.filter(i => !whole(i.value));
      if (!SP.errors(form, Object.fromEntries(bad.map(i => [i.name, 'Whole number, 0 or more.'])))) return reveal($('[aria-invalid]', form));
      changed.forEach(i => shop.editProduct(i.name, { stock: num(i.value) }));
      done(changed.length ? 'Stock saved' : 'Nothing was changed', 'stock');
    },
    import: (form, v) => { importText = v.csv.trim(); done(importText ? '' : 'Choose a file or paste CSV text first', 'import'); },
    status: (form, v, id) => { store.updateOrder(id, { status: v.status }); done('Status updated', 'status'); },
    refund: (form, v, id) => {
      const o = retailOrders().find(x => x.id === id), amount = num(v.amount), errors = {};
      if (!o || o.refund) return done();
      if (!(amount > 0 && amount <= o.total)) errors.amount = 'Enter an amount up to ' + money(o.total) + '.';
      if (!v.reason.trim()) errors.reason = 'Enter the reason.';
      if (!SP.errors(form, errors)) return;
      const reason = v.reason.trim();
      ask({ title: 'Record a refund of ' + money(amount) + ' for ' + id + '?', text: 'The order is marked Refunded. No money moves in this prototype.', yes: 'Record refund', no: 'Go back' }, () => {
        store.updateOrder(id, { status: 'Refunded', refund: { amount, reason, date: shop.today() } });
        done('Refund recorded', 'refund');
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
      done('Coupon added', 'coupon');
    },
    delivery: (form, v) => {
      const fee = v.fee.trim() === '' ? null : num(v.fee), freeOver = num(v.freeOver), pins = v.pins.split(/[\s,]+/).filter(Boolean), errors = {};
      if (fee !== null && !(fee >= 0)) errors.fee = 'Enter 0 or more, or leave blank.';
      if (!(freeOver >= 0)) errors.freeOver = 'Enter 0 or more.';
      if (pins.some(x => !/^[1-9]\d{0,5}$/.test(x))) errors.pins = 'Each prefix is 1 to 6 digits and does not start with 0.';
      if (!SP.errors(form, errors)) return;
      shop.update(d => { d.shipping = { fee, freeOver, pinPrefixes: pins }; });
      done('Delivery settings saved', 'delivery');
    },
    pin: (form, v) => {
      shop.refresh();
      const pin = v.pin.trim();
      $('#pin-result').textContent = !/^[1-9]\d{5}$/.test(pin) ? 'Enter a 6-digit PIN code.' : store.delivers(pin) ? 'Delivery is available to ' + pin + '.' : 'No delivery to ' + pin + '.';
    },
    'seo-page': (form, v) => {
      const title = v.title.trim(), description = v.description.trim();
      shop.update(d => { if (title || description) d.seo[v.page] = { title, description }; else delete d.seo[v.page]; });
      done('Page saved', 'seo-page');
    },
    'seo-product': (form, v) => { shop.editProduct(v.product, { seoTitle: v.seoTitle.trim(), seoDesc: v.seoDesc.trim() }); done('Product saved', 'seo-product'); },
    redirect: (form, v) => {
      const from = v.from.trim(), to = v.to.trim(), errors = {};
      if (!/^\/\S*$/.test(from)) errors.from = 'Start with / and use no spaces.';
      else if (shop.data.redirects.some(r => r.from === from)) errors.from = 'This address already has a redirect.';
      if (!/^(\/|https:\/\/)\S*$/.test(to) || to === from) errors.to = 'Start with / or https://, and differ from the old address.';
      if (!SP.errors(form, errors)) return;
      shop.update(d => { d.redirects.push({ from, to }); });
      done('Redirect stored', 'redirect');
    },
    tech: (form, v) => { shop.update(d => { d.robots = v.robots; d.analytics = v.analytics.trim(); }); done('Saved (preview only)', 'tech'); }
  };
  // Which screen each form and button belongs to, so a role change cannot be bypassed by a stale page.
  const OWNER = { 'bulk-hide': 'products', 'bulk-show': 'products', 'bulk-advance': 'orders', 'bulk-approve': 'reviews', 'bulk-reject': 'reviews', 'bulk-enable': 'coupons', 'bulk-disable': 'coupons', product: 'products', stock: 'stock', import: 'import', 'apply-import': 'import', export: 'import', status: 'orders', refund: 'orders', cancel: 'orders', coupon: 'coupons', 'coupon-toggle': 'coupons', 'coupon-delete': 'coupons', delivery: 'delivery', approve: 'reviews', reject: 'reviews', 'seo-page': 'seo', 'seo-product': 'seo', redirect: 'seo', 'redirect-delete': 'seo', tech: 'seo', 'report-csv': 'reports', 'staff-add': 'staff', 'staff-edit': 'staff', 'staff-reset': 'staff', 'staff-toggle': 'staff' };
  const allowed = name => !OWNER[name] || can(OWNER[name]);

  SP.pages.admin = () => {
    const root = $('#admin');
    root.addEventListener('click', e => {
      const menu = $('#adm-menu');
      if (menu && menu.open && (e.target === menu || e.target.closest('#adm-menu a'))) menu.close(); // a tap outside the panel, or on a link to the screen already open
      const t = e.target.closest('[data-act]');
      if (!t) return;
      if (!role() && t.dataset.act !== 'staff-restore') return render(); // signed out elsewhere, or deactivated
      if (!allowed(t.dataset.act)) return;
      store.refresh(); shop.refresh();
      actions[t.dataset.act](t.dataset.id, t, e);
    });
    const menus = keepOpen => $$('.adm-menu[open]').forEach(m => { if (m !== keepOpen) m.open = false; });
    document.addEventListener('click', e => { const inside = e.target.closest('.adm-menu'); menus(e.target.closest('.adm-pop a') ? null : inside); });
    document.addEventListener('keydown', e => { const open = $('.adm-menu[open]'); if (e.key === 'Escape' && open) { open.open = false; $('summary', open).focus(); } });
    document.addEventListener('toggle', e => {
      const group = e.target.dataset && e.target.dataset.group;
      if (!group || railed()) return;
      const folded = new Set((saved(FOLDED) || '').split(',').filter(Boolean));
      folded[e.target.open ? 'delete' : 'add'](group);
      keep(FOLDED, Array.from(folded).join(','));
    }, true);
    root.addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target, name = form.dataset.form;
      if ((!role() && name !== 'signin') || !allowed(name)) return render();
      store.refresh(); shop.refresh();
      forms[name](form, SP.values(form), form.dataset.id);
    });
    root.addEventListener('input', e => {
      const el = e.target;
      if (el.tagName === 'INPUT' && (('filter' in el.dataset) || el.dataset.live === 'order-q' || el.dataset.live === 'customer-q')) setQuery({ q: el.value, page: null }, false);
    });
    root.addEventListener('change', e => {
      const el = e.target, live = el.dataset.live;
      if (el.id === 'csv-file' && el.files[0]) {
        const file = el.files[0];
        if (file.size > 1e6) return SP.toast('Choose a CSV file under 1 MB.');
        file.text().then(text => { importText = text; done('', 'import'); }, () => SP.toast('The file could not be read.'));
      } else if (el.tagName === 'SELECT' && (('filter' in el.dataset) || live === 'order-status')) setQuery({ f: el.value, page: null }, true);
      else if ('sortpick' in el.dataset) {
        const box = el.closest('[data-list]'), [key, dir] = el.value.split(':');
        setQuery({ [paramName(box, 'sort')]: key, [paramName(box, 'dir')]: dir === 'desc' ? 'desc' : null, [paramName(box, 'page')]: null }, true);
      } else if ('pick' in el.dataset) {
        if (el.checked) picked.add(el.value); else picked.delete(el.value);
        syncPicks(el.closest('[data-list]'));
      } else if ('all' in el.dataset) {
        const box = el.closest('[data-list]');
        shownItems(box).forEach(r => { const id = $('[data-pick]', r).value; if (el.checked) picked.add(id); else picked.delete(id); });
        syncPicks(box);
      } else if (live === 'seo-page' || live === 'seo-product') {
        const form = el.closest('form'), was = live === 'seo-page' ? seoPage : seoProduct, to = el.value;
        const show = () => {
          if (live === 'seo-page') seoPage = to; else seoProduct = to;
          done('', live); $('[data-live="' + live + '"]').focus({ preventScroll: true });
        };
        // The fields belong to the page or product being left.
        if (!fields().some(f => f.closest('form') === form && changedField(f))) return show();
        el.value = was;
        ask(DISCARD, show);
      }
    });
    // The line under a chart names the bar under the pointer or finger.
    root.addEventListener('pointerover', e => {
      const bar = e.target.closest('[data-tip]');
      $$('.adm-readout', root).forEach(line => { line.textContent = bar && line.parentNode.contains(bar) ? bar.dataset.tip : line.dataset.default; });
    });
    window.addEventListener('hashchange', onAddress);
    window.addEventListener('beforeunload', e => { if (role() && dirty()) { e.preventDefault(); e.returnValue = ''; } });

    const bar = $('#adm-undo');
    bar.addEventListener('click', e => {
      if (e.target.closest('[data-undo]') && undo && can(undo.screen)) {
        store.refresh(); shop.refresh();
        const said = undo.run();
        hideUndo(); done(said);
      } else if (e.target.closest('[data-dismiss]')) hideUndo();
    });
    // The offer waits while it is being read or has the keyboard.
    ['mouseenter', 'focusin'].forEach(t => bar.addEventListener(t, () => clearTimeout(undoTimer)));
    ['mouseleave', 'focusout'].forEach(t => bar.addEventListener(t, () => { if (undo) waitUndo(); }));
    bar.addEventListener('keydown', e => { if (e.key === 'Escape') hideUndo(); });

    const finder = $('#adm-find'), words = $('input', finder);
    words.addEventListener('input', () => { chosenHit = 0; drawFind(); });
    words.addEventListener('keydown', e => {
      const hits = $$('[role=option]', finder);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { chosenHit = (chosenHit + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; drawFind(); } }
      else if (e.key === 'Enter') { e.preventDefault(); if (hits[chosenHit]) hits[chosenHit].click(); }
      else if (e.key === 'Escape') { e.preventDefault(); finder.close(); }
    });
    finder.addEventListener('click', e => { if (e.target === finder || e.target.closest('a, [data-close-find]')) finder.close(); });
    document.addEventListener('keydown', e => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        if (!role()) return;
        e.preventDefault(); openFind();
      }
    });
    osDark.addEventListener('change', applyLooks); // only matters while no choice has been made

    at = (history.state && history.state.n) || 0;
    history.replaceState({ n: at }, '');
    render();
  };
})();
