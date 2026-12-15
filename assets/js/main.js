'use strict';
document.documentElement.classList.add('js');

// mobile menu
const bar = document.querySelector('.bar');
const menuBtn = document.querySelector('.menu-btn');
if (bar && menuBtn) {
  menuBtn.addEventListener('click', () => {
    const open = bar.classList.toggle('is-open');
    if (open) bar.style.setProperty('--menu-top', Math.round(bar.getBoundingClientRect().bottom) + 'px');
    document.documentElement.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.menu-btn__label').textContent = open ? 'Close menu' : 'Menu';
  });
  // a tap on any menu link closes the menu (also covers the consultation popup)
  bar.querySelector('.nav').addEventListener('click', (e) => {
    if (e.target.closest('a') && bar.classList.contains('is-open')) menuBtn.click();
  });
  // services list folds open inside the mobile menu
  bar.querySelectorAll('.sub-toggle').forEach((t) => t.addEventListener('click', () => {
    const open = t.parentElement.classList.toggle('is-open');
    t.setAttribute('aria-expanded', String(open));
  }));
  matchMedia('(min-width: 64.0625rem)').addEventListener('change', (m) => {
    if (m.matches && bar.classList.contains('is-open')) menuBtn.click();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && bar.classList.contains('is-open')) { menuBtn.click(); menuBtn.focus(); }
  });
}

// enquiry form: validates, never pretends to send
document.querySelectorAll('form[data-endpoint]').forEach((form) => {
  const help = form.querySelector('.form__help');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let first = null;
    form.querySelectorAll('[required]').forEach((el) => {
      const ok = el.type === 'checkbox' ? el.checked : el.value.trim() !== '';
      el.setAttribute('aria-invalid', String(!ok));
      if (!ok && !first) first = el;
    });
    if (first) {
      help.dataset.state = 'error';
      help.textContent = 'Please fill in your name, a way to reach you and your consent.';
      first.focus();
      return;
    }
    if (form.querySelector('.hp input').value) return;
    if (!form.dataset.endpoint) {
      help.dataset.state = '';
      help.textContent = 'Nothing was sent: this preview form is not connected yet. Please write to us by email or Telegram.';
      return;
    }
    const btn = form.querySelector('[type="submit"]');
    btn.setAttribute('aria-busy', 'true');
    fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form) })
      .then((r) => {
        help.dataset.state = r.ok ? '' : 'error';
        help.textContent = r.ok ? 'Thank you. We will reply through the contact you gave.' : 'That did not go through. Please try again or write to us on Telegram.';
        if (r.ok) form.reset();
      })
      .catch(() => { help.dataset.state = 'error'; help.textContent = 'That did not go through. Please try again or write to us on Telegram.'; })
      .finally(() => btn.removeAttribute('aria-busy'));
  });
});

// cookie bar: analytics only after consent
(function () {
  const key = 'law_analytics_consent';
  const panel = document.querySelector('.cookie');
  if (!panel) return;
  let choice = null;
  try { choice = localStorage.getItem(key); } catch (e) {}
  if (!choice) panel.hidden = false;
  panel.querySelectorAll('[data-consent]').forEach((b) => b.addEventListener('click', () => {
    try { localStorage.setItem(key, b.dataset.consent); } catch (e) {}
    panel.hidden = true;
  }));
  document.querySelectorAll('[data-cookie-settings]').forEach((b) => b.addEventListener('click', () => { panel.hidden = false; }));
})();

// FAQ accordions: answers stay visible without script
document.querySelectorAll('.qa button[aria-controls]').forEach((b) => {
  const panel = document.getElementById(b.getAttribute('aria-controls'));
  b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    panel.classList.toggle('is-open', open);
    if (window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 350);
  });
});

// Hero slider: three clips crossfade in turn; reduced motion keeps the first poster
(() => {
  const vids = Array.from(document.querySelectorAll('[data-slider] .hero__video'));
  if (!vids.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    vids[0].removeAttribute('autoplay'); vids[0].pause(); return;
  }
  let i = 0;
  const next = () => {
    const cur = vids[i];
    i = (i + 1) % vids.length;
    const nv = vids[i];
    nv.currentTime = 0;
    const p = nv.play();
    if (p && p.catch) p.catch(() => {});
    nv.classList.add('is-active');
    cur.classList.remove('is-active');
    setTimeout(() => cur.pause(), 1300);
    const after = vids[(i + 1) % vids.length];
    if (after.preload === 'none') { after.preload = 'auto'; after.load(); }
  };
  vids.forEach((v) => v.addEventListener('timeupdate', () => {
    if (v.classList.contains('is-active') && v.duration && v.currentTime > v.duration - 1.2 && !v.dataset.handing) {
      v.dataset.handing = '1'; next(); setTimeout(() => { delete v.dataset.handing; }, 2000);
    }
  }));
  const warm = () => { vids[1].preload = 'auto'; vids[1].load(); };
  if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm);
})();

