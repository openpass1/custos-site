/* Guided tasks on the same OFFICE-PC in Monitor and the Windows client.
   Only application controls change the lesson's private store. */
(() => {
  'use strict';
  const machine = 'machines/workstation';
  const office = state => state.machines.find(m => m.id === 'workstation');
  function screens(ctx) {
    const at = (view, app='monitor') => ctx.app === app && ctx.view === view;
    const find = (view, selector, app) => at(view, app) ? ctx.root.querySelector(selector) : null;
    const back = (view, app='monitor') => () => {
      // If the user opened an unrelated modal, leave it by its normal cancel path.
      const modal = document.querySelector('dialog:modal');
      if (modal?.dispatchEvent(new Event('cancel', {cancelable:true}))) modal.close();
      ctx.go(app, view);
    };
    return {at, find, back};
  }

  function connect(ctx) {
    const {store,t,workspace,root} = ctx;
    const {at,find,back} = screens(ctx);
    const card = 'task/office-docs';
    const settings = 'settings/connection';
    const line = () => find(settings,'#cl-connection-line','client')?.value.trim();
    const valid = () => line() === store.connectionLine();
    const connected = () => {
      const pc = office(store.monitorRead());
      return pc?.connected && pc.online;
    };
    const machines = {
      target:() => find('overview','a.tile[href="#monitor/machines"]'),
      done:() => !!find('machines','a[href="#monitor/connect"]'),
      recover:back('overview')
    };
    const task = () => find(machine,'.grid a[href="#monitor/task/office-docs"]');
    const run = () => find(card,'[data-action="run-now"][data-id="office-docs"]:enabled');
    let sent = false, previous, runId;
    // The machine list keeps filters when the user leaves and returns.
    function locate() {
      const link = find('machines','a[href="#monitor/machines/workstation"]');
      const search = find('machines','#mon-machine-search');
      const group = find('machines','#mon-machine-group');
      if (!link && search?.value) return [search,t('Очистите поиск по машинам.','Clear the machine search field.')];
      if (!link && group?.value) return [group,t('Выберите все группы.','Show all groups.')];
      if (!link) return [find('machines','[data-action="filter-machine"][data-id=""]'),
        t('Выберите «Все», чтобы увидеть OFFICE-PC.','Choose “All” to see OFFICE-PC.')];
      return [link,t('Откройте OFFICE-PC. В его карточке собраны задания и недавние запуски.',
                     'Open OFFICE-PC to see its tasks and recent runs.')];
    }
    const client = selector => ctx.app==='client' && /^(tasks|history)(\/|$)/.test(ctx.view)
      ? root.querySelector(selector) : null;
    const historyRow = () => client('[data-act="run-detail"][data-id="'+runId+'"]');
    const viewed = () => client('dialog[open] [data-act="copy-run"][data-id="'+runId+'"]');
    const close = () => client('dialog[open] .cl-dialog-foot [data-act="close"]');
    function inspect() {
      if (close()) return [close(),t('Закройте это окно, чтобы найти запуск из Monitor.',
                                   'Close this window to find the run started from Monitor.')];
      const pick = client('[data-act="task"][data-id="office-docs"]');
      if (pick?.getAttribute('aria-pressed')==='false') return [pick,
        t('Выберите задание «Рабочие документы».','Select the “Office documents” task.')];
      const time = historyRow();
      if (!time) return [client('[data-act="bottom"][data-id="runs"]'),
        t('Откройте «Историю запусков» под списком заданий. Здесь видно, кто запустил копирование.',
          'Open “Run history” below the task list to see who started the backup.')];
      return [time,t('Нажмите на дату и время '+time.textContent+'. В столбце «Как запущено» указано «Из Monitor».',
                     'Select '+time.textContent+' to open the log. The “Started by” column shows “From Monitor”.')];
    }
    return [
      {
        ...machines,
        title:t('Машины в Monitor','Machines in Monitor'),
        text:t('Откройте плитку «Машины». OFFICE-PC пока работает самостоятельно.',
               'Open the “Machines” tile. OFFICE-PC is still running on its own.')
      },
      {
        title:t('Новый компьютер','Add a computer'),
        text:t('Нажмите «Добавить машину». Monitor покажет строку для подключения клиента.',
               'Choose “Add a machine” to get the connection string for the client.'),
        target:() => find('machines','a[href="#monitor/connect"]'),
        done:() => find('connect','#mg-connection')?.value === store.connectionLine(),
        recover:back('machines')
      },
      {
        title:t('Строка подключения','Connection string'),
        text:t('Нажмите «Передать строку в клиент». Стенд вставит учебную строку в настройки OFFICE-PC.',
               'Choose “Send connection string to the client”. The demo will fill in the sample string on OFFICE-PC.'),
        hint:t('На своём компьютере вы копируете строку из Monitor и вставляете её в клиент.',
               'On a real computer, copy the string from Monitor and paste it into the client.'),
        target:() => find('connect','[data-mg="open-client-connection"]'),
        onEvent(event) {
          if (event.type==='click' && event.target.closest('[data-mg="open-client-connection"]'))
            sent = find('connect','#mg-connection')?.value === store.connectionLine();
        },
        done:() => sent && valid(),
        recover:back('connect')
      },
      {
        title:t('Связь с Monitor','Connect to Monitor'),
        text:() => valid()
          ? t('Нажмите «Подключить». Клиент передаст в Monitor список заданий и историю запусков.',
              'Choose “Connect”. The client will send its task list and run history to Monitor.')
          : t('Нажмите «Подставить учебную строку», чтобы вернуть адрес этого стенда.',
              'Choose “Use the sample string” to restore the demo address.'),
        target:() => find(settings,valid()?'[data-act="connect-server"]':'[data-act="fill-connection"]','client'),
        done:() => connected() && !!find(settings,'.cw-monitor-state','client'),
        recover:back(settings,'client')
      },
      {
        title:t('OFFICE-PC на связи','OFFICE-PC is online'),
        text:t('Переключитесь в Monitor, чтобы посмотреть, что сообщил клиент.',
               'Switch to Monitor to see what the client reported.'),
        target:() => workspace.querySelector('[data-lab-app="monitor"]'),
        done:() => at('overview') && connected(),
        recover:back(settings,'client')
      },
      {
        ...machines,
        title:t('Список обновился','The list has changed'),
        text:t('Снова откройте «Машины». Теперь в списке есть OFFICE-PC.',
               'Open “Machines” again. OFFICE-PC is now on the list.')
      },
      {
        title:t('Карточка машины','Machine details'),
        text:() => locate()[1],
        target:() => locate()[0],
        done:() => !!task() && store.monitorRead().tasks.some(q=>q.id==='office-docs' && q.machineId==='workstation'),
        recover:back('machines')
      },
      {
        title:t('Задания OFFICE-PC','Tasks on OFFICE-PC'),
        text:t('В списке заданий откройте «Рабочие документы». В карточке видны папки и расписание.',
               'Open “Office documents” in the task list to see the folders and schedule.'),
        target:task,
        done:() => !!run(),
        recover:back(machine)
      },
      {
        title:t('Удалённый запуск','Start a remote backup'),
        text:t('Нажмите «Запустить». Копию создаст клиент на OFFICE-PC, а Monitor покажет отчёт.',
               'Choose “Run”. The client on OFFICE-PC will create a backup and report back to Monitor.'),
        target:run,
        onEvent(event) {
          if (event.type==='click' && run()?.contains(event.target))
            previous = new Set(store.read().runs.map(r=>r.id));
        },
        done() {
          if (!previous || ctx.app!=='monitor' || !ctx.view.startsWith('runs/')) return false;
          const state = store.monitorRead();
          const result = state.runs.find(r=>at('runs/'+r.id) && !previous.has(r.id));
          if (result?.taskId!=='office-docs' || result.machineId!=='workstation' || result.trigger!=='remote' ||
              result.status!=='success' || !state.copies.some(c=>c.runId===result.id)) return false;
          runId = result.id;
          return true;
        },
        recover:back(card)
      },
      {
        title:t('Копия готова','Backup complete'),
        text:t('Переключитесь в «Клиент», чтобы найти этот же запуск на OFFICE-PC.',
               'Switch to “Client” to find this same run on OFFICE-PC.'),
        target:() => workspace.querySelector('[data-lab-app="client"]'),
        done:() => !!client('[data-act="task"][data-id="office-docs"]'),
        recover:() => ctx.go('monitor','runs/'+runId)
      },
      {
        title:t('История в клиенте','Client history'),
        text:() => inspect()[1],
        target:() => inspect()[0],
        done:() => !!historyRow()?.closest('tr')?.querySelector('.cw-success'),
        recover:back('tasks/office-docs','client')
      },
      {
        title:t('Журнал запуска','Run log'),
        text:() => inspect()[1],
        target:() => inspect()[0],
        done() {
          const log = viewed()?.closest('dialog')?.querySelector('.cw-runlines');
          const result = store.read().runs.find(r=>r.id===runId);
          return !!log && result?.verified && log.textContent.includes(store.label('Backup verified')) &&
            log.textContent.includes(store.label('Backup complete'));
        },
        recover:() => back('history/'+runId,'client')()
      },
      {
        title:t('Проверка копии','Backup verified'),
        text:t('В журнале есть строка «Проверка копии выполнена». Закройте журнал, чтобы вернуться к истории.',
               'The log shows “Backup verified”. Close the log to return to run history.'),
        target:close,
        done:() => !viewed() && !!historyRow(),
        recover:() => back('history/'+runId,'client')()
      }
    ];
  }

  function updates(ctx) {
    const {store,t,catalog} = ctx;
    const {find,back} = screens(ctx);
    const pkg = catalog.find(p=>p.id==='windows-x64');
    const page = selector => find('updates',selector);
    const assign = selector => page('form[data-form="assign-packages"] '+selector);
    const checkbox = () => assign('input[name="machines"][value="workstation"]');
    const extra = () => assign('input[name="machines"]:checked:not([value="workstation"])');
    const selected = () => checkbox()?.checked && !extra() && assign('[name="target"][value="selected"]')?.checked;
    const saved = (state=store.read()) => state.savedPackages?.some(p=>p.id===pkg.id && p.version===pkg.version);
    const assignment = (state=store.read()) => state.packageAssignments?.find(a=>a.machineId==='workstation' &&
      a.packageId===pkg.id && a.version===pkg.version);
    const installed = (state=store.read()) => assignment(state)?.status==='installed' && office(state)?.agentVersion===pkg.version;
    let targeted = false;
    const queued = (state=store.read()) => installed(state) || (targeted && assignment(state)?.status==='assigned');
    const storedFile = () => page('.catalog-files [data-mg="delete-package"][data-id="windows-x64"]')?.closest('.catalog-files');
    const download = () => [page('[data-form="save-package"][data-id="windows-x64"] [type="submit"]'),
      t('В строке Windows нажмите «Скачать на сервер». В учебном каталоге сохранится пакет '+pkg.version+'.',
        'Choose “Download to server” in the Windows row. The practice catalog will store package '+pkg.version+'.')];
    const stored = () => !saved() ? download() : [storedFile()?.closest('details').querySelector('summary'),
      t('Раскройте «Сохранённые файлы» под таблицей. Найдите Windows и версию '+pkg.version+'.',
        'Expand “Stored files” below the table. Look for Windows and version '+pkg.version+'.')];
    // Re-evaluate the form after every edit or server response. A cancelled
    // assignment, a changed scope or a different selection can all be corrected.
    function distribute() {
      const state = store.read();
      if (!saved(state)) return download();
      const pending = assignment(state);
      if (pending?.status==='assigned' && !targeted) return [assign('[data-mg="withdraw"][data-id="'+pending.id+'"]'),
        t('Нажмите «Отмена» в строке OFFICE-PC, чтобы выбрать машину вручную.',
          'Choose “Cancel” on the OFFICE-PC row so you can select the machine yourself.')];
      if (pending?.status==='assigned') return [assign('[data-mg="receive"][data-id="'+pending.id+'"]'),
        t('В строке OFFICE-PC нажмите «Имитировать проверку клиента». Так клиент получает команду от Monitor.',
          'Choose “Simulate client check-in” on the OFFICE-PC row. This is how the client receives the command.')];
      if (extra()) return [extra(),t('Снимите отметку с другой машины. Для этого урока нужен только OFFICE-PC.',
                                    'Uncheck the other machine. This lesson uses only OFFICE-PC.')];
      if (!checkbox()?.checked) return [checkbox(),
        t('Пакет '+pkg.version+' сохранён на сервере. Отметьте OFFICE-PC в таблице машин.',
          'Package '+pkg.version+' is on the server. Check OFFICE-PC in the machine list.')];
      if (!selected()) return [assign('[name="target"][value="selected"]'),
        t('Выберите «отмеченные машины», чтобы обновить только OFFICE-PC.',
          'Select “checked machines” to update only OFFICE-PC.')];
      return [assign('button[name="kind"][value="custos"]'),
        t('Нажмите «Обновить CUSTOS». Команда будет ждать, пока OFFICE-PC свяжется с Monitor.',
          'Choose “Update CUSTOS”. The command will wait until OFFICE-PC checks in.')];
    }
    const distributeStep = {
      text:() => distribute()[1], target:() => distribute()[0], recover:back('updates'),
      onEvent(event) {
        // The form is replaced by Monitor immediately after submission.
        if (event.type==='submit' && event.submitter?.value==='custos') targeted = !!selected();
      }
    };
    return [
      {
        title:t('Версии на машинах','Versions on machines'),
        text:t('В блоке «Версии на машинах» откройте «Обновления». Здесь можно выбрать пакет для клиента.',
               'Open “Updates” under “Versions on machines” to choose a client package.'),
        target:() => find('overview','.dash-side a[href="#monitor/updates"]'),
        done:() => !!page('.package-catalog'),
        recover:back('overview')
      },
      {
        title:t('Пакет для Windows','Windows package'),
        text:() => download()[1],
        hint:t('На настоящем сервере установщики можно сохранить вместе с обновлением.',
               'A real server can also store installers alongside the update.'),
        target:() => download()[0],
        done:() => saved() && !!storedFile(),
        recover:back('updates')
      },
      {
        title:t('Пакет на сервере','Package on the server'),
        text:() => stored()[1],
        target:() => stored()[0],
        done:() => saved() && storedFile()?.closest('details')?.open &&
          storedFile().querySelector('strong')?.textContent===pkg.version,
        recover:back('updates')
      },
      {
        ...distributeStep,
        title:t('Выбор машины','Choose a machine'),
        done() {
          const state = store.read();
          return saved(state) && (selected() || queued(state));
        }
      },
      {
        ...distributeStep,
        title:t('Команда на обновление','Send the update'),
        done:() => queued()
      },
      {
        ...distributeStep,
        title:t('Проверка клиента','Client check-in'),
        done:() => installed() && !!checkbox()?.closest('tr')?.textContent.includes(pkg.version)
      },
      {
        title:t('Новая версия','New version'),
        text:t('Нажмите OFFICE-PC в таблице машин. В карточке теперь должна быть версия '+pkg.version+'.',
               'Open OFFICE-PC in the machine list. Its page should now show version '+pkg.version+'.'),
        target:() => assign('a[href="#monitor/machines/workstation"]'),
        done:() => installed() && !!find(machine,'.page-meta')?.textContent.includes('CUSTOS '+pkg.version),
        recover:back('updates')
      },
      {
        title:t('Сведения о машине','Machine details'),
        text:t('Раскройте «Сведения о машине» и сверьте версию CUSTOS с пакетом '+pkg.version+'.',
               'Expand “Machine details” and compare the CUSTOS version with package '+pkg.version+'.'),
        target:() => find(machine,'details.facts > summary'),
        done:() => installed() && !!find(machine,'details.facts[open] .props')?.textContent.includes(pkg.version),
        recover:back(machine)
      }
    ];
  }
  window.CustosConnectTraining = {connect,updates};
})();
