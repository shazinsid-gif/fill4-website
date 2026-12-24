(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.body.dataset.root || '';

  // Mobile menu
  const btn = $('.menu-btn'), nav = $('.nav');
  const setMenu = open => {
    btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu';
    nav.classList.toggle('open', open); document.documentElement.classList.toggle('locked', open);
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  matchMedia('(min-width: 1281px)').addEventListener('change', () => setMenu(false));

  // Submenus: buttons work by click and keyboard, desktop also opens on hover through CSS
  const subs = $$('.sub-btn');
  const closeSubs = except => subs.forEach(b => b !== except && b.setAttribute('aria-expanded', 'false'));
  subs.forEach(b => b.addEventListener('click', () => {
    closeSubs(b); b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true');
  }));
  document.addEventListener('click', e => { if (!e.target.closest('.nav')) closeSubs(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = subs.find(b => b.getAttribute('aria-expanded') === 'true');
    if (open) { closeSubs(); open.focus(); }
    else if (nav.classList.contains('open')) { setMenu(false); btn.focus(); }
  });

  // Homepage façade: the pointed-at or focused bay opens
  const bays = $$('.bay');
  const openBay = b => bays.forEach(x => x.classList.toggle('is-open', x === b));
  bays.forEach(b => { b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && openBay(b)); b.addEventListener('focus', () => openBay(b)); });

  // Each bay fills once its photograph is ready
  bays.forEach(b => {
    const im = $('img', b), go = () => b.classList.add('in');
    if (im.complete) go(); else { im.addEventListener('load', go); im.addEventListener('error', go); }
  });

  // Division list swaps the large picture
  const pics = $$('.div-pic img');
  $$('.div-list a').forEach((a, i) => ['pointerenter', 'focus'].forEach(ev => a.addEventListener(ev, () => {
    pics.forEach((p, j) => p.classList.toggle('on', i === j));
    $$('.div-list a').forEach((x, j) => x.classList.toggle('on', i === j));
  })));

  // Facebook page embed: its width must be given when it loads, between 180 and 500.
  // Added after this page has finished loading, so Facebook never slows the page itself.
  $$('.fb').forEach(box => {
    const show = () => {
      const w = Math.max(180, Math.min(500, Math.floor(box.clientWidth))), f = document.createElement('iframe');
      f.width = w; f.height = 720; f.title = 'Latest posts from the Fill 4 Decor Facebook page';
      f.allow = 'encrypted-media; picture-in-picture'; f.allowFullscreen = true;
      f.src = 'https://www.facebook.com/plugins/page.php?' + new URLSearchParams({ href: box.dataset.page, tabs: 'timeline', width: w, height: 720, small_header: true, adapt_container_width: true, hide_cover: true, show_facepile: false });
      box.append(f);
    };
    if (!('IntersectionObserver' in window)) return show();
    const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); show(); } }, { rootMargin: '300px' });
    const start = () => setTimeout(() => io.observe(box), 300);
    document.readyState === 'complete' ? start() : addEventListener('load', start);
  });

  // Enquiry list, kept in this browser only
  const KEY = 'fill4-enquiry';
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const bar = $('.enquiry-bar'), listField = $('#products');
  const render = () => {
    const list = read();
    $$('[data-add]').forEach(b => {
      const on = list.includes(b.dataset.add);
      b.setAttribute('aria-pressed', on); b.textContent = on ? 'Added to enquiry' : 'Add to enquiry';
    });
    if (bar) { bar.hidden = !list.length || !!listField; $('span', bar).textContent = `${list.length} ${list.length === 1 ? 'product' : 'products'} in your enquiry`; }
    const chosen = $('.chosen');
    if (chosen && listField) {
      chosen.hidden = !list.length; listField.value = list.join(', ');
      const ul = $('ul', chosen); ul.replaceChildren(...list.map(n => {
        const li = document.createElement('li'), x = document.createElement('button');
        li.append(n + ' '); x.type = 'button'; x.textContent = 'Remove'; x.setAttribute('aria-label', 'Remove ' + n);
        x.onclick = () => { write(read().filter(v => v !== n)); render(); };
        li.append(x); return li;
      }));
    }
  };
  $$('[data-add]').forEach(b => b.addEventListener('click', () => {
    const l = read(), n = b.dataset.add; write(l.includes(n) ? l.filter(v => v !== n) : [...l, n]); render();
  }));
  render();

  // Preselect the enquiry subject from ?about=
  const about = new URLSearchParams(location.search).get('about'), sel = $('#subject');
  if (about && sel) { const o = [...sel.options].find(o => o.text === about); if (o) sel.value = o.value; }

  // Enquiry forms: no server. The message opens in the visitor's own email or WhatsApp.
  $$('form.enquiry').forEach(form => form.addEventListener('submit', e => {
    e.preventDefault();
    const via = e.submitter?.value || 'email';
    const lines = $$('[name]', form).filter(f => f.value.trim() && f.type !== 'submit' && (f.type !== 'checkbox' || f.checked)).map(f => `${f.dataset.label || f.name}: ${f.value.trim()}`);
    const text = `Enquiry for Fill 4 Decor\n\n${lines.join('\n')}`;
    const subject = 'Website enquiry: ' + ($('[name=subject]', form)?.value || 'General');
    const out = $('.form-status', form);
    if (via === 'whatsapp') { window.open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); out.textContent = 'WhatsApp is opening with your enquiry. Press send there to finish.'; }
    else { location.href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`; out.textContent = `Your email app is opening with your enquiry. Press send there to finish. If nothing opens, write to ${form.dataset.mail}.`; }
  }));
})();
