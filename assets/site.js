(() => {
  'use strict';
  const trigger = document.querySelector('.menu-trigger');
  if (trigger) {
    const head = trigger.closest('.site-head');
    const toggle = open => {
      head.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', String(open));
    };
    trigger.addEventListener('click', () => {
      const open = !head.classList.contains('is-open');
      toggle(open);
      if (open) head.querySelector('nav a').focus({preventScroll: true});
    });
    document.addEventListener('click', e => {
      if (!head.contains(e.target) || e.target.closest('a')) toggle(false);
    });
    document.addEventListener('focusin', e => {
      if (!head.contains(e.target)) toggle(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && head.classList.contains('is-open')) {
        toggle(false);
        trigger.focus();
      }
    });
  }
  // Internal links stay relative for subdirectory hosting and portable builds.
  const locale = document.querySelector('header .locale');
  if (!document.querySelector('#workspace, #sp-options')) {
    // home.js owns the map query. In file:// builds the selection lives on
    // the language link because the document URL cannot be rewritten.
    const map = document.getElementById('backup-map');
    const translate = () => {
      const url = new URL(locale.href);
      if (!map) url.search = location.search;
      url.hash = location.hash;
      locale.href = url.href;
    };
    translate();
    window.addEventListener('hashchange', translate);
    locale.addEventListener('click', translate);
  }
  const share = document.querySelector('[data-share]');
  if (share) {
    const message = share.parentNode.querySelector('[role=status]');
    const fallback = share.parentNode.querySelector('input');
    const ru = document.documentElement.lang === 'ru';
    share.addEventListener('click', async () => {
      const url = document.querySelector('link[rel=canonical]')?.href || location.href.split(/[?#]/)[0];
      try {
        await navigator.clipboard.writeText(url);
        message.textContent = ru ? 'Ссылка скопирована' : 'Link copied';
      } catch {
        fallback.hidden = false;
        fallback.value = url;
        fallback.select();
        message.textContent = ru ? 'Скопируйте выделенную ссылку' : 'Copy the selected link';
      }
    });
    share.parentNode.hidden = false;
  }
})();
