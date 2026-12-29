// Trade login. Visitors see MRP and retail packs; case prices appear after logging in.
// It is pretend: nothing is checked or sent, and the account lives in this browser's localStorage.
// Runs after store.js and before orders.js.
(function () {
  const S = window.STEDMAN;
  const { state, save, here } = S;
  const trade = state.trade;
  const $ = id => document.getElementById(id);
  const all = q => [...document.querySelectorAll(q)];
  const hide = el => { if (el) el.style.setProperty('display', 'none', 'important'); };
  const leaf = text => all('body *').find(e => !e.children.length && e.textContent.trim().startsWith(text));
  const say = (start, text) => { const el = leaf(start); if (el) el.textContent = text; };

  const DEMO = { name: 'MedPlus Care Pharmacy', gstin: '33AABCM4821K1Z9', licence: 'TN-CHN-20B-004821', phone: '+91 98401 22340' };

  function signIn(account) {
    state.trade = account;
    state.mode = account ? 'b2b' : 'b2c';
    if (account) {
      state.buyer = Object.assign({
        contact: 'Dr. Karthik Subramanian', street: '42 Lattice Bridge Road, Adyar', city: 'Chennai, Tamil Nadu', pin: '600020'
      }, state.buyer, account);
    }
    save();
    location.reload();
  }

  function close() { const el = $('st-login'); if (el) el.remove(); }
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  function open() {
    close();
    const box = document.createElement('div');
    box.id = 'st-login';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'st-login-title');
    const field = (name, label, type) => '<label>' + label + '<input name="' + name + '" type="' + (type || 'text') + '" autocomplete="off"></label>';
    box.innerHTML = '<form class="card" novalidate><h2 id="st-login-title">Trade login</h2>' +
      '<p>For licensed pharmacies, clinics and stockists. Case prices show after approval.</p>' +
      '<button type="button" data-do="demo" class="primary">Log in as demo pharmacy</button>' +
      '<h3>Apply for a trade account</h3>' +
      field('name', 'Pharmacy or clinic name') + field('gstin', 'GSTIN (15 characters)') +
      field('licence', 'Drug licence number') + field('phone', 'Mobile number', 'tel') +
      '<p role="alert" class="error"></p>' +
      '<button type="submit">Apply for trade account</button><button type="button" data-do="close">Cancel</button>' +
      '<small>Demo only: approval is instant, and nothing is checked or sent.</small></form>';
    box.addEventListener('click', e => {
      if (e.target === box || e.target.dataset.do === 'close') close();
      else if (e.target.dataset.do === 'demo') signIn(DEMO);
    });
    box.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const rules = {
        name: [/\S/, 'Enter the pharmacy or clinic name.'],
        gstin: [/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i, 'Enter a 15-character GSTIN.'],
        licence: [/\S/, 'Enter the drug licence number.'],
        phone: [/^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/, 'Enter a 10-digit mobile number.']
      };
      const account = {};
      for (const [key, [pattern, message]] of Object.entries(rules)) {
        const input = e.target.elements.namedItem(key);
        account[key] = input.value.trim();
        const bad = !pattern.test(account[key]);
        input.setAttribute('aria-invalid', bad);
        if (bad) {
          box.querySelector('.error').textContent = message;
          input.focus();
          return;
        }
      }
      signIn(account);
    });
    document.body.appendChild(box);
    box.querySelector('[data-do="demo"]').focus();
  }

  const style = document.createElement('style');
  style.textContent =
    '#st-login{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:12px}' +
    '#st-login .card{background:#fff;color:#1a1c1b;border-radius:16px;width:100%;max-width:420px;max-height:100%;overflow:auto;padding:20px;display:flex;flex-direction:column;gap:8px;font-size:14px;text-align:left}' +
    '#st-login h2{font-size:20px;font-weight:700}#st-login h3{font-weight:700;margin-top:8px}#st-login small{color:#55605a}' +
    '#st-login label{display:flex;flex-direction:column;gap:2px}' +
    '#st-login input{border:1px solid #bfc9c1;border-radius:8px;padding:8px 10px}#st-login input[aria-invalid="true"]{border-color:#ba1a1a}' +
    '#st-login .error{color:#ba1a1a;min-height:1em}' +
    '#st-login button{border:1px solid #00452f;border-radius:999px;padding:9px 16px;color:#00452f;font-weight:600;flex:none}' +
    '#st-login button.primary{background:#00452f;color:#fff}' +
    '.st-account{border:1px solid #00452f;border-radius:999px;padding:6px 12px;color:#00452f;font-size:13px;font-weight:600;line-height:1.2;white-space:nowrap}';
  document.head.appendChild(style);

  // The account button takes the place of the Retail/Trade switch.
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'st-account';
  button.textContent = trade ? 'Log out' : 'Trade login';
  if (trade) button.title = 'Signed in as ' + trade.name;
  button.onclick = () => (trade ? signIn(null) : open());

  const group = document.querySelector('[aria-label="Buyer pricing mode"]');
  const modeButton = $('mob-mode-btn');
  const label = all('header *').find(e => !e.children.length && /^(B2B|OTC) Mode$/.test(e.textContent.trim()) && e !== modeButton);
  const old = group || modeButton || label;
  if (old) { old.before(button); hide(old); }
  else {
    const header = document.querySelector('header');
    const row = header.children.length === 1 ? header.firstElementChild : header;
    row.appendChild(button);
    // The mobile product header is full: its title repeats the heading below, so give up that room.
    if (here === 'ProductDetailMobile') {
      const title = all('header *').find(e => !e.children.length && e.textContent.trim() === document.querySelector('h1').textContent.trim());
      if (title) title.style.visibility = 'hidden', title.style.width = '0', title.style.overflow = 'hidden';
      [...row.children].forEach(c => { c.style.flexShrink = '0'; });
    }
  }

  // Links that used to lead trade buyers around now open the login.
  const invite = (link, text) => {
    link.textContent = text;
    link.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); open(); }, true);
  };

  if (!trade) {
    all('a').filter(a => a.textContent.trim() === 'Trade Price List').forEach(a => invite(a, 'Trade login'));
    all('a').filter(a => a.textContent.trim() === 'Trade Checkout').forEach(a => { a.textContent = 'Checkout'; });
    say('Press Esc to close', 'Press Esc to close • Prices are MRP');

    if (here === 'StorefrontHome') {
      say('Order trusted Stedman', 'Order trusted Stedman OTC essentials for home care. Pharmacies and clinics can log in for case rates on hospital-pack antiseptics, syrups and dermatology lines.');
      const note = $('pricing-mode-note');
      if (note) note.textContent = 'Showing MRP. Pharmacies and clinics: log in for case rates.';
      const activate = document.querySelector('button[onclick*="setBuyerMode(\'b2b\')"]:not(#mode-b2b)');
      if (activate) {
        activate.removeAttribute('onclick');
        (activate.querySelector('span:not([aria-hidden])') || activate).textContent = 'Apply for trade account';
        activate.onclick = open;
      }
    }

    if (here === 'StorefrontHomeMobile') {
      say('Order OTC wellness', 'Order OTC wellness essentials. Pharmacies can log in for case rates.');
      say('Switch to B2B mode', 'Apply for a trade account for case rates and GST invoices.');
      const go = all('a').find(a => a.textContent.trim() === 'Go to Trade Checkout');
      if (go) invite(go, 'Trade login');
    }

    if (here === 'TradeCheckout') {
      hide($('chk-b2b').closest('section'));
      say('Complete your retail order', 'Complete your retail order.');
      document.title = 'Checkout — Stedman Pharmaceuticals';
      const heading = leaf('Checkout &');
      if (heading) heading.textContent = 'Checkout';
    }
    if (here === 'TradeCheckoutMobile') {
      hide($('mchk-b2b').closest('section'));
      document.title = 'Checkout — Stedman Pharmaceuticals';
    }

    if (here === 'OrderHistory') {
      hide(document.querySelector('main aside'));
      say('Repeat verified pharmacy lots', 'Repeat past orders in one click and view receipts.');
      const strip = leaf('MedPlus');
      if (strip) {
        let box = strip;
        while (box.parentElement && !box.parentElement.querySelector('h1')) box = box.parentElement;
        hide(box);
      }
    }
    if (here === 'OrderHistoryMobile') {
      const card = leaf('MedPlus');
      if (card) hide(card.closest('section'));
    }
  } else {
    say('Switch to B2B mode', 'Case rates and licence invoicing are on.');
    say('Activate Trade Pricing', 'Browse case rates');
    // The account strips name the sample pharmacy; show the one that is signed in.
    if (here === 'OrderHistory' || here === 'OrderHistoryMobile') {
      const texts = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
      for (let node; (node = texts.nextNode());) {
        node.nodeValue = node.nodeValue.replace(DEMO.name, trade.name).replace(DEMO.gstin, trade.gstin);
      }
    }
    // Home cards print the retail pack; a trade buyer is quoted the case.
    if (here === 'StorefrontHomeMobile') {
      all('main *').filter(e => !e.children.length).forEach(el => {
        Object.values(S.P).forEach(p => {
          if (el.textContent.includes(p.packB2c)) el.textContent = el.textContent.replace(p.packB2c, p.packB2b);
        });
      });
    }
    say('Press Esc to close', 'Press Esc to close • Prices are trade case rates');
    say('Order trusted Stedman', 'Trade case rates for hospital-pack antiseptics, syrups and dermatology lines.');
    say('Order OTC wellness', 'Case rates and GST invoicing for your pharmacy.');
    say('Complete your retail order', 'Review your trade order and GST invoice.');
    if (here === 'TradeCheckout' || here === 'TradeCheckoutMobile') {
      const toggle = $(here === 'TradeCheckout' ? 'chk-b2b' : 'mchk-b2b').parentElement;
      const heading = toggle.closest('section').querySelector('h2') || leaf('Billing Mode');
      hide(toggle);
      if (heading) {
        heading.textContent = 'Trade Account';
        if (heading.nextElementSibling && heading.nextElementSibling.tagName === 'P') heading.nextElementSibling.textContent = 'Signed in as ' + trade.name;
      }
    }
  }

  // Product pages: offer only the packs this buyer can order.
  if (here === 'ProductDetail' || here === 'ProductDetailMobile') {
    const packs = all('main button').filter(b => b.querySelector('p') && b.closest('div') &&
      (b.dataset.pack || /Case 24|Case \(24\)/.test(b.textContent)));
    packs.forEach(b => {
      // Other products have one retail and one case button; the Drez page's case button is named.
      const isCase = b.dataset.pack === 'b2b' || /Case 24|Case \(24\)/.test(b.textContent);
      if (trade ? b.dataset.pack === 'b2c' : isCase) hide(b);
    });
    // The Drez page has its own packs: a trade buyer starts on, and adds, the case.
    const drezCase = packs.find(b => /Case 24|Case \(24\)/.test(b.textContent));
    if (trade && drezCase) {
      drezCase.click();
      if (here === 'ProductDetailMobile') {
        all('button[onclick^="setMobPack"]').forEach(b => { if (b !== drezCase) hide(b); });
        addMobPdp = () => { S.add('Drez 10% Solution'); S.badge(); };
      } else {
        const addPack = addPdpToCart;
        addPdpToCart = () => {
          if (!selectedPack.label.startsWith('Case')) return addPack();
          for (let i = 0; i < pdpQty; i++) addToCart('Drez 10% Solution', 165, 2840, selectedPack.label, S.P['Drez 10% Solution'].img);
        };
      }
    }
    if (!trade) all('[role="tab"]').filter(t => t.textContent.includes('Tier Pricing')).forEach(hide);
  }
})();