// Section videos: load and play only while on screen; reduced motion keeps posters
(() => {
  const vids = document.querySelectorAll('video.lazyvid');
  if (!vids.length || !('IntersectionObserver' in window)) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) return;
  const io = new IntersectionObserver((entries) => entries.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) {
      if (!v.src) { v.src = v.dataset.src; }
      const p = v.play(); if (p && p.catch) p.catch(() => {});
    } else if (!v.paused) v.pause();
  }), { rootMargin: '200px 0px' });
  vids.forEach((v) => io.observe(v));
})();

// Scroll reveal: sections and cards rise in as they enter; content stays visible without JS or with reduced motion
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const groups = ['.svc-lead > .svc', '.svc-more > li', '.trust__in > *', '.why__text > *', '.faqrow__in > *', '.foot .container > *'];
    groups.forEach((sel) => {
      if (!document.querySelector(sel)) return;
      gsap.set(sel, { y: 28, autoAlpha: 0 });
      ScrollTrigger.batch(sel, {
        start: 'top 88%', once: true,
        onEnter: (els) => gsap.to(els, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08, overwrite: true })
      });
    });
    // How we work: each step in turn, arrow, then number, then label
    const steps = gsap.utils.toArray('.how li');
    if (steps.length) {
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.how', start: 'top 75%', once: true }, defaults: { ease: 'power3.out' } });
      steps.forEach((li, i) => {
        const arr = li.querySelector('.step__arr'), n = li.querySelector('.step__n'), t = li.querySelector('.step__t');
        const at = i === 0 ? 0 : '>-0.15';
        if (arr) tl.fromTo(arr, { x: -12, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.35 }, at);
        tl.fromTo(n, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2)' }, arr ? '>-0.1' : at)
          .fromTo(t, { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4 }, '>-0.25');
      });
    }
    gsap.utils.toArray('.section h2, .how h2, .why h2').forEach((h) => gsap.from(h, { y: 20, autoAlpha: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 90%', once: true } }));
  });
})();

// Home intro: video first, then the header draws in (logo stroke, wordmark, menu one by one, button), then the hero copy
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('intro')) return;
  if (!window.gsap) { root.classList.remove('intro'); return; }
  const q = (s) => gsap.utils.toArray(s);
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: () => root.classList.remove('intro') });
  tl.fromTo('.hero__photo', { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 1.6, ease: 'power2.out', clearProps: 'transform' }, 0)
    .fromTo('.bar', { y: -24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, clearProps: 'transform' }, 0.2)
    .fromTo(q('.utility .container > *'), { y: -8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.06 }, 0.3)
    .to(q('.bar .brand__wind'), { strokeDashoffset: 0, duration: 0.8, stagger: 0.15, ease: 'power2.inOut' }, 0.45)
    .fromTo(q('.bar .brand__word'), { x: -10, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.5, stagger: 0.12 }, 0.9)
    .fromTo(q('.bar .nav > a, .bar .nav > * > a, .bar .nav li > a').filter((a, i, arr) => arr.indexOf(a) === i), { y: -10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.08 }, 1.1)
    .fromTo(q('.bar > .container > .btn, .menu-btn'), { scale: 0.9, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, ease: 'back.out(1.7)', clearProps: 'transform' }, '>-0.1')
    .fromTo(q('.hero__text > *'), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.12 }, '>-0.2')
    .fromTo(q('.areas li'), { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.1 }, '>-0.3');
})();

// Consultation popup: buttons open the form in a dialog; without dialog support they go to the contact page
(() => {
  const dlg = document.getElementById('consult');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  let opener = null;
  document.querySelectorAll('[data-consult]').forEach((a) => a.addEventListener('click', (ev) => {
    ev.preventDefault(); opener = a; dlg.showModal();
    const first = dlg.querySelector('input:not([tabindex="-1"])'); if (first) first.focus();
  }));
  dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (opener) opener.focus(); });
})();
