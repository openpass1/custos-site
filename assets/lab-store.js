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
    {id:'office-invoices',machineId:workstation,name:'Office invoices',source:folders[1],destination:'\\\\NAS-01\\Backup\\Invoices',time:'22:40',duration:18,size:146},
    {id:'office-projects-weekly',machineId:workstation,name:'Weekly project archive',source:folders[0],destination:'D:\\Backups\\Projects',schedule:'weekly',weekday:5,time:'20:30',duration:40,size:624},
    {id:'studio-deliverables',machineId:'design',name:'Studio deliverables',source:'/Users/studio/Deliverables',destination:'\\\\NAS-01\\Backup\\Deliverables',time:'00:50',duration:22,size:225},
    {id:'studio-reference',machineId:'design',name:'Studio reference library',source:'/Users/studio/Reference',destination:'/Volumes/Backup/Studio',schedule:'weekly',weekday:6,time:'20:00',duration:35,size:440},
    {id:'server-configuration',machineId:'files',name:'Server configuration',source:'/srv/config',destination:'/backup/config',time:'03:10',duration:12,size:56},
    {id:'server-exports',machineId:'files',name:'Application exports',source:'/srv/exports',destination:'\\\\NAS-01\\Backup\\Exports',time:'02:55',duration:25,size:192},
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
  function files(source, age = 0) {
    const estimate = age === 0 ? 184500 : age === 1 ? 171000 : 163250;
    const groups = [
      [['Estimate.csv', 'item,amount\nMaterials,' + estimate + '\nLabour,76000\n'], ['Notes.txt','Deliver the approved estimate to the project office.\n'], ['Brief.md','# North office\n\nRenovation of the north office.\n'], ['Invoices/Invoice.csv','item,quantity,unit_price\nPanels,12,3500\n']],
      [['Ledger.csv','account,debit,credit\nOffice,12500,0\n'], ['Reports/Summary.txt','Operating expenses for the month.\n']],
      [['Handbook.md','# Office handbook\n\nKeep one verified copy on the NAS.\n'], ['Notes.txt','Office documentation and handover notes.\n']]
    ];
    const normalized = String(source).replaceAll('\\', '/').replace(/\/$/, '').toLowerCase();
    const index = folders.findIndex(folder => {
      const prefix = folder.replaceAll('\\', '/').toLowerCase();
      return normalized === prefix || normalized.startsWith(prefix + '/');
    });
    const relative = index < 0 ? '' : normalized.slice(folders[index].length + 1);
    const group = groups[index < 0 ? remoteSamples[normalized] : index] || [];
    return group.filter(([path]) => !relative || path.toLowerCase() === relative || path.toLowerCase().startsWith(relative + '/'))
      .map(([path, content]) => {
        if (relative) path = path.toLowerCase() === relative ? path.split('/').pop() : path.slice(relative.length + 1);
        return {path, content, size:new TextEncoder().encode(content).length};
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
  function taskFiles(task, age = 0) {
    const sources = task.sources ?? [task.source];
    const excludedDirs = String(task.excludeDirs || '').split(/[;\n]+/).map(dir => dir.trim().replaceAll('\\', '/').replace(/\/$/, '').toLowerCase()).filter(Boolean);
    const entries = new Map();
    for (const source of sources) {
      const base = source.replaceAll('\\', '/').replace(/\/$/, '');
      const name = base.split('/').pop();
      for (const file of files(source, age)) {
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
      for (const issue of state.issues) if (issue.taskId === task.id && issue.kind === 'failed') issue.closed = true;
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
      {id:workstation,name:'OFFICE-PC',os:'Windows 11',connected:false,online:false,allowRemote:true},
      {id:'design',name:'STUDIO-MAC',os:'macOS',online:true,allowRemote:true},
      {id:'files',name:'FILES-01',os:'Linux',online:true,allowRemote:true}
    ];
    const tasks = [
      {id:'office-docs',machineId:workstation,name:'Office documents',source:folders[0],destination:'\\\\NAS-01\\Backup\\Office',time:'23:00',duration:90,size:624},
      {id:'office-accounts',machineId:workstation,name:'Monthly accounts',source:folders[1],destination:'D:\\Backups\\Finance',schedule:'monthly',monthday:1,time:'19:30',type:'differential',duration:8,size:87},
      {id:'office-handbook',machineId:workstation,name:'Office handbook',source:folders[2],destination:'D:\\Backups\\Office',schedule:'manual',time:'00:00',type:'incremental',enabled:false,format:'zip',duration:2,size:21},
      {id:'cad',machineId:'design',name:'Design drawings',source:'/Users/studio/Drawings',destination:'\\\\NAS-01\\Backup\\Design',time:'23:45',duration:60,size:890},
      {id:'shares',machineId:'files',name:'Shared folders',source:'/srv/share',destination:'\\\\NAS-01\\Backup\\Shares',time:'01:50',duration:50,size:345}
    ].map(seedTask);
    const state = {version:1,connectionRevision:1,generation:id(),machines,tasks,runs:[],copies:[],restored:[],issues:[],history:[],settings:{windowStart:'22:00',windowEnd:'04:00'}};
    seedRuns(state,tasks);
    extendFleet(state);
    return state;
  }
  function seedTask(task) {
    return {type:'full',schedule:'daily',format:'7z',verify:true,enabled:true,filters:'',level:5,weekday:1,monthday:1,...task};
  }
  function seedRuns(state,tasks) {
    // A morning-after fleet view. Keep the latest seed occurrence in the past.
    const now = new Date();
    for (let age=6; age>=0; age--) {
      tasks.forEach(task => {
        const [h,m] = task.time.split(':').map(Number);
        const date = new Date(now);
        date.setHours(h,m,0,0);
        if (date > now) date.setDate(date.getDate()-1);
        date.setDate(date.getDate()-age);
        if (!task.enabled || (task.schedule === 'monthly' && date.getDate() !== task.monthday)
            || (task.schedule === 'weekly' && (date.getDay() || 7) !== task.weekday)) return;
        record(state,task,age === 0 && task.id === 'cad' ? 'failed' : 'success',date.toISOString(),age);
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
  function clearWorkstationConnection(state) {
    const machine = state.machines.find(m => m.id === workstation);
    if (machine) {
      machine.connected = false;
      machine.online = false;
      delete machine.lastSeen;
    }
    delete state.lastReport;
  }
  function create(lang) {
    // Limit this dataset to this site, including project sites under owner.github.io.
    const prefix = location.pathname.replace(/\/(?:ru|en)\/(?:demo|client|monitor)(?:\/index\.html|\/)?$/, '');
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
    let persistent = true;
    function load() {
      if (!persistent) return null;
      try { return parse(localStorage.getItem(key)); } catch { persistent = false; return null; }
    }
    let state = load() || initial();
    extendFleet(state);
    function write(value) {
      state = value;
      if (persistent) {
        try { localStorage.setItem(key,JSON.stringify(value)); } catch { persistent = false; }
      }
    }
    write(state);
    function notify() { for (const fn of [...listeners]) fn(); }
    function monitorRead() {
      const current = clone(load() || state);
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
    window.addEventListener('storage',e => {
      if (e.key !== key && e.key !== null) return;
      const next = parse(e.newValue) || initial();
      if (next.generation !== state.generation) progress = null;
      state = next;
      notify();
    });
    return {read:()=>clone(load() || state),update,monitorRead,id,files,taskFiles,sources:()=>[...folders],matches,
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
  window.CustosLabStore={create};
})();
