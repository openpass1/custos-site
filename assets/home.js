// The front page is a small view of the lab, not a second set of demo data.
(() => {
  'use strict';
  const lang = document.documentElement.lang;
  const t = (ru, en) => lang === 'ru' ? ru : en;
  const el = id => document.getElementById(id);
  const numberDate = new Intl.DateTimeFormat(lang, {day:'numeric', month:'short'});
  const clock = new Intl.DateTimeFormat(lang, {hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
  const dayName = new Intl.DateTimeFormat(lang, {weekday:'short'});
  const dayKey = date => new Date(date).toDateString();

  function switcher(selector, attr, panel, group) {
    const buttons = Array.from(document.querySelectorAll(selector));
    function select(key) {
      buttons.forEach(button => {
        const name = button.dataset[attr];
        el(panel(name)).hidden = key !== name;
        button.setAttribute('aria-pressed', String(key === name));
      });
    }
    buttons.forEach(button => button.addEventListener('click', () => select(button.dataset[attr])));
    select(buttons[0].dataset[attr]);
    if (group) document.querySelector(group).hidden = false;
  }
  switcher('[data-app-box]', 'appBox', name => 'about-' + name, '.show-switch');
  switcher('[data-live]', 'live', name => name + '-view');
  if (!window.CustosPracticeStore) return;
  const lab = window.CustosPracticeStore.create(lang);
  const {store} = lab;
  const icon = name => el('live-icons').querySelector('.lucide-' + name).cloneNode(true);
  const calendar = el('week-grid');
  let selectedDay;
  const back = el('week-back');
  back.onclick = () => {
    selectedDay = null;
    refresh();
    calendar.querySelector('[tabindex="0"]')?.focus({preventScroll:true});
  };
  // Keep the entire week a single tab stop. Arrows move between days and machines.
  calendar.addEventListener('keydown', event => {
    const tile = event.target.closest('button');
    const movement = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7}[event.key];
    if (!tile || !movement) return;
    event.preventDefault();
    const days = [...calendar.querySelectorAll('button')];
    const next = days[days.indexOf(tile) + movement];
    if (next) {
      tile.tabIndex = -1;
      next.tabIndex = 0;
      next.focus({preventScroll:true});
    }
  });
  function week(state) {
    const times = state.runs.map(r => Date.parse(r.startedAt));
    for (const i of state.issues) if (i.slotAt) times.push(Date.parse(i.slotAt));
    const last = new Date(Math.max(...times.filter(Number.isFinite), 0) || Date.now());
    const days = Array.from({length:7}, (_, index) => {
      const d = new Date(last);
      d.setDate(last.getDate() - 6 + index);
      return d;
    });
    el('week-range').textContent = numberDate.format(days[0]) + ' – ' + numberDate.format(last);
    const head = el('week-days');
    head.replaceChildren(document.createElement('td'));
    for (const day of days) {
      const col = document.createElement('th');
      col.scope = 'col';
      col.textContent = dayName.format(day);
      head.append(col);
    }
    const previous = calendar.contains(document.activeElement);
    let active, primary;
    calendar.replaceChildren();
    for (const machine of state.machines.slice(0,3)) {
      const row = calendar.insertRow();
      const name = document.createElement('th');
      name.scope = 'row';
      name.append(icon(({workstation:'monitor',design:'laptop'})[machine.id] || 'server'),
        document.createTextNode(machine.name));
      row.append(name);
      const runs = state.runs.filter(r => r.machineId === machine.id);
      for (const day of days) {
        const key = dayKey(day);
        const entries = runs.filter(r => dayKey(r.startedAt) === key);
        const missed = state.issues.find(i => i.kind === 'missed' && i.machineId === machine.id && dayKey(i.slotAt) === key);
        const failed = entries.find(r => r.status === 'failed');
        const stopped = entries.find(r => r.status === 'cancelled');
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.tabIndex = -1;
        let result;
        if (failed || missed || stopped) {
          result = failed ? t('Ошибка','Failed') : missed ? t('Пропуск','Missed') : t('Остановлено','Cancelled');
          tile.className = 'late';
          if (missed?.closed && !failed) {
            result = t('Пропуск, копия сделана позже','Missed, backed up later');
            tile.append(icon('check'));
          } else tile.textContent = failed ? '!' : missed ? '–' : '×';
        } else if (entries.length) {
          result = t('Успешно','Successful');
          tile.className = 'done';
          tile.append(icon('check'));
        } else {
          result = t('Запусков нет','No runs');
          tile.className = 'empty';
          tile.textContent = '·';
        }
        const id = machine.id + '/' + key;
        if (missed && !failed) primary = tile;
        tile.title = machine.name + ' · ' + numberDate.format(day) + ' · ' + result;
        tile.setAttribute('aria-label', tile.title);
        tile.setAttribute('aria-pressed', String(id === selectedDay));
        if (id === selectedDay) active = {tile, machine, day, result, entry:failed || stopped || entries[0]};
        tile.onclick = () => {
          if (running) return;
          selectedDay = (missed && !failed) || selectedDay === id ? null : id;
          refresh();
        };
        row.insertCell().append(tile);
      }
    }
    const current = active?.tile || primary || calendar.querySelector('button');
    if (current) {
      current.tabIndex = 0;
      if (previous) current.focus({preventScroll:true});
    }
    return active;
  }

  const run = el('week-run');
  const more = el('week-more');
  const report = el('week-open');
  const progress = el('week-progress');
  const overviewURL = report.href;
  let running = false;
  function refresh() {
    if (running) return;
    const state = store.monitorRead();
    const missed = lab.missed();
    const active = week(state);
    const task = state.tasks.find(item => item.id === missed?.taskId);
    const server = state.machines.find(m => m.id === task?.machineId);
    const available = missed && !missed.closed && missed.online && task?.enabled && server?.allowRemote;
    run.hidden = !available;
    report.hidden = !!available;
    report.href = overviewURL;
    more.hidden = !!active || !missed;
    back.hidden = !active;
    if (active) {
      const {entry, result, machine, day} = active;
      run.hidden = true;
      report.hidden = false;
      if (entry && store.persistent()) report.hash = 'monitor/runs/' + encodeURIComponent(entry.id);
      el('week-result').classList.toggle('finished', entry?.status === 'success');
      el('week-title').textContent = entry ? store.label(entry.taskName) : machine.name;
      el('week-detail').textContent = [numberDate.format(day),
        entry && clock.format(new Date(entry.startedAt)), result].filter(Boolean).join(' · ');
      return;
    }
    selectedDay = null;
    el('week-result').classList.toggle('finished', Boolean(missed?.closed));
    if (missed) {
      const label = store.label(task.name);
      el('week-title').textContent = missed.closed
        ? t('Копия готова', 'Backup complete')
        : t('Пропущен запуск', 'Missed backup') + ' · ' + missed.time;
      el('week-detail').textContent = label + ' · ' + missed.machine;
      if (missed.closed) {
        el('week-detail').textContent += ' · ' + clock.format(new Date(missed.closedAt));
        if (store.persistent()) report.hash = 'monitor/runs/' + encodeURIComponent(missed.runId);
      }
    } else {
      el('week-title').textContent = t('История запусков','Run history');
      el('week-detail').textContent = t('Сведения по всем заданиям в Monitor','View all tasks in Monitor');
    }
  }

  // Write a single report when the simulated run finishes, and never retry on page load.
  run.addEventListener('click', () => {
    if (running) return;
    const generation = store.read().generation;
    running = true;
    run.disabled = true;
    el('week-title').textContent = t('Копирование…','Backing up…');
    progress.hidden = false;
    progress.value = 0;
    const finish = () => {
      if (store.read().generation === generation) lab.retry();
      running = false;
      run.disabled = false;
      progress.hidden = true;
      refresh();
      if (run.hidden && !el('week-view').hidden) report.focus({preventScroll:true});
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    const start = performance.now();
    function draw(now) {
      progress.value = Math.min(100,(now-start)/12);
      if (progress.value < 100) requestAnimationFrame(draw);
      else finish();
    }
    requestAnimationFrame(draw);
  });

  const selectDates = el('note-dates');
  const restore = el('note-restore');
  const save = el('note-save');
  let chosen, saved;
  function files() {
    const notes = lab.notes();
    selectDates.replaceChildren();
    const entry = notes.find(f => f.copyId === chosen) || notes.find(f => f.noteVersion === 1) || notes[0];
    chosen = entry?.copyId;
    for (const file of notes) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = numberDate.format(new Date(file.date));
      button.setAttribute('aria-pressed', String(entry === file));
      button.addEventListener('click', () => {
        chosen = file.copyId;
        files();
        selectDates.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      });
      selectDates.append(button);
    }
    saved = store.read().restored.find(f => f.copyId === chosen && f.path === 'Notes.txt'
      && f.folder.startsWith('C:\\RestoreTest\\') && f.content === entry?.content);
    el('note-text').textContent = entry?.content.trim() || t('Файл недоступен','File not available');
    el('note-target').textContent = saved ? t('Копия восстановлена','Copy restored') : t('В отдельную папку','To a separate folder');
    el('note-hint').textContent = saved ? saved.folder : t('Исходный файл сохранится','Original stays unchanged');
    restore.hidden = !!saved || !entry;
    save.hidden = !saved;
  }
  restore.addEventListener('click', () => {
    if (!lab.restore(chosen)) files();
    if (!save.hidden) save.focus({preventScroll:true});
  });
  save.addEventListener('click', () => {
    if (!lab.download(saved.id)) files();
  });

  function render() { refresh(); files(); }
  render();
  store.subscribe(render);
  window.addEventListener('pageshow', event => { if (event.persisted) render(); });
  el('live-fallback').hidden = true;
  el('live-demo').hidden = false;
})();
