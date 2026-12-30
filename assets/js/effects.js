// Decorative effects and the theme switch. The shop works without any of them.
(function () {
  const SP = window.SP, root = document.documentElement;
  const media = q => window.matchMedia(q).matches;

  function theme() {
    const buttons = document.querySelectorAll('[data-theme-toggle]');
    const paint = () => {
      const dark = root.dataset.theme === 'dark';
      buttons.forEach(b => b.setAttribute('aria-pressed', String(dark)));
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = dark ? '#0b1418' : '#0b2f3f';
    };
    const set = name => {
      root.dataset.theme = name;
      try { localStorage.setItem('sp-theme', name); } catch (e) { /* private mode: lasts for this page */ }
      paint();
    };
    buttons.forEach(button => button.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      if (!document.startViewTransition || media('(prefers-reduced-motion: reduce)')) return set(next);
      const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add('theming');
      const change = document.startViewTransition(() => set(next));
      change.ready.then(() => root.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 450, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
      change.finished.catch(() => {}).then(() => root.classList.remove('theming'));
    }));
    window.addEventListener('storage', e => { if (e.key === 'sp-theme' && e.newValue) { root.dataset.theme = e.newValue; paint(); } });
    paint();
  }

  function progress() {
    document.body.insertAdjacentHTML('beforeend', '<div class="progress no-print" aria-hidden="true"></div>');
    const bar = document.body.lastElementChild;
    const draw = () => {
      const room = root.scrollHeight - root.clientHeight;
      bar.style.scale = (room > 0 ? Math.min(1, scrollY / room) : 0) + ' 1';
    };
    addEventListener('scroll', draw, { passive: true });
    addEventListener('resize', draw);
    draw();
  }

  function avatars() {
    const box = document.querySelector('#home-avatars');
    const listed = SP.products.filter(p => p.img);
    if (!box || !listed.length) return;
    const shown = listed.slice(0, 5), more = SP.products.length - shown.length;
    box.innerHTML = '<span class="stack-row" aria-hidden="true">' + shown.map(p => '<img src="assets/img/' + p.img + '-320.webp" alt="" width="44" height="44">').join('') +
      (more > 0 ? '<b>+' + more + '</b>' : '') + '</span><span>See all ' + SP.products.length + ' listed products</span>';
    box.hidden = false;
  }

  function marquee() {
    const button = document.querySelector('.marquee-pause');
    if (!button) return;
    button.addEventListener('click', () => {
      const paused = button.closest('.markets').classList.toggle('paused');
      button.textContent = paused ? 'Play' : 'Pause';
    });
  }

  function pointer() {
    const tiles = document.querySelectorAll('.bento .feature');
    if (!tiles.length || !media('(hover: hover) and (pointer: fine)') || media('(prefers-reduced-motion: reduce)')) return;
    document.body.insertAdjacentHTML('beforeend', '<div class="pointer no-print" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 3l16 7-7 2-3 7z"/></svg><span></span></div>');
    const dot = document.body.lastElementChild, label = dot.querySelector('span');
    tiles.forEach(tile => {
      const link = tile.querySelector('a.btn');
      if (!link) return;
      tile.classList.add('pointing');
      tile.addEventListener('pointermove', e => {
        const over = e.target.closest('a');
        dot.classList.toggle('on', !over);
        label.textContent = link.textContent.trim();
        dot.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
      });
      tile.addEventListener('pointerleave', () => dot.classList.remove('on'));
      // The label says "Shop", so a click anywhere on the tile goes there.
      tile.addEventListener('click', e => { if (!e.target.closest('a')) link.click(); });
    });
    addEventListener('scroll', () => dot.classList.remove('on'), { passive: true });
  }

  SP.effects = () => { theme(); progress(); avatars(); marquee(); pointer(); };
})();
