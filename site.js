/* Shared behaviour: theme, mobile menu, scroll state, reveal, contact form, WhatsApp-safe links */
(function () {
  const root = document.documentElement;

  // Theme
  const saved = (() => { try { return localStorage.getItem('theme'); } catch (e) { return null; } })();
  const preferLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  root.setAttribute('data-theme', saved || (preferLight ? 'light' : 'dark'));
  function syncIcons() {
    const light = root.getAttribute('data-theme') === 'light';
    document.querySelectorAll('.theme-toggle i').forEach(i => i.className = light ? 'fas fa-moon' : 'fas fa-sun');
  }
  document.querySelectorAll('.theme-toggle').forEach(b => b.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncIcons();
  }));
  syncIcons();

  // Mobile menu
  const toggle = document.querySelector('.nav-toggle');
  const mobile = document.querySelector('.nav-mobile');
  if (toggle && mobile) {
    toggle.addEventListener('click', () => {
      mobile.classList.toggle('open');
      toggle.querySelector('i').className = mobile.classList.contains('open') ? 'fas fa-xmark' : 'fas fa-bars';
    });
    mobile.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobile.classList.remove('open')));
  }

  // Scroll: nav state, progress bar, back-to-top, active link
  const nav = document.querySelector('.nav');
  const progress = document.querySelector('.progress');
  const toTop = document.querySelector('.to-top');
  const links = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (nav) nav.classList.toggle('scrolled', y > 30);
    if (toTop) toTop.classList.toggle('show', y > 600);
    let current = null;
    targets.forEach(t => { if (t.offsetTop <= y + window.innerHeight * .35) current = t; });
    links.forEach(a => a.classList.toggle('active', !!current && a.getAttribute('href') === '#' + current.id));
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Reveal on scroll
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('show'); io.unobserve(e.target); } });
  }, { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // Contact form (Formspree)
  const form = document.getElementById('contactForm');
  if (form) form.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = document.getElementById('formMsg');
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    const label = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      msg.textContent = res.ok ? "Thanks! I'll reply soon." : 'Something went wrong. Please try WhatsApp.';
      msg.className = 'msg ' + (res.ok ? 'ok' : 'err');
      if (res.ok) form.reset();
    } catch (err) {
      msg.textContent = 'Network error. Please try WhatsApp.';
      msg.className = 'msg err';
    }
    btn.disabled = false;
    btn.innerHTML = label;
  });

  // Client stories slider (index)
  document.querySelectorAll('[data-tm]').forEach(sec => {
    const slides = Array.from(sec.querySelectorAll('.tm-slide'));
    const dots = sec.querySelector('.tm-dots');
    const n = slides.length;
    let idx = 0;
    dots.innerHTML = slides.map((_, i) => `<span data-i="${i}" role="button" aria-label="Show client ${i + 1}"></span>`).join('');
    function show(i) {
      idx = (i + n) % n;
      slides.forEach((s, k) => s.classList.toggle('is-active', k === idx));
      dots.querySelectorAll('span').forEach((d, k) => d.classList.toggle('active', k === idx));
    }
    sec.querySelector('.tm-prev').addEventListener('click', () => show(idx - 1));
    sec.querySelector('.tm-next').addEventListener('click', () => show(idx + 1));
    dots.addEventListener('click', e => { const s = e.target.closest('span'); if (s) show(+s.dataset.i); });
    show(0);
  });

  // Footer year
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();