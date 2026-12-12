// Run before the first paint. The demo applications keep their own theme controls.
(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'custos-site:theme';
  let choice;
  try { choice = localStorage.getItem(key); } catch { /* session-only */ }
  function apply() {
    const dark = choice ? choice === 'dark' : system.matches;
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]').content = dark ? '#101a2d' : '#ffffff';
    document.querySelector('.theme-switch')?.setAttribute('aria-pressed', String(dark));
  }
  root.classList.add('js');
  apply();
  system.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key === key) { choice = event.newValue; apply(); }
  });
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.querySelector('.theme-switch').addEventListener('click', () => {
      choice = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, choice); } catch { /* session-only */ }
      apply();
    });
  });
})();
