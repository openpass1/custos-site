// The choice is portable. Only public option keys belong in the shared URL.
(() => {
  const picker = document.getElementById('setup');
  if (!picker) return;
  const ru = document.documentElement.lang === 'ru';
  const options = [...picker.querySelectorAll('input[name]')];
  const sections = picker.querySelectorAll('[data-sp-show]');
  const noMonitor = options.find(input => input.value === 'none');
  const linuxMonitor = options.find(input => input.name === 'monitor' && input.value === 'linux');
  const share = picker.querySelector('.sp-share');
  const link = picker.querySelector('#sp-link');
  const status = picker.querySelector('#sp-status');
  const locale = document.querySelector('header .locale');
  const params = new URLSearchParams(location.search);
  const values = name => options.filter(input => input.name === name && input.checked).map(input => input.value);
  let autoLinux = false;
  let shareUrl;

  function update() {
    const os = values('os');
    const storage = values('storage');
    const headless = os.includes('headless');
    if (headless && noMonitor.checked) {
      linuxMonitor.checked = true;
      autoLinux = true;
    } else if (!headless && autoLinux) {
      noMonitor.checked = true;
      autoLinux = false;
    }
    noMonitor.disabled = headless;
    const [monitor] = values('monitor');
    const cloudAccount = storage.includes('cloud') && (!os.length || os.some(key => key !== 'legacy'));
    const conditions = {
      optional: !headless,
      examples: !os.length && !storage.length && monitor === 'none',
      noPackages: !os.length && (monitor === 'none' || monitor === 'existing'),
      tips: os.length || storage.length || monitor !== 'none',
      agents: os.length,
      connect: monitor !== 'none',
      legacyCloud: storage.includes('cloud') && os.includes('legacy'),
      cloudAccount,
      storage: storage.length,
      archive: cloudAccount || storage.some(key => ['s3', 'webdav', 'ftp'].includes(key)),
    };
    const selected = new Set([...os, ...storage, 'monitor-' + monitor]);
    for (const section of sections) {
      const key = section.dataset.spShow;
      section.hidden = !selected.has(key) && !conditions[key];
    }
    const url = new URL(location.href);
    url.search = '';
    url.hash = 'setup';
    if (os.length) url.searchParams.set('os', os.join(','));
    if (monitor !== 'none') url.searchParams.set('monitor', monitor);
    if (storage.length) url.searchParams.set('storage', storage.join(','));
    shareUrl = url.href;
    status.textContent = '';
    link.hidden = true;
    share.hidden = url.protocol === 'file:' || !url.search;
    if (locale) {
      const translated = new URL(locale.href);
      translated.search = url.search;
      translated.hash = url.search ? 'setup' : '';
      locale.href = translated.href;
    }
  }

  picker.querySelector('#sp-copy').addEventListener('click', async () => {
    const url = shareUrl;
    try {
      await navigator.clipboard.writeText(url);
      if (url !== shareUrl) return;
      link.hidden = true;
      status.textContent = ru ? 'Ссылка скопирована.' : 'Link copied.';
    } catch {
      if (url !== shareUrl) return;
      link.value = url;
      link.hidden = false;
      link.focus();
      link.select();
      status.textContent = ru ? 'Скопируйте выделенную ссылку.' : 'Copy the selected link.';
    }
  });
  picker.addEventListener('change', event => {
    if (event.target.name === 'monitor') autoLinux = false;
    update();
    if (location.protocol !== 'file:') {
      const current = new URL(location.href);
      const selection = new URL(shareUrl);
      for (const key of ['os', 'monitor', 'storage']) {
        const value = selection.searchParams.get(key);
        if (value) current.searchParams.set(key, value);
        else current.searchParams.delete(key);
      }
      history.replaceState(history.state, '', current);
    }
  });
  for (const option of options) {
    const choices = params.getAll(option.name).flatMap(value => value.split(','));
    option.checked = choices.includes(option.value);
  }
  if (!values('monitor').length) noMonitor.checked = true;
  update();
  // On a phone, shared links lead with the selected packages.
  if (values('os').length || linuxMonitor.checked || values('monitor')[0] === 'windows') {
    picker.classList.add('sp-prefilled');
  }
  if (matchMedia('(max-width: 810px)').matches && !values('storage').length) {
    picker.querySelector('.sp-storage').open = false;
  }
  picker.hidden = false;
})();
