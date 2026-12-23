(() => {
  'use strict';
  const motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // --- En-tête : état compact au défilement -------------------------------
  const header = document.querySelector('.site-header');
  const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 30);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  // --- Menu mobile ---------------------------------------------------------
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.querySelector('.main-nav');
  const setMenu = (open) => {
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    mainNav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  };
  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  mainNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));

  // --- Apparitions au défilement -------------------------------------------
  // Filet de sécurité : si IntersectionObserver manque (vieux navigateur),
  // tout est rendu visible immédiatement plutôt que de rester masqué.
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.13 });
    document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));
  } else {
    document.querySelectorAll('.reveal').forEach((element) => element.classList.add('is-visible'));
  }

  // --- Compteurs animés (bandeau de chiffres) ------------------------------
  const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const animateCount = (el) => {
    const target = parseInt(el.dataset.count, 10) || 0;
    const pad = parseInt(el.dataset.pad || '0', 10);
    const suffix = el.dataset.suffix || '';
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / 1900, 1);
      el.textContent = String(Math.round(easeOutExpo(p) * target)).padStart(pad, '0') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (motionOK && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { animateCount(entry.target); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('[data-count]').forEach((el) => counterObserver.observe(el));
  }

  // --- Parallaxe + curseur personnalisé (une seule boucle rAF) ------------
  // La parallaxe est désactivée sur écrans tactiles : économise la batterie
  // et évite tout saccadement au défilement sur mobile.
  const parallaxEls = (motionOK && canHover)
    ? Array.from(document.querySelectorAll('[data-parallax]')).map((el) => ({ el, speed: parseFloat(el.dataset.parallax) || 0 }))
    : [];
  const cursor = document.querySelector('.cursor');
  const cursorDot = cursor ? cursor.querySelector('.cursor-dot') : null;
  const cursorRing = cursor ? cursor.querySelector('.cursor-ring') : null;
  let cursorOn = false, cursorSeen = false, mouseX = -100, mouseY = -100, ringX = -100, ringY = -100;

  if (cursor && canHover && motionOK) {
    cursorOn = true;
    document.documentElement.classList.add('cursor-on');
    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX; mouseY = e.clientY;
      if (!cursorSeen) { cursorSeen = true; ringX = mouseX; ringY = mouseY; cursor.style.opacity = '1'; }
    }, { passive: true });
    document.addEventListener('mouseleave', () => { cursor.style.opacity = '0'; });
    document.addEventListener('mouseenter', () => { if (cursorSeen) cursor.style.opacity = '1'; });
    const hoverSelector = 'a, button, input, textarea, select, label';
    document.addEventListener('mouseover', (e) => cursor.classList.toggle('is-link', Boolean(e.target.closest(hoverSelector))));
    document.addEventListener('mousedown', () => cursor.classList.add('is-press'));
    document.addEventListener('mouseup', () => cursor.classList.remove('is-press'));
  }

  const tick = () => {
    if (parallaxEls.length) {
      const vh = window.innerHeight;
      parallaxEls.forEach(({ el, speed }) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -140 || r.top > vh + 140) return;
        const delta = r.top + r.height / 2 - vh / 2;
        el.style.translate = `0 ${(-delta * speed).toFixed(1)}px`;
      });
    }
    if (cursorOn && cursorSeen) {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      cursorDot.style.translate = `${mouseX}px ${mouseY}px`;
      cursorRing.style.translate = `${ringX.toFixed(1)}px ${ringY.toFixed(1)}px`;
    }
    requestAnimationFrame(tick);
  };
  if (parallaxEls.length || cursorOn) requestAnimationFrame(tick);

  // --- Boutons magnétiques -------------------------------------------------
  if (canHover && motionOK) {
    document.querySelectorAll('.button, .nav-book').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.16;
        const y = (e.clientY - r.top - r.height / 2) * 0.3;
        btn.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.translate = '0px 0px'; });
    });
  }

  // --- Formulaire : ouvre le client mail de la maison ----------------------
  const bookingForm = document.querySelector('#booking-form');
  const toast = document.querySelector('#toast');
  let toastTimer;
  bookingForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!bookingForm.reportValidity()) return;
    const formData = new FormData(bookingForm);
    const subject = encodeURIComponent('Demande de séjour — Maison Orée');
    const body = encodeURIComponent(`Bonjour Maison Orée,\n\nDates souhaitées : ${formData.get('dates')}\nMon adresse e-mail : ${formData.get('email')}\n\n${formData.get('message') || ''}\n\nÀ bientôt !`);
    window.location.href = `mailto:khanihenoc8@gmail.com?subject=${subject}&body=${body}`;
    toast.textContent = 'Votre application de messagerie va s’ouvrir avec votre demande.';
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 4200);
  });
})();
