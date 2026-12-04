/* Floating field labels from Monitor 1.5.2, scoped to its embedded application. */
(() => {
  'use strict';
  function prepare(label) {
    label.dataset.fl = '';
    if (label.matches('.check, .choice, .day, .search-field') || label.closest('.month-days')) return;
    const nodes = [];
    for (const node of label.childNodes) {
      if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.ELEMENT_NODE && node.matches('span:not(.unit-input):not(.note), b')) {
        nodes.push(node);
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      const field = node.matches('select, textarea, .unit-input') || node.matches('input') && !/^(checkbox|radio|hidden|file|range|color|submit|button)$/.test(node.type);
      if (!field || !nodes.some(n => n.textContent.trim())) return;
      const text = document.createElement('span');
      text.className = 'fl';
      text.append(...nodes);
      label.insertBefore(text, node);
      return;
    }
  }
  function measure(label) {
    const text = label.querySelector(':scope > .fl');
    const width = text?.nextElementSibling?.offsetWidth;
    if (!width) return;
    label.classList.add('fl-on');
    text.style.maxWidth = Math.max(0, width - 22) + 'px';
    const fits = text.scrollWidth <= text.clientWidth + 1;
    label.classList.toggle('fl-on', fits);
    if (!fits) text.style.maxWidth = '';
  }
  function mount(host) {
    let pending = null, disposed = false;
    const run = () => {
      pending = null;
      if (disposed) return;
      for (const label of host.querySelectorAll('label:not([data-fl])')) prepare(label);
      for (const label of host.querySelectorAll('label[data-fl]')) measure(label);
      for (const row of host.querySelectorAll('.field-grid, .row-fields, form.filters')) {
        const labels = [...row.querySelectorAll('label[data-fl]')].filter(el => el.querySelector(':scope > .fl'));
        if (labels.some(el => el.offsetWidth && !el.classList.contains('fl-on'))) labels.forEach(el => el.classList.remove('fl-on'));
      }
    };
    const schedule = () => {
      if (!disposed && pending === null) pending = window.setTimeout(run, 0);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(host, {subtree: true, childList: true, attributes: true, attributeFilter: ['hidden','open']});
    const resize = window.ResizeObserver && new ResizeObserver(schedule);
    if (resize) resize.observe(host);
    window.addEventListener('resize', schedule);
    document.fonts?.ready.then(schedule);
    schedule();
    return () => {
      disposed = true;
      window.clearTimeout(pending);
      observer.disconnect();
      resize?.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }
  window.CustosMonitorFields = {mount};
})();
