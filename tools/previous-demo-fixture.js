/* Test-only adapter to replay operations from the previous demo and verify
 * existing saved fleets. Current lessons run through the application UI. */
(() => {
  'use strict';
  const OFFICE = 'office-docs';
  const EXTRA = 'D:\\Backups\\Office';

  function create(lang, options) {
    const store = window.CustosLabStore.create(lang,options);

    function notes() {
      const byVersion = new Map();
      for (const copy of store.read().copies) {
        if (copy.taskId !== OFFICE) continue;
        const file = copy.files.find(item => item.path === 'Notes.txt' && item.noteVersion != null);
        // Keep exactly one example of each edit, including after a run with two targets.
        if (file && !byVersion.has(file.noteVersion)) {
          byVersion.set(file.noteVersion, {...file, copyId:copy.id, date:copy.date});
        }
      }
      return [...byVersion.values()].sort((a,b) => a.noteVersion-b.noteVersion);
    }

    function restore(copyId) {
      const file = notes().find(entry => entry.copyId === copyId);
      if (!file) return null;
      const date = new Date(file.date);
      const day = [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
      const base = 'C:\\RestoreTest\\' + day;
      return store.update(s => {
        if (!s.copies.some(copy => copy.id === copyId)) return null;
        let folder = base;
        // A repeat should never overwrite a file the visitor already restored.
        for (let i=2; ; i++) {
          const prior = s.restored.find(item => item.folder === folder && item.path === file.path);
          if (!prior) break;
          if (prior.copyId === copyId && prior.content === file.content) return prior;
          folder = base+' ('+i+')';
        }
        const item = {id:store.id(),machineId:'workstation',copyId,taskId:OFFICE,folder,
          path:file.path,size:file.size,content:file.content,date:new Date().toISOString(),sourceDate:file.date};
        s.restored.push(item);
        return item;
      });
    }

    function download(restoredId) {
      const item = store.read().restored.find(f => f.id === restoredId && f.taskId === OFFICE && f.path === 'Notes.txt');
      if (!item) return false;
      const url = URL.createObjectURL(new Blob([item.content], {type:'text/plain;charset=utf-8'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = item.path;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      return true;
    }

    function missed() {
      const s = store.monitorRead();
      const issue = s.issues.find(i => i.taskId === 'shares' && i.kind === 'missed');
      const task = s.tasks.find(q => q.id === 'shares');
      const machine = s.machines.find(m => m.id === task?.machineId);
      if (!issue || !task || !machine) return null;
      const slot = new Date(issue.slotAt);
      return {taskId:task.id,machine:machine.name,online:machine.online,
        time:[slot.getHours(),slot.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':'),
        slotAt:issue.slotAt,closed:issue.closed,closedAt:issue.closedAt,runId:issue.closedRunId};
    }

    function retry() {
      const problem = missed();
      if (!problem?.online) return null;
      const id = problem.closed ? problem.runId : store.run(problem.taskId);
      return store.read().runs.find(r => r.id === id) || null;
    }

    function duplicate() {
      const target = store.update(s => {
        const task = s.tasks.find(q=>q.id===OFFICE);
        if (!task || !task.enabled || !store.taskFiles(task).length) return false;
        const paths = task.destinations?.length ? task.destinations : [task.destination];
        if (paths[0] !== '\\\\NAS-01\\Backup\\Office' || paths.length>2) return false;
        if (paths.length === 2) return paths[1] === EXTRA;
        task.destinations = [...paths, EXTRA];
        return true;
      });
      if (!target) return null;
      const id = store.run(OFFICE,'success',{local:true});
      return store.read().runs.find(r=>r.id===id) || null;
    }

    const {DAY,minutes,time,localToday,editable,makeRule,slots,preparedPrefs,clockValid,
      remember,setTime,restorable} = window.CustosLabStore.planner;
    const ids = [OFFICE, 'cad', 'shares'];

    function draft(state, times) {
      const tasks = slots(state).filter(q => q.enabled && ['daily','weekly','monthly'].includes(q.schedule));
      const rows = ids.map(id=>tasks.find(q=>q.id===id)).filter(Boolean);
      const others = tasks.filter(q=>!rows.includes(q));
      const {start,span} = preparedPrefs(state);
      const inWindow = (q,value) => clockValid(value) &&
        (span === DAY || (minutes(value)-start+DAY)%DAY + q.duration <= span);
      const group = state.settings.storageAliases?.['nas-01'] || 'nas-01';
      const onNAS = q=>q.hosts.includes(group);
      const history = state.history.find(h=>h.practice === 'nas');
      const applied = !!history && !!restorable(state, history);
      const conflict = makeRule(tasks,localToday());
      const proposed = new Map();
      const value = q=>proposed.get(q.id) ?? q.time;
      // Unselected tasks stay put, including other start times of these same machines.
      const fixed = [...others];
      for (const q of rows) {
        let next = times?.[q.id] ?? q.time;
        if (!times && !applied) {
          // Keep the file server's slot if the new neighbours leave room.
          const fits = t=>inWindow(q,t) && !conflict(q,minutes(t),value,fixed);
          if (q.id !== 'shares' || !fits(next)) {
            for (let offset=0; offset<span; offset+=5) {
              const candidate = time(start+offset);
              if (fits(candidate)) { next=candidate; break; }
            }
          }
        }
        proposed.set(q.id,next);
        fixed.push(q);
      }
      const describe = q=>({
        taskId:q.id,machine:state.machines.find(m=>m.id===q.machineId)?.name,
        name:store.label(q.name),time:q.time,duration:q.duration,to:value(q),
        from:(applied && history.changes.find(c=>c.taskId===q.id)?.from) || q.time
      });
      const valid = rows.length===ids.length && rows.every(q=>editable(state,q) && onNAS(q) &&
        q.duration>0 && inWindow(q,value(q)) && !conflict(q,minutes(value(q)),value));
      return {
        rows:rows.map(describe), neighbors:others.filter(onNAS).map(describe),
        applied,valid,canApply:valid && rows.some(q=>value(q)!==q.time),canUndo:applied,
        windowStart:time(start),windowEnd:time(start+span)
      };
    }

    function plan(times) {
      return draft(store.monitorRead(),times);
    }

    function applyPlan(times) {
      const ok = store.update(state => {
        const preview = draft(state,times);
        if (!preview.canApply) return false;
        const changes = preview.rows.filter(row=>row.to!==row.time).map(row=>({
          taskId:row.taskId,slot:0,from:row.time,to:row.to
        }));
        for (const change of changes) setTime(state,change,change.to);
        remember(state,changes).practice = 'nas';
        return true;
      });
      return ok ? plan({}) : null;
    }

    function undoPlan() {
      const ok = store.update(state => {
        const entry = state.history.find(h=>h.practice === 'nas');
        if (!restorable(state,entry)) return false;
        for (const change of entry.changes) setTime(state,change,change.from);
        state.history = state.history.filter(h=>h.id!==entry.id);
        return true;
      });
      return ok ? plan({}) : null;
    }

    return {store,notes,restore,download,duplicatePath:()=>EXTRA,duplicate,missed,retry,plan,applyPlan,undoPlan};
  }
  window.CustosPracticeStore = {create};
})();
