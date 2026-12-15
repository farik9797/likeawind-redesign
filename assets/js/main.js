'use strict';
document.documentElement.classList.add('js');

// mobile menu
const bar = document.querySelector('.bar');
const menuBtn = document.querySelector('.menu-btn');
if (bar && menuBtn) {
  menuBtn.addEventListener('click', () => {
    const open = bar.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.menu-btn__label').textContent = open ? 'Close' : 'Menu';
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
  });
});

// Hero video: pause control; reduced motion shows the poster only
(() => {
  const v = document.querySelector('.hero__video');
  const b = document.querySelector('.hero__pause');
  if (!v || !b) return;
  const set = (paused) => {
    b.setAttribute('aria-pressed', String(paused));
    b.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
  };
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    v.removeAttribute('autoplay'); v.pause(); set(true);
  }
  b.addEventListener('click', () => {
    if (v.paused) { v.play(); set(false); } else { v.pause(); set(true); }
  });
})();
