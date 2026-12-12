/* A Windows client workspace over the same sample data as Monitor. */
(() => {
  "use strict";

  function escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  const localMachine = "workstation";
  const progressSteps = ["scan", "copy", "verify"];
  let activeRun = null;
  let refreshMounted = null;
  let guide = null;
  let lastTask = "";
  let lastRun = "";
  let lastCopy = "";
  let generation = null;

  function reset() {
    if(activeRun) clearTimeout(activeRun.timer);
    activeRun=null; guide=null; generation=null;
    lastTask="";lastRun="";lastCopy="";
  }
  function reconcileSession(data) {
    if(generation !== null && generation !== data.generation) reset();
    generation=data.generation;
  }

  // Same x64 LZMA2 estimate as SevenZipCompression.Estimate in the client, for the four-core demo PC.
  function compressionMemory(level,dictionaryMiB,threadCount) {
    level=Number(level);
    if(!level) return 0;
    const mib=1048576;
    const dictionary=dictionaryMiB ? Number(dictionaryMiB)*mib : 2**(level<=4 ? level*2+16 : Math.min(level,8)+20);
    const binaryTree=level>=5, threads=Number(threadCount)||4;
    const lzmaThreads=binaryTree && threads>=2 ? 2 : 1;
    const workers=Math.floor(threads/lzmaThreads);
    let hash=dictionary/2-1;
    if(hash>=2**24) hash=Math.floor(hash/2);
    hash |= binaryTree ? 65535 : 262143;
    const worker=(hash+1)*4+dictionary*(binaryTree?8:4)+(lzmaThreads===2?8:2)*mib;
    if(workers===1) {
      const window=dictionary+65536+(lzmaThreads===2?mib:0);
      return worker+window*1.5;
    }
    const block=Math.max(dictionary,Math.min(256*mib,Math.max(mib,dictionary*4)));
    const packed=workers+Math.floor(workers/8)+1+Number(block<64*mib)+Number(block<16*mib)+Number(block<4*mib);
    return workers*(worker+block)+packed*block;
  }

  function mount(ctx, requested = "tasks") {
    const {root, store, t, lang} = ctx;
    const icon = name => ctx.icon(name);
    const label = value => String(store.label(value ?? "") ?? "");
    const [page, deepId] = (requested || "tasks").split("/");
    const view = ["tasks","history","restore","settings"].includes(page) ? page : "tasks";
    const date = value => value && !Number.isNaN(Date.parse(value))
      ? new Intl.DateTimeFormat(lang, {year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit',hourCycle:'h23'}).format(new Date(value)).replace(',','') : "—";
    const number = value => new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(value || 0);
    const bytes = value => value >= 1073741824 ? number(value/1073741824)+" "+t("ГБ","GB")
      : value >= 1048576 ? number(value/1048576)+" "+t("МБ","MB")
      : value >= 1024 ? number(value/1024)+" "+t("КБ","KB") : number(Math.round(value || 0))+" "+t("Б","B");
    const mb = value => bytes(value*1048576);
    const min = value => number(value)+" "+t("мин","min");
    const localTasks = data => data.tasks.filter(task=>task.machineId === localMachine);
    const localRuns = data => data.runs.filter(run=>run.machineId === localMachine).sort((a,b)=>b.startedAt.localeCompare(a.startedAt));
    const statusText = code => ({
      success:t("Успешно","Successful"), failed:t("Ошибка","Failed"), cancelled:t("Прервано","Cancelled"),
      empty:t("Ещё не запускалось","Never run"), running:t("Выполняется","Running")
    })[code] || label(code);
    const typeText = type => ({mirror:t("Зеркало","Mirror"),full:t("Полная","Full"),incremental:t("Инкрементная","Incremental"),
      differential:t("Дифференциальная","Differential")})[type] || label(type);
    const formatText = format => format === "copy" ? t("Без сжатия","No compression") : String(format || "").toUpperCase();
    const stageLabel = stage => ({
      scan:t("Подсчёт файлов","Scanning files"),copy:t("Запись в назначение","Writing to destination"),
      verify:t("Проверка копии","Verifying the backup")
    })[stage];
    const titles = {
      tasks:t("Задания","Tasks"),history:t("История и журнал","History & logs"),
      restore:t("Восстановление","Restore"),settings:t("Настройки","Settings")
    };
    const go = (next, id="") => ctx.go("client",next+(id ? "/"+encodeURIComponent(id) : ""));
    const announce = msg => ctx.announce(msg);
    const s = escape;
    const btn = (act, text, opt={}) =>
      '<button type="button" class="cl-btn '+(opt.primary?"cl-primary ":"")+(opt.danger?"cl-danger ":"")+(opt.target?"cl-tgt":"")+'" data-act="'+act+'"'+
      (opt.id?' data-id="'+s(opt.id)+'"':'')+(opt.disabled?' disabled':'')+'>'+(opt.icon?icon(opt.icon):"")+s(text)+'</button>';
    const linkBtn = (act, text, id="") => '<button type="button" class="cl-linkbtn" data-act="'+act+'" data-id="'+s(id)+'">'+s(text)+'</button>';
    const empty = message => '<div class="cl-emptybox">'+s(message)+'</div>';
    const kv = pairs => '<dl class="cl-kv">'+pairs.map(([key,value])=>'<div><dt>'+s(key)+'</dt><dd>'+s(value)+'</dd></div>').join("")+'</dl>';
    let dialog = null;
    let disposed = false;
    let disposeEditor = null, settingsDraft=null;
    let connectionOpen=view==='settings' && deepId==='connection';
    let connectionDraft=connectionOpen ? store.connectionLine() : '';
    let opener = null;
    let selectedTask = view === "tasks" && deepId ? deepId : lastTask;
    let selectedRun = view === "history" && deepId ? deepId : lastRun;
    let selectedCopy = view === 'restore' ? deepId || '' : lastCopy;
    let restoreTask = "";
    let restoreSource='task',restoreSourcePath='',restoreMode='original',restoreTarget='C:\\Restore',restoreExisting='skip',restoreSearched=true;
    let bottom = view === "history" ? "runs" : "journal";
    let showCard = !!(view==='tasks' && deepId && localTasks(store.read()).some(q=>q.id===deepId)) || store.read().settings.clientCard!==false;
    let cardWidth = null, upperHeight = null, allColumns = false;
    let menu = "", severity = "all", selectedOnly = false;
    let activeSort = "name", descending = false;
    let journalSelection = new Set(), lastJournalIndex = -1;
    const glyph = window.CustosClientGlyph;
    let notice = "";
    const nav = Object.entries(titles).map(([id,labelText],i)=>({id,label:labelText,icon:["list-checks","history","folder-output","laptop"][i]}));
    ctx.setNav(nav,view,id=>go(id));
    ctx.title(titles[view]);

    const lessonNames = t(
      ['Создать задание','Настроить расписание','Запустить копирование','Посмотреть журнал','Восстановить копию','Подключиться к Monitor'],
      ['Create a task','Set its schedule','Run a backup','Inspect the run log','Restore a backup','Connect to Monitor']
    );
    const lessonHelp = t([
      'В начале обучения OFFICE-PC работает автономно. На последнем шаге вы подключите его к Monitor. Нажмите «Создать», введите имя, добавьте папку в «Источниках» и хранилище в «Назначениях». Сохраните задание.',
      'Откройте созданное задание в разделе «Расписание». Выберите ежедневный запуск, задайте удобное время и нажмите «Сохранить». Время появится в карточке задания.',
      'Выберите своё задание и нажмите «Запустить». Во вкладке «Прогресс» можно следить за записью и проверкой. Дождитесь завершения.',
      'Во вкладке «История запусков» откройте журнал завершённого запуска двойным щелчком или клавишей Enter. Посмотрите результат и закройте окно журнала.',
      'На панели инструментов нажмите «Восстановить». Выберите копию своего задания и «В другую папку», укажите учебную папку, затем нажмите «Восстановить» и подтвердите.',
      'В разделе «Подключение» Monitor нажмите «Передать строку в клиент». В настройках клиента нажмите «Подключить», затем откройте OFFICE-PC в Monitor, чтобы увидеть свои задания и запуски.'
    ],[
      'OFFICE-PC starts this walkthrough in standalone mode. You’ll connect it to Monitor in the last step. Choose Create, name the task, add a folder under Sources and storage under Destinations, then save.',
      'Open Schedule in the task you just created. Choose a daily schedule, enter a start time and save. Check the time on the task card.',
      'Select your task and choose Run. The Progress tab shows the backup and verification stages. Wait until the run finishes.',
      'In Run history, double-click the completed run or press Enter to inspect its log. Check the result and close the log window.',
      'Choose Restore on the toolbar. Select your task’s backup and Another folder, enter a demo folder, then choose Restore and confirm.',
      'In Monitor, open Connect and choose Send connection string to the client. Select Connect in the client settings, then open OFFICE-PC in Monitor to see your tasks and runs.'
    ]);
    function completeLesson(step) {
      if(!guide || guide.done[step]) return;
      guide.done[step]=true;
      if(guide.step===step && step<lessonNames.length-1) guide.step++;
    }
    function guideTarget(step) {
      if(step===3) return ['history',guide.runId||''];
      if(step===4) return ['restore',guide.copyId||''];
      if(step===5) return ['settings','connection'];
      return ['tasks',guide.taskId||''];
    }
    function setLesson(step) {
      if(!guide || step<0 || step>=lessonNames.length) return;
      guide.step=step;notice='';menu='';
      const [next,id]=guideTarget(step);
      if(view!==next || (id && deepId!==id)) {go(next,id);return;}
      render();
      root.querySelector('.cl-lesson-title')?.focus({preventScroll:true});
    }
    function guided() {
      if(!guide) return '';
      const {step,done,taskId,runId,copyId}=guide;
      const allDone=done.every(Boolean);
      const [target,id]=guideTarget(step);
      const atTarget=view===target && (!id || deepId===id || (target==='tasks' && selectedTask===taskId) || (target==='history' && selectedRun===runId) || (target==='restore' && selectedCopy===copyId));
      let action='';
      if(step>0 && step<5 && !taskId) action=linkBtn('guide-jump',t('Сначала создать задание','Create a task first'),'0');
      else if(step===1) action=btn('guide-schedule',t('Открыть расписание задания','Open task schedule'));
      else if((step===3 || step===4) && !runId) action=linkBtn('guide-jump',t('Перейти к запуску','Go to the backup step'),'2');
      else if(step===5) {
        action=done[5]?linkBtn('monitor-machine',t('Посмотреть OFFICE-PC в Monitor','View OFFICE-PC in Monitor')) :
          linkBtn('monitor-connect',t('Открыть «Подключение» в Monitor','Open Connect in Monitor'))+
          (view==='settings' && connectionOpen?'':linkBtn('guide-settings',t('Ввести строку в клиенте','Enter the string in the client')));
      } else if(!atTarget && !(step===4 && view==='tasks')) action=linkBtn('guide-jump',t('Перейти к шагу','Go to step'),String(step));
      const mark=done[step]?'<span class="cl-lesson-done">'+glyph('check')+s(t('Выполнено','Completed'))+'</span>':'';
      const final=allDone?'<p role="status">'+s(t('Обучение пройдено. Задание, расписание и результат восстановления сохранены на стенде.','Walkthrough complete. Your task, schedule and restored files are saved in the demo.'))+'</p>':'';
      return '<section class="cl-tourbox"><div class="cl-turn"><strong class="cl-lesson-title" tabindex="-1">'+s(t('Обучение','Walkthrough'))+' · '+(step+1)+'/6 · '+s(lessonNames[step])+'</strong>'+mark+
        linkBtn('exit-guide',allDone?t('Завершить обучение','Finish walkthrough'):t('Выйти из обучения','Exit walkthrough'))+'</div><p>'+s(lessonHelp[step])+'</p>'+final+
        '<div class="cl-lesson-actions">'+action+'<div class="cl-lesson-nav">'+btn('guide-prev',t('Назад','Back'),{disabled:step===0})+btn('guide-next',t('Далее','Next'),{disabled:step===5})+'</div></div></section>';
    }
    function callout() {
      return notice ? '<p class="cl-note" role="status">'+s(notice)+'</p>' : "";
    }
    function localCopies(data) {
      const runs = new Set(localRuns(data).map(run=>run.id));
      const ids = new Set(localTasks(data).map(task=>task.id));
      return data.copies.filter(copy=>runs.has(copy.runId) || ids.has(copy.taskId))
        .sort((a,b)=>b.date.localeCompare(a.date));
    }
    function taskName(data,id,runId) {
      return label(data.tasks.find(task=>task.id===id)?.name || data.runs.find(run=>run.id===runId || run.taskId===id)?.taskName || t("Архивное задание","Archived task"));
    }
    const selected = (list,id) => list.find(item=>item.id===id)||list[0];
    const stateIcons = {success:'check_circle+fill',failed:'cancel+fill',cancelled:'warning+fill',off:'do_not_disturb_on+fill',empty:'radio_button_unchecked',running:'sync'};
    function stateLabel(code) { return code==='off' ? t('Отключено','Off') : statusText(code); }
    function status(code) {return '<span class="cw-tag cw-'+s(code)+'">'+(code==='empty'?'':glyph(stateIcons[code]))+s(stateLabel(code))+'</span>';}
    function tool(action,image,text,{id='',disabled=false,pressed,extra=''}={}) {
      return '<button type="button" class="cw-tool '+extra+'" data-act="'+action+'" data-id="'+s(id)+'" title="'+s(text)+'"'+(disabled?' disabled':'')+(pressed==null?'':' aria-pressed="'+pressed+'"')+'><span>'+glyph(image)+'</span>'+s(text)+'</button>';
    }
    function toolbar(data) {
      const task=selected(localTasks(data),selectedTask), id=task?.id || '', disabled=!task, busy=activeRun?.id===id;
      const labels={clone:t('Клонировать','Clone'),edit:t('Изменить','Edit'),remove:t('Удалить','Delete'),toggle:task?.enabled?t('Отключить','Switch off'):t('Включить','Switch on')};
      const items=Object.entries({edit:'edit',clone:'content_copy',remove:'delete',toggle:task?.enabled?'toggle_on':'toggle_off'}).map(([action,img])=>tool(action,img,labels[action],{id,disabled:disabled||busy})).join('');
      const menuAction=(act,g,label,off=false)=>'<button role="menuitem" type="button" data-act="'+act+'"'+(off?' disabled title="'+s(t('Локальные файлы компьютера доступны в установленном клиенте','Local computer files are available in the installed client'))+'"':'')+'>'+glyph(g)+s(label)+'</button>';
      const prefGroup=(act,heading,sub,items,current)=>'<b>'+s(heading)+'</b><small>'+s(sub)+'</small>'+items.map(([id,text,sym])=>'<button role="menuitemradio" aria-checked="'+(id===current)+'" data-act="'+act+'" data-id="'+id+'">'+glyph(id===current?'check':sym)+s(text)+'</button>').join('');
      const look=prefGroup('theme',t('Тема','Theme'),t('Для всех пользователей компьютера','For all users of this computer'),[['auto',t('Системная','System'),'brightness_auto'],['light',t('Светлая','Light'),'light_mode'],['dark',t('Тёмная','Dark'),'dark_mode']],data.settings.clientTheme||'light')+prefGroup('colour',t('Цвет','Colour'),t('Только для вас','Only for you'),[['neutral',t('Нейтральный серый','Neutral grey'),'palette'],['graphite',t('Графит','Graphite'),'palette'],['blue',t('Синий','Blue'),'palette'],['warm',t('Тёплый','Warm'),'palette'],['sepia',t('Сепия','Sepia'),'palette']],data.settings.clientColour||'neutral');
      const menuBox=menu==='settings'?'<div class="cw-menu cw-endmenu" role="menu">'+look+menuAction('settings','tune',t('Все настройки…','All settings…'))+'</div>': menu==='more'?'<div class="cw-menu" role="menu">'+items+tool('restore','settings_backup_restore',titles.restore)+tool('stop','stop+fill',t('Остановить','Stop'),{disabled:!busy})+tool('pause','pause',activeRun?.paused?t('Продолжить','Resume'):t('Пауза','Pause'),{disabled:!busy})+'</div>':menu==='import'?'<div class="cw-menu" role="menu">'+menuAction('import-sample','upload_file',t('Импорт заданий из файла…','Import tasks from a file…'),true)+menuAction('export-sample','download',t('Экспорт заданий в файл…','Export tasks to a file…'),true)+'</div>':'';
      return '<div class="cw-toolbar" role="toolbar" aria-label="CUSTOS"><div class="cw-pop"><div class="cw-fab">'+tool('new','add',t('Создать','Create'),{extra:guide?.step===0?'cl-tgt':''})+'<button type="button" data-act="import-menu" aria-label="'+s(t('Импорт и экспорт заданий','Import and export tasks'))+'" aria-expanded="'+(menu==='import')+'">'+glyph('arrow_drop_down')+'</button></div>'+(menu==='import'?menuBox:'')+'</div><div class="cw-edit-tools">'+items+'</div><i class="cw-sep"></i>'+tool('run','play_arrow+fill',t('Запустить','Run'),{id,disabled:disabled||!!activeRun,extra:guide?.step===2?'cl-tgt':''})+tool('stop','stop+fill',t('Остановить','Stop'),{disabled:!busy})+tool('pause',activeRun?.paused?'play_arrow':'pause',activeRun?.paused?t('Продолжить','Resume'):t('Пауза','Pause'),{disabled:!busy})+'<i class="cw-sep"></i>'+tool('restore','settings_backup_restore',t('Восстановить','Restore'),{extra:'cw-wide'})+'<div class="cw-pop cw-more">'+tool('more','more_vert',t('Ещё','More'))+(menu==='more'?menuBox:'')+'</div><div class="cw-flex"></div>'+tool('card',showCard?'view_sidebar+fill':'view_sidebar',t('Карточка','Card'),{pressed:showCard})+'<div class="cw-pop">'+tool('settings-menu','settings',t('Настройки','Settings'))+(menu==='settings'?menuBox:'')+'</div></div>';
    }
    function scheduleInfo(task) {
      const {text,upcoming}=window.CustosTaskEditor.describeSchedule(task,lang,new Date(),task.enabled?1:0);
      const compact=window.CustosTaskEditor.describeSchedule({...task,catchUp:false},lang,new Date(),0).text;
      return {schedule:text,compact,next:task.enabled && upcoming.length?date(upcoming[0].toISOString()):''};
    }
    function taskState(item,run) {return item.id===activeRun?.id?'running':!item.enabled?'off':run?.status||'empty';}
    function taskView(data) {
      const tasks=localTasks(data), runs=localRuns(data), task=selected(tasks,selectedTask);
      selectedTask=lastTask=task?.id || '';
      if(view==='tasks')ctx.followTask?.(selectedTask);
      const columns=[['name',t('Задание','Task')],['size',t('Объём','Size')],['type',t('Тип','Type')],['schedule',t('Расписание','Schedule')],['last',t('Последний запуск','Last run')],['result',t('Результат','Result')],['next',t('Следующий запуск','Next run')]];
      const rows=tasks.map(q=>{const r=runs.find(x=>x.taskId===q.id);return {q,r,code:taskState(q,r),name:label(q.name),size:q.size,type:typeText(q.type),...scheduleInfo(q),last:r?.startedAt||'',result:stateLabel(taskState(q,r))};});
      const collate=new Intl.Collator(lang,{numeric:true});
      rows.sort((a,b)=>(activeSort==='size'?a.size-b.size:collate.compare(a[activeSort],b[activeSort]))*(descending?-1:1));
      const heads=columns.map(([key,title])=>'<th scope="col"'+(key===activeSort?' aria-sort="'+(descending?'descending':'ascending')+'"':'')+'><button data-act="sort" data-id="'+key+'">'+s(title)+(key===activeSort?glyph(descending?'arrow_downward':'arrow_upward'):'')+'</button></th>').join('');
      const cell=text=>'<td title="'+s(text)+'">'+s(text)+'</td>';
      const lines=rows.map(({q,r,code,name,size,type,schedule,compact,next})=>'<tr data-row-id="'+s(q.id)+'" class="'+(q.id===selectedTask?'cw-selected':'')+'"><td><button class="cw-pick" data-act="task" data-id="'+s(q.id)+'" aria-pressed="'+(q.id===selectedTask)+'" title="'+s(name)+'"><i class="cw-state cw-'+s(code)+'">'+glyph(stateIcons[code])+'</i><span>'+s(name)+'</span></button></td>'+cell('≈ '+mb(size))+cell(type)+'<td title="'+s(schedule)+'"><span class="cw-schedule">'+s(schedule)+'</span><span class="cw-compact-schedule">'+s(compact)+'</span></td>'+cell(r?date(r.startedAt):'—')+'<td>'+status(code)+'</td>'+cell(next||'—')+'</tr>').join('');
      return '<div class="cw-upper'+(showCard?'':' cw-nocard')+'"><section class="cw-pane cw-list"><div class="cw-title"><h2>'+s(titles.tasks)+'</h2><span>'+tasks.length+'</span><button type="button" class="cw-columns" data-act="columns" aria-pressed="'+allColumns+'">'+s(allColumns?t('Компактно','Compact'):t('Все столбцы','All columns'))+'</button></div><div class="cw-table-scroll'+(allColumns?' cw-table-full':'')+'"><table class="cw-table"><colgroup>'+[160,116,130,170,150,180,140].map(w=>'<col style="width:'+w+'px">').join('')+'</colgroup><thead><tr>'+heads+'</tr></thead><tbody>'+lines+'</tbody></table></div></section>'+(showCard?'<div class="cw-grip vertical" data-divider="card" role="separator" tabindex="0" aria-orientation="vertical" aria-label="'+s(t('Ширина карточки','Card width'))+'" aria-valuemin="220" aria-valuenow="'+(cardWidth||350)+'"></div><aside class="cw-pane cw-card">'+(task?taskCard(data,task,runs,rows.find(r=>r.q.id===task.id)):empty(t('Выберите задание в списке','Select a task in the list')))+'</aside>':'')+'</div><div class="cw-grip horizontal" data-divider="height" role="separator" tabindex="0" aria-orientation="horizontal" aria-label="'+s(t('Высота списка заданий','Task list height'))+'" aria-valuemin="175" aria-valuemax="540" aria-valuenow="'+(upperHeight||400)+'"></div>';
    }
    function taskCard(data,q,runs,sched) {
      const run=runs.find(x=>x.taskId===q.id),success=runs.find(x=>x.taskId===q.id && x.status==='success'), code=taskState(q,run);
      const count=success?data.copies.find(c=>c.runId===success.id)?.files.length:null;
      const row=(key,v)=>'<div class="cw-cardrow">'+(key?'<small>'+s(key)+'</small>':'')+'<span>'+s(v)+'</span></div>';
      const retention=q.retention==='count'?t('Хранить последних копий','Backups to keep')+' · '+q.keepFull:q.retention==='age'?t('Хранить, дней','Days to keep')+' · '+q.maxAge:q.retention==='gfs'?'GFS · '+[q.gfsDaily,q.gfsWeekly,q.gfsMonthly].join(' / '):t('Хранить все копии','Keep all backups');
      const currentError=code==='failed'?'<div class="cw-error">'+glyph('error+fill')+s(logLines(run).at(-1))+'</div>':'';
      return '<header><i class="cw-lead cw-'+code+'">'+glyph(stateIcons[code])+'</i><div><h3>'+s(label(q.name))+'</h3><small>'+s(t('Тип: ','Type: ')+typeText(q.type)+' · '+(q.enabled?t('включено','on'):t('отключено','off')))+'</small></div></header>'+currentError+(code==='running'?runProgress(q,false):'')+
        row(t('Источники','Sources'),(q.sources?.length?q.sources:[q.source]).join('\n'))+row('',t('Объём источников','Source files')+' · ≈ '+mb(q.size))+row(t('Назначения','Destinations'),(q.destinations?.length?q.destinations:[q.destination]).join('\n'))+row(t('Сжатие','Compression'),formatText(q.format)+(q.format!=='copy'?', '+t('уровень ','level ')+(q.level??5):''))+row(t('Хранение','Retention'),retention)+row(t('Расписание','Schedule'),sched.schedule)+row(t('Последний успешный','Last success'),success?date(success.startedAt)+' · '+t('файлов ','files ')+(count??'—')+', '+mb(success.size):t('ещё не было','none yet'))+row(t('Следующий запуск','Next run'),sched.next||'—')+(q.comment?row(t('Комментарий','Comment'),q.comment):'');
    }
    function logLines(run) {
      const lines=(run.log?.length?run.log:[statusText(run.status)]).map(message=>label(message));
      if(run.status==='success' && run.destinations?.length>1) {
        const paths=run.destinations.map(path=>t('Назначение','Destination')+' · '+path);
        lines.splice(lines.length-1,0,...paths);
      }
      return lines;
    }
    function runProgress(task,full) {
      if(!activeRun) return empty(t('Сейчас ничего не выполняется.','No task is running now.'));
      const pct=Math.round((activeRun.step+1)/(activeRun.stages.length+1)*100), stage=activeRun.paused?t('Приостановлено','Paused'):stageLabel(activeRun.stages[activeRun.step]);
      return '<div class="cw-progress">'+(full?'<strong>'+s(label(task.name))+'</strong>':'')+'<progress max="100" value="'+pct+'" aria-label="'+s(t('Прогресс','Progress'))+'"></progress><span>'+s(stage)+' · '+pct+'%</span>'+(full?'<small>'+s(t('Назначение','Destination')+' · '+task.destination)+'</small>':'')+'</div>';
    }
    function bottomPane(data) {
      const runs=localRuns(data), taskRuns=runs.filter(r=>r.taskId===selectedTask), scopes=[['journal','receipt_long',t('Журнал','Log')],['runs','history',t('История запусков','Run history')],['progress','monitoring',t('Прогресс','Progress')]];
      const all=runs.flatMap(r=>logLines(r).map((text,index,rows)=>({r,text,index,kind:index===rows.length-1?(r.status==='failed'?'error':r.status==='cancelled'?'warning':'info'):'info'})).reverse());
      const lines=all.filter(line=>(!selectedOnly||line.r.taskId===selectedTask)&&(severity==='all'||(severity==='issues'&&line.kind!=='info')||line.kind==='error'));
      function journalRow({r,text,index,kind}) {const id=r.id+'/'+index;return '<button type="button" class="cw-logrow'+(journalSelection.has(id)?' cw-selected':'')+'" data-act="journal-row" data-id="'+s(id)+'" aria-pressed="'+journalSelection.has(id)+'"><time>'+s(date(r.startedAt))+'</time><i class="cw-level '+kind+'">'+glyph(kind+'+fill')+'</i><span><b>'+s(label(r.taskName))+'</b>: '+s(text)+'</span></button>';}
      function historyRow(r) {const copy=data.copies.find(c=>c.runId===r.id);return '<tr data-run-id="'+s(r.id)+'"><td><button type="button" data-act="run-detail" data-id="'+s(r.id)+'">'+s(date(r.startedAt))+'</button></td><td>'+s(min(r.duration))+'</td><td>'+s(typeText(r.type || data.tasks.find(task=>task.id===r.taskId)?.type || 'full'))+'</td><td>'+s(r.trigger==='manual'?t('Вручную','Manual'):r.trigger==='remote'?t('Из Monitor','From Monitor'):t('По расписанию','Schedule'))+'</td><td>'+(copy?.files.length??'—')+'</td><td>'+s(mb(r.size))+'</td><td>'+status(r.status)+'</td><td>'+s(logLines(r).at(-1))+'</td></tr>';}
      const filters='<div class="cw-filters"><select aria-label="'+s(t('Показать сообщения','Show messages'))+'" id="cl-severity">'+options([['all',t('Все сообщения','All messages')],['issues',t('Предупреждения и ошибки','Warnings and errors')],['error',t('Только ошибки','Errors only')]],severity)+'</select><label><input id="cl-selected-only" type="checkbox"'+(selectedOnly?' checked':'')+'>'+s(t('Только выбранные задания','Only selected tasks'))+'</label><small>'+s(t('Строк: ','Lines: ')+lines.length+' / '+all.length)+'</small></div>';
      const task=localTasks(data).find(q=>q.id===activeRun?.id);
      const journal=lines.length?lines.map(journalRow).join(''):empty(t('Нет сообщений','No messages'));
      const history=taskRuns.length?'<table class="cw-history"><thead><tr>'+[t('Начало','Started'),t('Длительность','Duration'),t('Тип','Type'),t('Как запущено','Started by'),t('Файлов','Files'),t('Объём','Size'),t('Результат','Result'),t('Подробности','Details')].map(h=>'<th>'+s(h)+'</th>').join('')+'</tr></thead><tbody>'+taskRuns.map(historyRow).join('')+'</tbody></table>':empty(t('Ещё не запускалось','Never run'));
      return '<section class="cw-pane cw-bottom"><div class="cw-tabs" role="group" aria-label="'+s(t('Журналы и прогресс','Logs and progress'))+'">'+scopes.map(([k,img,title])=>'<button data-act="bottom" data-id="'+k+'" aria-pressed="'+(k===bottom)+'">'+glyph(img)+s(title)+'</button>').join('')+(bottom==='journal'?filters:'')+'</div><div class="cw-bottom-body" tabindex="0">'+(bottom==='runs'?history:bottom==='progress'?(task?runProgress(task,true):empty(t('Сейчас ничего не выполняется.','No task is running now.'))):journal)+'</div></section>';
    }
    function statusBar(data) {
      const machine=data.machines.find(m=>m.id===localMachine), linked=machine?.connected, online=linked && machine.online;
      const host=store.connectionLine().split('#')[0].replace(/^https?:\/\//,'');
      const server=linked?(online?t('Сервер: на связи','Server: online'):t('Сервер: нет связи','Server: offline'))+' — '+host:t('Сервер не подключён','No monitoring server');
      return '<footer class="cw-statusbar"><span><i class="cw-lamp"></i>'+s(t('служба работает','service running'))+'</span><span>'+(linked?'<i class="cw-lamp'+(online?'':' cw-warn')+'"></i>':'')+glyph(online?'cloud_done':linked?'cloud_off':'cloud')+s(server)+'</span><span>'+glyph('person')+'OFFICE-PC\\admin — '+s(t('администратор','administrator'))+'</span><a href="https://github.com/openpass1/custos/blob/main/DONATE.md" target="_blank" rel="noopener noreferrer">'+glyph('favorite+fill')+s(t('Поддержать проект','Support the project'))+'</a><span>CUSTOS '+s(machine?.agentVersion || '1.7.0')+'</span></footer>';
    }
    function copyLogText(text) {
      function fallback() {
        if(disposed) return;
        showDialog(t('Копировать журнал','Copy log'),'<label class="cl-field">'+s(t('Скопируйте выделенный текст.','Copy the selected text.'))+'<textarea id="cl-log-export" rows="8" readonly>'+s(text)+'</textarea></label>',btn('close',t('Закрыть','Close')),'#cl-log-export');
        dialog.querySelector('#cl-log-export').select();
      }
      if(navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(()=>announce(t('Журнал скопирован.','Log copied.')),fallback);
      else fallback();
    }
    function journalText(){return [...root.querySelectorAll('[data-act=journal-row]')].filter(row=>journalSelection.has(row.dataset.id)).map(row=>[...row.querySelectorAll('time,span')].map(col=>col.textContent).join(' ')).join('\n');}
    function journalMenu(event) {
      const row=event.target.closest('[data-act=journal-row]');
      if(!row||dialog||disposeEditor)return;
      event.preventDefault();
      if(!journalSelection.has(row.dataset.id))row.click();
      root.querySelector('.cw-context')?.remove();
      const menuDOM=document.createElement('div');menuDOM.className='cw-menu cw-context';menuDOM.setAttribute('role','menu');
      menuDOM.innerHTML='<button data-act="copy-lines" type="button" role="menuitem">'+glyph('content_copy')+s(t('Копировать','Copy'))+'</button>';
      const pane=root.querySelector('.cl-work'),rect=pane.getBoundingClientRect();pane.append(menuDOM);
      const rr=row.getBoundingClientRect(),x=event.clientX || rr.left,y=event.clientY || rr.top;
      menuDOM.style.left=Math.max(0,Math.min(x-rect.left,pane.clientWidth-menuDOM.offsetWidth))+'px';
      menuDOM.style.top=Math.max(0,Math.min(y-rect.top,pane.clientHeight-menuDOM.offsetHeight))+'px';
      menu='journal';menuDOM.querySelector('button').focus();
    }
    function runLog(id) {
      const data=store.read(), run=localRuns(data).find(r=>r.id===id);
      if(!run) return;
      selectedRun=lastRun=id;
      if(guide && id===guide.runId) completeLesson(3);
      const rows=logLines(run).map((text,index,lines)=>{const level=index===lines.length-1?(run.status==='failed'?'error':run.status==='cancelled'?'warning':'info'):'info';return '<div class="cw-runline" data-level="'+level+'"><time>'+s(date(run.startedAt))+'</time><i class="cw-level '+level+'">'+glyph(level+'+fill')+'</i><span>'+s(text)+'</span></div>';}).join('');
      const tools='<div class="cw-logtools">'+field('run-level',t('Показать','Show'),select('run-level',[['all',t('Все сообщения','All messages')],['issues',t('Предупреждения и ошибки','Warnings and errors')],['error',t('Только ошибки','Errors only')]],'all'))+field('run-query',t('Поиск','Search'),input('run-query','','type="search"'))+btn('log-refresh',t('Обновить','Refresh'))+'</div>';
      showDialog(t('Журнал запуска: ','Run log: ')+label(run.taskName)+', '+date(run.startedAt),tools+'<div class="cw-runlines">'+rows+'</div><small id="cl-run-count" aria-live="polite"></small>',btn('copy-run',t('Копировать всё','Copy all'),{id})+btn('os-folder',t('Показать в папке','Show in folder'),{disabled:true})+btn('close',t('Закрыть','Close'),{primary:true}));
      dialog.querySelector('#cl-run-level').addEventListener('change',filterRunLog);
      dialog.querySelector('#cl-run-query').addEventListener('input',filterRunLog);
      filterRunLog();
    }
    function filterRunLog(){
      if(!dialog?.querySelector('#cl-run-query')) return;
      const query=dialog.querySelector('#cl-run-query').value.toLocaleLowerCase(), level=dialog.querySelector('#cl-run-level').value;
      const rows=Array.from(dialog.querySelectorAll('.cw-runline'));let shown=0;
      for(const row of rows){row.hidden=!(row.textContent.toLocaleLowerCase().includes(query)&&(level==='all'||level===row.dataset.level||level==='issues'&&row.dataset.level!=='info'));if(!row.hidden)shown++;}
      dialog.querySelector('#cl-run-count').textContent=t('Строк в журнале: ','Lines in the log: ')+rows.length+t(', показано: ',', shown: ')+shown;
    }
    function field(name,title,control,wide=false) {
      return '<label class="cl-field '+(wide?'cl-wide':'')+'" for="cl-'+name+'">'+s(title)+control+'</label>';
    }
    function options(items,value) {
      return items.map(([key,title])=>'<option value="'+s(key)+'"'+(String(key)===String(value)?' selected':'')+'>'+s(title)+'</option>').join("");
    }
    function input(name,value,attrs="") {
      return '<input id="cl-'+name+'" name="'+name+'" value="'+s(value)+'" '+attrs+'>';
    }
    function select(name,items,value,attrs="") {
      return '<select id="cl-'+name+'" name="'+name+'" '+attrs+'>'+options(items,value)+'</select>';
    }
    function restoreView(data) {
      const copies=localCopies(data), ids=[...new Set([...localTasks(data).map(q=>q.id),...copies.map(c=>c.taskId)])];
      if(!ids.includes(restoreTask)) restoreTask= copies.find(c=>c.id===selectedCopy)?.taskId || (ids.includes(lastTask)?lastTask:ids[0]);
      const destinations=[...new Set(copies.map(c=>c.destination))];
      if(!restoreSourcePath) restoreSourcePath=destinations[0] || '';
      const versions=copies.filter(c=>restoreSource==='task'?c.taskId===restoreTask:c.destination===restoreSourcePath);
      const showPath = new Set(versions.map(c=>c.destination)).size > 1;
      const versionLabel = c => date(c.date)+' · '+label(c.taskName)+' · '+t('файлов: ','files: ')+c.files.length+
        (showPath && c.destination ? ' · '+c.destination : '');
      const copy=selected(versions,selectedCopy);selectedCopy=lastCopy=copy?.id||'';
      const radio=(name,value,text,on,disabled=false)=>'<label class="cw-choice"><input type="radio" name="'+name+'" value="'+value+'"'+(on?' checked':'')+(disabled?' disabled':'')+'>'+s(text)+'</label>';
      const inactive=t('Внешнее подключение недоступно на учебном стенде','External connections are unavailable in the demo');
      const recovered=data.restored.filter(x=>!x.machineId||x.machineId===localMachine);
      const files=recovered.length?'<details class="cw-recovered"><summary>'+s(t('Файлы в учебной папке','Files in the demo folder'))+'</summary>'+recovered.map(x=>'<button data-act="view-file" data-id="'+s(x.id)+'">'+glyph('description')+s(x.folder+'\\'+x.path)+'</button>').join('')+'</details>':'';
      return '<div class="cw-form">'+radio('restore-from','task',t('Копии задания:','Backups of the task:'),restoreSource==='task')+select('versions-task',ids.map(id=>[id,taskName(data,id)]),restoreTask,restoreSource==='task'?'':'disabled')+radio('restore-from','folder',t('Копии в папке:','Backups in the folder:'),restoreSource==='folder')+select('restore-source-path',destinations.map(path=>[path,path]),restoreSourcePath,restoreSource==='folder'?'':'disabled')+'<div title="'+s(inactive)+'">'+radio('restore-from','cloud',t('Копии на сервере или в облаке:','Backups on a server or a cloud drive:'),false,true)+'</div><label class="cw-setting">'+s(t('Пароль архивов','Archive password'))+'<input type="password" disabled autocomplete="off" placeholder="'+s(t('Учебные копии без пароля','Sample backups have no password'))+'"></label>'+btn('search-backups',t('Найти копии','Find backups'),{icon:'folder-open'})+
        (restoreSearched ? '<p class="cw-found">'+s(copy?t('Найдено копий: ','Backups found: ')+versions.length+
          (showPath ? t('. Выберите дату и место хранения копии.','. Choose the backup date and location.')
            : t('. Выберите дату, на которую восстановить.','. Choose the date to restore.'))
          :t('Копий здесь не найдено.','No backups found here.'))+'</p>'+
          versions.map(c=>radio('restore-version',c.id,versionLabel(c),c.id===selectedCopy)).join(''):'')+
        (restoreSearched && copy ? '<h3>'+s(t('Куда восстановить','Restore to'))+'</h3>'+radio('restore-to','original',t('В исходные места (откуда файлы копировались)','The original places (where the files were copied from)'),restoreMode==='original')+radio('restore-to','folder',t('В другую папку:','Another folder:'),restoreMode==='folder')+input('restore-target',restoreTarget,'maxlength="220"'+(restoreMode==='folder'?'':' disabled'))+'<label class="cw-setting">'+s(t('Если файл уже есть','If a file already exists'))+select('existing',[["skip",t('Пропустить','Skip')],["overwrite",t('Заменить','Overwrite')],["older",t('Заменить более старый','Replace if older')]],restoreExisting)+'</label>':'')+
        files+'<div class="cw-form-foot">'+btn('restore-file',t('Восстановить','Restore'),{primary:true,disabled:!restoreSearched||!copy})+btn('main',t('Закрыть','Close'))+'</div></div>';
    }
    function monitoringConnection(machine) {
      const linked=machine?.connected;
      const connected=linked && machine.online;
      const server=store.connectionLine().split('#')[0];
      const state=connected?t('На связи с сервером','Connected to the server'):linked?t('Нет связи с сервером','Server unavailable'):t('Сервер не подключён','No monitoring server');
      const field=connectionOpen || !linked;
      return '<p class="cw-monitor-state">'+glyph(connected?'cloud_done':linked?'cloud_off':'cloud')+s(state)+(linked?' · '+s(server):'')+'</p>'+
        (field?'<label class="cw-setting" for="cl-connection-line">'+s(t('Строка подключения','Connection string'))+'<input type="text" id="cl-connection-line" autocomplete="off" spellcheck="false" maxlength="320" value="'+s(connectionDraft)+'" aria-describedby="cl-connection-help"></label><small id="cl-connection-help">'+s(t('Стенд принимает учебную строку из раздела «Подключение» Monitor.','The demo accepts the sample string from Connect in Monitor.'))+'</small>'+
          '<div class="cl-actions">'+btn('connect-server',t('Подключить','Connect'),{primary:true})+linkBtn('fill-connection',t('Подставить учебную строку','Use the sample string'))+'</div>' : btn('open-connection',t('Сменить сервер…','Change server…')));
    }
    function focusConnection() {
      const field=root.querySelector('#cl-connection-line');
      if(!field) return;
      field.focus({preventScroll:true});
      field.scrollIntoView?.({block:'nearest'});
    }
    function submitConnection() {
      const field=root.querySelector('#cl-connection-line');
      if(!field) return;
      if(!store.connectWorkstation(field.value,{allowRemote:settingsDraft?.allowRemote})) {
        field.setCustomValidity(t('Введите учебную строку из «Подключения» Monitor или нажмите «Подставить учебную строку».','Enter the sample string from Connect in Monitor, or choose Use the sample string.'));
        field.reportValidity();return;
      }
      if(settingsDraft)settingsDraft.online=true;
      connectionOpen=false;connectionDraft='';completeLesson(5);
      ctx.course?.connected?.();
      notice=t('OFFICE-PC на связи с Monitor.','OFFICE-PC is connected to Monitor.');render();announce(notice);
    }
    function settingsView(data) {
      const machine=data.machines.find(m=>m.id===localMachine), prefs=settingsDraft ||= {online:!!machine?.online,allowRemote:!!machine?.allowRemote,diagnostics:!!data.settings.clientDebug,...data.settings.clientPreferences};
      const inputSetting=(name,title,html)=>'<label class="cw-setting">'+s(title)+html+'</label>';
      const choice=(name,title,items,defaultValue)=>inputSetting(name,title,select(name,items,prefs[name]??defaultValue));
      const check=(name,title,desc='')=>'<label class="cw-choice"><input type="checkbox" data-option="'+name+'"'+(prefs[name]?' checked':'')+'>'+s(title)+'</label>'+(desc?'<small>'+s(desc)+'</small>':'');
      const heading=(ru,en)=>'<h3>'+s(t(ru,en))+'</h3>';
      const unavailable=title=>'<button type="button" class="cl-btn" disabled title="'+s(t('Доступно в установленном клиенте','Available in the installed client'))+'">'+s(title)+'</button>';
      return '<div class="cw-form cw-settings">'+heading('Оформление','Look')+inputSetting('language',t('Язык интерфейса','Interface language'),'<select disabled><option>'+s(lang==='ru'?'Русский':'English')+'</option></select>')+
        heading('Сервер мониторинга','Monitoring server')+monitoringConnection(machine)+check('allowRemote',t('Разрешить серверу менять задания','Allow the server to change tasks'))+(machine?.connected===false?'':check('online',t('Связь учебной машины с Monitor','Demo machine connected to Monitor')))+
        heading('Права и защита','Rights and protection')+check('allowAll',t('Разрешить всем пользователям менять задания','Allow all users to change tasks'))+choice('tray',t('Интерфейс для пользователей','Interface for users'),[['full',t('Полный','Full')],['status',t('Только состояние','State only')],['hidden',t('Скрыт','Hidden')]],'full')+'<p>'+s(t('Пароль программы: не задан','Program password: not set'))+'</p>'+unavailable(t('Задать…','Set…'))+
        heading('Журналы и копирование','Logs and copying')+choice('logLevel',t('Детальность журнала','Log detail'),[['summary',t('Кратко','Summary')],['files',t('Каждый файл','Every file')]],'summary')+check('diagnostics',t('Диагностика копирования (Debug)','Backup diagnostics (Debug)'),t('Записывать этапы, объёмы и параметры архиватора для новых запусков.','Record stages, sizes and archive settings for new runs.'))+
        inputSetting('logDays',t('Хранить журналы, дней','Keep logs, days'),input('logDays',prefs.logDays??30,'type="number" min="1" max="3650" required'))+inputSetting('historyDays',t('Хранить историю запусков, дней','Keep run history, days'),input('historyDays',prefs.historyDays??365,'type="number" min="1" max="3650" required'))+choice('priority',t('Приоритет копирования','Copy priority'),[['low',t('Низкий (рекомендуется)','Low (recommended)')],['normal',t('Обычный','Normal')]],'low')+
        heading('Обновления CUSTOS','CUSTOS updates')+'<p>CUSTOS '+s(machine?.agentVersion || '1.7.0')+'</p>'+unavailable(t('Проверить обновления','Check for updates'))+heading('Архиватор 7-Zip','7-Zip archiver')+'<p>7z.dll 26.06</p>'+unavailable(t('Проверить версию 7-Zip','Check 7-Zip version'))+
        heading('Облачные диски','Cloud drives')+unavailable(t('Свои приложения…','Your applications…'))+heading('Учётные записи сетевых папок, серверов и облачных дисков','Accounts for network folders, servers and cloud drives')+'<div class="cl-actions">'+[t('Добавить','Add'),'Google Drive','Dropbox','OneDrive'].map(unavailable).join('')+'</div><div class="cw-form-foot">'+btn('save-settings',t('Сохранить','Save'),{primary:true})+btn('main',t('Отмена','Cancel'))+'</div></div>';
    }
    function saveSettings(){
      if(!settingsDraft)return;
      const form=root.querySelector('.cw-settings');
      for(const field of form.querySelectorAll('input[name],select[name]')){if(!field.reportValidity())return;settingsDraft[field.name]=field.type==='number'?Number(field.value):field.value;}
      for(const check of form.querySelectorAll('[data-option]'))settingsDraft[check.dataset.option]=check.checked;
      const {allowRemote,online,diagnostics,...preferences}=settingsDraft;
      store.update(data=>{const m=data.machines.find(q=>q.id===localMachine);if(m){m.allowRemote=allowRemote;m.online=m.connected===false?false:online;}data.settings.clientDebug=diagnostics;data.settings.clientPreferences=preferences;});
      announce(t('Настройки сохранены.','Settings saved.'));go('tasks');
    }
    let firstRender = true;
    function render() {
      if(disposed || dialog?.isConnected || disposeEditor) return;
      const data=store.read();
      reconcileSession(data);
      if (view === "history" && deepId && firstRender) {
        const run = localRuns(data).find(item => item.id === deepId);
        if (run) selectedTask = run.taskId;
      }
      firstRender = false;
      const secondary = view === "restore" || view === "settings";
      const theme=data.settings.clientTheme||'light',dark=theme==='dark'||(theme==='auto'&&window.matchMedia?.('(prefers-color-scheme: dark)').matches);
      const mainPanes=taskView(data)+bottomPane(data);
      let body=mainPanes;
      if (secondary) {
        const heading=view==='restore'?titles.restore:t('Настройки CUSTOS','CUSTOS settings');
        const content=view==='restore'?restoreView(data):settingsView(data);
        body='<div class="cw-layer-host"><section class="cw-secondary" role="dialog" aria-labelledby="cw-secondary-title"><div class="cw-dialogbar"><h2 id="cw-secondary-title">'+s(heading)+'</h2>'+tool('main','close',t('Закрыть','Close'))+'</div><div class="cw-secondary-body">'+content+'</div></section><div class="cw-inactive" aria-hidden="true" inert>'+mainPanes+'</div></div>';
      }
      const review = view === 'tasks' && selectedTask === deepId && window.CustosMonitorLab?.clientReview?.(deepId);
      let comparison = '';
      if (review && review.taskId === selectedTask && review.machineId === localMachine) {
        const task = localTasks(data).find(item => item.id === selectedTask);
        if (task) {
          const slot = (task.times?.length ? task.times : [task.time])[review.slot ?? 0];
          const current = slot === review.to ? '' : '<span>'+s(t('Сейчас в расписании','Currently scheduled'))+' · '+s(slot || '—')+'</span>';
          comparison = '<section class="cw-monitor-review"><strong>Monitor · '+s(label(task.name))+'</strong>'+
            '<span>'+s(t('Изменение из Monitor','Change from Monitor'))+' · <del>'+s(review.from)+'</del> → <b>'+s(review.to)+'</b></span>'+
            current+linkBtn('monitor-plan',t('Вернуться в Monitor','Back to Monitor'))+'</section>';
        }
      }
      root.innerHTML = '<div class="cl-work" data-colour="'+s(data.settings.clientColour||'neutral')+'" data-dark="'+dark+'">'+guided()+comparison+
        (secondary?'<div inert aria-hidden="true">'+toolbar(data)+'</div>':toolbar(data))+body+statusBar(data)+callout()+'</div>';
      if(cardWidth!==null) applyDivider('card',cardWidth);
      if(upperHeight!==null) applyDivider('height',upperHeight);
    }
    function showDialog(title,body,foot,focusName) {
      if(!dialog) {
        opener=document.activeElement;
        dialog=document.createElement("dialog");
        dialog.className="cl-dialog";
        dialog.setAttribute("aria-labelledby","cl-dialog-title");
        dialog.addEventListener("cancel",event=>{event.preventDefault();closeDialog();});
        dialog.addEventListener("click",event=>{
          if(event.target!==dialog) return;
          const {left,right,top,bottom}=dialog.getBoundingClientRect();
          if(event.clientX<left||event.clientX>right||event.clientY<top||event.clientY>bottom) closeDialog();
        });
        root.appendChild(dialog);
      }
      dialog.innerHTML='<div class="cl-dialog-head"><h2 id="cl-dialog-title">'+s(title)+'</h2><button class="cl-iconbtn" data-act="close" type="button" aria-label="'+
        s(t("Закрыть","Close"))+'">×</button></div><div class="cl-dialog-body">'+body+'</div><div class="cl-dialog-foot">'+foot+'</div>';
      if(!dialog.open) {
        if(typeof dialog.showModal==="function") dialog.showModal();
        else dialog.setAttribute("open","");
      }
      (dialog.querySelector(focusName||".cl-dialog-head button")||dialog).focus();
    }
    function closeDialog() {
      const id=opener?.dataset.id, action=opener?.dataset.act;
      if(dialog?.open && typeof dialog.close==="function") dialog.close();
      dialog?.remove(); dialog=null;
      render();
      if(action) [...root.querySelectorAll("button[data-act]")].find(button=>button.dataset.act===action && button.dataset.id===id)?.focus();
    }
    function startEditor(id,clone=false,showSchedule=false) {
      const current=id?localTasks(store.read()).find(task=>task.id===id):null;
      if ((id&&!current) || disposeEditor || activeRun?.id===id) return;
      const isNew=!current||clone;
      const model=current?JSON.parse(JSON.stringify(current)):{name:t('Новое задание','New task'),machineId:localMachine,source:'',destination:'',sources:[],destinations:[],type:'full',schedule:'daily',time:'00:00',weekday:1,monthday:1,format:'copy',level:5,verify:false,filters:'',dictMiB:0,threads:0,enabled:true,duration:1,size:0};
      if(clone){delete model.id;model.name=label(model.name)+t(' (копия)',' (copy)');}
      const afterClose=()=>{disposeEditor=null;if(!disposed){render();refocus(isNew?'new':'edit',isNew?'':id);}};
      disposeEditor=window.CustosTaskEditor.open({root,store,t,lang,icon,model,isNew,compressionMemory,onSave:result=>saveTask(result,isNew),onClose:afterClose});
      if(showSchedule || (guide?.step===1 && !isNew && id===guide.taskId)) {
        const editor=document.querySelector('dialog.ce-editor[open]');
        editor?.querySelector('[data-ce-page="schedule"]')?.click();
        editor?.querySelector('[name="times"]')?.focus();
      }
    }
    function saveTask(model,isNew) {
      if(isNew) model.id=store.id();
      const saved=store.update(data=>{
        const existing=localTasks(data).find(item=>item.id===model.id);
        if(!isNew && !existing) return false;
        const sources=q=>JSON.stringify(q.sources??[q.source]);
        // Existing sample tasks represent full-sized source trees. Keep their measured size when
        // editor defaults leave the included files unchanged (for example during a schedule edit).
        const included=q=>store.taskFiles({...q,keepTopDir:true});
        const sample=included(model);
        if(!existing || sources(model)!==sources(existing) || JSON.stringify(included(existing))!==JSON.stringify(sample)) {
          model.size=sample.reduce((sum,file)=>sum+file.size,0)/1048576;
          model.duration=Math.max(1,Math.ceil(model.size/75));
        }
        if(isNew) data.tasks.push({...model}); else Object.assign(existing,model);
        return true;
      });
      if(!saved) {notice=t('Задание уже удалено.','This task was already removed.');return;}
      selectedTask=lastTask=model.id;
      if(guide && isNew && !guide.taskId) {
        guide.taskId=model.id;completeLesson(0);
      } else if(guide && !isNew && guide.taskId===model.id && guide.step===1) {
        if(model.schedule!=='manual' && model.enabled) completeLesson(1);
      }
      notice=t('Задание сохранено.','Task saved.');announce(notice);
    }
    function closeRun(statusCode) {
      reconcileSession(store.read());
      if(!activeRun) return;
      clearTimeout(activeRun.timer);
      const id=activeRun.id;
      activeRun=null;
      store.setActiveRun(null);
      const runId=store.run(id,statusCode,{local:true});
      if(!runId) {refreshMounted?.();return;}
      if(store.read().settings.clientDebug) {
        store.update(data=>{
          const run=data.runs.find(item=>item.id===runId),task=data.tasks.find(item=>item.id===id);
          if(!run||!task) return;
          run.log.push("DEBUG · format="+task.format+" · level="+(task.level??5)+" · verify="+Boolean(task.verify));
        });
      }
      lastRun=runId;
      if(guide && guide.taskId===id && statusCode==='success' && !guide.done[2]) {
        guide.runId=runId;guide.copyId=localCopies(store.read()).find(copy=>copy.runId===runId)?.id;completeLesson(2);
      }
      if(!disposed) {
        notice=statusCode==="success" ? t("Копия готова. Подробности доступны в истории запусков.","Backup complete. Open run history for details.")
          : t("Запуск прерван.","Run cancelled.");
        announce(notice);
      }
      refreshMounted?.();
    }
    function publishProgress(run) {
      store.setActiveRun({
        taskId:run.id, machineId:localMachine, step:run.stages[run.step],
        percent:Math.round((run.step+1)/(run.stages.length+1)*100), paused:run.paused
      });
    }
    function startRun(taskId) {
      const state=store.read();
      reconcileSession(state);
      const task=localTasks(state).find(item=>item.id===taskId);
      if(!task || activeRun) return;
      notice="";
      const run={id:taskId,step:0,paused:false,stages:task.verify ? [...progressSteps] : progressSteps.slice(0,2)};
      activeRun=run;
      function advance() {
        reconcileSession(store.read());
        if(activeRun !== run) return;
        if(run.paused) {run.timer=window.setTimeout(advance,600);return;}
        run.step++;
        if(run.step>=run.stages.length) {closeRun("success");return;}
        publishProgress(run);
        run.timer=window.setTimeout(advance,1700);
      }
      run.timer=window.setTimeout(advance,1700);
      publishProgress(run);
      announce(t("Задание запущено.","Task started."));
    }
    function restoreDialog() {
      const data=store.read(), copy=localCopies(data).find(c=>c.id===selectedCopy);
      if(!copy || !restoreSearched) return;
      const input=root.querySelector('#cl-restore-target');
      if(restoreMode==='folder') {restoreTarget=input.value.trim();input.setCustomValidity(restoreTarget?'':t('Укажите учебную папку.','Enter a demo folder.'));if(!input.reportValidity()) return;}
      const task=data.tasks.find(q=>q.id===copy.taskId);
      const folder=restoreMode==='folder'?restoreTarget:(task?.source||copy.source||store.sources()[0]);
      const title=t('Восстановить копию?','Restore the backup?');
      const details = [[t('Куда восстановить','Restore to'),folder],[t('Файлов','Files'),copy.files.length]];
      if(copy.destination) details.unshift([t('Откуда восстановить','Restore from'),copy.destination]);
      showDialog(title,'<p>'+s(label(copy.taskName)+' · '+date(copy.date))+'</p>'+kv(details),btn('close',t('Отмена','Cancel'))+btn('do-restore',t('Восстановить','Restore'),{primary:true}));
    }
    function commitRestore() {
      // Copy the exact bytes shown in this language. The writable storage draft
      // contains untranslated samples, while read() resolves the sample texts.
      const copy=localCopies(store.read()).find(c=>c.id===selectedCopy);
      const result=store.update(data=>{
        if(!copy) return null;
        const task=data.tasks.find(q=>q.id===copy.taskId);
        const folder=restoreMode==='folder'?restoreTarget:(task?.source||copy.source||store.sources()[0]);
        const norm=path=>String(path).replaceAll('/','\\').replace(/\\+$/,'').toLowerCase();
        let restored=0,skipped=0,first='',firstSkipped='';
        for(const file of copy.files) {
          const exists=data.restored.find(item=>norm(item.folder)===norm(folder)&&norm(item.path)===norm(file.path)&&(!item.machineId||item.machineId===localMachine));
          if(exists && (restoreExisting==='skip' || (restoreExisting==='older' && (exists.sourceDate||exists.date)>=copy.date))) {skipped++;firstSkipped ||= exists.id;continue;}
          const item={id:exists?.id || store.id(),machineId:localMachine,copyId:copy.id,taskId:copy.taskId,folder,path:file.path,size:file.size,content:file.content,date:new Date().toISOString(),sourceDate:copy.date};
          if(exists) Object.assign(exists,item);else data.restored.push(item);
          restored++;first ||= item.id;
        }
        return {first:first||firstSkipped,restored,skipped,folder};
      });
      if(!result) {notice=t('Копия больше недоступна.','This backup is no longer available.');closeDialog();return;}
      if(guide && guide.copyId===selectedCopy && result.first) completeLesson(4);
      notice=t('Восстановлено: ','Restored: ')+result.restored+t(', пропущено: ',', skipped: ')+result.skipped+' · '+result.folder;
      closeDialog();announce(notice);
    }
    function viewFile(id) {
      const item=store.read().restored.find(file=>file.id===id&&(!file.machineId||file.machineId===localMachine));
      if(!item) return;
      const content=kv([[t("Папка","Folder"),item.folder],[t("Размер","Size"),bytes(item.size)]])+
        '<div class="cl-copy-preview"><pre>'+s(item.content)+'</pre></div>';
      showDialog(item.path,content,btn("close",t("Закрыть","Close"))+btn("download-file",t("Скачать файл","Download file"),{id,icon:"download",primary:true}));
    }
    function downloadFile(id) {
      const item=store.read().restored.find(file=>file.id===id&&(!file.machineId||file.machineId===localMachine));
      if(!item) return;
      const a=document.createElement("a");
      const blob=new Blob([item.content],{type:"text/plain;charset=utf-8"});
      const objectUrl=typeof URL.createObjectURL==="function"?URL.createObjectURL(blob):null;
      a.href=objectUrl||"data:text/plain;charset=utf-8,"+encodeURIComponent(item.content);
      a.download=item.path.split(/[\\/]/).pop();document.body.appendChild(a);a.click();a.remove();
      if(objectUrl) setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
    }
    function click(event) {
      const button=event.target.closest("[data-act]");
      if(!button) {
        const row=event.target.closest("tr[data-row-id]");
        if(row&&!dialog&&row.dataset.rowId!==selectedTask){selectedTask=row.dataset.rowId;render();}
        return;
      }
      if(button.disabled || (dialog&&!dialog.contains(button))) return;
      const act=button.dataset.act,id=button.dataset.id||"";
      switch(act) {
        case "new": startEditor(""); break;
        case "edit": startEditor(id); break;
        case 'clone': menu=''; startEditor(id,true);break;
        case 'theme':case 'colour': store.update(data=>{data.settings[act==='theme'?'clientTheme':'clientColour']=id;});refocus(act,id);break;
        case 'toggle': store.update(data=>{const task=localTasks(data).find(q=>q.id===id);if(task) task.enabled=!task.enabled;});break;
        case 'sort': descending=activeSort===id?!descending:false;activeSort=id;render();refocus('sort',id);break;
        case 'columns': allColumns=!allColumns;render();refocus('columns');break;
        case 'card': showCard=!showCard;store.update(data=>{data.settings.clientCard=showCard;});refocus('card');break;
        case 'pause': if(activeRun) {activeRun.paused=!activeRun.paused;publishProgress(activeRun);}refocus('pause');break;
        case 'bottom': bottom=id;journalSelection.clear();lastJournalIndex=-1;render();refocus('bottom',id);break;
        case 'import-menu':case 'settings-menu':case 'more': {const next=act.replace('-menu','');menu=menu===next?'':next;render();(root.querySelector('[role=menu] button:enabled')||root.querySelector('[data-act="'+act+'"]'))?.focus();break;}
        case 'settings':go('settings');break;
        case 'save-settings':saveSettings();break;
        case 'restore': go('restore',guide?.step===4?guide.copyId:'');break;
        case 'main':go('tasks');break;
        case 'journal-row': {
          const records=[...root.querySelectorAll('[data-act=journal-row]')], index=records.indexOf(button);
          if(event.shiftKey && lastJournalIndex!==-1) {
            if(!event.ctrlKey && !event.metaKey) journalSelection.clear();
            for(const line of records.slice(Math.min(lastJournalIndex,index),Math.max(lastJournalIndex,index)+1)) journalSelection.add(line.dataset.id);
          } else {
            if(!event.ctrlKey && !event.metaKey) journalSelection.clear();
            if(journalSelection.has(id)) journalSelection.delete(id);else journalSelection.add(id);
            lastJournalIndex=index;
          }
          for(const row of records) {const selected=journalSelection.has(row.dataset.id);row.classList.toggle('cw-selected',selected);row.setAttribute('aria-pressed',String(selected));}break;
        }
        case 'search-backups': restoreSearched=true;render();break;
        case 'copy-lines': {const text=journalText();menu='';root.querySelector('.cw-context')?.remove();if(text)copyLogText(text);break;}
        case 'log-refresh': filterRunLog();break;
        case "close": closeDialog();break;
        case "task": if(event.detail===2) startEditor(id);else if(selectedTask!==id){selectedTask=id;notice="";render();refocus("task",id);}break;
        case "remove": {
          const task=localTasks(store.read()).find(item=>item.id===id);
          if(!task) break;
          showDialog(t("Удалить задание?","Delete task?"),'<p>'+s(label(task.name))+'</p><p>'+s(t("Его копии и журналы останутся доступны для просмотра.","Its backup versions and logs will remain available."))+'</p>',
            btn("close",t("Отмена","Cancel"))+btn("delete",t("Удалить задание","Delete task"),{danger:true,id,disabled:activeRun?.id===id}));
          break;
        }
        case "delete":
          if(activeRun?.id===id) break;
          store.update(data=>{data.tasks=data.tasks.filter(item=>item.machineId!==localMachine||item.id!==id);});
          notice=t("Задание удалено.","Task deleted.");closeDialog();announce(notice);break;
        case "run": startRun(id);break;
        case "stop": closeRun("cancelled");break;
        case "run-detail": runLog(id);break;
        case "copy-run": {
          const run=localRuns(store.read()).find(item=>item.id===id);
          if(!run) break;
          const text=[label(run.taskName)+" · "+date(run.startedAt),...logLines(run)].join("\n");
          copyLogText(text);
          break;
        }
        case "restore-file": restoreDialog();break;
        case "do-restore": commitRestore();break;
        case "view-file": viewFile(id);break;
        case "download-file": downloadFile(id);break;
        case 'guide':startGuide();break;
        case 'exit-guide':guide=null;render();break;
        case 'guide-prev':setLesson(guide.step-1);break;
        case 'guide-next':setLesson(guide.step+1);break;
        case 'guide-jump':setLesson(Number(id));break;
        case 'guide-schedule':if(guide?.taskId)startEditor(guide.taskId);break;
        case 'monitor-connect':ctx.go('monitor','connect');break;
        case 'monitor-machine':ctx.go('monitor','machines/'+localMachine);break;
        case 'monitor-plan':ctx.go('monitor','optimization/planner');break;
        case 'guide-settings':
          if(view!=='settings'){go('settings','connection');break;}
          connectionOpen=true;render();focusConnection();break;
        case 'open-connection':connectionOpen=true;render();focusConnection();break;
        case 'fill-connection':connectionDraft=store.connectionLine();render();focusConnection();break;
        case 'connect-server':submitConnection();break;
      }
    }
    function refocus(action,id="") {
      [...root.querySelectorAll("button[data-act]")].find(button=>button.dataset.act===action && (button.dataset.id||"")===id)?.focus({preventScroll:true});
    }
    function change(event) {
      const el=event.target;
      if(el.id==="cl-severity") {severity=el.value;journalSelection.clear();render();root.querySelector("#cl-severity")?.focus();return;}
      if(el.id==="cl-selected-only") {selectedOnly=el.checked;journalSelection.clear();render();root.querySelector("#cl-selected-only")?.focus();return;}
      if(el.id==='cl-versions-task'||el.id==='cl-restore-source-path'||el.name==='restore-from') {
        if(el.id==='cl-versions-task') restoreTask=el.value;
        else if(el.id==='cl-restore-source-path') restoreSourcePath=el.value;
        else restoreSource=el.value;
        restoreSearched=false;selectedCopy='';render();return;
      }
      if(el.name==='restore-version') {selectedCopy=el.value;lastCopy=el.value;return;}
      if(el.name==='restore-to') {restoreMode=el.value;render();if(restoreMode==='folder') root.querySelector('#cl-restore-target')?.focus();return;}
      if(el.id==='cl-restore-target') {restoreTarget=el.value;return;}
      if(el.id==='cl-existing') {restoreExisting=el.value;return;}
      if(settingsDraft && el.dataset.option) settingsDraft[el.dataset.option]=el.checked;
      if(settingsDraft && el.name && el.closest('.cw-settings')) settingsDraft[el.name]=el.type==='number'?Number(el.value):el.value;
    }
    function inputConnection(event){
      if(event.target.id==='cl-connection-line') {
        event.target.setCustomValidity('');
        // Never save a pasted private connection string to the demo or its settings.
        connectionDraft=event.target.value===store.connectionLine()?store.connectionLine():'';
      }
    }
    let drag = null;
    function applyDivider(which, value) {
      const area = root.querySelector('.cl-work');
      if (!area) return;
      if (which === 'card') {
        cardWidth = Math.max(220, Math.min(Math.floor(area.clientWidth*.68), Math.round(value)));
        area.style.setProperty('--cw-card-width', cardWidth+'px');
      } else {
        upperHeight = Math.max(175, Math.min(540, Math.round(value)));
        area.style.setProperty('--cw-upper-height',upperHeight+'px');
        area.style.setProperty('--cw-bottom-height',Math.max(140,650-upperHeight)+'px');
      }
      root.querySelector('[data-divider="'+which+'"]')?.setAttribute('aria-valuenow',String(which==='card'?cardWidth:upperHeight));
    }
    function pointerDown(event) {
      const el=event.target.closest('[data-divider]');
      if (!el || event.button!==0) return;
      const upper=root.querySelector('.cw-upper'),card=root.querySelector('.cw-card');
      const which=el.dataset.divider;
      drag={el,which,id:event.pointerId,x:event.clientX,y:event.clientY,size:which==='card'?card.clientWidth:upper.clientHeight};
      el.setPointerCapture?.(event.pointerId);event.preventDefault();
    }
    function pointerMove(event) {
      if(!drag||drag.id!==event.pointerId)return;
      applyDivider(drag.which,drag.which==='card'?drag.size+drag.x-event.clientX:drag.size+event.clientY-drag.y);
    }
    function pointerUp(event) {
      if(!drag||event.pointerId!==drag.id)return;
      drag.el.releasePointerCapture?.(drag.id);drag=null;
    }
    function dismissMenu(event) {
      if (!menu || event.target.closest('.cw-pop, .cw-menu, [data-act=journal-row]')) return;
      menu='';root.querySelector('.cw-menu')?.remove();
    }
    function doubleClick(event) {
      if(dialog || disposeEditor) return;
      const row=event.target.closest('tr[data-row-id]');
      if(row) startEditor(row.dataset.rowId);
      const run=event.target.closest('tr[data-run-id]');
      if(run) runLog(run.dataset.runId);
    }
    function pairAction(event) {
      const {taskId,action}=event.detail;
      if(disposeEditor || dialog || !localTasks(store.read()).some(task=>task.id===taskId))return;
      selectedTask=taskId;
      if(action==='run'){
        bottom='progress';
        startRun(taskId);
      }else if(action==='schedule'){
        startEditor(taskId,false,true);
      }
    }
    function startGuide() {
      guide={step:0,done:Array(lessonNames.length).fill(false)};
      notice='';menu='';
      store.disconnectWorkstation();
      if(view!=='tasks'){
        go('tasks');
        return;
      }
      render();
      refocus('new');
    }
    function keyboard(event) {
      if(event.key==='Enter' && event.target.id==='cl-connection-line') {event.preventDefault();submitConnection();return;}
      if(event.key==='Escape') {
        if(dialog) {event.preventDefault();closeDialog();}else if(menu) {event.preventDefault();const act=menu==='more'?'more':menu+'-menu';menu='';render();refocus(act);}else if(view==='settings'||view==='restore'){event.preventDefault();go('tasks');}
        return;
      }
      if(dialog || disposeEditor) return;
      const divider=event.target.closest('[data-divider]');
      if(divider && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
        event.preventDefault();
        const which=divider.dataset.divider;
        if(which==='card' && ['ArrowLeft','ArrowRight'].includes(event.key)) applyDivider(which,root.querySelector('.cw-card').clientWidth+(event.key==='ArrowLeft'?12:-12));
        if(which==='height' && ['ArrowUp','ArrowDown'].includes(event.key)) applyDivider(which,root.querySelector('.cw-upper').clientHeight+(event.key==='ArrowUp'?-12:12));
        return;
      }
      const row=event.target.closest('[data-row-id]');
      if(row && event.key==='Delete'){event.preventDefault();root.querySelector('[data-act=remove]:enabled')?.click();return;}
      if(row && event.key==='Enter'){event.preventDefault();startEditor(row.dataset.rowId);}
      if(event.altKey && event.key.toLowerCase()==='p'){event.preventDefault();root.querySelector('[data-act=card]')?.click();}
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='c' && event.target.closest('.cw-bottom-body') && journalSelection.size) {
        event.preventDefault();copyLogText(journalText());
      }
    }
    root.addEventListener('click',click);root.addEventListener('change',change);
    root.addEventListener('dblclick',doubleClick);root.addEventListener('keydown',keyboard);
    root.addEventListener('custos-tutorial',startGuide);
    root.addEventListener('custos-task-action',pairAction);
    root.addEventListener('input',inputConnection);
    document.addEventListener('pointerdown',dismissMenu);
    root.addEventListener('contextmenu',journalMenu);
    root.addEventListener('pointerdown',pointerDown);root.addEventListener('pointermove',pointerMove);
    root.addEventListener('pointerup',pointerUp);root.addEventListener('pointercancel',pointerUp);
    refreshMounted=render;
    const unsubscribe=store.subscribe(render);
    render();
    if(connectionOpen)queueMicrotask(()=>{if(!disposed)focusConnection();});
    return ()=>{
      disposed=true;unsubscribe();if(refreshMounted===render)refreshMounted=null;
      root.removeEventListener("click",click);root.removeEventListener("change",change);
      root.removeEventListener("keydown",keyboard);
      root.removeEventListener("dblclick",doubleClick);
      root.removeEventListener("custos-tutorial",startGuide);
      root.removeEventListener("custos-task-action",pairAction);
      document.removeEventListener('pointerdown',dismissMenu);
      root.removeEventListener('contextmenu',journalMenu);
      root.removeEventListener('input',inputConnection);
      root.removeEventListener('pointerdown',pointerDown);root.removeEventListener('pointermove',pointerMove);
      root.removeEventListener('pointerup',pointerUp);root.removeEventListener('pointercancel',pointerUp);
      disposeEditor?.();
      if(dialog?.open && typeof dialog.close==="function")dialog.close();
      dialog?.remove();dialog=null;
    };
  }
  window.CustosClientLab={mount,reset,closeTutorial(){guide=null;}};
})();
