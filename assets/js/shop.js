// Back-office data: what staff change in admin (products, stock, coupons, delivery, reviews, SEO).
// Kept apart from customer data so a cart save never overwrites it. Prototype: this browser only.
(function (root) {
  const SP = root.SP;
  const KEY = 'stedman.admin.v1';
  const copy = v => JSON.parse(JSON.stringify(v));

  // Demo groupings chosen for the prototype; staff can change them in admin.
  const BRANDS = { drez: 'DREZ', jusdee: 'JusDee', aminorich: 'AminoRich' };
  const NEEDS = {
    'jusdee-400-drops': ['vitamins', 'baby-child'], 'jusdee-800-drops': ['vitamins', 'baby-child'], 'jusdee-1000-tablets': ['vitamins'],
    'aminorich-capsules': ['nutrition'], 'drez-10-solution': ['first-aid'], 'drez-10-ointment': ['first-aid'], 'drez-10-tulle': ['first-aid']
  };
  SP.brands = ['DREZ', 'JusDee', 'AminoRich'];
  SP.needs = [{ id: 'vitamins', name: 'Vitamins' }, { id: 'first-aid', name: 'First aid' }, { id: 'nutrition', name: 'Nutrition' }, { id: 'baby-child', name: 'Baby & child' }];
  const SAMPLE_STOCK = 100;

  const base = SP.products.map(p => Object.assign({ brand: BRANDS[p.id.split('-')[0]] || null, needs: NEEDS[p.id] || [], warnings: null, offer: null, stock: SAMPLE_STOCK, hidden: false, seoTitle: '', seoDesc: '' }, p));

  const defaults = () => ({
    edits: {}, added: [],
    coupons: [{ code: 'SAMPLE10', type: 'percent', value: 10, min: 200, active: true, sample: true }],
    // fee null means "confirmed with order". An empty PIN list means every PIN code is accepted.
    shipping: { fee: null, freeOver: SP.rules.freeDeliveryOver, pinPrefixes: [] },
    reviews: [], seo: {}, redirects: [], robots: 'User-agent: *\nDisallow: /', analytics: ''
  });

  SP.createShop = function (storage) {
    const read = () => {
      try { return Object.assign(defaults(), JSON.parse(storage.getItem(KEY))); } catch (e) { return defaults(); }
    };
    let data = read();

    function apply() {
      SP.allProducts = base.concat(data.added.map(p => Object.assign({ brand: null, needs: [], warnings: null, offer: null, stock: 0, hidden: false, seoTitle: '', seoDesc: '', usage: null, storage: null, hsn: null, sku: null, segment: null, ingredients: null, desc: null, img: null }, p)))
        .map(p => {
          const edit = data.edits[p.id] || {};
          const out = Object.assign(copy(p), edit);
          delete out.mrp;
          (out.packs || []).forEach(k => { if (edit.mrp && edit.mrp[k.id] != null && k.mrp != null) k.mrp = edit.mrp[k.id]; });
          return out;
        });
      SP.products = SP.allProducts.filter(p => !p.hidden);
    }
    // Every write starts from what is stored, so two open tabs do not undo each other.
    function update(change) {
      data = read();
      const result = change(data);
      try { storage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: keep in memory */ }
      apply();
      return result;
    }
    const full = id => SP.allProducts.find(p => p.id === id);
    const stock = id => { const p = full(id); return p ? Math.max(0, p.stock) : 0; };
    const today = () => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const moveStock = (lines, sign) => update(d => {
      lines.forEach(l => {
        if (!full(l.productId)) return;
        const e = (d.edits[l.productId] = d.edits[l.productId] || {});
        e.stock = Math.max(0, (e.stock != null ? e.stock : full(l.productId).stock) + sign * l.qty);
      });
    });

    apply();
    return {
      key: KEY,
      get data() { return data; },
      refresh() { data = read(); apply(); },
      update, stock, today,
      takeStock: lines => moveStock(lines, -1),
      returnStock: lines => moveStock(lines, 1),
      editProduct(id, patch) {
        if (!full(id)) return false;
        update(d => { d.edits[id] = Object.assign({}, d.edits[id], patch, patch.mrp ? { mrp: Object.assign({}, (d.edits[id] || {}).mrp, patch.mrp) } : {}); });
        return true;
      },
      // Ids go into addresses and markup, so only these characters are allowed.
      addProduct(p) {
        if (!p || !/^[a-z0-9-]+$/.test(p.id || '') || full(p.id) || !p.name || !(p.packs || []).length || !p.packs.every(k => /^[a-z0-9-]+$/i.test(k.id) && k.mrp > 0)) return false;
        update(d => { d.added.push(copy(p)); });
        return true;
      },
      reviews: productId => data.reviews.filter(r => r.productId === productId && r.status === 'approved'),
      addReview(r) {
        const rating = Math.round(Number(r.rating));
        if (!full(r.productId) || !(rating >= 1 && rating <= 5)) return false;
        update(d => { d.reviews.push({ id: 'r' + Date.now() + d.reviews.length, productId: r.productId, name: String(r.name || '').slice(0, 60), text: String(r.text || '').slice(0, 1000), rating, status: 'pending', date: today() }); });
        return true;
      },
      moderate(id, status) { update(d => { const r = d.reviews.find(x => x.id === id); if (r) r.status = status; }); }
    };
  };

  let store;
  try { store = root.localStorage; } catch (e) { store = null; }
  const memory = {};
  SP.shop = SP.createShop(store || { getItem: k => memory[k] || null, setItem: (k, v) => { memory[k] = v; } });
})(typeof window === 'undefined' ? globalThis : window);
