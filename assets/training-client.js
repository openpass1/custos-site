/* Guided operation of the Windows client. All edits, runs and restores go through its normal controls. */
(() => {
  'use strict';
  const ask = (id, target, title, text, hint='') => ({id, target, title, text, hint});
  const visible = node => node && node.getClientRects().length && !node.closest('[inert]');
  const byId = (root, action, id) => root.querySelector('[data-act="'+action+'"][data-id="'+CSS.escape(id)+'"]');
  const label = input => input?.closest('label');
  const complete = {id:'complete'};

  // Each number is a milestone. A detour can require a different control (for example
  // selecting a task again). Resolve that control from the current form, keeping the
  // milestone until the user actually meets its condition.
  function lesson(ctx, milestones, inspect, returnTo, onEvent) {
    const {t} = ctx;
    const steps = milestones.split(' ');
    // The controller requests the target, labels and checks together in a frame.
    // Use one coherent snapshot for them, then release it before the next UI event.
    let snapshot;
    const current = () => {
      if (ctx.app !== 'client') return ask('',null,t('Открыть клиент','Open the client'),
        t('Вернитесь в клиент Windows, чтобы продолжить урок.', 'Return to the Windows client to continue.'));
      if (!snapshot) {
        snapshot = inspect();
        queueMicrotask(()=>{snapshot = null;});
      }
      return snapshot;
    };
    return steps.map((_, index) => ({
      onEvent,
      countdown:()=>current().countdown,
      rewind:()=>steps.indexOf(current().id)+1,
      title:()=>current().title,
      text:()=>current().text,
      hint:()=>current().hint,
      target:()=>current().target,
      wait:()=>current().id==='wait',
      done() {
        const next = current().id;
        return next==='complete' || steps.indexOf(next)>index;
      },
      recover:()=>ctx.go('client',returnTo)
    }));
  }

  function closeOther(ctx) {
    const {t, root} = ctx;
    const close = document.querySelector('.ce-picker[open] [data-ce-action=dismiss]') ||
      document.querySelector('.ce-editor[open] [data-ce-action=cancel]') ||
      root.querySelector('.cl-dialog[open] [data-act=close]') ||
      root.querySelector('.cw-secondary [data-act=main]');
    return ask('',close,t('Вернуться к заданию','Return to the task'),
      t('Закройте это окно, чтобы продолжить урок.', 'Close this window to continue the lesson.'));
  }

  function toolbar(ctx, id, action, title, text, hint) {
    const buttons = [...ctx.root.querySelectorAll('.cw-toolbar [data-act="'+action+'"]')];
    const visibleButton = buttons.find(visible);
    if (visibleButton) return ask(id, visibleButton, title, text, hint);
    return ask(id, ctx.root.querySelector('.cw-toolbar [data-act=more]'), title,
      ctx.t('Откройте меню «Ещё» на панели инструментов.', 'Open the More menu on the toolbar.'));
  }

  function backup(ctx) {
    const {t, store, root} = ctx;
    const source = store.sources()[0];
    const originals = new Set(store.read().tasks.map(q=>q.id));
    const query = selector=>root.querySelector(selector);
    const pages = {
      basic:t('Основное','Basic'), sources:t('Источники','Sources'), destinations:t('Назначения','Destinations'),
      schedule:t('Расписание','Schedule'), archive:t('Сжатие и проверка','Compression and checks')
    };
    let viewed;
    // Keep input state with its dialog. Redrawing a tab preserves the draft,
    // cancelling it and starting over must never inherit the old countdown.
    const edits = new WeakMap();
    function onEvent(event) {
      if (!['input','compositionstart','compositionend'].includes(event.type)) return;
      const field = event.target;
      if (!field.matches('.ce-editor input:is([name=name],[name=times])')) return;
      const editor = field.closest('.ce-editor');
      const state = edits.get(editor) || {};
      const composing = event.isComposing || event.type==='compositionstart';
      state[field.name] = !composing && field.value.trim() ? performance.now()+3000 : 0;
      edits.set(editor,state);
    }

    function edit(editor, draft, picker, key, state) {
      const field = name=>editor.querySelector('[name="'+name+'"]');
      const counting = deadline=>deadline>performance.now();
      if ((draft.isNew && !state.name) || (draft.page==='basic' && counting(state.name))) key='name';
      if (draft.page==='schedule') state.sawSchedule = true;
      const choosingTime = draft.page==='schedule' && (!state.times || counting(state.times));
      if ((!key || key==='verify') && (choosingTime || (draft.isNew && !state.sawSchedule))) key='time';
      function tab(page, why) {
        const link = editor.querySelector('[data-ce-page="'+page+'"]');
        const id = page==='basic' ? (key==='name' ? 'name' : '') : page;
        if (visible(link)) return ask(id,link,pages[page],
          t('Откройте раздел «'+pages[page]+'». ','Open '+pages[page]+'. ') + why);
        return ask(id,field('page'),pages[page],
          t('В списке разделов вверху выберите «'+pages[page]+'». ','Select '+pages[page]+' in the menu at the top. ') + why);
      }
      function path(sourceStep) {
        const item = sourceStep ? 'source' : 'destination';
        const title = sourceStep ? t('Папка проекта','Project folder') : t('Диск для копий','Backup drive');
        const group = sourceStep ? 'sources' : 'destinations';
        if (picker && draft.page!==group) return closeOther(ctx);
        if (draft.page!==group) return tab(group, sourceStep
          ? t('Выберем папку с файлами проекта.','Choose the folder with the project files.')
          : t('Выберем папку на другом диске или в сети.','Choose a folder on another drive or on the network.'));
        if (!picker) {
          const index = Math.max(0,draft[group].indexOf(source));
          const action = draft[group].length ? '[data-ce-action="edit-'+item+'"][data-index="'+index+'"]'
                                            : '[data-ce-action="add-'+item+'"]';
          return ask(item, editor.querySelector(action),title, draft[group].length
            ? t('Нажмите «Изменить» и выберите '+source+' вместе с подпапками.', 'Choose Edit and select '+source+' with subfolders.')
            : sourceStep ? t('Нажмите «Добавить источник».', 'Choose Add source.')
                         : t('Нажмите «Добавить назначение».', 'Choose Add destination.'));
        }
        const kind = picker.querySelector(sourceStep?'input[name=kind][value=folder]':'select[name=kind]');
        if (!kind) return closeOther(ctx);
        const confirm = item+'-ok';
        if (sourceStep && !kind.checked) return ask(confirm,label(kind),title,t('Выберите «Папка».','Select Folder.'));
        const input = picker.querySelector('select[name=path]');
        if (!sourceStep && !input) return ask(confirm,kind,title,
          t('Для урока выберите локальную папку, USB-диск или сетевую папку.',
            'For this lesson, choose a local folder, a USB drive or a network share.'));
        if (sourceStep && input?.value!==source) return ask(confirm,input,title,t('Выберите ','Select ')+source+'.');
        const speed = picker.querySelector('[name=speed]:invalid');
        if (speed) return ask(confirm,speed,title,t('Укажите целое число от 0 до 1000000.', 'Enter a whole number between 0 and 1000000.'));
        const recursive = picker.querySelector('[name=recursive]');
        if (recursive && !recursive.checked) return ask(confirm,label(recursive),title,
          t('Отметьте «Включая подпапки», чтобы сохранить весь проект.', 'Select Include subfolders to back up the entire project.'));
        return ask(confirm,picker.querySelector('[data-ce-action=accept]'),title, sourceStep
          ? t('В '+source+' лежат план и заметки о парке. Нажмите «ОК».',
              source+' contains the plan and park notes. Choose OK.')
          : t('Копии будут в '+input.value+'. Подтвердите кнопкой «ОК».',
              'Backups will go to '+input.value+'. Choose OK.'));
      }

      if (picker && picker.querySelector('[name=demoPassword]'))
        return ask('',picker.querySelector('[data-ce-action=accept]'),t('Учебный пароль','Sample password'),
          t('Подтвердите пароль кнопкой «ОК».', 'Choose OK to confirm the sample password.'));
      if (picker && !['source','destination'].includes(key)) return closeOther(ctx);
      if (key==='name' && draft.page!=='basic') return tab('basic',t('Сначала дайте заданию любое имя.','First, give your task a name.'));
      if (['type','enabled'].includes(key) && draft.page!=='basic') return tab('basic','');
      if (key==='name') return {
        ...ask('name',field('name'),t('Название задания','Task name'),
          state.name ? t('Название подходит. Дальше выберем, что копировать.', 'That name works. Next, choose what to back up.')
            : t('Введите любое название, например «Проект парка».','Enter any task name, for example “Park project”.'),
          !draft.name ? t('Название не может быть пустым.', 'The name cannot be blank.') : ''),
        countdown:state.name
      };
      if (key==='type') return ask('',label(editor.querySelector('[name=type][value=full]')),t('Полная копия','Full backup'),
        t('Выберите «Полная», чтобы сохранить проект целиком.', 'Choose Full to back up the entire project.'));
      if (key==='enabled') return ask('',label(field('enabled')),t('Включить задание','Enable the task'),
        t('Включите задание для запуска по расписанию.', 'Turn on the task so it can run on schedule.'));
      if (key==='source' || key==='destination') return path(key==='source');
      if (key==='filters') {
        if (draft.page!=='sources') return tab('sources', t('Проверим фильтры.', 'Check the file filters.'));
        const filter = ['filters','excludeDirs','exclude'].find(name=>draft[name]?.trim());
        return ask('',field(filter),t('Все файлы проекта','All project files'),
          t('Очистите это поле, чтобы вернуть пропущенные файлы.', 'Clear this field to include the missing files.'));
      }
      if (key==='time') {
        if (draft.page!=='schedule') return tab('schedule',
          t('Выберем время ежедневного запуска.', 'Choose a daily start time.'));
        if (draft.schedule!=='daily') return ask('time',editor.querySelector('[data-ce-schedule=daily]'),
          t('Повтор','Repeat'),t('Выберите «Ежедневно».','Choose Daily.'));
        const day = editor.querySelector('[data-ce-chip=weekdays][aria-pressed=false]');
        if (day) return ask('time',day,t('Дни недели','Days of the week'),
          t('Включите отмеченный день. Для этого задания нужны все семь дней.', 'Select the highlighted day. We want all seven days.'));
        return {
          ...ask('time',field('times'),t('Время запуска','Start time'),
            t('Введите удобное время, например 19:00.', 'Enter a time that suits you, for example 19:00.'),
            draft.timeError || (!state.times ? t('Чтобы оставить текущее время, откройте «Сжатие и проверка».',
              'To keep the current time, open Compression and checks.') : '')),
          countdown:draft.timeError ? 0 : state.times
        };
      }
      if (key==='verify') {
        if (draft.page!=='archive') return tab('archive',
          t('Добавим проверку после записи.', 'We’ll check each new backup.'));
        return ask('verify',field('verifyRuns'),t('Проверка копии','Verify the backup'),
          t('Укажите 1, чтобы каждый раз перечитывать копию и сверять её с источником.',
            'Enter 1 to read back and check the new backup after every run.'));
      }
      const bad = draft.problem && (draft.problemField==='encrypt'
        ? editor.querySelector('[data-ce-action=password]') : field(draft.problemField));
      if (bad) return ask('',bad.type==='checkbox' ? label(bad) : bad,t('Проверить настройки','Review settings'),draft.problem);
      const times = draft.times.join(', ');
      return ask('save',editor.querySelector('[data-ce-action=save]'),t('Сохранить задание','Save the task'),
        t('Задание будет запускаться ежедневно в '+times+'. Нажмите «Сохранить».', 'The task will run daily at '+times+'. Choose Save.'));
    }

    function missing(q) {
      if (!q.name.trim()) return 'name';
      if (q.type!=='full') return 'type';
      if (!q.enabled) return 'enabled';
      if (!q.sources?.includes(source) || q.recursion?.[source]===false) return 'source';
      const included = store.taskFiles(q);
      if (!store.files(source).every(file=>included.some(f=>f.path===file.path || f.path.endsWith('/'+file.path)))) return 'filters';
      if (!q.destinations?.length) return 'destination';
      if (q.schedule!=='daily' || q.weekdays?.length!==7 || !q.times?.length || q.timeError) return 'time';
      if (q.verifyRuns!==1) return 'verify';
      return '';
    }

    function next() {
      const editor = document.querySelector('dialog.ce-editor[open]');
      const picker = document.querySelector('dialog.ce-picker[open]');
      const modal = query('.cl-dialog[open]');
      const data = store.read();
      const task = data.tasks.find(q=>q.machineId==='workstation' && !originals.has(q.id));
      if (editor) {
        const draft = window.CustosTaskEditor.inspect(editor);
        if (!draft || (draft.isNew ? task : draft.id!==task?.id)) return closeOther(ctx);
        if (!edits.has(editor)) edits.set(editor,{});
        return edit(editor,draft,picker,missing(draft),edits.get(editor));
      }
      if (ctx.view.split('/')[0]==='restore' || ctx.view.startsWith('settings')) return closeOther(ctx);
      if (!task) return modal ? closeOther(ctx) : ask('create',query('[data-act=new]'),
        t('Первая копия','First backup'),
        t('Нажмите «Создать». Настроим ежедневную копию проекта парка на другой диск.',
          'Choose Create to set up a daily backup of the park project on another drive.'));
      const latest = data.runs.find(r=>r.taskId===task.id && r.trigger==='manual');
      const run = latest?.status==='success' && latest.verified && task.destinations.every(path=>
        data.copies.some(c=>c.runId===latest.id && c.destination===path && c.files.some(f=>f.path.endsWith('Notes.txt')))) ? latest : null;
      if (modal) {
        if (!run || !byId(modal,'copy-run',run.id)) return closeOther(ctx);
        const level = modal.querySelector('#cl-run-level');
        viewed = false;
        if (level.value!=='all') return ask('check',level,t('Показать проверку','Show verification'),
          t('Выберите «Все сообщения», чтобы увидеть результат проверки.', 'Select All messages to see the verification result.'));
        const verified = [...modal.querySelectorAll('.cw-runline:not([hidden]) span')].some(row=>row.textContent===store.label('Backup verified'));
        if (!verified) return ask('check',modal.querySelector('#cl-run-query'),t('Показать проверку','Show verification'),
          t('Очистите поиск, чтобы увидеть результат проверки.', 'Clear the search to see the verification result.'));
        viewed = run.id;
        return ask('check',modal.querySelector('.cl-dialog-foot [data-act=close]'),t('Копия проверена','Backup verified'),
          t('Найдите запись «Проверка копии выполнена» и закройте журнал.',
            'Look for “Backup verified” and close the log.'));
      }
      if (run && viewed===run.id) return complete;
      const active = store.activeRun();
      const selected = byId(root,'task',active?.taskId || task.id);
      if (selected?.getAttribute('aria-pressed')!=='true') return ask('',selected,t('Задание проекта','Project task'),
        active ? t('Выберите текущее задание в списке.', 'Select the active task in the list.')
               : t('Выберите в списке «'+store.label(task.name)+'».', 'Select “'+store.label(task.name)+'” in the list.'));
      if (active?.paused) return toolbar(ctx,'','pause',t('Продолжить','Resume'),
        t('Продолжите приостановленное копирование.', 'Resume the paused backup.'));
      const progress = query('.cw-more .cw-menu') || query('.cw-progress progress') || selected;
      if (active && active.taskId!==task.id) return ask('',progress,
        t('Другой запуск','Another task is running'),
        t('Дождитесь окончания другого задания. Затем вернёмся к проекту.',
          'Wait for the other task to finish before returning to the project.'));
      if (active) return ask('wait',progress,t('Запись и проверка','Writing and checking'),
        t('Дождитесь окончания копирования. Затем откроем журнал.', 'Wait for the backup to finish. Then we’ll check the log.'));
      if (missing(task)) return toolbar(ctx,'','edit',t('Дополнить задание','Finish the setup'),
        t('Нажмите «Изменить», чтобы закончить настройку.', 'Choose Edit to finish setting up the task.'));
      if (!run) return ask('run',byId(root,'run',task.id),t('Пробный запуск','First run'),
        latest?.status==='cancelled' ? t('Копирование остановлено. Нажмите «Запустить», чтобы повторить попытку.',
          'The backup was stopped. Choose Run to try again.')
          : t('Нажмите «Запустить». Расписание сохранится.', 'Choose Run. Your schedule stays in place.'));
      const history = byId(root,'bottom','runs');
      if (history?.getAttribute('aria-pressed')!=='true') return ask('history',history,t('История запусков','Run history'),
        t('Откройте «Историю запусков» под списком заданий.', 'Open Run history below the task list.'));
      return ask('log',byId(root,'run-detail',run.id),t('Журнал запуска','Run log'),
        t('Нажмите на время запуска. В журнале видны этапы копирования.', 'Click the start time to see the stages of this backup.'));
    }

    return lesson(ctx,'create name sources source source-ok destinations destination destination-ok schedule time archive verify save run wait history log check',next,'tasks',onEvent);
  }

  function restore(ctx) {
    const {t, lang, root, store} = ctx;
    const task = 'office-docs';
    const query = selector=>root.querySelector(selector);
    const choice = (name,value) => query('input[name="'+name+'"][value="'+CSS.escape(value)+'"]');
    const format = new Intl.DateTimeFormat(lang,{year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit',hourCycle:'h23'});
    const norm = folder=>folder.trim().replaceAll('/','\\').replace(/\\+$/,'').toLowerCase();
    let viewed = false;

    function next() {
      const modal = query('.cl-dialog[open]');
      if (document.querySelector('.ce-editor[open]') || ctx.view.startsWith('settings')) return closeOther(ctx);
      if (!ctx.view.startsWith('restore')) {
        if (modal) return closeOther(ctx);
        const row = byId(root,'task',task);
        if (row && row.getAttribute('aria-pressed')!=='true') return ask('',row,t('Рабочие документы','Office documents'),
          t('Выберите задание «Рабочие документы».', 'Select the Office documents task.'));
        return toolbar(ctx,'open','restore',t('Прежняя версия','An earlier version'),
          t('Откройте восстановление. В последней версии Notes.txt нет записи про липы.',
            'Open Restore. The latest Notes.txt is missing the note about linden trees.'));
      }
      const data = store.read();
      const office = data.tasks.find(q=>q.id===task);
      const copy = data.copies.find(c=>c.taskId===task && c.files.some(f=>f.path==='Notes.txt' && f.noteVersion===1));
      if (!copy) return ask('',null,t('Копии проекта','Project backups'),
        t('Откройте копии рабочих документов.', 'Open the office document backups.'));
      const note = copy.files.find(f=>f.path==='Notes.txt');
      const original = norm(office?.source || store.sources()[0]);
      const restored = data.restored.find(f=>f.copyId===copy.id && f.path===note.path && f.content===note.content &&
        norm(f.folder) && norm(f.folder)!==original);
      const date = format.format(new Date(copy.date)).replace(',','');
      if (restored) {
        if (modal) {
          if (!byId(modal,'download-file',restored.id) || query('.cl-copy-preview pre')?.textContent!==note.content) {
            if (!modal.querySelector('.cl-copy-preview')) return closeOther(ctx);
            return ask('note',modal.querySelector('.cl-dialog-foot [data-act=close]'),t('Открыт другой файл','A different file is open'),
              t('Закройте просмотр и откройте Notes.txt из папки '+restored.folder+'.',
                'Close the preview and open Notes.txt from '+restored.folder+'.'));
          }
          viewed = true;
          return ask('check',modal.querySelector('.cl-dialog-foot [data-act=close]'),t('Запись на месте','The note is back'),
            t('Сверьте строку «Посадить три липы у пруда.» и закройте просмотр.',
              'Check for “Plant three lindens by the pond.” and close the preview.'),
            t('При желании можно скачать учебный файл.', 'You can also download the sample file.'));
        }
        if (viewed) return complete;
        if (!query('.cw-recovered')?.open) return ask('files',query('.cw-recovered summary'),
          t('Проверить файлы','Check the files'),
          t('Раскройте «Файлы в учебной папке». Там лежит восстановленная копия проекта.',
            'Expand Files in the demo folder to see the restored project.'));
        return ask('note',byId(root,'view-file',restored.id),t('Открыть заметки','Open the notes'),
          t('Откройте Notes.txt из папки '+restored.folder+'.', 'Open Notes.txt in '+restored.folder+'.'));
      }
      const version = choice('restore-version',copy.id);
      const folder = choice('restore-to','folder');
      const target = query('#cl-restore-target')?.value || '';
      const existing = data.restored.some(f=>norm(f.folder)===norm(target) && f.path===note.path);
      const safe = folder?.checked && norm(target) && norm(target)!==original && !existing;
      if (modal) {
        if (!version?.checked || !safe || !query('[data-act=do-restore]')) return closeOther(ctx);
        return ask('confirm',query('[data-act=do-restore]'),t('Проверить путь','Check the folder'),
          t('Убедитесь, что копия от '+date+' попадёт в '+target+'. Подтвердите восстановление.',
            'Check that the backup from '+date+' will go to '+target+'. Confirm the restore.'));
      }
      const fromTask = choice('restore-from','task');
      if (!fromTask?.checked) return ask('',label(fromTask),t('Поиск по заданию','Search by task'),
        t('Выберите «Копии задания».', 'Select Backups of the task.'));
      const selectedTask = query('#cl-versions-task');
      if (selectedTask?.value!==task) {
        const name = store.label(office?.name || copy.taskName);
        return ask('',selectedTask,t('Задание проекта','Project task'),
          t('Выберите «'+name+'» в списке заданий.', 'Select “'+name+'” from the task list.'));
      }
      if (!version) return ask('',query('[data-act=search-backups]'),t('Поиск копий','Search for backups'),
        t('Нажмите «Найти копии», чтобы открыть список версий.', 'Choose Find backups to see the available versions.'));
      if (!version.checked) return ask('version',label(version),t('Копия с заметкой','Backup with the note'),
        t('Выберите копию от '+date+'. В этот день в проект добавили запись о липах.',
          'Select the backup from '+date+'. That day the park notes mentioned linden trees.'));
      if (!folder?.checked) return ask('folder',label(folder),t('Отдельная папка','A separate folder'),
        t('Выберите «В другую папку». Текущие файлы проекта останутся на месте.',
          'Choose Another folder to keep the current project files in place.'));
      if (!safe) {
        const used = new Set([original,...data.restored.map(f=>norm(f.folder))]);
        let path = 'C:\\Restore';
        for (let i=1; used.has(norm(path)); i++) path='C:\\Restore\\Park'+i;
        const reason = !norm(target) ? t('Укажите папку для восстановления.', 'Enter a destination folder.')
          : norm(target)===original ? t('Здесь лежит исходный проект.', 'This folder holds the original project.')
          : t('В этой папке уже есть Notes.txt.', 'This folder already contains Notes.txt.');
        return ask('review',query('#cl-restore-target'),t('Отдельная папка','A separate folder'),
          reason+t(' Выберите другой путь, например '+path+'.', ' Use a different path, for example '+path+'.'));
      }
      return ask('review',query('[data-act=restore-file]'),t('Куда сохранить','Restore location'),
        t('Папка для копии — '+target+'. Нажмите «Восстановить», чтобы проверить параметры.',
          'The copy will go to '+target+'. Choose Restore to review the details.'));
    }
    return lesson(ctx,'open version folder review confirm files note check',next,'tasks/'+task);
  }

  window.CustosClientGuide = {ask, lesson, closeOther, toolbar, visible, byId, complete};
  window.CustosClientTraining = {backup, restore};
})();
