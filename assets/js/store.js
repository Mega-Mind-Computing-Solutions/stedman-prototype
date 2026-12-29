// Cart, trade account, orders and pricing. No page code here, so it can be tested with Node.
(function (root) {
  const SP = root.SP;
  const KEY = 'stedman.proto.v1'; // kept, so saved carts and orders carry over
  const SAMPLE_IDS = ['ST-2026-8841', 'ST-2026-8614', 'ST-2026-8390'];

  const product = id => SP.products.find(p => p.id === id);
  const pack = (productId, packId) => { const p = product(productId); return p && p.packs.find(k => k.id === packId); };

  function sampleOrders() {
    const make = (no, date, status, mode, lines) => {
      const rows = lines.map(([id, packId, qty]) => {
        const k = pack(id, packId);
        return { productId: id, packId, qty, name: product(id).name, packLabel: k.label, unit: mode === 'trade' ? k.ptr : k.mrp };
      });
      return Object.assign({ id: no, date, status, mode, owner: 'demo', sample: true, lines: rows, payment: 'Sample', buyer: null }, totals(rows, mode));
    };
    return [
      make('ST-2026-8841', '29 Dec 2026', 'In transit', 'trade', [['drez-10-solution', 'carton', 1], ['aminorich-capsules', 'case', 1]]),
      make('ST-2026-8614', '14 Dec 2026', 'Delivered', 'trade', [['redermin-bathing-bar', 'case', 1], ['dentasep-gel', 'case', 1], ['xputum-ls-syrup', 'case', 1]]),
      make('ST-2026-8390', '28 Nov 2026', 'Delivered', 'retail', [['drez-10-solution', '100ml', 1], ['senzof-mouth-wash', 'unit', 1], ['xputum-ls-syrup', 'unit', 1]])
    ];
  }

  function totals(lines, mode, rate) {
    const subtotal = lines.reduce((s, l) => s + l.unit * l.qty, 0);
    const gst = mode === 'trade' ? Math.round(subtotal * (rate || SP.rules.gstRate) * 100) / 100 : 0;
    return { subtotal, gst, total: Math.round((subtotal + gst) * 100) / 100 };
  }

  const fresh = () => ({ v: 2, trade: null, carts: { retail: [] }, orders: [], saved: [] });
  const accountKey = trade => (!trade ? 'guest' : trade.demo ? 'demo' : String(trade.gstin).toUpperCase());

  // The first version stored product names and prices; rebuild from ids and drop pre-filled people.
  function migrate(old) {
    if (old && old.v === 2) return Object.assign(fresh(), old);
    const state = fresh();
    if (!old || typeof old !== 'object') return state;
    if (old.trade && old.trade.name) {
      state.trade = old.trade.gstin === '33AABCM4821K1Z9'
        ? Object.assign({ status: 'approved' }, SP.demoAccount)
        : { name: old.trade.name, gstin: old.trade.gstin, licence: old.trade.licence, phone: old.trade.phone, status: 'approved' };
    }
    const mode = state.trade ? 'trade' : 'retail';
    const cartKey = state.trade ? 'trade:' + accountKey(state.trade) : 'retail';
    state.carts[cartKey] = state.carts[cartKey] || [];
    const find = (name, packText, lineMode) => {
      const drez = /^Drez 10% \((.*)\)$/.exec(name || '');
      if (drez) return ['drez-10-solution', /case|carton/i.test(drez[1]) ? 'carton' : /500/.test(drez[1]) ? '500ml' : '100ml'];
      const p = SP.products.find(x => x.name === name);
      if (!p) return null;
      if (p.id === 'drez-10-solution') return [p.id, lineMode === 'trade' ? 'carton' : /500/.test(packText || '') ? '500ml' : '100ml'];
      return [p.id, lineMode === 'trade' ? 'case' : 'unit'];
    };
    (Array.isArray(old.items) ? old.items : []).forEach(i => {
      const hit = find(i.name, i.pack, mode);
      if (!hit) return;
      const k = pack(hit[0], hit[1]);
      if ((mode === 'trade' ? k.ptr : k.mrp) == null) return;
      addTo(state.carts[cartKey], hit[0], hit[1], Math.max(Number(i.qty) || 1, mode === 'trade' ? k.moq : 1));
    });
    (Array.isArray(old.orders) ? old.orders : []).forEach(o => {
      const id = String(o.id || '').replace('#', '');
      if (!id || SAMPLE_IDS.includes(id)) return;
      const lineMode = o.mode === 'b2b' ? 'trade' : 'retail';
      const lines = (o.items || []).map(i => {
        const hit = find(i.name, i.pack, lineMode);
        const unit = Number(lineMode === 'trade' ? i.b2b : i.b2c);
        return hit && unit >= 0 ? { productId: hit[0], packId: hit[1], qty: i.qty, name: product(hit[0]).name, packLabel: i.pack, unit } : null;
      }).filter(Boolean);
      if (!lines.length) return;
      // The first version pre-filled a sample person and address, so no saved contact details are carried over.
      state.orders.push(Object.assign({
        id, date: o.date, status: 'Received', mode: lineMode, lines, payment: o.payment || '', buyer: null,
        // A trade order with nobody signed in stays with no visitor: it carries case prices.
        owner: lineMode === 'retail' ? 'guest' : state.trade ? accountKey(state.trade) : 'unknown-trade'
      }, totals(lines, lineMode, 0.12))); // the first version charged 12%
    });
    return state;
  }

  function addTo(cart, productId, packId, qty) {
    const hit = cart.find(l => l.productId === productId && l.packId === packId);
    if (hit) hit.qty = Math.min(999, hit.qty + qty);
    else cart.push({ productId, packId, qty: Math.min(999, qty) });
  }

  SP.createStore = function (storage) {
    let state;
    try { state = migrate(JSON.parse(storage.getItem(KEY))); } catch (e) { state = fresh(); }
    const listeners = [];
    const save = () => {
      try { storage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep in memory */ }
      listeners.forEach(fn => fn());
    };
    try { storage.setItem(KEY, JSON.stringify(state)); } catch (e) {}

    const mode = () => (SP.rules.trade && state.trade && state.trade.status === 'approved' ? 'trade' : 'retail');
    const price = k => (mode() === 'trade' ? k.ptr : k.mrp);
    const packsFor = p => p.packs.filter(k => price(k) != null);
    const minQty = k => (mode() === 'trade' ? k.moq : 1);
    const cartKey = () => (mode() === 'trade' ? 'trade:' + accountKey(state.trade) : 'retail');
    const cart = () => (state.carts[cartKey()] = state.carts[cartKey()] || []);
    const lines = () => cart().map(l => {
      const p = product(l.productId), k = p && pack(l.productId, l.packId);
      return k && price(k) != null ? { productId: p.id, packId: k.id, qty: l.qty, name: p.name, packLabel: k.label, unit: price(k), moq: minQty(k), img: p.img } : null;
    }).filter(Boolean);
    const owner = () => (mode() === 'trade' ? accountKey(state.trade) : 'guest');

    function add(productId, packId, qty) {
      const k = pack(productId, packId);
      if (!k || price(k) == null) return 0;
      const inCart = cart().find(l => l.productId === productId && l.packId === packId);
      const n = Math.max(Math.floor(qty) || 1, inCart ? 1 : minQty(k));
      addTo(cart(), productId, packId, n);
      save();
      return n;
    }
    function setQty(productId, packId, qty) {
      const list = cart();
      const i = list.findIndex(l => l.productId === productId && l.packId === packId);
      if (i < 0) return;
      if (qty <= 0) list.splice(i, 1);
      else list[i].qty = Math.min(999, Math.max(Math.floor(qty), minQty(pack(productId, packId))));
      save();
    }

    return {
      get state() { return state; },
      subscribe: fn => listeners.push(fn),
      // Another tab saved: take its state without reloading this page.
      refresh() {
        try { state = migrate(JSON.parse(storage.getItem(KEY))); } catch (e) { return; }
        listeners.forEach(fn => fn());
      },
      mode, price, packsFor, minQty, lines, add, setQty,
      remove: (productId, packId) => setQty(productId, packId, 0),
      count: () => lines().reduce((s, l) => s + l.qty, 0),
      totals: () => totals(lines(), mode()),
      orders: () => {
        const mine = state.orders.filter(o => o.owner === owner());
        return state.trade && state.trade.demo && mode() === 'trade' ? mine.concat(sampleOrders()) : mine;
      },
      order(id) { return this.orders().find(o => o.id === id) || null; },
      placeOrder(buyer, payment) {
        const rows = lines();
        if (!rows.length) return null;
        const last = Math.max(8841, ...state.orders.map(o => Number(o.id.split('-').pop()) || 0));
        const clean = rows.map(({ moq, img, ...row }) => row);
        const order = Object.assign({
          id: 'ST-2026-' + (last + 1),
          date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          status: 'Received', mode: mode(), owner: owner(), buyer, payment, lines: clean
        }, totals(clean, mode()));
        state.orders.unshift(order);
        state.carts[cartKey()] = [];
        save();
        return order;
      },
      // Adds what this account can buy, and names what was left out or raised to a minimum.
      reorder(id) {
        const order = this.order(id);
        if (!order) return null;
        const result = { added: 0, skipped: [], raised: [] };
        order.lines.forEach(l => {
          const n = add(l.productId, l.packId, l.qty);
          if (!n) result.skipped.push(l.name);
          else { result.added++; if (n > l.qty) result.raised.push(l.name + ' to ' + n); }
        });
        return result;
      },
      addKit(id) {
        const kit = SP.kits.find(k => k.id === id);
        return kit && mode() === 'trade' ? kit.lines.filter(([p, k]) => add(p, k, 1)).length : 0;
      },
      toggleSaved(id) {
        const i = state.saved.indexOf(id);
        if (i < 0) state.saved.push(id); else state.saved.splice(i, 1);
        save();
        return i < 0;
      },
      apply(account) { state.trade = Object.assign({}, account, { status: 'pending' }); save(); },
      approve() { if (state.trade) { state.trade.status = 'approved'; save(); } },
      demoLogin() { state.trade = Object.assign({ status: 'approved' }, SP.demoAccount); save(); },
      logout() { state.trade = null; save(); }
    };
  };

  SP.rulesFor = {
    name: [/\S.*\S/, 'Enter the business name.'],
    contact: [/\S.*\S/, 'Enter the contact person’s name.'],
    phone: [/^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/, 'Enter a 10-digit Indian mobile number.'],
    email: [/^$|^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'Enter a valid email address.'],
    street: [/\S.*\S/, 'Enter the street address.'],
    city: [/\S.*\S/, 'Enter the city and state.'],
    pin: [/^[1-9]\d{5}$/, 'Enter a 6-digit PIN code.'],
    gstin: [/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i, 'Enter a 15-character GSTIN, for example 33ABCDE1234F1Z5.'],
    licence: [/\S.*\S/, 'Enter the drug licence number.'],
    message: [/\S.*\S/, 'Enter your message.']
  };
  SP.validate = (values, keys) => keys.reduce((errors, key) => {
    if (!SP.rulesFor[key][0].test(String(values[key] || '').trim())) errors[key] = SP.rulesFor[key][1];
    return errors;
  }, {});

  SP.migrate = migrate;
})(typeof window === 'undefined' ? globalThis : window);
