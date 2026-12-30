// Customer sign-in, profile and address book.
(function () {
  const SP = window.SP, { $, $$, esc, store, money } = SP;
  // ?next= accepts these page names only.
  const PAGES = ['index', 'products', 'product', 'cart', 'checkout', 'orders', 'order', 'account', 'brands', 'needs', 'about', 'quality', 'contact', 'faq', 'side-effects', 'privacy', 'terms', 'returns', 'shipping', 'disclaimer'].map(n => n + '.html');
  const nextPage = () => {
    const next = SP.param('next') || '', m = /^([a-z-]+\.html)([?#][\w=&%.#-]*)?$/.exec(next);
    return m && PAGES.includes(m[1]) ? next : 'account.html';
  };

  Object.assign(SP.rulesFor, {
    acct_login: [/^\s*[^@\s]+@[^@\s]+\.[^@\s]+\s*$/, 'Enter an email address.'],
    acct_pass: [/^.{8,}$/, 'Enter at least 8 characters (demo).'],
    acct_name: [/\S.*\S/, 'Enter your name.'],
    acct_contact: [/^((\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}|[^@\s]+@[^@\s]+\.[^@\s]+)$/, 'Enter a 10-digit Indian mobile number or an email address.'],
    acct_code: [/^\d{6}$/, 'Enter the 6-digit code.'],
    acct_mobile: [/^$|^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/, 'Enter a 10-digit Indian mobile number.'],
    acct_email: SP.rulesFor.email
  });

  const field = (name, label, value, attrs, wide) => '<label' + (wide ? ' class="wide"' : '') + '>' + label + '<input name="' + name + '" value="' + esc(value || '') + '" ' + (attrs || '') + '></label>';
  // A mobile number becomes its last 10 digits, so +91, 91 and plain forms reach one account.
  const contactOf = text => (text.includes('@') ? text.trim().toLowerCase() : text.replace(/\D/g, '').slice(-10));
  const idOf = contact => contact.replace(/[\s-]/g, ''); // the id store.customerLogin makes

  SP.pages.login = () => {
    if (store.state.customer) { location.replace(nextPage()); return; }
    const root = $('#login');
    let join = false, way = 'password', typed = { acct_name: '', acct_contact: '' };
    const REMEMBER = 'stedman.remember';
    const remembered = () => { try { return localStorage.getItem(REMEMBER) || ''; } catch (e) { return ''; } };
    const toggle = (list, current, attr) => '<div class="row" role="group" aria-label="' + attr[1] + '">' + list.map(([label, v]) => '<button type="button" class="btn' + (v === current ? '' : ' secondary') + '" data-' + attr[0] + '="' + v + '" aria-pressed="' + (v === current) + '">' + label + '</button>').join('') + '</div>';

    // Demonstration only: the password is checked for length and then discarded. It is never stored or compared.
    function password(focus) {
      root.innerHTML = '<div class="card stack login-card"><h1 style="font-size:1.8rem;margin:0">Sign in</h1>' + toggle([['Email and password', 'password'], ['Mobile or email code', 'code']], way, ['way', 'Sign-in method']) +
        '<p class="alert warn small" style="margin:0">Demo only. Do not type a real password: any 8 characters work, and it is not saved or checked.</p>' +
        '<form class="stack" novalidate>' + field('acct_login', 'Email', remembered(), 'type="email" autocomplete="username" maxlength="80"') +
        '<label>Password<span class="reveal-row"><input name="acct_pass" type="password" autocomplete="off" maxlength="64"><button type="button" class="btn secondary" data-reveal aria-pressed="false">Show<span class="sr-only"> password</span></button></span></label>' +
        '<div class="row between"><label class="check"><input type="checkbox" name="remember"' + (remembered() ? ' checked' : '') + '><span>Remember me</span></label><button type="button" class="btn ghost" data-forgot>Forgot password?</button></div>' +
        '<button type="submit" class="btn block">Sign in (demo)</button></form>' +
        '<p class="small" style="margin:0">New here? <button type="button" class="btn ghost" data-register>Create an account</button></p></div>';
      const form = $('form', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (!SP.check(form, ['acct_login', 'acct_pass'])) return;
        const email = contactOf(form.elements.acct_login.value);
        try { form.elements.remember.checked ? localStorage.setItem(REMEMBER, email) : localStorage.removeItem(REMEMBER); } catch (err) {}
        form.elements.acct_pass.value = '';
        store.customerLogin(email);
        location.replace(nextPage());
      });
      $('[data-reveal]', root).addEventListener('click', e => {
        const input = form.elements.acct_pass, show = input.type === 'password', b = e.currentTarget;
        input.type = show ? 'text' : 'password';
        b.setAttribute('aria-pressed', String(show));
        b.innerHTML = (show ? 'Hide' : 'Show') + '<span class="sr-only"> password</span>';
      });
      $('[data-forgot]', root).addEventListener('click', forgot);
      $('[data-register]', root).addEventListener('click', () => { way = 'code'; join = true; start('[name=acct_name]'); });
      $$('[data-way]', root).forEach(b => b.addEventListener('click', () => { way = b.dataset.way; way === 'code' ? start('[data-way=code]') : password('[data-way=password]'); }));
      if (focus) $(focus, root).focus();
    }

    function forgot() {
      root.innerHTML = '<div class="card stack"><h1 style="font-size:1.8rem;margin:0">Reset password</h1><p class="muted" style="margin:0">Demonstration only. No email is sent.</p><form class="stack" novalidate>' + field('acct_login', 'Email', '', 'type="email" autocomplete="username"') +
        '<button type="submit" class="btn block">Send reset link (demo)</button></form><div role="status" id="reset-done"></div><button type="button" class="btn ghost" data-back>Back to sign in</button></div>';
      const form = $('form', root);
      form.addEventListener('submit', e => { e.preventDefault(); if (SP.check(form, ['acct_login'])) $('#reset-done').innerHTML = '<p class="alert ok" style="margin:0">Demo: nothing was sent. In a live site a reset link would go to this address.</p>'; });
      $('[data-back]', root).addEventListener('click', () => password('[data-forgot]'));
      form.elements.acct_login.focus();
    }

    function start(focus) {
      root.innerHTML = '<div class="card stack"><h1 style="font-size:1.8rem;margin:0">' + (join ? 'Create account' : 'Sign in') + '</h1>' +
        toggle([['Email and password', 'password'], ['Mobile or email code', 'code']], way, ['way', 'Sign-in method']) +
        '<div class="row" role="group" aria-label="Sign in or create account">' + [['Sign in', false], ['Create account', true]].map(([label, v]) => '<button type="button" class="btn' + (v === join ? '' : ' secondary') + '" data-join="' + v + '" aria-pressed="' + (v === join) + '">' + label + '</button>').join('') + '</div>' +
        '<form class="stack" novalidate>' + (join ? field('acct_name', 'Your name', typed.acct_name, 'autocomplete="name" maxlength="60"') : '') +
        field('acct_contact', 'Mobile number or email', typed.acct_contact, 'autocomplete="username" maxlength="80"') +
        '<button type="submit" class="btn block">Get code</button></form>' +
        '<p class="small muted" style="margin:0">Prototype: the account is kept in this browser only and nothing is sent or verified. Use made-up details.</p></div>';
      $$('[data-way]', root).forEach(b => b.addEventListener('click', () => { way = b.dataset.way; way === 'code' ? start('[data-way=code]') : password('[data-way=password]'); }));
      root.querySelectorAll('[data-join]').forEach(b => b.addEventListener('click', () => {
        Object.assign(typed, SP.values($('form', root)));
        join = b.dataset.join === 'true';
        start('[data-join="' + join + '"]');
      }));
      $('form', root).addEventListener('submit', e => {
        e.preventDefault();
        if (!SP.check(e.target, (join ? ['acct_name'] : []).concat('acct_contact'))) return;
        Object.assign(typed, SP.values(e.target));
        const contact = contactOf(typed.acct_contact), known = !!store.state.profiles[idOf(contact)];
        if (known === join) {
          SP.errors(e.target, { acct_contact: join ? 'An account already exists for this. Choose Sign in.' : 'No account in this browser for this. Choose Create account.' });
          return;
        }
        code(contact);
      });
      if (focus) $(focus, root).focus();
    }

    function code(contact) {
      const make = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
      let sent = make();
      root.innerHTML = '<div class="card stack"><h1 style="font-size:1.8rem;margin:0">Enter the code</h1><p style="margin:0">For ' + esc(contact) + '</p>' +
        '<div class="alert warn" role="status">Demo code, shown here because no SMS or email is sent:<br><strong class="acct-code" id="demo-code">' + sent + '</strong></div>' +
        '<form class="stack" novalidate>' + field('acct_code', '6-digit code', '', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6"') +
        '<button type="submit" class="btn block">' + (join ? 'Create account' : 'Sign in') + '</button></form>' +
        '<div class="row between"><button type="button" class="btn ghost" id="again">New code</button><button type="button" class="btn ghost" id="back">Change number or email</button></div></div>';
      const form = $('form', root);
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (!SP.check(form, ['acct_code'])) return;
        if (form.elements.acct_code.value !== sent) { SP.errors(form, { acct_code: 'That code does not match. Check it or get a new code.' }); return; }
        store.customerLogin(contact);
        if (join) store.updateProfile(Object.assign({ name: typed.acct_name.trim() }, contact.includes('@') ? { email: contact } : { phone: contact }));
        $('[type=submit]', form).classList.add('busy');
        location.replace(nextPage());
      });
      $('#again', root).addEventListener('click', () => {
        sent = make();
        $('#demo-code').textContent = sent;
        form.reset(); SP.errors(form, {}); form.elements.acct_code.focus();
      });
      $('#back', root).addEventListener('click', () => start('[name=acct_contact]'));
      form.elements.acct_code.focus();
    }
    password();
  };

  SP.pages.account = () => {
    if (!store.state.customer) { location.replace('login.html'); return; }
    const dialog = $('#address-dialog'), form = $('#address-form');

    function drawProfile() {
      const p = store.profile(), byEmail = p.id.includes('@');
      $('#profile').innerHTML = '<form class="card stack" id="profile-form" novalidate><div class="acct-who"><b class="ava" aria-hidden="true">' + SP.avatar(p) + '</b><strong>' + esc(p.name || (byEmail ? p.email : p.phone)) + '</strong></div><div class="fields">' + field('acct_name', 'Name', p.name, 'autocomplete="name" maxlength="60"') +
        '<label>' + (byEmail ? 'Email' : 'Mobile number') + ' (used to sign in)<input value="' + esc(byEmail ? p.email : p.phone) + '" readonly></label>' +
        (byEmail ? field('acct_mobile', 'Mobile number (optional)', p.phone, 'type="tel" autocomplete="tel" maxlength="16"') : field('acct_email', 'Email (optional)', p.email, 'type="email" autocomplete="email" maxlength="80"')) +
        '<label>Preferred payment method (optional)<select name="acct_pay"><option value="">No preference</option>' + SP.retailMethods.map(([m]) => '<option' + (m === p.pay ? ' selected' : '') + '>' + m + '</option>').join('') + '</select></label>' +
        '</div><p class="small muted" style="margin:0">The optional contact and payment method fill in checkout. They are not used to sign in.</p>' +
        '<div class="row between"><button type="submit" class="btn">Save profile</button><div class="row"><button type="button" class="btn ghost" id="acct-delete">Delete my details</button><button type="button" class="btn secondary" id="acct-out">Sign out</button></div></div></form>';
      $('#profile-form').addEventListener('submit', e => {
        e.preventDefault();
        const key = byEmail ? 'acct_mobile' : 'acct_email';
        if (!SP.check(e.target, ['acct_name', key])) return;
        const v = SP.values(e.target);
        store.updateProfile({ name: v.acct_name.trim(), [byEmail ? 'phone' : 'email']: v[key].trim(), pay: v.acct_pay });
        const now = store.profile();
        $('#profile .ava').innerHTML = SP.avatar(now);
        $('#profile .acct-who strong').textContent = now.name;
        SP.toast('Profile saved');
      });
    }

    function drawAddresses() {
      const list = store.addresses();
      $('#addresses').innerHTML = list.length ? '<div class="grid">' + list.map(a => '<div class="card stack"><address><strong>' + esc(a.contact) + '</strong><br>' + esc(a.street) + '<br>' + esc(a.city) + ' ' + esc(a.pin) + '<br>' + esc(a.phone) + '</address><div class="row">' +
        '<button type="button" class="btn secondary" data-edit="' + esc(a.id) + '">Edit<span class="sr-only"> address for ' + esc(a.contact) + '</span></button><button type="button" class="btn ghost" data-delete="' + esc(a.id) + '">Delete<span class="sr-only"> address for ' + esc(a.contact) + '</span></button></div></div>').join('') + '</div>'
        : SP.empty('home', 'No saved addresses', 'Use “Add address” to save one.');
    }

    function editAddress(id) {
      const p = store.profile(), a = store.addresses().find(x => x.id === id) || { contact: p.name, phone: p.phone };
      $('#address-title').textContent = a.id ? 'Edit address' : 'Add address';
      form.dataset.id = a.id || '';
      form.innerHTML = '<div class="fields">' + field('contact', 'Contact person', a.contact, 'autocomplete="name" maxlength="60"') + field('phone', 'Mobile number', a.phone, 'type="tel" autocomplete="tel" maxlength="16"') +
        field('street', 'Street address', a.street, 'autocomplete="street-address" maxlength="120"', true) + field('city', 'City and state', a.city, 'autocomplete="address-level2" maxlength="60"') + field('pin', 'PIN code', a.pin, 'inputmode="numeric" maxlength="6" autocomplete="postal-code"') +
        '</div><button type="submit" class="btn block">Save address</button>';
      dialog.showModal();
    }

    function drawOrders() {
      const orders = store.orders().slice(0, 5);
      $('#recent').innerHTML = orders.length ? '<div class="stack">' + orders.map(o => '<article class="card stack"><div class="row between"><div><h3 style="margin:0">Order #' + esc(o.id) + '</h3><span class="small muted">' + esc(o.date) + '</span></div><span class="badge ' + (o.status === 'Delivered' ? 'ok' : 'warn') + '">' + esc(o.status) + '</span></div>' +
        '<p class="small" style="margin:0">' + o.lines.map(l => esc(l.qty) + ' × ' + esc(l.name)).join(', ') + '</p><div class="row between"><strong>' + money(o.total) + '</strong><div class="row"><a class="btn secondary" href="order.html?id=' + encodeURIComponent(o.id) + '">View<span class="sr-only"> order ' + esc(o.id) + '</span></a><button type="button" class="btn" data-again="' + esc(o.id) + '">Reorder<span class="sr-only"> ' + esc(o.id) + '</span></button></div></div></article>').join('') + '</div>'
        : SP.empty('box', 'No orders yet', 'Orders you place while signed in appear here.', '<a class="btn" href="products.html">Browse products</a>');
    }

    function drawWishlist() {
      const saved = store.state.saved.map(SP.product).filter(Boolean);
      $('#wishlist').innerHTML = saved.length ? SP.repNote + '<div class="grid products">' + saved.map(p => '<div class="acct-wish">' + SP.card(p) + '<button type="button" class="btn ghost" data-unsave="' + esc(p.id) + '">Remove<span class="sr-only"> ' + esc(p.name) + ' from wishlist</span></button></div>').join('') + '</div>'
        : SP.empty('bookmark', 'Your wishlist is empty', 'Use “Save for later” on a product page to keep it here.', '<a class="btn secondary" href="products.html">Browse products</a>');
    }

    $('#address-add').addEventListener('click', () => editAddress());
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!SP.check(form, ['contact', 'phone', 'street', 'city', 'pin'])) return;
      const row = { id: form.dataset.id };
      ['contact', 'phone', 'street', 'city', 'pin'].forEach(k => { row[k] = form.elements[k].value.trim(); });
      const id = store.saveAddress(row);
      dialog.close();
      drawAddresses();
      $('[data-edit="' + id + '"]').focus();
      SP.toast('Address saved');
    });
    // Back must not restore a signed-out account page from the browser's cache.
    window.addEventListener('pageshow', e => { if (e.persisted && !store.state.customer) location.reload(); });
    $('.acct-sections').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (b.id === 'acct-out') { store.customerLogout(); location.replace('login.html'); }
      else if (b.id === 'acct-delete') {
        if (!confirm('Delete your profile and saved addresses, and sign out? Orders already placed keep the name and address on them. This cannot be undone.')) return;
        store.deleteCustomer(); try { localStorage.removeItem('stedman.remember'); } catch (e) {}
        try { sessionStorage.removeItem('stedman.checkout'); } catch (err) {}
        location.replace('login.html');
      } else if (d.edit) editAddress(d.edit);
      else if (d.delete) {
        if (!confirm('Delete this address?')) return;
        store.removeAddress(d.delete);
        drawAddresses(); $('#address-add').focus(); SP.toast('Address deleted');
      } else if (d.again) {
        const r = store.reorder(d.again);
        if (!r) return;
        SP.toast((r.added ? r.added + ' line' + (r.added > 1 ? 's' : '') + ' added at current prices.' : 'Nothing was added.') +
          (r.raised.length ? ' Raised to the minimum: ' + r.raised.join(', ') + '.' : '') + (r.skipped.length ? ' Not available now: ' + r.skipped.join(', ') + '.' : ''),
          r.added ? { href: 'cart.html', label: 'View cart' } : null);
      } else if (d.unsave) {
        if (store.state.saved.includes(d.unsave)) store.toggleSaved(d.unsave); // the card's heart may have removed it already
        drawWishlist(); $('#h-wishlist').focus(); SP.toast('Removed from wishlist');
      }
    });
    drawProfile(); drawAddresses(); drawOrders(); drawWishlist();
  };
})();
