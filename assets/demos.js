/* Each page follows one operation. Persistent changes go through the full demo store. */
(() => {
  'use strict';
  const page = document.querySelector('[data-exercise]');
  if (!page) return;

  const lang = document.documentElement.lang;
  const t = (ru, en) => lang === 'ru' ? ru : en;
  const date = new Intl.DateTimeFormat(lang, {day:'numeric', month:'short'});
  const time = new Intl.DateTimeFormat(lang, {hour:'2-digit', minute:'2-digit', hourCycle:'h23'});
  const shortDate = iso => date.format(new Date(iso));
  const stamp = iso => shortDate(iso) + ' · ' + time.format(new Date(iso));
  let model, store, unsubscribe;
  const el = id => document.getElementById(id);
  const set = (id, value) => { el(id).textContent = value; };
  const make = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const width = (node, percent) => { node.style.width = Math.min(100, Math.max(0, percent)) + '%'; };
  const linked = () => store.persistent() && location.protocol !== 'file:';
  const hint = () => { el('ex-limited').hidden = linked(); };
  const changed = () => {
    el('ex-scene').hidden = true;
    el('ex-altered').hidden = false;
  };
  function nextButton(previous, next) {
    el(previous).hidden = true;
    el(next).hidden = false;
    el(next).focus({preventScroll:true});
  }

  function notes() {
    const files = model.notes();
    if (!files.some(f => f.noteVersion === 1)) return changed();
    const restored = new Map();
    let selected;
    function select(file) {
      selected = file;
      files.forEach((f,i) => buttons[i].setAttribute('aria-pressed', String(f === file)));
      const [title, ...lines] = file.content.trim().split('\n');
      const found = file.noteVersion === 1;
      const note = el('note');
      note.replaceChildren(make('strong', title), ...lines.map(line => make('p', line)));
      if (found) note.lastElementChild.className = 'ex-found';
      const item = restored.get(file.copyId);
      el('restore').hidden = !!item;
      el('save-file').hidden = !item;
      set('recovered', item
        ? (found ? t('Запись про липы восстановлена в ', 'The note about lindens is back in ')
          : t('Эта версия сохранена в ', 'This version is in ')) + item.folder
        : t('Можно восстановить любую версию. Исходный файл останется на месте.',
            'Restore any version. The original file stays in place.'));
      if (linked()) el('ex-lab').hash = 'client/restore/' + encodeURIComponent(file.copyId);
    }
    const buttons = files.map(file => {
      const button = make('button', shortDate(file.date));
      button.type = 'button';
      button.append(make('span', time.format(new Date(file.date))));
      button.onclick = () => select(file);
      return button;
    });
    el('versions').append(...buttons);
    el('restore').onclick = () => {
      const item = model.restore(selected.copyId);
      if (!item) return changed();
      restored.set(selected.copyId, item);
      select(selected);
      el('save-file').focus({preventScroll:true});
    };
    el('save-file').onclick = () => {
      if (!model.download(restored.get(selected.copyId).id)) changed();
    };
    select(files[0]);
  }

  function missed() {
    const initial = model.missed();
    if (!initial) return changed();
    const state = store.monitorRead();
    const task = state.tasks.find(item => item.id === initial.taskId);
    set('host', initial.machine);
    set('task-name', store.label(task.name));
    set('at', stamp(initial.slotAt));
    function record(at, label, cls) {
      const row = make('li', '', cls);
      row.append(make('span',stamp(at)),make('strong',label));
      el('log').append(row);
    }
    const previous = state.runs.find(r => r.taskId === initial.taskId && r.startedAt < initial.slotAt && r.status === 'success');
    if (previous) record(previous.startedAt, t('Копия готова','Backup complete'));
    record(initial.slotAt, t('Пропуск','Missed'), 'ex-open');
    function complete(issue) {
      if (!issue?.closed || !issue.runId) return changed();
      record(issue.closedAt, t('Новая копия','New backup'));
      set('miss-title', t('Свежая копия готова','The new backup is ready'));
      set('miss-text', t('Monitor закрыл проблему после успешного запуска. Пропуск по-прежнему виден в истории задания.',
                         'Monitor closed the issue after a successful run. The missed start stays in the task’s history.'));
      el('report').hash = 'monitor/runs/' + encodeURIComponent(issue.runId);
      el('report').hidden = !linked();
      el('retry').hidden = el('inspect').hidden = true;
    }
    if (initial.closed) {
      el('replay').hidden = false;
      return complete(initial);
    }
    set('miss-title', t('Запись о запуске не появилась','This run is missing from the log'));
    set('miss-text', t('Monitor сверяет полученные отчёты с расписанием задания.', 'Monitor compares incoming reports with the task’s schedule.'));
    el('inspect').onclick = () => {
      const current = model.missed();
      if (!current) return changed();
      if (current.closed) return complete(current);
      set('miss-title', current.online ? t('Компьютер на связи','The computer is online')
                                      : t('Компьютер не в сети','The computer is offline'));
      set('miss-text', current.online
        ? t('Задание не началось в отведённое время. Можно отправить команду запуска из Monitor.',
            'The task did not start within the expected time. You can run it from Monitor.')
        : t('Запустить задание можно после подключения.', 'Reconnect it to run the task.'));
      if (current.online) nextButton('inspect', 'retry');
      else el('replay').hidden = false;
    };
    el('retry').onclick = () => {
      if (!model.retry()) return changed();
      complete(model.missed());
      if (!el('report').hidden) el('report').focus({preventScroll:true});
    };
  }

  function storage() {
    const task = store.read().tasks.find(q => q.id === 'office-docs');
    if (!task?.enabled) return changed();
    const paths = task.destinations?.length ? task.destinations : [task.destination];
    if (paths.length > 2 || paths.length === 2 && paths[1] !== model.duplicatePath()) return changed();
    set('task-name', store.label(task.name));
    set('source', task.source);
    set('schedule', task.schedule === 'manual' ? t('По запросу','On demand') : (task.times?.length ? task.times : [task.time]).join(', '));
    set('primary-path', paths[0]);
    set('extra-path', model.duplicatePath());
    function prepare() {
      el('extra').hidden = el('run').hidden = false;
      el('add').hidden = true;
      set('duplicate-result', t('Оба назначения получат копию за один запуск.', 'A single run will write a copy to both destinations.'));
    }
    el('add').onclick = () => {
      prepare();
      el('run').focus({preventScroll:true});
    };
    if (paths.length === 2) {
      prepare();
      el('replay').hidden = false;
    }
    el('run').onclick = () => {
      const run = model.duplicate();
      if (!run) return changed();
      page.querySelector('.ex-targets').classList.add('ex-complete');
      set('duplicate-result', t('Копии записаны в сетевую папку и на диск D. Оба назначения сохранены в задании.',
                                'Backups written to the network share and drive D. The task now keeps both destinations.'));
      if (linked()) {
        el('report').hash = 'client/history/' + encodeURIComponent(run.id);
        nextButton('run', 'report');
      } else el('run').hidden = true;
    };
  }

  function volume() {
    const data = store.read();
    const task = data.tasks.find(q => q.id === 'office-docs');
    if (!task) return changed();
    set('task-name', store.label(task.name));
    if (!store.monitorRead().tasks.some(q => q.id === task.id)) el('ex-lab').hash = 'monitor/runs';

    // Count each successful run once, even when it wrote to two destinations.
    const counts = data.runs.filter(r => r.taskId === task.id && r.status === 'success')
      .slice(0,10).map(r => data.copies.find(c => c.runId === r.id)?.files.length)
      .filter(n => n != null).sort((a,b) => a-b);
    if (counts.length < 3) return changed();
    const mid = Math.floor(counts.length / 2);
    const median = counts.length % 2 ? counts[mid] : (counts[mid-1] + counts[mid])/2;
    const files = store.taskFiles({...task,filters:''});
    if (!files.length || files.every(f=>f.path.toLowerCase().endsWith('.txt'))) return changed();
    const options = [...page.querySelectorAll('[data-filter]')];
    const max = Math.max(files.length, median, 1);
    set('typical', median.toLocaleString(lang));
    set('reference', t('Медиана прошлых запусков','Median of previous runs'));
    width(el('reference-bar'), 100 * median/max);
    const drop = Number(data.settings.monitor?.anomaly_drop_pct ?? 30);
    const growth = Number(data.settings.monitor?.anomaly_growth_factor ?? 2);
    function preview(button) {
      options.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      const selected = store.taskFiles({...task,filters:button.dataset.filter});
      const names = new Set(selected.map(f => f.path));
      const list = files.map(file => {
        const included = names.has(file.path);
        const row = make('li',file.path,included ? 'ex-included' : '');
        row.prepend(make('span', included ? '✓' : '–'));
        return row;
      });
      el('file-list').replaceChildren(...list);
      set('sample-count', selected.length);
      width(el('sample-bar'), 100 * selected.length/max);
      const small = selected.length < median*(1-drop/100);
      const large = selected.length > median*growth;
      const feedback = !median ? t('Нет обычного значения для сравнения.', 'No positive baseline for comparison.')
        : small ? t('Файлов стало меньше, чем обычно. Monitor отметит такое изменение. Проверьте маску включения.',
                    'Fewer files than usual. Monitor would flag this change. Check the inclusion filter.')
        : large ? t('Monitor отметит увеличение числа файлов.', 'Monitor would flag the increase in file count.')
        : t('Число файлов в обычных пределах.', 'The file count is within the expected range.');
      set('difference', feedback);
    }
    options.forEach(button => {button.onclick = () => preview(button);});
    preview(options[1]);
  }

  function space() {
    const {free,total} = store.capacity('files', '//NAS-01/Backup/Shares');
    const gb = n => (n/1024).toLocaleString(lang,{maximumFractionDigits:1}) + t(' ГБ',' GB');
    set('capacity', t('Свободно ','Free space is ') + gb(free) + t(' из ',' of ') + gb(total));
    set('free', gb(free));
    width(el('current'), 100 * free/total);
    const input = el('growth');
    const duration = new Intl.NumberFormat(lang,{style:'unit',unit:'day',unitDisplay:'long'});
    function draw() {
      // Flat daily growth has a constant slope. The real forecast uses the measured trend.
      const rate = input.valueAsNumber * 1024;
      const next = Math.max(0,free-14*rate);
      input.setAttribute('aria-valuetext',gb(rate));
      set('value',gb(rate));
      set('days',rate ? t('Примерно ','About ') + duration.format(Math.floor(free/rate)) : t('Без изменений','Usage is steady'));
      set('projected',gb(next));
      width(el('future'), 100 * next/total);
    }
    input.oninput = draw;
    draw();
  }

  function schedule() {
    const {DAY,minutes,time:clock} = window.CustosLabStore.planner;
    const plan = model.plan({});
    if (plan.rows.length !== 3) return changed();

    const start = minutes(plan.windowStart);
    const span = (minutes(plan.windowEnd)-start+DAY)%DAY || DAY;
    const offset = value => (minutes(value)-start+DAY)%DAY;
    const chart = el('chart');
    const names = new Intl.ListFormat(lang, {type:'conjunction'});
    const ticks = make('div',null,'ex-ticks');
    for (let i=0; i<4; i++) ticks.append(make('span',clock(start+Math.round(span*i/3))));
    chart.append(ticks);
    set('night', plan.windowStart+' – '+plan.windowEnd);
    let times = {};
    const controls = plan.rows.map(row => {
      const strip = make('div',null,'ex-strip');
      const name = make('div',null,'ex-machine');
      name.append(make('strong',row.machine),make('span',row.name));
      const lane = make('div',null,'ex-lane');
      const bar = make('div',null,'ex-bar');
      const slider = make('input'), picker = make('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = Math.max(0,span-row.duration);
      slider.step = '1';
      picker.type = 'time';
      const text = row.machine + ' · ' + row.name;
      picker.setAttribute('aria-label', text);
      picker.setAttribute('aria-describedby', 'overlap');
      slider.setAttribute('aria-label', t('Время начала · ', 'Start time · ')+text);
      slider.oninput = () => {
        times[row.taskId] = clock(start+slider.valueAsNumber);
        draw(model.plan(times));
      };
      picker.onchange = () => {
        if (picker.value) times[row.taskId] = picker.value;
        draw(model.plan(times));
      };
      lane.append(bar,slider);
      strip.append(name,lane,picker);
      chart.append(strip);
      return {bar,slider,picker};
    });
    // The full planner also considers other tasks writing to this NAS.
    const fixed = plan.neighbors.filter(row => offset(row.time)<span);
    if (fixed.length) {
      const strip = make('div',null,'ex-strip ex-fixed');
      const lane = make('div',null,'ex-lane');
      strip.append(make('span',t('Другие задания','Other tasks')),lane);
      for (const row of fixed) {
        const bar = make('span',null,'ex-bar');
        bar.style.left = 100*offset(row.time)/span+'%';
        width(bar,100*Math.min(row.duration,span-offset(row.time))/span);
        bar.title = row.machine+' · '+row.name+' · '+row.time+' – '+clock(minutes(row.time)+row.duration);
        lane.append(bar);
      }
      lane.setAttribute('role','img');
      lane.setAttribute('aria-label',[...lane.children].map(node=>node.title).join(', '));
      chart.append(strip);
    }

    function draw(draft, undone=false) {
      if (!draft || draft.rows.length !== controls.length) return changed();
      const modified = draft.rows.some(row => row.time !== row.to);
      const synced = draft.applied && !modified;
      const spans = [...draft.rows, ...draft.neighbors].map(row => {
        const first = offset(row.to);
        return {first,last:first+row.duration};
      });
      const conflicts = [];
      draft.rows.forEach((row,i) => {
        const {bar,picker,slider} = controls[i];
        const {first,last} = spans[i];
        picker.value = row.to;
        slider.value = first;
        const period = row.to+' – '+clock(minutes(row.to)+row.duration);
        slider.setAttribute('aria-valuetext',period);
        slider.title = period;
        bar.style.left = Math.min(100,100*first/span)+'%';
        width(bar,100*Math.min(row.duration,span-first)/span);
        slider.style.setProperty('--thumb',100*row.duration/span+'%');
        const conflict = spans.some((other,j) => i!==j && Math.max(first-other.last,other.first-last)<=10);
        const flagged = !draft.valid && (conflict || last>span);
        if (flagged) conflicts.push(row.machine);
        bar.classList.toggle('ex-conflict',flagged);
        picker.setAttribute('aria-invalid',String(flagged));
        if (row.taskId === 'office-docs') {
          for (const value of el('synced').querySelectorAll('strong')) value.textContent = row.time;
        }
      });
      el('apply').hidden = el('apply').disabled = !draft.canApply;
      el('undo').hidden = !draft.canUndo || modified;
      el('discard').hidden = !modified;
      el('synced').hidden = !synced;
      el('synced').querySelector('a').hidden = !linked();
      el('arrange').hidden = synced || draft.canApply;
      const result = !draft.valid
        ? spans.slice(0,controls.length).some(({last})=>last>span)
          ? t('Перенесите задание в указанный интервал.', 'Move the task into the backup window.')
          : conflicts.length ? t('Разнесите по времени задания для ', 'Space out backups for ') + names.format(conflicts) + '.'
                             : t('Проверьте интервалы между заданиями.', 'Check the gaps between tasks.')
        : draft.canApply ? t('Теперь задания идут по очереди. Можно применить расписание.',
                             'The tasks now run one after another. You can apply the schedule.')
        : synced ? t('Расписание обновлено в Monitor и на компьютерах.',
                      'The schedule is up to date in Monitor and on the computers.')
        : t('Эти задания уже разнесены по времени.', 'These tasks are already spaced out.');
      set('overlap', (undone ? t('Вернули прежнее расписание. ','Previous schedule restored. ') : '') + result);
    }
    const focusAction = () => page.querySelector('.ex-schedule button:not([hidden])')?.focus({preventScroll:true});
    el('arrange').onclick = () => {
      const draft = model.plan();
      if (!draft.canApply && !draft.valid) return changed();
      times = Object.fromEntries(draft.rows.map(row => [row.taskId,row.to]));
      draw(draft);
      focusAction();
    };
    el('discard').onclick = () => {
      times = {};
      draw(model.plan(times));
      focusAction();
    };
    el('apply').onclick = () => {
      draw(model.applyPlan(times));
      times = {};
      focusAction();
    };
    el('undo').onclick = () => {
      draw(model.undoPlan(),true);
      focusAction();
    };
    draw(plan);
  }

  const exercises = {
    'client/practice':notes, 'monitor/practice':schedule, 'try/missed':missed,
    'try/storage':storage, 'try/volume':volume, 'try/space':space
  };
  // An altered or already completed task can be replayed without resetting the visitor's demo.
  const template = el('ex-scene').cloneNode(true);
  const fullDemo = el('ex-lab').href;
  function start(isolated) {
    unsubscribe?.();
    model = window.CustosPracticeStore.create(lang, {isolated});
    store = model.store;
    if (isolated) {
      el('ex-scene').replaceWith(template.cloneNode(true));
      el('ex-lab').href = fullDemo;
      set('ex-data',t('Отдельный пример','Separate example'));
      set('ex-limited',t('Здесь используются исходные данные. Задания в полном демо не изменятся.',
                         'This example uses the original sample data. Your tasks in the full demo stay unchanged.'));
    }
    hint();
    unsubscribe = store.subscribe(hint);
    el('ex-altered').hidden = true;
    el('ex-scene').hidden = false;
    if (el('replay')) el('replay').onclick = () => start(true);
    exercises[page.dataset.exercise]();
    if (isolated) page.querySelector('#ex-scene button:not([hidden])')?.focus();
  }
  el('ex-sample').onclick = () => start(true);
  start(false);
})();
