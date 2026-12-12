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
  const list = new Intl.ListFormat(lang, {style:'long',type:'conjunction'});
  const lesson = el('map-lesson');
  const setup = el('map-install');
  const steps = [...guide.querySelectorAll('[data-plan]')];
  const protocol = el('map-protocol');
  // Only public option keys go into the address. No paths or account data.
  const params = new URLSearchParams(location.search);
  const selected = (params.get('to') || '').split(',');
  const destinations = inputs.filter(input => input.name === 'destination');
  const sourceChoice = inputs.find(input => input.name === 'source' && input.value === params.get('from'));
  if (sourceChoice) sourceChoice.checked = true;
  if (destinations.some(input => selected.includes(input.value))) {
    for (const input of destinations) input.checked = selected.includes(input.value);
  }
  if ([...protocol.options].some(o => o.value === params.get('protocol'))) {
    protocol.value = params.get('protocol');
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
    const phrase = valid
      ? source.dataset.phrase + t(' ', ' to ') + list.format(checked.map(input => input.dataset.phrase))
      : t('Выберите, куда сохранить копию','Choose where to save a backup');
    el('map-summary').textContent = phrase;
    open.disabled = !valid;
    guide.querySelector('.map-guide-intro').textContent = phrase;
    for (const item of steps) item.hidden = ![source.value,...active].includes(item.dataset.plan);
    const url = new URL(setup.href);
    url.searchParams.set('storage', active.map(key => key === 'server' ? protocol.value : key).join(','));
    setup.href = url.href;
    if (event?.type === 'change' && location.protocol !== 'file:') {
      const current = new URL(location.href);
      current.searchParams.set('from',source.value);
      if (valid) current.searchParams.set('to',active.join(','));
      else current.searchParams.delete('to');
      if (active.includes('server')) current.searchParams.set('protocol',protocol.value);
      else current.searchParams.delete('protocol');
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
  document.fonts.ready.then(draw);
  update();
})();
