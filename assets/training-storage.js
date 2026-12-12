/* One real task, one manual run, two independent copies in the lesson store. */
(() => {
  'use strict';
  const {ask, lesson, closeOther, toolbar, visible, byId, complete} = window.CustosClientGuide;

  function storage(ctx) {
    const {t, root, store} = ctx;
    const taskId = 'office-docs';
    const findTask = data => data.tasks.find(task => task.id===taskId);
    const network = path => path.startsWith('\\\\');
    const both = list => list?.length===2 && network(list[0])!==network(list[1]);
    let checkedRun;

    function edit(editor) {
      const draft = window.CustosTaskEditor.inspect(editor);
      const picker = document.querySelector('.ce-picker[open]');
      if (draft?.id!==taskId || draft.isNew) return closeOther(ctx);
      const list = draft.destinations;
      const needsShare = !list.some(network);
      if (picker) {
        const kind = picker.querySelector('select[name=kind]');
        const path = picker.querySelector('select[name=path]');
        if (draft.page!=='destinations' || !kind || both(list)) return closeOther(ctx);
        if (list.includes(path?.value)) {
          return ask('',picker.querySelector('footer [data-ce-action=dismiss]'),
            t('Оставить первый путь','Keep the first destination'),
            t('Эта папка уже в списке. Нажмите «Отмена», чтобы добавить второе место отдельно.',
              'This folder is already listed. Choose Cancel to add the second destination separately.'));
        }
        const title = needsShare ? t('Сетевая папка','Network share') : t('Папка на диске','Folder on a drive');
        if (!path || network(path.value)!==needsShare) return ask('confirm',kind,title,needsShare
          ? t('Выберите тип «Сетевая папка», чтобы вернуть NAS в задание.','Choose Network folder to add the NAS back to this task.')
          : t('Выберите «Локальная папка» или «USB-диск».','Choose Local folder or USB disk.'));
        return ask('confirm',picker.querySelector('[data-ce-action=accept]'),title,
          t('Проверьте путь '+path.value+' и нажмите «ОК».','Check the path '+path.value+' and choose OK.'));
      }
      if (!draft.name && draft.page==='basic') return ask('',editor.querySelector('[name=name]'),
        t('Название задания','Task name'),t('Введите любое название задания.','Enter any name for your task.'));
      if (draft.problem || !store.taskFiles(draft).length) return ask('',editor.querySelector('footer [data-ce-action=cancel]'),
        t('Вернуть настройки','Restore the settings'),
        t('Нажмите «Отмена» и откройте задание заново. Для урока достаточно изменить назначения.',
          'Choose Cancel and reopen the task. This lesson only needs a change to the destinations.'));
      if (draft.page!=='destinations') {
        const tab = editor.querySelector('[data-ce-page=destinations]');
        const wide = visible(tab);
        return ask('destinations',wide ? tab : editor.querySelector('select[name=page]'),
          t('Куда попадают копии','Where the backups go'),
          wide ? t('Откройте «Назначения». Здесь собраны все места для копий этого задания.',
            'Open Destinations to see where this task sends its backups.')
            : t('В списке разделов вверху выберите «Назначения».', 'Choose Destinations in the menu at the top.'));
      }
      const extra = list.findIndex((path,i) => list.findIndex(other => network(other)===network(path))!==i);
      if (extra!==-1) return ask('',editor.querySelector('[data-ce-action=remove-destination][data-index="'+extra+'"]'),
        t('Уточнить список','Review the list'),
        t('Уберите '+list[extra]+' из задания. Для урока нужны одна сетевая папка и один диск.',
          'Remove '+list[extra]+' from this task. We need one network share and one drive.'));
      if (!both(list)) return ask('add',editor.querySelector('[data-ce-action=add-destination]'),
        needsShare ? t('Вернуть сетевую папку','Add the network share') : t('Добавить диск','Add a drive'),
        needsShare ? t('Нажмите «Добавить назначение», чтобы выбрать сетевую папку.',
          'Choose Add destination to select a network folder.')
          : t('Нажмите «Добавить назначение». Сетевая папка останется в списке.',
            'Choose Add destination to keep the existing network share.'));
      return ask('save',editor.querySelector('[data-ce-action=save]'),
        t('Два назначения','Two destinations'),
        t('В списке есть сетевая папка и диск. Нажмите «Сохранить».',
          'You should see a network share and a drive. Choose Save.'));
    }

    function next() {
      const editor = document.querySelector('.ce-editor[open]');
      if (editor) return edit(editor);
      if (ctx.view.startsWith('restore') || ctx.view.startsWith('settings')) return closeOther(ctx);
      const data = store.read(), task = findTask(data);
      // Check the latest attempt, including cancellations and changes to either path.
      const latest = data.runs.find(r => r.taskId===taskId && r.trigger==='manual');
      const paths = task?.destinations;
      const run = latest?.status==='success' && both(paths) && both(latest.destinations) &&
        paths.every(path => data.copies.some(copy => copy.runId===latest.id &&
          copy.destination===path && copy.files.length)) ? latest : null;
      const modal = root.querySelector('.cl-dialog[open]');
      if (modal) {
        checkedRun = null;
        if (!run || !byId(modal,'copy-run',run.id)) return closeOther(ctx);
        const level = modal.querySelector('#cl-run-level');
        if (level.value!=='all') return ask('',level,t('Все записи','All entries'),
          t('Выберите «Все сообщения», чтобы увидеть пути.', 'Choose All messages to see the paths.'));
        const search = modal.querySelector('#cl-run-query');
        const rows = [...modal.querySelectorAll('.cw-runline:not([hidden]) span')];
        if (rows.length!==2 || !paths.every(path => rows.some(row=>row.textContent.endsWith(path)))) {
          return ask('filter',search,t('Найти оба пути','Find both paths'),
            !t('назначение','destination').startsWith(search.value.toLowerCase())
              ? t('Нужны две строки с путями. Замените запрос на «Назначение».',
              'We need both paths. Replace your search with “Destination”.')
              : t('Введите «Назначение» в поле поиска, чтобы оставить только строки с путями.',
                'Enter “Destination” in the search field to show only the paths.'));
        }
        checkedRun = run.id;
        return ask('check',modal.querySelector('.cl-dialog-foot [data-act=close]'),
          t('Две копии за один запуск','Two copies in one run'),
          t('Сверьте оба пути и закройте журнал.', 'Check both paths and close the log.'));
      }
      if (run && checkedRun===run.id) return complete;
      if (!task || !store.taskFiles(task).length) return ask('',null,t('Вернуть задание','Restore the task'),
        t('Начните урок заново, чтобы вернуть «Рабочие документы».',
          'Restart the lesson to restore the Office documents task.'));
      const row = byId(root,'task',taskId);
      const name = store.label(task.name);
      const active = store.activeRun();
      if (active?.paused) {
        const paused = byId(root,'task',active.taskId);
        if (paused?.getAttribute('aria-pressed')!=='true') return ask('',paused,t('Пауза','Paused'),
          t('Выберите приостановленное задание.', 'Select the paused task.'));
        return toolbar(ctx,'','pause',t('Продолжить','Resume'),
          t('Копирование приостановлено.', 'The backup is paused.'));
      }
      if (row?.getAttribute('aria-pressed')!=='true') return ask('',row,
        t('Задание урока','Lesson task'),t('Выберите «'+name+'» в списке заданий.', 'Select “'+name+'” in the task list.'));
      if (active) return ask(active.taskId===taskId && both(paths)?'wait':'',
        root.querySelector('.cw-more .cw-menu') || root.querySelector('.cw-progress progress') || row,
        t('Копирование','Backing up'),
        t('Дождитесь окончания запуска. Затем проверим результат в журнале.',
          'Wait for the backup to finish. Then we’ll check the log.'));
      if (!both(paths)) return toolbar(ctx,'edit','edit',
        t('Два места для копий','Two backup destinations'),
        t('Настроим задание «'+name+'» для записи в сетевую папку и на диск.',
          'We’ll set up “'+name+'” to back up to a network share and a drive.'));
      if (!run) return ask('run',byId(root,'run',taskId),t('Один запуск','One run'),
        latest?.status==='cancelled' ? t('Запуск прерван. Нажмите «Запустить», чтобы сделать обе копии.',
          'The run was cancelled. Choose Run to make both backups.')
          : t('Нажмите «Запустить». Клиент прочитает файлы один раз и запишет их в оба места.',
            'Choose Run. The client will read the files once and write them to both destinations.'));
      const history = byId(root,'bottom','runs');
      if (history?.getAttribute('aria-pressed')!=='true') return ask('history',history,
        t('Проверить запуск','Check the run'),
        t('Откройте «Историю запусков» под списком заданий.', 'Open Run history below the task list.'));
      const time = byId(root,'run-detail',run.id);
      return ask('log',time,t('Журнал запуска','Run log'),
        t('Нажмите «'+time?.textContent+'», чтобы проверить оба пути в журнале.',
          'Select “'+time?.textContent+'” to check both paths in the log.'));
    }

    const steps = lesson(ctx,'edit destinations add confirm save run wait history log filter check',next,'tasks/'+taskId);
    return steps.map(step => ({...step, recover() {
      const task = findTask(store.read());
      if (task && store.taskFiles(task).length) step.recover();
      else location.reload();
    }}));
  }
  window.CustosStorageTraining = {storage};
})();
