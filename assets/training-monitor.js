/* Each lesson observes the real local Monitor. Only its normal controls write data. */
(() => {
  'use strict';
  function monitor(ctx) {
    const at = view => ctx.app === 'monitor' &&
      (ctx.view === view || (ctx.view==='optimization' && view==='optimization/calendar'));
    const find = (view,selector) => at(view) ? ctx.root.querySelector(selector) : null;
    const back = view => () => {
      ctx.root.querySelector('dialog[open]')?.close();
      ctx.go('monitor',view);
    };
    return {at,find,back};
  }

  function checkLog(ctx,receipt) {
    const {t,store} = ctx;
    const {at,find} = monitor(ctx);
    const view = ()=>'runs/'+receipt().id;
    const selector = ()=>'details[data-monitor-run="'+receipt().id+'"]';
    return {
      title:t('Проверка копии','Verify the backup'),
      text:t('Откройте полный журнал. Найдите строку «Проверка копии выполнена» перед завершением копирования.',
             'Open the full log. Look for “Backup verified” just before “Backup complete”.'),
      target:()=>find(view(),selector()+' > summary'),
      done() {
        if (!at(view())) return false;
        const run = receipt();
        const lines = ctx.root.querySelector(selector()+'[open] pre.log')?.textContent.split('\n');
        return run.verified && run.status==='success' && lines?.includes(store.label('Backup verified')) &&
          lines.at(-1)===store.label('Backup complete');
      },
      recover:()=>ctx.go('monitor',view())
    };
  }

  function missed(ctx) {
    const {t,store} = ctx;
    const {at,find,back} = monitor(ctx);
    const issue = store.monitorRead().issues.find(i=>i.kind==='missed' && i.taskId==='shares' && !i.closed);
    const card = 'task/'+issue.taskId;
    let report;
    const taskName = ()=>store.label(report.taskName);
    const cancelChange = ()=>find(card,'dialog[open] [data-close]');
    let deleted = false;
    return [
      {
        title:t('Пропуск на FILES-01','Missed backup on FILES-01'),
        text:t('В разделе «Требует внимания» откройте «Общие папки». Машина была на связи, но задание не запустилось.',
               'Under “Needs attention”, open “Shared folders”. The computer was online when the task missed its start.'),
        target:()=>find('overview','.dash-main a[href="#monitor/task/shares"]'),
        done:()=>at(card) && !!find(card,'[data-action="run-now"][data-id="shares"]'),
        recover:back('overview')
      },
      {
        title:t('Запуск с сервера','Run from Monitor'),
        text:()=>deleted
          ? t('Задание или запись о пропуске удалены. Вернитесь к шагу, чтобы заново открыть исходный пример.',
              'The task or alert was deleted. Return to the step to restart with the original sample.')
          : cancelChange()
            ? t('Нажмите «Отмена». Для запуска не нужно менять задание.', 'Choose “Cancel”. You can run the task without changing it.')
            : t('Нажмите «Запустить». В отчёте будет видно, проверил ли агент новую копию.',
                'Choose “Run”. The report will show whether the agent verified the new backup.'),
        target:()=>deleted ? null : cancelChange() || find(card,'[data-action="run-now"][data-id="shares"]:enabled'),
        done() {
          if (ctx.app!=='monitor') return false;
          const state = store.monitorRead();
          const closed = state.issues.find(i=>i.id===issue.id);
          deleted = !closed || !state.tasks.some(q=>q.id===issue.taskId);
          if (deleted) return false;
          const run = state.runs.find(r=>r.id===closed?.closedRunId);
          if (!closed?.closed || !run || run.taskId!==issue.taskId || run.trigger!=='remote' ||
              run.status!=='success') return false;
          // A fast second run must not replace the report that closed this particular alert.
          report = run;
          return true;
        },
        recover:()=>deleted ? location.reload() : back(card)()
      },
      checkLog(ctx,()=>report),
      {
        title:t('История задания','Task history'),
        text:()=>find('runs/'+report.id,'[data-monitor-run][open]')
          ? t('Новая копия прошла проверку. По ссылке под журналом вернитесь к заданию «'+taskName()+'».',
              'The new backup passed verification. Use the link below the log to return to “'+taskName()+'”.')
          : t('Раскройте журнал ещё раз. Под ним есть ссылка на задание.', 'Reopen the log to find the link back to the task.'),
        target:()=>find('runs/'+report.id,'[data-monitor-run][open] a[href="#monitor/task/shares"]') ||
          find('runs/'+report.id,'[data-monitor-run] > summary'),
        done:()=>at(card) && !!ctx.root.querySelector('[data-closed-slot="'+issue.id+'"]'),
        recover:()=>ctx.go('monitor','runs/'+report.id)
      },
      {
        title:t('Что закрыло пропуск','What resolved the missed start'),
        text:t('В строке пропуска откройте ссылку «успешный запуск». Она ведёт к отчёту о копии, которую вы только что создали.',
               'Follow “successful run” in the missed row. It links back to the report for the backup you just created.'),
        target:()=>find(card,'[data-closed-slot="'+issue.id+'"] a[href="#monitor/runs/'+report.id+'"]'),
        done:()=>at('runs/'+report.id) && store.monitorRead().issues.some(i=>i.id===issue.id && i.closedRunId===report.id),
        recover:back(card)
      }
    ];
  }

  function space(ctx) {
    const {t,store} = ctx;
    const {at,find,back} = monitor(ctx);
    const data = store.monitorRead();
    // The disk can host a weekly or a monthly backup. Follow the same latest set as the tile.
    const copy = data.copies.find(c=>c.machineId==='workstation' && /^D:\\/i.test(c.destination));
    const report = data.runs.find(run=>run.id===copy.runId);
    const inventory = 'machines/workstation/storage';
    const group = '[data-storage-task="'+copy.taskId+'"]';
    const sets = group+' details';
    const current = sets+'[open] a[href="#monitor/runs/'+report.id+'"]';
    const disk = store.capacity(copy.machineId,copy.destination);
    const free = Math.round(disk.free/1024);
    return [
      {
        title:t('Свободное место','Free space'),
        text:t('Откройте плитку «Меньше всего места». Monitor покажет хранилища OFFICE-PC.',
               'Open “Least free space” to see the storage locations reported by OFFICE-PC.'),
        target:()=>find('overview','a.tile[href="#monitor/'+inventory+'"]'),
        done:()=>at(inventory) && !!find(inventory,group+' meter'),
        recover:back('overview')
      },
      {
        title:t('Копии на диске D','Backups on drive D'),
        text:t('Свободно '+free+' ГБ. Разверните список наборов копий для '+copy.destination+'.',
               'There are '+free+' GB free. Expand the backup sets under '+copy.destination+'.'),
        target:()=>find(inventory,sets+' > summary'),
        done:()=>!!find(inventory,current),
        recover:back(inventory)
      },
      {
        title:t('Последний набор','Latest backup set'),
        text:()=>find(inventory,current)
          ? t('В первой строке нажмите название в столбце «Набор», чтобы открыть отчёт об этой копии.',
              'In the first row, select the name in the “Set” column to open the backup report.')
          : t('Снова разверните наборы копий для '+copy.destination+'.',
              'Reopen the list of backup sets under '+copy.destination+'.'),
        target:()=>find(inventory,current) || find(inventory,sets+' > summary'),
        done:()=>at('runs/'+report.id) && !!ctx.root.querySelector('[data-monitor-run="'+report.id+'"]'),
        recover:back(inventory)
      },
      checkLog(ctx,()=>report)
    ];
  }

  function planner(ctx) {
    const {t,store} = ctx;
    const {at,find,back} = monitor(ctx);
    const calendar = 'optimization/calendar';
    const planning = 'optimization/planner';
    const history = 'optimization/settings';
    const nas = 'nas-01';
    const office = 'office-docs';
    const seed = store.read();
    const task = seed.tasks.find(q=>q.id===office);
    const initial = task.time;
    const taskLabel = 'OFFICE-PC · '+store.label(task.name);
    const {windowStart,windowEnd} = seed.settings;
    const apply = ()=>find(planning,'[data-action="apply"]:enabled');
    const confirm = ()=>find(planning,'dialog[open] [data-action="commit"]');
    const arrange = ()=>find(planning,'[data-action="arrange"]:enabled');
    const draftTime = ()=>find(planning,'[data-time="office-docs"]')?.value;
    let proposed, batch;
    const openPlanner = back(planning);
    // Both the planner's Undo and the history's Restore remove the applied batch.
    const afterUndo = ()=>store.monitorRead().history.some(entry=>entry.id===batch.id) ? undefined : 4;
    // Let the visitor undo an accidental filter or collapsed row before arranging again.
    function correction() {
      if (!at(planning)) return null;
      const storage = find(planning,'#mon-storage');
      if (storage && storage.value!==nas) return [storage,t('Выберите nas-01 в списке хранилищ.', 'Choose nas-01 in the storage list.')];
      const start = find(planning,'#mon-win-start'), end = find(planning,'#mon-win-end');
      if (start && end && (start.value!==windowStart || end.value!==windowEnd || find(planning,'[data-window-unsaved]:not([hidden])'))) {
        const closed = find(planning,'.analytics-window:not([open]) > summary');
        if (closed) return [closed,t('Разверните «Окно копирования», чтобы вернуть ночное расписание.', 'Reopen “Backup window” to restore the overnight schedule.')];
        if (start.value!==windowStart) return [start,t('Верните начало окна на '+windowStart+'.','Set the start of the window back to '+windowStart+'.')];
        if (end.value!==windowEnd) return [end,t('Верните конец окна на '+windowEnd+' следующего дня.','Set the end back to '+windowEnd+' the next day.')];
        return [find(planning,'#mon-window [type="submit"]'),t('Нажмите «Сохранить», чтобы вернуть ночное окно копирования.', 'Choose “Save” to restore the overnight backup window.')];
      }
      const all = find(planning,'#mon-all-machines');
      if (all && !all.checked) return [all,t('Поставьте отметку «Все машины».', 'Check “All machines”.')];
      const search = find(planning,'#mon-plan-search');
      if (search?.value) return [search,t('Очистите поиск, чтобы увидеть все задания.', 'Clear the search to see all tasks.')];
      const fold = find(planning,'[data-action="fold"][data-id="workstation"][aria-expanded="false"]');
      if (fold) return [fold,t('Разверните строку OFFICE-PC.', 'Expand the OFFICE-PC row.')];
      return null;
    }
    const plannerTab = ()=>find(history,'.analytics-tabs a[href="#monitor/optimization/planner"]');
    const cancelRestore = ()=>find(history,'dialog[open] [data-close]');
    const ready = ()=>apply() && draftTime() && draftTime()!==initial && !correction();
    const controls = ()=>correction()?.[0] || (ready() ? apply() : arrange());
    const rebuild = ()=>correction()?.[1] ||
      t('Снова нажмите «Расставить выбранные», чтобы подготовить черновик.',
        'Choose “Arrange selected” again to prepare the draft.');
    const change = ()=>initial+' → '+proposed;
    return [
      {
        title:t('Нагрузка на NAS','NAS load'),
        text:t('Две машины одновременно сохраняют копии на сетевое хранилище NAS-01. Нажмите «Посмотреть расписание».',
               'Two machines back up to NAS-01 at the same time. Choose “View schedule”.'),
        target:()=>find('overview','.dash-heat a[href="#monitor/optimization/calendar"]'),
        done:()=>!!find(calendar,'#mon-storage'),
        recover:back('overview')
      },
      {
        title:t('Общее хранилище','Shared storage'),
        text:t('В списке хранилищ выберите nas-01. В календаре останутся задания, обращающиеся к этому устройству.',
               'Choose nas-01 in the storage list to see the tasks that write to this device.'),
        target:()=>find(calendar,'#mon-storage'),
        done:()=>find(calendar,'#mon-storage')?.value===nas,
        recover:back(calendar)
      },
      {
        title:t('Подбор времени','Schedule planner'),
        text:t('Откройте вкладку «Подбор времени». Здесь можно изменить запуск сразу для нескольких машин.',
               'Open “Schedule planner” to adjust start times across machines.'),
        target:()=>find(calendar,'.analytics-tabs a[href="#monitor/optimization/planner"]'),
        done:()=>!!find(planning,'.analytics-planner'),
        recover:back(calendar)
      },
      {
        title:t('Черновик расписания','Draft schedule'),
        text:()=>plannerTab()
          ? t('Вернитесь на вкладку «Подбор времени», чтобы подготовить расписание.',
              'Go back to “Schedule planner” to prepare the new schedule.')
          : correction()?.[1] ||
          t('Нажмите «Расставить выбранные». Проверьте, как изменилось время задания «Рабочие документы» на OFFICE-PC.',
            'Choose “Arrange selected”. Look at the new start time for “Office documents” on OFFICE-PC.'),
        hint:t('Оставьте выбранными все три машины. Пока вы не подтвердите изменения, расписание останется прежним.',
               'Keep all three machines selected. The new times take effect only after you confirm.'),
        target:()=>plannerTab() || correction()?.[0] || arrange(),
        done:ready,
        recover:openPlanner
      },
      {
        title:t('Сверка времени','Review times'),
        text:()=>ready()
          ? t('Для «Рабочих документов» теперь '+initial+' → '+draftTime()+'. Нажмите «Применить изменения», чтобы увидеть весь список.',
              '“Office documents” changes from '+initial+' to '+draftTime()+'. Choose “Apply changes” to review the list.')
          : rebuild(),
        target:controls,
        done:()=>!!confirm() && !!draftTime() && !!find(planning,'dialog[open] .analytics-confirm-list')?.textContent.includes(initial+' → '+draftTime()),
        recover:openPlanner
      },
      {
        title:t('Подтверждение','Confirmation'),
        text:()=>confirm()
          ? t('Проверьте время запуска заданий на каждой машине и нажмите «Подтвердить расписание».',
              'Check the start times and choose “Confirm schedule”.')
          : ready() ? t('Чтобы снова открыть подтверждение, нажмите «Применить изменения».',
                        'Choose “Apply changes” to reopen the confirmation.') : rebuild(),
        target:()=>confirm() || controls(),
        done() {
          if (!at(planning)) return false;
          if (confirm()) {
            proposed = draftTime();
            return false;
          }
          const state = store.monitorRead();
          const entry = state.history[0];
          if (!entry?.changes.some(item=>item.taskId===office && item.from===initial && item.to===proposed) ||
              !entry.changes.every(item=>state.tasks.find(q=>q.id===item.taskId)?.time===item.to)) return false;
          batch = entry;
          return true;
        },
        recover:openPlanner
      },
      {
        title:t('История изменений','Schedule history'),
        rewind:afterUndo,
        text:t('В разделе «Оптимизация» откройте вкладку «Настройки». Там хранится история изменений расписания.',
               'Open the “Settings” tab in Optimization to see the schedule history.'),
        target:()=>find(planning,'.analytics-tabs a[href="#monitor/optimization/settings"]'),
        done:()=>!!find(history,'details[data-schedule-entry="'+batch.id+'"]'),
        recover:back(planning)
      },
      {
        title:t('Новое расписание','New schedule'),
        rewind:afterUndo,
        text:()=>cancelRestore()
          ? t('Нажмите «Отмена», чтобы сохранить новое расписание и сверить его с прежним.',
              'Choose “Cancel” to keep the new schedule and compare it with the original.')
          : t('Раскройте «Массовое изменение». В строке «'+taskLabel+'» проверьте, как изменилось время запуска ('+change()+').',
              'Expand “Bulk change”. Check the start time change for “'+taskLabel+'” ('+change()+').'),
        target:()=>cancelRestore() || find(history,'details[data-schedule-entry="'+batch.id+'"] > summary'),
        done() {
          const details = find(history,'details[open][data-schedule-entry="'+batch.id+'"]');
          return !!details?.textContent.includes(change()) && store.monitorRead().tasks.find(q=>q.id===office)?.time===proposed;
        },
        recover:back(history)
      }
    ];
  }

  function volume(ctx) {
    const {t,store} = ctx;
    const {at,find,back} = monitor(ctx);
    const list = 'runs/24h';
    const machine = ()=>find(list,'#mon-run-machine');
    const apply = ()=>find(list,'#mon-runs-filter [type="submit"]');
    const selected = ()=>machine()?.value==='design';
    const selectText = t('Выберите STUDIO-MAC в поле «Машина».','Select STUDIO-MAC in the “Machine” field.');
    function correction() {
      if (!selected()) return {target:machine(),text:selectText};
      const outcome = find(list,'#mon-outcome');
      if (outcome.value) return {target:outcome,text:t('В поле «Результат» выберите «все», чтобы увидеть все запуски.',
                                                     'Select “all” in the “Result” field to include every run.')};
      const date = [...ctx.root.querySelectorAll('#mon-runs-filter input[type="date"]')].find(input=>input.value || input.validity.badInput);
      if (date) return {target:date,text:t('Очистите выделенную дату. Этот список уже ограничен последними сутками.',
                                           'Clear the highlighted date. This list already covers the last 24 hours.')};
      return null;
    }
    const show = t('Нажмите «Показать». Monitor пересчитает объём за сутки для STUDIO-MAC.',
                   'Choose “Show” to recalculate the daily total for STUDIO-MAC.');
    const filtered = () => {
      if (correction()) return false;
      const machines = ctx.root.querySelectorAll('tbody a[href^="#monitor/machines/"]');
      return machines.length>0 && [...machines].every(a=>a.hash==='#monitor/machines/design');
    };
    const link = report=>'tbody a[href="#monitor/runs/'+report.id+'"]';
    const size = report=>report.size+t(' МБ',' MB');
    let current,previous;
    // Applying a filter again can shift the 24-hour boundary. Follow what is still in the table.
    function largestVisible() {
      if (!filtered()) return null;
      if (!current || !find(list,link(current))) {
        const visible = new Set([...ctx.root.querySelectorAll('tbody a[href^="#monitor/runs/"]')].map(a=>a.hash.slice('#monitor/runs/'.length)));
        const runs = store.monitorRead().runs.filter(r=>r.machineId==='design' && r.status==='success');
        current = runs.filter(r=>visible.has(r.id)).sort((a,b)=>b.size-a.size)[0];
        previous = runs.find(r=>r.taskId===current?.taskId && r.startedAt<current.startedAt);
      }
      return previous && find(list,link(current));
    }
    return [
      {
        title:t('Объём за сутки','Daily volume'),
        text:t('Нажмите «Записано за сутки», чтобы увидеть запуски, из которых сложилась эта сумма.',
               'Choose “Written in a day” to see which runs contributed to this total.'),
        target:()=>find('overview','a.tile[href="#monitor/runs/24h"]'),
        done:()=>!!machine(),recover:back('overview')
      },
      {
        title:t('Отдельная машина','One machine'),
        text:selectText,
        target:machine,done:selected,recover:back(list)
      },
      {
        title:t('Отчёты STUDIO-MAC','STUDIO-MAC reports'),
        text:()=>correction()?.text || show,
        target:()=>correction()?.target || apply(),
        done:()=>!!largestVisible(),
        recover:back(list)
      },
      {
        title:t('Самая большая копия','Largest backup'),
        text:()=>!filtered() ? correction()?.text || show
          : t('Найдите крупнейшую запись, '+size(current)+'. Нажмите время её начала, чтобы открыть отчёт.',
              'Find the largest entry, '+size(current)+'. Select its start time to open the report.'),
        target:()=>largestVisible() || correction()?.target || apply(),
        done:()=>at('runs/'+current.id) && !!find('runs/'+current.id,'[data-monitor-run="'+current.id+'"]'),
        recover:back(list)
      },
      {
        title:t('История объёмов','Backup sizes over time'),
        text:()=>t('Записано '+size(current)+'. Нажмите «'+store.label(current.taskName)+'» над заголовком отчёта, чтобы сравнить запуски.',
                   'This run wrote '+size(current)+'. Select “'+store.label(current.taskName)+'” above the title to compare runs.'),
        target:()=>find('runs/'+current.id,'.crumbs a[href="#monitor/task/'+current.taskId+'"]'),
        done:()=>!!find('task/'+current.taskId,link(previous)),
        recover:()=>ctx.go('monitor','runs/'+current.id)
      },
      {
        title:t('Предыдущая копия','Previous backup'),
        text:()=>t('В таблице «Последние запуски» нажмите время в столбце «Начало» во второй строке. Сравните объём с '+size(current)+'.',
                   'Under “Recent runs”, select the time in the “Started” column of the second row. Compare the size with '+size(current)+'.'),
        target:()=>find('task/'+current.taskId,'.row-links '+link(previous)),
        done:()=>at('runs/'+previous.id) && !!find('runs/'+previous.id,'[data-monitor-run="'+previous.id+'"]') &&
          ctx.root.querySelector('.columns')?.textContent.includes(size(previous)),
        recover:()=>ctx.go('monitor','task/'+current.taskId)
      }
    ];
  }

  window.CustosMonitorTraining = {missed,planner,space,volume};
})();
