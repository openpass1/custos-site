/* Explore real combinations locally. The map never opens a file or a connection. */
(() => {
  'use strict';
  const lang = document.documentElement.lang;
  const t = (ru, en) => lang === 'ru' ? ru : en;
  const el = id => document.getElementById(id);
  const tabs = [...document.querySelectorAll('[data-app-box]')];
  function showApp(key) {
    for (const tab of tabs) {
      const current = tab.dataset.appBox === key;
      el('about-' + tab.dataset.appBox).hidden = !current;
      tab.setAttribute('aria-pressed',String(current));
    }
  }
  for (const tab of tabs) tab.onclick = () => showApp(tab.dataset.appBox);
  showApp('client');
  document.querySelector('.show-switch').hidden = false;

  const map = el('backup-map');
  const svg = el('map-lines');
  const inputs = [...map.querySelectorAll('input')];
  const guide = el('map-guide');
  const open = el('map-open');
  const list = typeof Intl.ListFormat === 'function' ? new Intl.ListFormat(lang, {style:'long',type:'conjunction'}) : null;
  const lesson = el('map-lesson');
  const setup = el('map-install');
  const locale = document.querySelector('header .locale');
  const steps = [...guide.querySelectorAll('[data-plan]')];
  const protocol = el('map-protocol');
  // Only public option keys go into the address. No paths or account data.
  const params = new URLSearchParams(location.search);
  const selected = (params.get('to') || '').split(',');
  const destinations = inputs.filter(input => input.name === 'destination');
  const sourceChoice = inputs.find(input => input.name === 'source' && input.value === params.get('from'));
  if (sourceChoice) sourceChoice.checked = true;
  if (params.get('to') === '' || destinations.some(input => selected.includes(input.value))) {
    for (const input of destinations) input.checked = selected.includes(input.value);
  }
  if ([...protocol.options].some(o => o.value === params.get('protocol'))) {
    protocol.value = params.get('protocol');
  }

  function plan(source, storage) {
    const multiple = storage.length > 1;
    const zip = storage.some(key => ['s3', 'cloud', 'ftp', 'webdav'].includes(key));
    el('map-hint').textContent = multiple
      ? t('Подходящие архивы', 'Compatible archives') + ' · ' + (zip ? 'ZIP' : 'ZIP, 7z')
      : t('Можно выбрать несколько хранилищ', 'You can choose multiple destinations');
    el('map-format').textContent = zip
      ? t('Выберите ZIP или копирование без сжатия. Архивы 7z можно записывать только на диск, в сетевую папку или по SFTP.',
          'Use ZIP or uncompressed files. You can write 7z archives only to drives, network shares or SFTP.')
      : t('Подойдут ZIP, 7z или копирование без сжатия. Для зашифрованного архива сохраните пароль отдельно от копий.',
          'Choose ZIP, 7z or uncompressed files. If you encrypt an archive, keep its password separate from the backups.');
    const restore = multiple
      ? t('Восстановите данные из каждого хранилища в отдельную пустую папку.',
          'Restore from each destination into its own empty folder.')
      : t('Восстановите данные в отдельную пустую папку.', 'Restore to a separate empty folder.');
    const check = {
      db: t('Проверьте SQL-файлы и импортируйте их в отдельную тестовую базу. Сверьте таблицы и последние записи.',
            'Review the SQL files and import them into an isolated test database. Compare tables and recent records.'),
      linux: t('Проверьте содержимое архивов. Если есть выгрузки баз, проверьте импорт на изолированном сервере.',
               'Inspect the archive contents. If you included database dumps, test the import on an isolated server.')
    };
    el('map-recovery').textContent = restore + ' ' + (check[source] || t(
      'Сравните список файлов и откройте несколько документов только для чтения.',
      'Compare file lists and open a few documents read-only.'));
    el('map-database-guide').hidden = !['db', 'linux'].includes(source);
  }

  function draw() {
    const {width:w, height:h, y} = svg.getBoundingClientRect();
    if (!w || !h) return;
    const paths = inputs.map(input => {
      const card = input.closest('label').getBoundingClientRect();
      const cy = card.y + card.height/2 - y;
      const start = input.name === 'source';
      const path = document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',start
        ? 'M0 '+cy+' C'+w*.36+' '+cy+' '+w*.14+' '+h/2+' '+w/2+' '+h/2
        : 'M'+w/2+' '+h/2+' C'+w*.86+' '+h/2+' '+w*.64+' '+cy+' '+w+' '+cy);
      if (input.checked) path.setAttribute('class',start?'from':'to');
      return path;
    });
    svg.replaceChildren(...paths);
  }
  function update(event) {
    const source = map.querySelector('[name=source]:checked');
    const checked = destinations.filter(input => input.checked);
    const active = checked.map(input => input.value);
    const valid = active.length > 0;
    const storage = active.map(key => key === 'server' ? protocol.value : key);
    const labels = checked.map(input => input.dataset.phrase);
    const phrase = valid
      ? source.dataset.phrase + t(' ', ' to ') + (list ? list.format(labels) : labels.join(', '))
      : t('Выберите, куда сохранить копию','Choose where to save a backup');
    el('map-summary').textContent = phrase;
    open.disabled = !valid;
    guide.querySelector('.map-guide-intro').textContent = phrase;
    for (const item of steps) item.hidden = ![source.value,...active].includes(item.dataset.plan);
    plan(source.value, storage);
    const url = new URL(setup.href);
    url.searchParams.set('storage', storage.join(','));
    setup.href = url.href;
    const selection = new URLSearchParams({from: source.value, to: active.join(',')});
    if (active.includes('server')) selection.set('protocol', protocol.value);
    if (locale && (event?.type === 'change' || params.has('from') || params.has('to') || params.has('protocol'))) {
      const translated = new URL(locale.href);
      translated.search = selection.toString();
      locale.href = translated.href;
    }
    if (event?.type === 'change' && location.protocol !== 'file:') {
      const current = new URL(location.href);
      for (const key of ['from', 'to', 'protocol']) current.searchParams.delete(key);
      for (const [key, value] of selection) current.searchParams.set(key, value);
      history.replaceState(history.state,'',current);
    }
    const destination = new URL(lesson.href);
    const multiple = active.length > 1;
    destination.searchParams.set('lesson',multiple ? 'storage' : 'backup');
    lesson.href = destination.href;
    lesson.querySelector('span').textContent = multiple
      ? t('Урок о двух назначениях','Lesson on two destinations')
      : t('Урок о первой копии','First backup lesson');
    draw();
  }
  open.addEventListener('click', () => {
    guide.showModal();
    guide.scrollTop = 0;
  });
  guide.addEventListener('click', event => {
    if (event.target !== guide) return;
    const rect = guide.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) guide.close();
  });
  map.addEventListener('change', update);
  protocol.addEventListener('change',update);
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(draw);
    for (const col of map.querySelectorAll('.map-choices, .map-bridge')) observer.observe(col);
  } else window.addEventListener('resize',draw);
  window.addEventListener('pageshow',update);
  document.fonts?.ready.then(draw);
  update();
})();
