// Prototype wiring: show the layout that fits the window. Phones get the -mobile screen,
// wider windows the desktop one. Loaded in <head>, so it switches before anything is drawn.
(function () {
  const pages = {
    'storefront-home/StorefrontHome': 'storefront-home-mobile/StorefrontHomeMobile',
    'product-catalog/ProductCatalog': 'product-catalog-mobile/ProductCatalogMobile',
    'product-detail/ProductDetail': 'product-detail-mobile/ProductDetailMobile',
    'trade-checkout/TradeCheckout': 'trade-checkout-mobile/TradeCheckoutMobile',
    'order-history/OrderHistory': 'order-history-mobile/OrderHistoryMobile'
  };
  // The two catalogs name some segments differently.
  const segments = { 'General Medicine': 'General Med', 'Hospital Products': 'Hospital' };
  const phone = matchMedia('(max-width: 767px)');
  function fit() {
    const here = location.pathname.split('/').slice(-2).join('/').replace('.html', '');
    const to = phone.matches ? pages[here] : Object.keys(pages).find(k => pages[k] === here);
    if (!to) return;
    const query = new URLSearchParams(location.search);
    const seg = query.get('segment');
    if (seg) {
      const other = phone.matches ? segments[seg] : Object.keys(segments).find(k => segments[k] === seg);
      if (other) query.set('segment', other);
    }
    const text = query.toString();
    location.replace('../' + to + '.html' + (text ? '?' + text : '') + location.hash);
  }
  phone.addEventListener('change', fit);
  fit();
})();
