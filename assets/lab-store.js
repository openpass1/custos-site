/* A visitor's sample fleet. All I/O is confined to this browser. */
(() => {
  'use strict';
  const workstation = 'workstation';
  const connectionLine = 'https://monitor.example.invalid#DEMO0-DEMO0-DEMO0-DEMO0-DEMO0#DE00-0000-0000-0000';
  const reportedLists = ['tasks','runs','copies','issues'];
  const folders = ['C:\\Office\\Projects', 'C:\\Office\\Finance', 'C:\\Office\\Documents'];
  const remoteSamples = {'/users/studio/drawings':0,'/users/studio/deliverables':0,'/users/studio/reference':2,
    '/srv/share':0,'/srv/config':2,'/srv/exports':1};
  const additionalTasks = [
    {id:'office-invoices',machineId:workstation,name:'Office invoices',source:folders[1],destination:'\\\\NAS-01\\Backup\\Invoices',time:'22:00',duration:18,size:146},
    {id:'office-projects-weekly',machineId:workstation,name:'Weekly project archive',source:folders[0],destination:'D:\\Backups\\Projects',schedule:'weekly',weekday:5,time:'20:30',duration:40,size:624},
    {id:'studio-deliverables',machineId:'design',name:'Studio deliverables',source:'/Users/studio/Deliverables',destination:'\\\\NAS-01\\Backup\\Deliverables',time:'02:55',duration:22,size:225},
    {id:'studio-reference',machineId:'design',name:'Studio reference library',source:'/Users/studio/Reference',destination:'/Volumes/Backup/Studio',schedule:'weekly',weekday:6,time:'20:00',duration:35,size:440},
    {id:'server-configuration',machineId:'files',name:'Server configuration',source:'/srv/config',destination:'/backup/config',time:'04:10',duration:12,size:56},
    {id:'server-exports',machineId:'files',name:'Application exports',source:'/srv/exports',destination:'\\\\NAS-01\\Backup\\Exports',time:'03:30',duration:25,size:192},
    {id:'server-retention',machineId:'files',name:'Monthly share archive',source:'/srv/share',destination:'/backup/monthly',schedule:'monthly',monthday:1,time:'04:30',duration:66,size:345}
  ];
  const words = {
    'Office documents': 'Рабочие документы', 'Design drawings': 'Чертежи', 'Shared folders': 'Общие папки',
    'Task started': 'Задание запущено', 'Source scanned': 'Источник просканирован',
    'Archive written': 'Архив записан', 'Backup verified': 'Проверка копии выполнена',
    'Backup complete': 'Копирование завершено', 'Connection to storage lost': 'Потеряна связь с хранилищем',
    'Monthly accounts': 'Ежемесячная бухгалтерия', 'Office handbook': 'Справочник офиса',
    'Office invoices': 'Счета офиса', 'Weekly project archive': 'Недельный архив проектов',
    'Studio deliverables': 'Готовые материалы студии', 'Studio reference library': 'Библиотека студии',
    'Server configuration': 'Настройки сервера', 'Application exports': 'Выгрузки приложений',
    'Monthly share archive': 'Месячный архив общих папок',
    'Stopped by user': 'Прервано пользователем', 'No files matched the filter': 'Нет файлов, соответствующих фильтру'
  };
  const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  const clone = value => JSON.parse(JSON.stringify(value));
  const notes = {
    ru: ['Проверить освещение у входа.', 'Проверить освещение у входа.\nПосадить три липы у пруда.', 'Проложить дорожку к пруду.'],
    en: ['Check the lights at the entrance.', 'Check the lights at the entrance.\nPlant three lindens by the pond.', 'Lay a path to the pond.']
  };
  const encoder = new TextEncoder();
  function noteText(version, lang) {
    return (lang === 'ru' ? 'Проект парка' : 'Park project') + '\n' + notes[lang][version] + '\n';
  }
  // Only the park notes change between versions. Keep file names stable across languages.
  const sampleGroups = [
    [
      ['Plan.csv', 'area,trees\nPond,3\nEntrance,5\n', 'участок,деревья\nПруд,3\nВход,5\n'],
      ['Notes.txt'],
      ['Brief.md', '# North park\n\nRenewal of the north park.\n', '# Северный парк\n\nПроект благоустройства Северного парка.\n'],
      ['Invoices/Invoice.csv', 'item,quantity\nPanels,12\n', 'товар,количество\nПанели,12\n']
    ],
    [
      ['Ledger.csv', 'area,plants\nGarden,125\n', 'участок,растения\nСад,125\n'],
      ['Reports/Summary.txt', 'Planting plan for this month.\n', 'План посадок на этот месяц.\n']
    ],
    [
      ['Handbook.md', '# Office handbook\n\nKeep one verified copy on the NAS.\n', '# Справочник офиса\n\nХраните одну проверенную копию на NAS.\n'],
      ['Notes.txt', 'Office documentation and handover notes.\n', 'Документы офиса и заметки для передачи дел.\n']
    ]
  ];
  // Previously saved demo backups also contain the original English sample text.
  const sampleRu = new Map(sampleGroups.flat().filter(([,en])=>en).map(([,en,ru])=>[en,ru]));
  function capacity(machineId, path) {
    // All values are in MiB, as in the Monitor storage inventory.
    if (/^(?:\/\/|smb:\/\/)nas-01(?:\/|$)/i.test(String(path).replaceAll('\\','/'))) return {total:2097152,free:844800};
    if (machineId === workstation && /^d:[\\/]/i.test(path)) return {total:245760,free:81920};
    return null;
  }
  function files(source, age = 0, lang = 'en') {
    const version = Math.min(2,age);
    const normalized = String(source).replaceAll('\\', '/').replace(/\/$/, '').toLowerCase();
    const index = folders.findIndex(folder => {
      const prefix = folder.replaceAll('\\', '/').toLowerCase();
      return normalized === prefix || normalized.startsWith(prefix + '/');
    });
    const relative = index < 0 ? '' : normalized.slice(folders[index].length + 1);
    const group = sampleGroups[index < 0 ? remoteSamples[normalized] : index] || [];
    return group.filter(([path]) => !relative || path.toLowerCase() === relative || path.toLowerCase().startsWith(relative + '/'))
      .map(([path, en, ru]) => {
        const content = en == null ? noteText(version,lang) : lang==='ru' ? ru : en;
        if (relative) path = path.toLowerCase() === relative ? path.split('/').pop() : path.slice(relative.length + 1);
        const file = {path, content, size:encoder.encode(content).length};
        if (en == null) file.noteVersion = version;
        return file;
      });
  }
  function matches(path, filters) {
    const specs = String(filters || '').split(/[;,\n]/).map(s => s.trim()).filter(Boolean);
    if (!specs.length) return true;
    return specs.some(spec => {
      const normalized = spec.replaceAll('\\', '/');
      const pattern = Array.from(normalized, ch => ch === '*' ? '.*' : ch === '?' ? '.' :
        ('^$\\.[]{}()+|'.includes(ch) ? '\\' + ch : ch)).join('');
      return new RegExp('^' + pattern + '$', 'i').test(normalized.includes('/') ? path : path.split('/').pop());
    });
  }
  function taskFiles(task, age = 0, lang = 'en') {
    const sources = task.sources ?? [task.source];
    const excludedDirs = String(task.excludeDirs || '').split(/[;\n]+/).map(dir => dir.trim().replaceAll('\\', '/').replace(/\/$/, '').toLowerCase()).filter(Boolean);
    const entries = new Map();
    for (const source of sources) {
      const base = source.replaceAll('\\', '/').replace(/\/$/, '');
      const name = base.split('/').pop();
      for (const file of files(source, age, lang)) {
        const isSingle = base.toLowerCase().endsWith('/' + file.path.toLowerCase());
        const full = isSingle ? base : base + '/' + file.path;
        const dirs = full.toLowerCase().split('/').slice(0, -1);
        if (task.recursion?.[source] === false && file.path.includes('/')) continue;
        if (!matches(file.path, task.filters) || (task.exclude?.trim() && matches(file.path, task.exclude))) continue;
        if (excludedDirs.some(dir => dirs.includes(dir) || ('/' + dirs.join('/') + '/').includes('/' + dir.replace(/^\/+/, '') + '/'))) continue;
        const path = (task.keepTopDir || sources.length > 1) && !isSingle ? name + '/' + file.path : file.path;
        if (!entries.has(path)) entries.set(path, {...file, path});
      }
    }
    return [...entries.values()];
  }
  function record(state, task, status, date, age = 0, trigger = 'schedule') {
    const runId = id(), list = taskFiles(task, age);
    const targets = task.destinations ?? [task.destination];
    const ok = status === 'success';
    const number = state.runs.filter(run => run.taskId === task.id && run.status === 'success').length + 1;
    const every = task.verifyRuns ?? (task.verify ? 1 : 0);
    const verified = ok && every > 0 && number % every === 0;
    const log = ['Task started','Source scanned'];
    if (ok) {
      if (!list.length) log.push('No files matched the filter');
      log.push('Archive written');
      if (verified) log.push('Backup verified');
      log.push('Backup complete');
    } else log.push(status === 'cancelled' ? 'Stopped by user' : 'Connection to storage lost');
    state.runs.unshift({id:runId, taskId:task.id,machineId:task.machineId,taskName:task.name,startedAt:date,status,
      type:task.type, trigger, sourceBytes:Math.round((task.size || 0) * 1048576), duration:ok ? task.duration : 1, size:ok && list.length ? task.size : 0, log, verified, destinations:[...targets], destination:targets[0]});
    if (ok) {
      for (const destination of targets) {
        state.copies.unshift({id:id(),taskId:task.id,taskName:task.name,machineId:task.machineId,runId,date,files:list,destination});
      }
      for (const issue of state.issues) {
        if (issue.closed || issue.taskId !== task.id || (issue.slotAt && issue.slotAt > date)) continue;
        issue.closed = true;
        issue.closedRunId = runId;
        issue.closedAt = date;
      }
    } else if (status === 'failed') {
      const prior = state.issues.find(i => i.taskId === task.id && i.kind === 'failed' && !i.closed);
      if (prior) {
        prior.runId = runId;
        if (state.seenProblems) state.seenProblems = state.seenProblems.filter(id => id !== prior.id);
        if (state.readNotices) state.readNotices = state.readNotices.filter(id => id !== prior.id);
      }
      else state.issues.unshift({id:id(),machineId:task.machineId,taskId:task.id,runId,kind:'failed',closed:false});
    }
    return runId;
  }
  function initial() {
    const machines = [
      {id:workstation,name:'OFFICE-PC',os:'Windows 11',agentVersion:'1.7.0',connected:true,online:true,allowRemote:true},
      {id:'design',name:'STUDIO-MAC',os:'macOS',agentVersion:'1.7.0',online:true,allowRemote:true},
      {id:'files',name:'FILES-01',os:'Linux',agentVersion:'1.7.0',online:true,allowRemote:true}
    ];
    const tasks = [
      {id:'office-docs',machineId:workstation,name:'Office documents',source:folders[0],destination:'\\\\NAS-01\\Backup\\Office',time:'23:00',duration:90,size:624},
      {id:'office-accounts',machineId:workstation,name:'Monthly accounts',source:folders[1],destination:'D:\\Backups\\Finance',schedule:'monthly',monthday:1,time:'19:30',type:'differential',duration:8,size:87},
      {id:'office-handbook',machineId:workstation,name:'Office handbook',source:folders[2],destination:'D:\\Backups\\Office',schedule:'manual',time:'00:00',type:'incremental',enabled:false,format:'zip',duration:2,size:21},
      {id:'cad',machineId:'design',name:'Design drawings',source:'/Users/studio/Drawings',destination:'\\\\NAS-01\\Backup\\Design',time:'23:45',duration:60,size:890},
      {id:'shares',machineId:'files',name:'Shared folders',source:'/srv/share',destination:'\\\\NAS-01\\Backup\\Shares',time:'01:50',duration:50,size:345}
    ].map(seedTask);
    const state = {version:1,connectionRevision:1,practiceRevision:1,generation:id(),machines,tasks,runs:[],copies:[],restored:[],issues:[],history:[],settings:{windowStart:'22:00',windowEnd:'04:00'}};
    seedRuns(state,tasks);
    extendFleet(state);
    return state;
  }
  function seedTask(task) {
    return {type:'full',schedule:'daily',format:'7z',verify:true,enabled:true,filters:'',level:5,weekday:1,monthday:1,...task};
  }
  function missedSlot(task, date) {
    // A missed slot is an expectation, never a run or a backup set.
    return {id:id(),machineId:task.machineId,taskId:task.id,kind:'missed',
      slotAt:date.toISOString(),openedAt:new Date(date.getTime()+15*60000).toISOString(),closed:false};
  }
  function seedRuns(state,tasks) {
    // Fill Monitor’s 30-day heatmap without inventing reports in the future.
    const now = new Date();
    for (let age=29; age>=0; age--) {
      tasks.forEach(task => {
        const [h,m] = task.time.split(':').map(Number);
        const date = new Date(now);
        date.setHours(h,m,0,0);
        if (date.getTime() + (task.id==='shares' ? 15*60000 : 0) > now.getTime()) date.setDate(date.getDate()-1);
        date.setDate(date.getDate()-age);
        if (!task.enabled || (task.schedule === 'monthly' && date.getDate() !== task.monthday)
            || (task.schedule === 'weekly' && (date.getDay() || 7) !== task.weekday)) return;
        if (age === 0 && task.id === 'shares') {
          state.issues.unshift(missedSlot(task,date));
        } else record(state,task,'success',date.toISOString(),age);
      });
    }
    state.runs.sort((a,b) => b.startedAt.localeCompare(a.startedAt));
    state.copies.sort((a,b) => b.date.localeCompare(a.date));
  }
  function extendFleet(state) {
    if (state.settings.expandedFleet) return;
    const tasks = additionalTasks.filter(task => state.machines.some(machine => machine.id === task.machineId)
      && !state.tasks.some(existing => existing.id === task.id)).map(seedTask);
    seedRuns(state,tasks);
    state.tasks.push(...tasks);
    if (state.lastReport) {
      for (const key of reportedLists) {
        state.lastReport[key].push(...state[key].filter(item=>item.machineId===workstation
          && tasks.some(task=>task.id===(item.taskId || item.id))));
      }
    }
    state.settings.expandedFleet = true;
  }
  function upgradeSamples(state) {
    if (state.practiceRevision) return;
    state.practiceRevision = 1;
    // Keep run IDs, previous restores, manual copies and user-edited tasks intact.
    const scheduledRuns = new Set(state.runs.filter(r=>r.taskId==='office-docs' && r.trigger==='schedule').map(r=>r.id));
    const originals = state.copies.filter(copy=>scheduledRuns.has(copy.runId)).sort((a,b)=>b.date.localeCompare(a.date));
    const versions = [...new Set(originals.map(c=>c.date))];
    for (const copy of originals) {
      const fixture = files(folders[0],versions.indexOf(copy.date));
      const note = copy.files.findIndex(file=>file.path==='Notes.txt' && file.content==='Deliver the approved estimate to the project office.\n');
      if (note<0) continue;
      copy.files[note] = fixture.find(file=>file.path==='Notes.txt');
      const sheet = copy.files.findIndex(file=>file.path==='Estimate.csv');
      if (sheet>=0) copy.files[sheet] = fixture.find(file=>file.path==='Plan.csv');
    }
    const task = state.tasks.find(q=>q.id==='shares');
    if (!task?.enabled || task.time!=='01:50' || task.schedule!=='daily' || task.times?.length ||
        !state.machines.some(m=>m.id===task.machineId && m.online) || state.issues.some(i=>i.kind==='missed')) return;
    const slot = new Date();
    slot.setHours(1,50,0,0);
    if (slot.getTime()+15*60000>Date.now()) slot.setDate(slot.getDate()-1);
    // Never call a slot missed if a visited demo already has a report for it.
    if (!state.runs.some(r=>r.taskId===task.id && r.startedAt>=slot.toISOString())) {
      state.issues.unshift(missedSlot(task,slot));
    }
  }
  function clearWorkstationConnection(state) {
    const machine = state.machines.find(m => m.id === workstation);
    if (machine) {
      machine.connected = false;
      machine.online = false;
      delete machine.lastSeen;
    }
    delete state.lastReport;
  }
  // The Monitor planner and the short exercise use the same collision and history rules.
  const DAY = 1440;
  const DAY_MS = 86400000;
  const GAP = 10;
  const HORIZON = 90;
  const minutes = value => {
    const [hour, minute] = String(value).split(":").map(Number);
    return hour * 60 + minute;
  };
  const time = value => {
    const n = ((Math.round(value) % DAY) + DAY) % DAY;
    return String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
  };
  const localToday = () => {
    const now = new Date();
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS;
  };
  const storeHost = task => {
    const dest = String(task.destination || "").trim();
    const host = dest.replaceAll("\\", "/").match(/^(?:\/\/|(?:smb|sftp|ftp|https?|s3):\/\/)([^/]+)/i);
    if (host) return host[1].toLowerCase();
    const mount = dest.match(/^\/(?:mnt|media)\/[^/]+/);
    if (mount) return mount[0];
    return null;
  };
  const paths = task => task.destinations?.length ? task.destinations : [task.destination];
  const rawHosts = task => [...new Set(paths(task).map(destination=>storeHost({destination})).filter(Boolean))];
  const shared = (a,b) => (a.hosts || rawHosts(a)).some(host=>(b.hosts || rawHosts(b)).includes(host));
  const starts = task => task.times?.length ? task.times : [task.time];
  function scheduled(task, day) {
    if (!task.enabled || task.schedule === "manual") return false;
    const d = new Date(day * DAY_MS);
    if (task.schedule === "weekly") return (task.weekdays?.length ? task.weekdays : [task.weekday || 1]).map(Number).includes(d.getUTCDay() || 7);
    if (task.schedule === "monthly") {
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth()+1, 0)).getUTCDate();
      return (task.monthdays?.length ? task.monthdays : [task.monthday || 1]).some(n=>d.getUTCDate()===Math.min(n,last));
    }
    return task.schedule === "daily" && (!task.weekdays?.length || task.weekdays.map(Number).includes(d.getUTCDay() || 7));
  }
  function interval(task, start, day) {
    return { task, start: day * DAY + start, end: day * DAY + start + Math.max(1, Number(task.duration) || 1) };
  }
  function separation(a,b) { return Math.max(a.start-b.end,b.start-a.end); }
  function sameTask(a,b) { return (a.taskId||a.id)===(b.taskId||b.id); }
  function storageConflict(a,b) {
    return !sameTask(a.task,b.task) && shared(a.task,b.task) && separation(a,b)<=GAP;
  }
  function conflicts(a,b) {
    return storageConflict(a,b) || (a.task.machineId===b.task.machineId && separation(a,b)<0);
  }
  function editable(state, task) {
    const m = state.machines.find(machine => machine.id === task.machineId);
    return !!(m?.online && m.allowRemote && task.enabled && task.schedule !== "manual");
  }
  // Precompute recurring dates on which any pair can meet. Candidate testing then
  // costs a handful of interval comparisons even for a 90-day forecast.
  function makeRule(tasks, today) {
    const offsets = new Map();
    function pair(a,b) {
      const key = a.id + "|" + b.id;
      if (!offsets.has(key)) {
        const possible = new Set();
        for (let day=today; day<today+HORIZON; day++) {
          if (!scheduled(a,day)) continue;
          for (const delta of [-1,0,1]) if (scheduled(b,day+delta)) possible.add(delta);
          if(possible.size === 3) break;
        }
        offsets.set(key, possible);
      }
      return offsets.get(key);
    }
    return (task,minute,times,others=tasks) => {
      const a = interval(task,minute,0);
      return others.some(other => other.id !== task.id && (other.machineId===task.machineId || shared(other,task))
        && [...pair(task,other)].some(offset => conflicts(a,interval(other,minutes(times(other)),offset))));
    };
  }
  const findTask = (s,id) => s.tasks.find(q=>q.id===id);
  const groupHosts = (s,q) => rawHosts(q).map(host=>s.settings.storageAliases?.[host] || host);
  const slots = s => s.tasks.flatMap(task=>starts(task).map((value,index)=>({...task, taskId:task.id,
    slot:index, id:index ? task.id+"@"+index : task.id, time:value, hosts:groupHosts(s,task)})));
  const preparedPrefs = s => {
    const start = minutes(s.settings.windowStart || "22:00");
    const end = minutes(s.settings.windowEnd || "04:00");
    return {start,span:((end-start+DAY)%DAY)||DAY};
  };
  const clockValid=value=>/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  function remember(draft, changes) {
    const machines=new Set(changes.map(c=>findTask(draft,c.taskId)?.machineId));
    const machineId=machines.size===1?[...machines][0]:null;
    const mark={id:id(),at:new Date().toISOString(),scope:machineId?"machine":"bulk",machineId,changes};
    const items=[mark,...(draft.history||[])];
    let count=0;
    draft.history=items.filter(h=>{
      if(h.scope!==mark.scope || h.machineId!==mark.machineId) return true;
      count++;
      return count<=3;
    });
    return mark;
  }
  function setTime(state,change,value) {
    const q=findTask(state,change.taskId), times=[...starts(q)];
    times[change.slot||0]=value;
    q.times=times;
    q.time=times[0];
  }
  function restorable(s,item) {
    return item?.changes?.length && item.changes.every(c=>{const task=findTask(s,c.taskId);return task && editable(s,task) && starts(task)[c.slot||0]===c.to;});
  }

  function create(lang, {isolated=false} = {}) {
    // Limit this dataset to this site, including project sites under owner.github.io.
    const prefix = location.pathname.replace(/^(.*)\/(?:ru|en)(?:\/.*)?$/, '$1');
    const key = 'custos-demo:v1:' + prefix;
    const listeners = new Set();
    let progress = null;
    function parse(raw) {
      if (!raw) return null;
      try {
        const v=JSON.parse(raw);
        if (v?.version!==1 || !['tasks','machines','copies','runs','restored','issues','history'].every(k=>Array.isArray(v[k])) || !v.settings) return null;
        // Start the revised enrollment lesson without the old connection, keeping its tasks and history.
        if (!v.connectionRevision) {
          clearWorkstationConnection(v);
          v.connectionRevision = 1;
        }
        return v;
      } catch { return null; }
    }
    let persistent = !isolated;
    function load() {
      if (!persistent) return null;
      try { return parse(localStorage.getItem(key)); } catch { persistent = false; return null; }
    }
    let state = load() || initial();
    extendFleet(state);
    upgradeSamples(state);
    function write(value) {
      state = value;
      if (persistent) {
        try { localStorage.setItem(key,JSON.stringify(value)); } catch { persistent = false; }
      }
    }
    write(state);
    function notify() { for (const fn of [...listeners]) fn(); }
    function read() {
      const current = load() || clone(state);
      // Translate the fixture on read. Restored files retain their original bytes.
      for (const copy of current.copies) for (const file of copy.files || []) {
        const text = file.noteVersion != null ? noteText(file.noteVersion,lang)
          : lang === 'ru' ? sampleRu.get(file.content) : undefined;
        if (text == null || text === file.content) continue;
        file.content = text;
        file.size = encoder.encode(text).length;
      }
      return current;
    }
    function monitorRead() {
      const current = read();
      const machine = current.machines.find(m => m.id === workstation);
      if (!machine?.connected) {
        current.machines = current.machines.filter(m => m.id !== workstation);
        for (const key of reportedLists) current[key] = current[key].filter(item => item.machineId !== workstation);
      } else if (current.lastReport && !machine.online) {
        for (const key of reportedLists) current[key] = current[key].filter(x => x.machineId !== workstation)
          .concat(current.lastReport[key]);
        current.runs.sort((a,b) => b.startedAt.localeCompare(a.startedAt));
        current.copies.sort((a,b) => b.date.localeCompare(a.date));
      }
      return current;
    }
    function update(mutator) {
      const draft = clone(load() || state);
      const wasOnline = draft.machines.find(m => m.id === workstation)?.online;
      const previous = wasOnline ? Object.fromEntries(reportedLists.map(key => [key, draft[key].filter(x => x.machineId === workstation)])) : null;
      const result = mutator(draft);
      const machine = draft.machines.find(m => m.id === workstation);
      if (machine?.connected === false) machine.online = false;
      if (!machine?.connected || machine.online) delete draft.lastReport;
      else if (wasOnline) draft.lastReport = clone(previous);
      write(draft);
      notify();
      return result;
    }
    if (!isolated) window.addEventListener('storage',e => {
      if (e.key !== key && e.key !== null) return;
      const next = parse(e.newValue) || initial();
      if (next.generation !== state.generation) progress = null;
      state = next;
      notify();
    });
    return {read,update,monitorRead,id,capacity,
      files:(path,age)=>files(path,age,lang),taskFiles:(task,age)=>taskFiles(task,age,lang),
      sources:()=>[...folders],matches,
      connectionLine:()=>connectionLine,
      disconnectWorkstation() {
        const current = load() || state;
        if (current.machines.find(m => m.id === workstation)?.connected) update(clearWorkstationConnection);
      },
      connectWorkstation(line, {allowRemote} = {}) {
        if (typeof line !== 'string' || line.trim() !== connectionLine) return false;
        return update(draft => {
          const machine = draft.machines.find(m => m.id === workstation);
          if (!machine) return false;
          machine.connected = true;
          machine.online = true;
          if (typeof allowRemote === 'boolean') machine.allowRemote = allowRemote;
          machine.lastSeen = new Date().toISOString();
          return true;
        });
      },
      activeRun() { return progress ? {...progress} : null; },
      setActiveRun(value) { progress = value ? {...value} : null; notify(); },
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      run(taskId,status='success',{local=false}={}) {
        return update(s => {
          const task=s.tasks.find(t=>t.id===taskId);
          if (!task || !['success','cancelled','failed'].includes(status)) return null;
          const machine = s.machines.find(m => m.id === task.machineId);
          if (!(local && task.machineId === workstation) && (!machine?.online || machine.connected === false)) return null;
          return record(s,task,status,new Date().toISOString(),0,local ? 'manual' : 'remote');
        });
      },
      reset() { progress = null; write(initial()); notify(); },
      persistent:()=>persistent,
      label(value) { return lang==='ru' && Object.hasOwn(words,value) ? words[value] : String(value ?? ''); }
    };
  }
  window.CustosLabStore={create,planner:{DAY, DAY_MS, HORIZON, minutes, time, localToday, storeHost, paths, rawHosts, starts,
    scheduled, interval, storageConflict, editable, makeRule, findTask, groupHosts, slots,
    preparedPrefs, clockValid, remember, setTime, restorable}};
})();
