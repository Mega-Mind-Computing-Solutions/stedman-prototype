// Information pages, the enquiry and side-effect forms, and the chat button. Nothing here is sent or saved.
(function () {
  const SP = window.SP, $ = SP.$, $$ = SP.$$, esc = SP.esc;

  SP.addIcons({ chat: '<path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719"/>' });
  Object.assign(SP.rulesFor, {
    ct_name: [/\S/, 'Enter your name.'],
    ct_message: [/\S/, 'Enter your message.'],
    se_product: [/\S/, 'Choose a product.'],
    se_what: [/\S/, 'Describe what happened.'],
    se_name: [/\S/, 'Enter your name.']
  });

  // Checks a form that needs the listed fields plus an email address or a mobile number.
  function form(el, keys, done) {
    el.addEventListener('input', () => { $('.result', el.parentNode).innerHTML = ''; });
    el.addEventListener('submit', e => {
      e.preventDefault();
      const v = SP.values(el), prefix = keys[0].slice(0, 3), mail = prefix + 'email', phone = prefix + 'phone';
      const errors = SP.validate(v, keys);
      if (!v[mail].trim() && !v[phone].trim()) errors[mail] = 'Enter an email address or a mobile number.';
      else {
        if (!SP.rulesFor.email[0].test(v[mail].trim())) errors[mail] = SP.rulesFor.email[1];
        if (v[phone].trim() && !SP.rulesFor.phone[0].test(v[phone].trim())) errors[phone] = SP.rulesFor.phone[1];
      }
      const result = $('.result', el.parentNode);
      result.innerHTML = '';
      if (!SP.errors(el, errors)) return;
      result.innerHTML = '<div class="alert warn" tabindex="-1">' + done + '</div>';
      result.firstChild.focus();
    });
  }

  SP.pages.contact = () => {
    const el = $('#contact-form'), p = SP.product(SP.param('p'));
    if (SP.param('subject') === 'trade') el.elements.ct_subject.value = 'Trade or distribution';
    if (p) el.elements.ct_message.value = 'Trade enquiry about ' + p.name + '.';
    form(el, ['ct_name', 'ct_message'],
      '<strong>Your enquiry was not sent.</strong> The details are filled in correctly, but this prototype sends and saves nothing. To reach Stedman, write to ' + esc(SP.company.email) + ' or call ' + esc(SP.company.phone) + '.');
  };

  SP.pages['side-effects'] = () => {
    const select = $('#side-form').elements.se_product;
    select.insertAdjacentHTML('beforeend', SP.products.map(p => '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>').join('') + '<option value="other">Another product, or not sure</option>');
    if (SP.product(SP.param('p'))) select.value = SP.param('p');
    form($('#side-form'), ['se_product', 'se_what', 'se_name'],
      '<strong>Your report was not sent.</strong> Nobody has received it, and this prototype does not save it. Contact a doctor, or contact Stedman directly at ' + esc(SP.company.email) + ' or ' + esc(SP.company.phone) + '.');
  };

  const chat = $('#whatsapp');
  if (!chat) return;
  chat.innerHTML = SP.icon('chat') + '<span>Chat on WhatsApp</span>';
  chat.setAttribute('aria-label', 'Chat on WhatsApp');
  chat.setAttribute('aria-haspopup', 'dialog');
  chat.hidden = false;
  document.body.insertAdjacentHTML('beforeend', '<dialog id="chat-dialog" aria-labelledby="chat-title"><div class="head"><h2 id="chat-title">Chat on WhatsApp</h2><button type="button" class="icon-btn" data-close aria-label="Close chat">' + SP.icon('close') + '</button></div>' +
    '<div class="body"><p>Chat is not connected yet. It will connect once Stedman confirms a WhatsApp Business number.</p><a class="btn" href="contact.html">Contact and enquiries</a></div></dialog>');
  chat.addEventListener('click', () => $('#chat-dialog').showModal());

  // A fixed button would sit on whatever scrolls under it, so it steps aside while a control is there.
  let queued = false;
  function place() {
    queued = false;
    const c = chat.getBoundingClientRect();
    const covering = $$('main a, main button, main input, main select, main textarea, main summary, main label, footer a, .buy-bar').some(el => {
      const r = el.getBoundingClientRect();
      return r.width && r.height && r.left < c.right + 4 && r.right > c.left - 4 && r.top < c.bottom + 4 && r.bottom > c.top - 4;
    });
    chat.classList.toggle('aside', covering);
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
  document.addEventListener('scroll', queue, { capture: true, passive: true }); // capture: also rails and tables
  window.addEventListener('resize', queue);
  document.addEventListener('transitionend', queue);
  document.addEventListener('animationend', queue);
  new ResizeObserver(queue).observe($('#main'));
  new MutationObserver(queue).observe($('#main'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
  queue();
})();
