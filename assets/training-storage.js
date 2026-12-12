/* One real task, one manual run, two independent copies in the lesson store. */
(() => {
  'use strict';
  const {ask, lesson, closeOther, toolbar, visible, byId, complete} = window.CustosClientGuide;

  function storage(ctx) {
    const {t, root, store} = ctx;
    const taskId = 'office-docs';
    const findTask = data => data.tasks.find(task => task.id===taskId);
    const share = findTask(store.read()).destination;
    const disk = 'D:\\Backups';
    const paths = [share, disk];
    const both = list => list?.length===2 && paths.every(path => list.includes(path));
    let checkedRun;

    function edit(editor) {
      const draft = window.CustosTaskEditor.inspect(editor);
      const picker = document.querySelector('.ce-picker[open]');
      if (draft?.id!==taskId || draft.isNew) return closeOther(ctx);
      const list = draft.destinations;
      const missing = paths.find(path => !list.includes(path));
      if (picker) {
        const kind = picker.querySelector('select[name=kind]');
        const path = picker.querySelector('select[name=path]');
        if (draft.page!=='destinations' || !kind || !missing) return closeOther(ctx);
        if (list.includes(path?.value)) {
          return ask('',picker.querySelector('footer [data-ce-action=dismiss]'),
            t('Оставить первый путь','Keep the first destination'),
            t('Эта папка уже в списке. Нажмите «Отмена», чтобы добавить второе место отдельно.',
              'This folder is already listed. Choose Cancel to add the second destination separately.'));
        }
        const local = missing===disk;
        const title = local ? t('Папка на диске D','Folder on drive D') : t('Сетевая папка','Network share');
        if (kind.value!==(local?'local':'unc')) return ask('confirm',kind,title,local
          ? t('Выберите тип «Локальная папка».','Choose Local folder.')
          : t('Выберите тип «Сетевая папка», чтобы вернуть NAS в задание.','Choose Network folder to add the NAS back to this task.'));
        if (path?.value!==missing) return ask('confirm',path,title,t('Выберите ','Select ')+missing+'.');
        return ask('confirm',picker.querySelector('[data-ce-action=accept]'),title,
          t('Проверьте путь '+missing+' и нажмите «ОК».','Check the path '+missing+' and choose OK.'));
      }
      if (draft.problem || !store.taskFiles(draft).length) return ask('',editor.querySelector('footer [data-ce-action=cancel]'),
        t('Вернуть настройки','Restore the settings'),
        t('Нажмите «Отмена» и откройте задание заново. Для урока достаточно изменить назначения.',
          'Choose Cancel and reopen the task. This lesson only needs a change to the destinations.'));
      if (draft.page!=='destinations') {
        const tab = editor.querySelector('[data-ce-page=destinations]');
        return ask('destinations',visible(tab) ? tab : editor.querySelector('select[name=page]'),
          t('Куда попадают копии','Where the backups go'),
          t('Откройте «Назначения». Здесь собраны все места для копий этого задания.',
            'Open Destinations to see where this task sends its backups.'));
      }
      const extra = list.findIndex(path => !paths.includes(path));
      if (extra!==-1) return ask('',editor.querySelector('[data-ce-action=remove-destination][data-index="'+extra+'"]'),
        t('Уточнить список','Review the list'),
        t('Уберите '+list[extra]+' из задания. Оставим сетевую папку и '+disk+'.',
          'Remove '+list[extra]+' from this task. We’ll use the network share and '+disk+'.'));
      if (missing) return ask('add',editor.querySelector('[data-ce-action=add-destination]'),
        t('Добавить место для копий','Add a destination'),
        t('Нажмите «Добавить назначение». Выбранные ранее папки останутся в списке.',
          'Choose Add destination. This keeps the folders already on the list.'));
      return ask('save',editor.querySelector('[data-ce-action=save]'),
        t('Два назначения','Two destinations'),
        t('В списке есть NAS-01 и диск D. Нажмите «Сохранить».',
          'You should see NAS-01 and drive D. Choose Save.'));
    }

    function next() {
      const editor = document.querySelector('.ce-editor[open]');
      if (editor) return edit(editor);
      if (ctx.view.startsWith('restore') || ctx.view.startsWith('settings')) return closeOther(ctx);
      const data = store.read(), task = findTask(data);
      // A saved setting alone is not evidence that either destination received files.
      const run = data.runs.find(r => r.taskId===taskId && r.trigger==='manual' && r.status==='success' &&
        both(r.destinations) && paths.every(path => data.copies.some(copy =>
          copy.runId===r.id && copy.destination===path && copy.files.length)));
      const modal = root.querySelector('.cl-dialog[open]');
      if (modal) {
        checkedRun = null;
        if (!run || !byId(modal,'copy-run',run.id)) return closeOther(ctx);
        const level = modal.querySelector('#cl-run-level');
        if (level.value!=='all') return ask('',level,t('Все записи','All entries'),
          t('Выберите «Все сообщения», чтобы увидеть пути.', 'Choose All messages to see the paths.'));
        const search = modal.querySelector('#cl-run-query');
        const rows = [...modal.querySelectorAll('.cw-runline:not([hidden]) span')];
        // Avoid moving the tip over the search field while the user is still typing.
        const term = search.value.trim().toLowerCase();
        const label = t('назначение','destination');
        if ((label.startsWith(term) && term!==label) || rows.length!==2 ||
            !paths.every(path => rows.some(row=>row.textContent.endsWith(path)))) {
          return ask('filter',search,t('Найти оба пути','Find both paths'),
            t('Введите «Назначение» в поле поиска. В журнале останутся только строки с путями.',
              'Enter “Destination” in the search field to show only the paths.'));
        }
        checkedRun = run.id;
        return ask('check',modal.querySelector('.cl-dialog-foot [data-act=close]'),
          t('Две копии за один запуск','Two copies in one run'),
          t('Сверьте пути на NAS-01 и диске D. Закройте журнал.',
            'Check that you see a path on NAS-01 and one on drive D. Close the log.'));
      }
      if (run && checkedRun===run.id) return complete;
      if (!task || !store.taskFiles(task).length) return ask('',null,t('Вернуть задание','Restore the task'),
        t('Начните урок заново, чтобы вернуть «Рабочие документы».',
          'Restart the lesson to restore the Office documents task.'));
      const row = byId(root,'task',taskId);
      if (row?.getAttribute('aria-pressed')!=='true') return ask('',row,
        t('Рабочие документы','Office documents'),
        t('Выберите «Рабочие документы» в списке заданий.', 'Select Office documents in the task list.'));
      const active = store.activeRun();
      if (active?.paused) return toolbar(ctx,'','pause',t('Продолжить','Resume'),
        t('Продолжите приостановленное копирование.', 'Resume the paused backup.'));
      if (active) return ask(active.taskId===taskId && both(task.destinations)?'wait':'',
        root.querySelector('.cw-progress progress') || row,t('Копирование','Backing up'),
        t('Дождитесь окончания запуска. Затем проверим результат в журнале.',
          'Wait for the backup to finish. Then we’ll check the log.'));
      if (!both(task.destinations)) return toolbar(ctx,'edit','edit',
        t('Копия на диске D','Back up to drive D'),
        t('«Рабочие документы» уже копируются на NAS-01. Нажмите «Изменить», чтобы добавить диск D.',
          'The Office documents task already writes to NAS-01. Choose Edit to add drive D.'));
      if (!run) return ask('run',byId(root,'run',taskId),t('Один запуск','One run'),
        t('Нажмите «Запустить». Клиент прочитает файлы один раз и запишет их в оба места.',
          'Choose Run. The client will read the files once and write them to both destinations.'));
      const history = byId(root,'bottom','runs');
      if (history?.getAttribute('aria-pressed')!=='true') return ask('history',history,
        t('Проверить запуск','Check the run'),
        t('Откройте «Историю запусков» под списком заданий.', 'Open Run history below the task list.'));
      return ask('log',byId(root,'run-detail',run.id),t('Журнал запуска','Run log'),
        t('Нажмите на время ручного запуска, чтобы увидеть места записи.',
          'Click the start time of the manual run to see where the files went.'));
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
