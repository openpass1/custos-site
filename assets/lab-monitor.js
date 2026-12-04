/* A browser-local Monitor. Both products use the lab's shared machines, tasks and reports. */
(() => {
  "use strict";
  const chartUrl=document.currentScript?.src ? new URL("monitor/vendor/chart.umd.min.js",document.currentScript.src).href : "";
  let chartLoader;
  const DAY = 1440;
  const DAY_MS = 86400000;
  const GAP = 10;
  const HORIZON = 90;
  const LOCAL_MACHINE = "workstation";
  const e = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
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
  // Also inspect yesterday and tomorrow: a backup and its safety margin can cross midnight.
  function eventsForDay(tasks, day, value) {
    const entries = [];
    for (const task of tasks) {
      for (let d=day-1; d<=day+1; d++) {
        if (scheduled(task,d)) entries.push(interval(task,minutes(value(task)),d));
      }
    }
    const visible = entries.filter(row => row.start >= day*DAY && row.start < (day+1)*DAY);
    return visible.sort((a,b)=>a.start-b.start).map(row => ({...row, peers:entries.filter(other=>storageConflict(row,other))}));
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
  function nav(t) {
    return [
      ["overview",t("Главная","Home"),"panels-top-left"],
      ["machines",t("Машины","Machines"),"monitor"],
      ["problems",t("Проблемы","Problems"),"triangle-alert"],
      ["runs",t("Запуски","Runs"),"history"],
      ["optimization",t("Оптимизация","Optimization"),"calendar-range"],
      ["settings",t("Настройки","Settings"),"list-checks"]
    ].map(([id,label,icon])=>({id,label,icon}));
  }
  function mount(ctx, route = "overview") {
    const {root, store, lang, t, msg, monitorIcon: glyph} = ctx;
    const w = (key, values) => e(msg(key, values));
    const [rawTab, sub = "", detail = ""] = String(route || "overview").split("/");
    const navItems=nav(t);
    const tab=navItems.find(item=>item.id===rawTab)?.id || "overview";
    const view = ["calendar","planner","duration","verify","settings"].includes(sub) ? sub : sub==="protection"?"verify":"calendar";
    const today = localToday();
    const locale = lang === "ru" ? "ru-RU" : "en-GB";
    const fdate = (d, options) => new Intl.DateTimeFormat(locale,{timeZone:"UTC", ...options}).format(new Date(d*DAY_MS));
    const stamp = iso => {
      if(!iso) return "—";
      const date = new Date(iso);
      return Number.isNaN(+date) ? "—" : date.toLocaleString(locale,{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"});
    };
    const tr = value => store.label(value ?? "");
    const zone=Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const escapeLabel = value => e(tr(value));
    const go = page => ctx.go("monitor",page);
    const title = rawTab==="tasks" ? msg("tasks.list.title") : rawTab==="task" ? t("Карточка задания","Task details") : navItems.find(item=>item.id===tab).label;
    const button = (action, text, value="", cls="secondary", disabled=false, extra="") => '<button type="button" class="'+cls+'" data-action="'+action+'" data-id="'+e(value)+'"'+(disabled?" disabled":"")+" "+extra+">"+text+"</button>";
    const chip = (label, cls) => '<span class="badge badge-'+(cls==='fail'?'bad':cls)+'">'+(cls==='ok'?glyph('ok-fill'):cls==='warn'?glyph('alert-fill'):cls==='fail'?glyph('error-fill'):'')+e(label)+'</span>';
    const routeLink = (path,html,cls="",attrs="") => '<a href="#monitor/'+e(path)+'" class="'+cls+'" '+attrs+'>'+html+'</a>';
    const link = (action,text,id) => {
      const prefix={nav:"",machine:"machines/",task:"task/",run:"runs/",problem:"problems/"}[action];
      return prefix!==undefined ? routeLink(prefix+id,e(text)) : button(action,e(text),id,"link");
    };
    const muted = text => '<p class="note">'+e(text)+'</p>';
    const empty = text => '<div class="empty">'+e(text)+'</div>';
    const block = (heading,content,action="") => '<section class="panel"><h2 class="with-link">'+e(heading)+action+'</h2>'+content+'</section>';
    const localeDate = day => fdate(day,{weekday:"short",day:"numeric",month:"long"});
    const minLabel = n => Number(n||0)+" "+t("мин","min");

    const fmtSize = size => {
      const mb=Number(size)||0;
      const [quantity, unit] = mb>=1024 ? [mb/1024,t("ГБ","GB")] : mb>=1 ? [mb,t("МБ","MB")] :
        mb*1024>=1 ? [mb*1024,t("КБ","KB")] : [Math.round(mb*1048576),t("Б","B")];
      return quantity.toLocaleString(locale,{maximumFractionDigits:1})+" "+unit;
    };
    const body = document.createElement("div");
    body.className = "monitor-lab";
    root.replaceChildren(body);
    const ui = mount.ui || (mount.ui = {day:today,month:today,storage:"",draft:{},original:{},picked:null,runFilter:"",outcome:"",issuesView:"open",step:0,note:""});
    if(rawTab==="machines" && sub==="group"){try {ui.machineGroup=decodeURIComponent(detail);} catch {ui.machineGroup="";}}
    if(rawTab==="problems"){
      const snapshot=store.read(),seen=new Set(snapshot.seenProblems||[]),unseen=snapshot.issues.filter(i=>!i.closed&&!seen.has(i.id));
      if(unseen.length) store.update(d=>{d.seenProblems=[...new Set([...(d.seenProblems||[]),...unseen.map(i=>i.id)])];});
    }
    if(rawTab==="runs" && sub==="24h") {ui.runFilter=ui.outcome=ui.runFrom=ui.runTo="";ui.hours=true;}
    if(rawTab==="runs" && sub==="machine") {ui.runFilter=detail;ui.hours=false;ui.outcome=ui.runFrom=ui.runTo="";}
    const machineName = (s,id) => tr(s.machines.find(m=>m.id===id)?.name || id);
    const taskName = (s,run) => tr(run.taskName || s.tasks.find(q=>q.id===run.taskId)?.name || run.taskId);
    const option = (value,label,selected) => '<option value="'+e(value)+'"'+(value===selected?" selected":"")+'>'+e(label)+'</option>';
    const field = (label,control) => '<label>'+e(label)+control+'</label>';
    const runDate = run => Date.parse(run.startedAt);
    const orderedRuns = s => [...s.runs].sort((a,b)=>runDate(b)-runDate(a));
    const selectMachines = (s,id,name,all) => '<select id="'+id+'">'+option("",all,name)+s.machines.map(m=>option(m.id,tr(m.name),name)).join("")+'</select>';
    const findTask = (s,id) => s.tasks.find(q=>q.id===id);
    const findRun = (s,id) => s.runs.find(r=>r.id===id);
    const groupHosts = (s,q) => rawHosts(q).map(host=>s.settings.storageAliases?.[host] || host);
    const slots = s => s.tasks.flatMap(task=>starts(task).map((value,index)=>({...task, taskId:task.id,
      slot:index, id:index ? task.id+"@"+index : task.id, time:value, hosts:groupHosts(s,task)})));
    const backupTasks = s => slots(s).filter(q=>q.enabled && ["daily","weekly","monthly"].includes(q.schedule) && q.hosts.length);
    const scoped = s => backupTasks(s).filter(q=>!ui.storage || q.hosts.includes(ui.storage));
    const preparedPrefs = s => {
      const start = minutes(s.settings.windowStart || "22:00");
      const end = minutes(s.settings.windowEnd || "04:00");
      return {start,span:((end-start+DAY)%DAY)||DAY};
    };
    const val = q => ui.draft[q.id] || q.time;
    const changed = (s) => slots(s).filter(q=>ui.draft[q.id] && ui.draft[q.id]!==q.time);
    const stale = q => ui.original[q.id] !== undefined && q.time !== ui.original[q.id];
    const clockValid=value=>/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
    function problemWithDraft(s,edits) {
      if(ui.windowDraft)return t("Сохраните изменения в «Окне копирования», затем проверьте расписание.","Save the changes under Backup window, then review the schedule.");
      const invalid=Object.keys(ui.invalidTimes||{})[0];
      if(invalid) {
        const q=slots(s).find(row=>row.id===invalid);
        if(q)return tr(q.name)+" · "+t("Введите время в формате ЧЧ:ММ, например 22:15.","Enter a time in HH:MM format, for example 22:15.");
      }
      const tasks=slots(s).filter(q=>q.enabled&&["weekly","monthly","daily"].includes(q.schedule));
      const rule=makeRule(tasks,today),pref=preparedPrefs(s);
      for(const q of edits) {
        const name=machineName(s,q.machineId)+" · "+tr(q.name);
        if(!editable(s,q))return name+" · "+t("Включите задание и проверьте связь и разрешение на изменение в настройках агента.","Enable the task and check the connection and remote-edit permission in the agent settings.");
        if(stale(q))return name+" · "+t("На машине уже другое расписание. Сбросьте черновик и подберите время заново.","The schedule changed on the machine. Reset the draft and arrange the times again.");
        if(!(Number(q.duration)>0)) return name+" · "+msg("analytics.plan.duration");
        if(pref.span!==DAY && (minutes(val(q))-pref.start+DAY)%DAY+q.duration>pref.span) return name+" · "+msg("analytics.plan.window")+". "+t("Измените время запуска или сохраните более широкое окно.","Change the start time or save a longer backup window.");
        const other=tasks.find(other=>rule(q,minutes(val(q)),val,[other]));
        if(other)return name+" · "+val(q)+". "+msg("analytics.plan.conflict",{other:machineName(s,other.machineId)+" · "+tr(other.name)+" ("+val(other)+")"})+". "+t("Измените время или нажмите «Расставить выбранные».","Change the time or choose Arrange selected.");
      }
      return "";
    }
    const canApply = (s, edits) => edits.length>0 && !problemWithDraft(s,edits);
    const note = (text,error=false) => {ui.note=text;ui.noteError=error;ctx.announce(text);};
    const setDraft = (q,value) => {
      if (!clockValid(value)) return;
      if(ui.invalidTimes)delete ui.invalidTimes[q.id];
      if (value === q.time) { delete ui.draft[q.id]; delete ui.original[q.id]; }
      else { if(ui.original[q.id]===undefined) ui.original[q.id]=q.time; ui.draft[q.id]=value; }
    };
    const stateCode = r => ({success:"success",failed:"error",cancelled:"aborted"})[r?.status] || "never";
    const taskState = (s,q) => active(s)?.taskId===q.id ? "running" : q.enabled ? stateCode(orderedRuns(s).find(r=>r.taskId===q.id)) : "disabled";
    const status = code => chip(msg("status."+code), ({success:"ok",ok:"ok",online:"ok",error:"fail",warning:"warn",running:"info"})[code] || "muted");
    const props = entries => '<dl class="props">'+entries.map(([key,html])=>'<dt>'+w(key)+'</dt><dd>'+html+'</dd>').join("")+'</dl>';
    function table(headers, rows, cls="", wrapper="") {
      return '<div class="table-wrap '+wrapper+'"><table class="'+cls+'"><thead><tr>'+headers.map(key=>'<th scope="col">'+w(key)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((html,i)=>'<td data-label="'+w(headers[i])+'">'+html+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
    }
    function tabs(items, current) {
      return '<nav class="tabs analytics-tabs">'+items.map(([path,key])=>routeLink(path,w(key),current===path?"active":"",current===path?'aria-current="page"':"")).join("")+'</nav>';
    }
    const groupName = (s,m) => s.groups?.find(g=>g.id===m.groupId)?.name || msg("groups.none");
    const schedule = q => msg("schedule."+q.schedule,{times:starts(q).join(", "),minutes:q.interval||60,days:
      q.schedule==="weekly"?(q.weekdays||[q.weekday||1]).map(n=>msg("weekday."+n)).join(", "):(q.monthdays||[q.monthday||1]).map(n=>n===31?msg("schedule.last_day"):n).join(", ")});
    const version = machine => machine.agentVersion || machine.version || "1.7.0";
    const clockDay = day => new Date(day*DAY_MS).toISOString().slice(0,10);
    const dayOfRun = r => {
      const d=new Date(r.startedAt);
      return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY_MS;
    };
    const recent = (s,q) => orderedRuns(s).filter(r=>r.taskId===q.id);
    const checkedFiles = (s,r) => s.copies.find(c=>c.runId===r.id)?.files?.length ?? (r.status==="success"?"—":0);
    const trigger = (s,r) => r.trigger || (r.taskId && s.tasks.find(q=>q.id===r.taskId)?.time===new Date(r.startedAt).toTimeString().slice(0,5)?"schedule":"manual");
    function runTable(s,rows,withMachine=true) {
      if(!rows.length) return empty(msg("runs.empty"));
      const headers=["runs.col.started",...(withMachine?["runs.col.agent"]:[]),"runs.col.task","runs.col.status","runs.col.type","runs.col.trigger","runs.col.duration","runs.col.files","runs.col.written"];
      return table(headers,rows.map(r=>[link("run",stamp(r.startedAt),r.id),...(withMachine?[link("machine",machineName(s,r.machineId),r.machineId)]:[]),
        link("task",taskName(s,r),r.taskId),status(stateCode(r)),w("backup."+(r.type || findTask(s,r.taskId)?.type || "full")),w("trigger."+trigger(s,r)),
        e(minLabel(r.duration)),e(checkedFiles(s,r)),e(fmtSize(r.size))]),"row-links cards");
    }
    function heatmap(s) {
      const days=Array.from({length:30},(_,i)=>today-29+i);
      function row(machine) {
        const name = machine?tr(machine.name):msg("heatmap.all");
        return '<tr class="'+(machine?"":"heat-total")+'"><th>'+(machine?link("machine",name,machine.id):e(name))+'</th>'+days.map(day=>{
          const matches=s.runs.filter(r=>(!machine||r.machineId===machine.id)&&dayOfRun(r)===day);
          const kind = !matches.length?"none":matches.some(r=>r.status==="failed")?"error":matches.some(r=>r.status==="cancelled")?"warning":"success";
          const title = localeDate(day)+" · "+msg("heatmap."+kind)+(matches.length?" · "+matches.length:"");
          return '<td>'+(matches.length?'<a class="heat heat-'+kind+'" data-action="heat" data-id="'+e((machine?.id||"")+"|"+day)+'" href="#monitor/runs" title="'+e(title)+'" aria-label="'+e(name+' · '+title)+'"></a>':'<span class="heat heat-none" title="'+e(title)+'"></span>')+'</td>';
        }).join("")+'</tr>';
      }
      return block(msg("heatmap.title",{days:30}),'<div class="table-wrap"><table class="heatmap"><thead><tr><th></th>'+days.map((day,i)=>'<th class="heat-day'+([6,0].includes(new Date(day*DAY_MS).getUTCDay())?" weekend":"")+'" title="'+e(localeDate(day))+'">'+(i%2?new Date(day*DAY_MS).getUTCDate():"")+'</th>').join("")+'</tr></thead><tbody>'+row(null)+s.machines.map(row).join("")+'</tbody></table></div><div class="legend heat-legend">'+["success","warning","missed_offline","missed","error","none"].map(key=>'<span><span class="heat heat-'+key+'"></span> '+w("heatmap."+key)+'</span>').join("")+'</div>');
    }
    function issueMessage(s,i) {
      return tr(findRun(s,i.runId)?.log?.at(-1) || "Connection to storage lost");
    }
    function attention(s,list) {
      if(!list.length) return '<p class="all-good">'+w("dashboard.no_problems")+'</p>';
      return '<ul class="problems">'+list.map(i=>{
        const q=findTask(s,i.taskId), r=findRun(s,i.runId);
        return '<li class="problem problem-error"><span class="lead lead-bad">'+glyph("error-fill")+'</span><div class="problem-body"><div class="problem-head">'+routeLink("task/"+i.taskId,"<strong>"+e(machineName(s,i.machineId))+"</strong> · "+escapeLabel(q?.name || r?.taskName))+' '+status("error")+'</div><div class="problem-text">'+e(issueMessage(s,i))+'</div></div><div class="problem-since"><span>'+w("problem.since_time",{time:r?stamp(r.startedAt):"—"})+'</span></div></li>';
      }).join("")+'</ul>';
    }
    function overview(s) {
      const runs=orderedRuns(s),problem=s.issues.filter(i=>!i.closed),taskCounts={ok:0,bad:0,muted:0};
      for(const q of s.tasks) {const c=taskState(s,q);taskCounts[c==="success"?"ok":c==="error"?"bad":"muted"]++;}
      let x=0;
      const seg=Object.entries(taskCounts).filter(([,n])=>n).map(([kind,n])=>{
        const start=x,width=100*n/s.tasks.length;x+=width;
        return '<rect class="seg-'+kind+'" x="'+start+'" y="0" height="6" width="'+Math.max(0,width-(x<99.99?.8:0))+'"/>';
      }).join("");
      const legends=Object.entries(taskCounts).filter(([k,n])=>n||k==="ok").map(([k,n])=>'<span><i class="dot dot-'+k+'"></i><b>'+n+'</b> '+w("dashboard.tasks."+(k==="muted"?"other":k))+'</span>').join("");
      const tile=(key,iconName,value,notes,path)=>routeLink(path,'<span class="tile-label">'+w("dashboard."+key)+'</span><span class="tile-icon">'+glyph(iconName)+'</span><span class="tile-value">'+value+'</span>'+notes,"tile");
      const tileNote=text=>'<span class="tile-note">'+e(text)+'</span>';
      const least=s.machines.flatMap(m=>inventory(s,m.id)).filter(i=>i.capacity).sort((a,b)=>a.capacity.free-b.capacity.free)[0];
      const tiles=tile("machines","desktop",s.machines.filter(m=>m.online).length+' <small>/ '+s.machines.length+'</small>',tileNote(msg("dashboard.machines.online")),"machines")
        +tile("tasks","task",s.tasks.length,'<svg class="seg-bar" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">'+seg+'</svg><span class="tile-legend">'+legends+'</span>',"tasks")
        +tile("storage","hdd",least?e(fmtSize(least.capacity.free)):"—",least?tileNote(msg("dashboard.storage.where",{machine:machineName(s,least.machineId),path:least.path}))+tileNote(msg("forecast.unknown")):tileNote(msg("dashboard.storage.none")),least?"machines/"+least.machineId+"/storage":"machines")
        +tile("written","cloud-upload",e(fmtSize(runs.filter(r=>Date.now()-Date.parse(r.startedAt)<DAY_MS).reduce((n,r)=>n+Number(r.size),0))),tileNote(msg("dashboard.written.note")),"runs/24h");
      const versions=new Map();
      for(const m of s.machines) {const k=version(m)+" · "+m.os;versions.set(k,(versions.get(k)||0)+1);}
      const versionsPanel=block(msg("dashboard.versions"),'<table class="compact"><tbody>'+[...versions].map(([k,n])=>'<tr><td>CUSTOS '+e(k)+'</td><td class="num">'+w("dashboard.versions.machines",{n})+'</td></tr>').join("")+'</tbody></table>',routeLink("updates",w("nav.updates"),"h2-link"));
      const events=eventsForDay(backupTasks(s),today,q=>q.time), collision=events.find(row=>row.peers.length);
      const competing=collision?'<section class="panel">'+routeLink("optimization/calendar",w("analytics.dashboard",{storage:collision.task.hosts[0],time:time(collision.start)}))+'</section>':"";
      const unseen=problem.filter(i=>!(s.readNotices||[]).includes(i.id));
      const notices=unseen.length?'<ul class="notices">'+unseen.map(i=>'<li>'+routeLink("problems/"+i.id,e(machineName(s,i.machineId))+" · "+e(issueMessage(s,i)))+'</li>').join("")+'</ul>':empty(msg("notices.none_unread"));
      return '<h1>'+w("dashboard.title")+'</h1><div class="tiles">'+tiles+'</div><div class="dashboard-grid"><div class="dash-main">'+block(msg("dashboard.attention"),attention(s,problem))+'</div><div class="dash-heat">'+competing+heatmap(s)+'</div><div class="dash-side">'+
        block(msg("dashboard.running"),progress(s,active(s)))+block(msg("dashboard.notices"),notices+routeLink("notices",w("notices.all")))+versionsPanel+'</div></div>';
    }
    function taskRows(s, rows, withMachine=true) {
      if(!rows.length) return empty(msg("agent.tasks.empty"));
      const headers=["tasks.col.name",...(withMachine?["agents.col.name"]:[]),"tasks.col.status","tasks.col.schedule","tasks.col.last_run","tasks.col.next"];
      return table(headers,rows.map(q=>{
        const r=recent(s,q)[0];
        return [routeLink("task/"+q.id,"<strong>"+escapeLabel(q.name)+"</strong>")+'<div class="note task-desc">'+escapeLabel(q.source)+" → "+escapeLabel(q.destination)+'</div>',
          ...(withMachine?[link("machine",machineName(s,q.machineId),q.machineId)]:[]),status(taskState(s,q)),e(schedule(q)),
          r?link("run",stamp(r.startedAt),r.id):w("tasks.never"),e(nextRun(q)?.text||"—")];
      }),"grid row-links cards");
    }
    const networkHint=()=>t("Внешние подключения в учебном Monitor отключены.","External connections are disabled in this training Monitor.");
    const lastSeen = machine => machine.lastSeen ? stamp(machine.lastSeen) : machine.online ? t("только что","just now") : "—";
    function machineView(s) {
      if(rawTab==="tasks") return '<h1>'+w("tasks.list.title")+'</h1>'+block(msg("dashboard.tasks"),taskRows(s,s.tasks));
      const m=s.machines.find(m=>m.id===sub);
      if(!m) {
        const groups=s.groups||[], issueIds=new Set(s.issues.filter(i=>!i.closed).map(i=>i.machineId));
        const flag = (m,k) => !k || (k==="problem"?issueIds.has(m.id):k==="offline"?!m.online:false);
        const chips=["","problem","running","offline"].map((k,i)=>{
          const n=s.machines.filter(m=>flag(m,k)).length;
          return button("filter-machine",(i?'<i class="dot dot-'+["","bad","info","muted"][i]+'"></i>':"")+w("agents.chip."+(k||"all"))+' <b>'+n+'</b>',k,"chip",!n&&!!k,'aria-pressed="'+(k===(ui.machineFilter||""))+'"');
        }).join("");
        const selected=s.machines.filter(m=>flag(m,ui.machineFilter)&&(!ui.machineGroup || m.groupId===ui.machineGroup) && String(m.name).toLowerCase().includes((ui.machineSearch||"").toLowerCase()));
        const list=table(["agents.col.name","agents.col.status","agents.col.last_seen","agents.col.version","agents.col.tasks"],selected.map(m=>[
          link("machine",tr(m.name),m.id),status(m.online?"online":"offline"),e(lastSeen(m)),e(version(m))+' <span class="note">'+e(m.os)+'</span>',
          s.tasks.filter(q=>q.machineId===m.id).map(q=>routeLink("task/"+q.id,escapeLabel(q.name),"pill pill-"+(({success:"ok",error:"bad"})[taskState(s,q)]||"muted"))).join(" ")
        ]),"grid row-links cards");
        return '<div class="page-head"><h1>'+w("agents.title")+'</h1><div class="page-tools">'+routeLink("connect",glyph("plus")+w("agents.action.add"),"button-link primary")+'</div></div><div class="list-tools"><div class="chips">'+chips+'</div><div class="list-tools-end"><input type="search" class="list-search" id="mon-machine-search" placeholder="'+w("agents.search")+'" aria-label="'+w("agents.search")+'" value="'+e(ui.machineSearch||"")+'"><select id="mon-machine-group" aria-label="'+w("agents.filter.group")+'">'+option("",msg("agents.filter.all_groups"),ui.machineGroup)+groups.map(g=>option(g.id,g.name,ui.machineGroup)).join("")+'</select>'+routeLink("tasks",w("tasks.list.link"))+routeLink("groups",w("groups.manage"))+'</div></div><section class="panel">'+(selected.length?list:empty(msg("agents.search.empty")))+'</section><p class="legend note">'+["ok","warning","error","missed","running","missed_offline","stale","never","disabled"].map((k,i)=>'<span class="pill pill-'+["ok","warn","bad","bad","info","muted","warn","muted","muted"][i]+'">'+w("status."+k)+'</span>').join("")+'</p>';
      }
      const tasks=s.tasks.filter(q=>q.machineId===m.id), runs=orderedRuns(s).filter(r=>r.machineId===m.id);
      const upcoming=tasks.map(q=>({q,next:nextRun(q)})).filter(item=>item.next).sort((a,b)=>a.next.at-b.next.at)[0];
      if(detail==="settings") return agentSettings(m);
      return '<p class="crumbs">'+link("nav",msg("agents.title"),"machines")+'</p><div class="page-head"><h1>'+escapeLabel(m.name)+' '+button("rename-machine",glyph("pencil"),m.id,"icon-button",false,'title="'+w("agents.action.rename")+'" aria-label="'+w("agents.action.rename")+'"')+' '+status(m.online?"online":"offline")+'</h1><div class="page-tools">'+routeLink("new/"+m.id,glyph("plus")+w("agent.action.add_task"),"button-link primary")+routeLink("machines/"+m.id+"/settings",glyph("sliders")+w("agent.action.settings"),"button-link")+'<details class="dropdown"><summary>'+w("common.more")+glyph("chevron")+'</summary><div class="dropdown-menu">'+button("rename-machine",glyph("pencil")+w("agents.action.rename"),m.id,"menu-item")+button("group-machine",glyph("folder")+w("agent.action.group"),m.id,"menu-item")+'</div></details>'+'</div><p class="page-meta"><span>'+e(m.os)+'</span><span>CUSTOS '+e(version(m))+'</span><span>'+w("agents.col.last_seen")+' · '+e(lastSeen(m))+'</span></p></div><details class="panel facts"><summary>'+glyph("chevron")+w("agent.facts")+' <small>'+w("agent.facts.hint")+'</small></summary>'+props([["agent.hostname",escapeLabel(m.name)],["agent.group",e(groupName(s,m))],["agent.os",e(m.os)],["agent.version",e(version(m))],["agent.time_zone",e(zone)],["agent.remote_edit",w(m.allowRemote?"common.yes":"common.no")]])+'</details>'+
        (s.issues.some(i=>i.machineId===m.id&&!i.closed)?block(msg("agent.problems"),attention(s,s.issues.filter(i=>i.machineId===m.id&&!i.closed))):"")+
        (active(s)?.machineId===m.id?block(msg("agent.now"),progress(s,active(s))):'<p class="now-line">'+glyph("clock")+'<span>'+w(m.online?"agent.state.idle":"agent.state.unknown")+(m.online&&upcoming?" "+w("agent.now.next",{task:tr(upcoming.q.name),time:upcoming.next.text}):"")+'</span></p>' )+block(msg("agent.tasks"),taskRows(s,tasks,false))+storagePanel(s,m)+
        block(msg("agent.runs"),runTable(s,runs.slice(0,8),false),routeLink("runs/machine/"+m.id,w("nav.runs"),"h2-link"));
    }
    function inventory(s,machineId) {
      // The fixture NAS and workstation disk have reported capacities. Other user-defined
      // destinations appear once a sample copy exists, without assuming free-space values.
      const sets=s.copies.filter(c=>c.machineId===machineId);
      const groups=new Map();
      for(const copy of sets) {
        const path=String(copy.destination||findTask(s,copy.taskId)?.destination||"");if(!path)continue;
        const key=copy.taskId+"\n"+path;
        if(!groups.has(key)) {
          const capacity=storeHost({destination:path})==="nas-01"?{total:2097152,free:844800}:
            machineId==="workstation" && /^[dD]:[\\/]/.test(path)?{total:245760,free:81920}:null;
          groups.set(key,{path,taskId:copy.taskId,machineId,taskName:copy.taskName,capacity,sets:[]});
        }
        groups.get(key).sets.push(copy);
      }
      return [...groups.values()];
    }
    function storagePanel(s,m) {
      const inventoryRows=inventory(s,m.id);if(!inventoryRows.length)return "";
      const rows=inventoryRows.map(row=>{
        const {path,capacity}=row, kind=storeHost({destination:path})?"UNC":"local";
        const space=capacity?'<div class="storage-space"><meter min="0" max="100" low="80" high="90" optimum="0" value="'+Math.round((1-capacity.free/capacity.total)*100)+'"></meter><span>'+w("storage.free_of",{free:fmtSize(capacity.free),total:fmtSize(capacity.total)})+'</span><span class="note"> · '+w("forecast.unknown")+'</span></div>':muted(msg("storage.no_space"));
        const copies=table(["storage.set.name","storage.set.type","storage.set.time","storage.set.size","storage.set.verified"],row.sets.map(copy=>{
          const r=findRun(s,copy.runId),q=findTask(s,copy.taskId);
          return [link("run",tr(copy.taskName||q?.name||"—"),copy.runId),w("backup."+(r?.type||q?.type||"full")),e(stamp(copy.date)),e(fmtSize(r?.size)),r?.verified?chip(msg("storage.set.ok"),"ok"):w("storage.set.not_verified")];
        }),"compact");
        return '<div class="storage"><div class="storage-head"><strong class="mono">'+e(path)+'</strong><span class="note">'+w("storage.of_task",{task:tr(row.taskName||"—"),kind})+'</span></div>'+space+'<details><summary>'+w("storage.sets",{n:row.sets.length})+'</summary>'+copies+'</details></div>';
      }).join("");
      return '<section class="panel" id="mon-storages"><h2>'+w("storage.title")+'</h2><p class="hint">'+w("storage.hint")+'</p><div class="storages">'+rows+'</div></section>';
    }
    function nextRun(task) {
      const now=new Date(), nowLocal=today*DAY+now.getHours()*60+now.getMinutes();
      for(let day=today;day<=today+HORIZON;day++) {
        if(!scheduled(task,day))continue;
        const next=starts(task).map(minutes).filter(n=>day*DAY+n>nowLocal).sort((a,b)=>a-b)[0];
        if(next!==undefined)return {at:day*DAY+next, text:fdate(day,{month:"2-digit",day:"2-digit"})+" "+time(next)};
      }
      return null;
    }
    function expectedRuns(s,q,runs) {
      // Only display slots for which this browser has received a scheduled run.
      const sample=runs.filter(r=>trigger(s,r)==="schedule"&&dayOfRun(r)>=today-29);
      const values=sample.map(r=>[e(stamp(r.startedAt)),chip(msg("slot.ok"),"ok")+" "+link("run",msg("task.slot.run"),r.id),"—"]);
      return block(msg("task.slots",{days:30}),'<p class="hint">'+w("task.slots.hint")+'</p>'+(values.length?table(["task.slot","task.slot.result","task.slot.closed"],values):empty(msg("task.slots.none"))));
    }

    function agentSettings(m) {
      const current=m.id==="workstation"?(store.read().settings.clientPreferences||{}):(m.preferences||{}),linux=m.os.toLowerCase().includes("linux");
      const pick=(key,name,values,selected,prefix)=>field(msg("agent_settings."+key),'<select name="'+name+'">'+values.map(v=>option(v,msg(prefix+v),current[name]||selected)).join("")+'</select>');
      const days=(key,name,def)=>field(msg("agent_settings."+key),'<input class="short" required type="number" min="1" max="3650" name="'+name+'" value="'+e(current[name]||def)+'">');
      const pwd='<p class="note">'+w("agent_settings.password.state.none")+'</p><div class="choices">'+["keep","set","reset"].map((k,i)=>'<label class="choice"><input type="radio" disabled'+(!i?' checked':'')+'><span>'+w("agent_settings.password."+k)+'</span></label>').join("")+'</div><p class="note">'+w("agent_settings.password.hint")+'</p>';
      return '<p class="crumbs">'+link("nav",msg("agents.title"),"machines")+' › '+link("machine",tr(m.name),m.id)+'</p><h1>'+w("agent_settings.title",{name:tr(m.name)})+'</h1><p class="hint">'+w("agent_settings.hint")+'</p><form class="stack" id="mon-agent-settings"><fieldset class="editor"'+(!m.online||!m.allowRemote?' disabled':'')+'>'+
        (!linux?block(msg("agent_settings.password"),pwd):'')+'<section class="panel stack"><h2>'+w("agent_settings.program")+'</h2>'+(!linux?pick("tray_mode","tray",["full","status","hidden"],"full","agent_settings.tray_mode.")+
        '<label class="check"><input type="checkbox" name="allowAll" value="1"'+(current.allowAll?' checked':'')+'> '+w("agent_settings.allow_all_users_edit")+'</label><p class="note">'+w("agent_settings.allow_all_users_edit.hint")+'</p>':'')+
        days("log_retention_days","logDays",30)+days("history_retention_days","historyDays",365)+pick("default_log_level","logLevel",["summary","files"],"summary","task_form.log_level.")+pick("process_priority","priority",["low","normal"],"low","agent_settings.process_priority.")+'</section><div class="buttons"><button>'+w("agent_settings.submit")+'</button>'+link("machine",msg("task_form.cancel"),m.id)+' <span class="note">'+w("agent_settings.submit.hint")+'</span></div></fieldset></form>';
    }
    function active(s) {
      const current=store.activeRun?.();
      if(!current||!s.machines.some(m=>m.id===current.machineId&&m.online)) return null;
      return current;
    }
    function progress(s,run) {
      if(!run) return empty(msg("dashboard.running.none"));
      const machine=machineName(s,run.machineId), q=findTask(s,run.taskId), percent=Math.min(100,Math.max(0,Number(run.percent)||0));
      return '<div class="progress-item'+(run.paused?' paused':'')+'"><span class="lead lead-info">'+glyph(run.paused?"pause":"refresh")+'</span><div class="progress-body"><div class="progress-title"><span>'+link("machine",machine,run.machineId)+' · '+(q?link("task",tr(q.name),q.id):w("runs.unknown_task"))+'</span>'+(run.paused?status("paused"):'')+'</div><div class="progress-sub">'+w("phase."+run.step)+'</div><div class="progress-bar"><progress max="100" value="'+percent+'"'+(!run.paused?' class="live"':'')+'></progress><span class="percent">'+Math.floor(percent)+'%</span></div></div></div>';
    }
    function taskCharts(s,runs) {
      return block(msg("chart.title",{n:runs.length,days:90}),runs.length<2?empty(msg("chart.too_few")):'<p class="hint">'+w("chart.hint")+'</p><div class="charts">'+["source","written","duration"].map(kind=>'<figure><figcaption>'+w("chart."+kind)+'</figcaption><div class="chart-box"><canvas data-plot="'+kind+'" role="img" aria-label="'+w("chart."+kind)+'"></canvas></div></figure>').join("")+'</div>');
    }
    function plot(s,runs) {
      if(!body.querySelector("canvas[data-plot]")) return;
      const canvases=[...body.querySelectorAll("canvas[data-plot]")];
      if(!window.CanvasRenderingContext2D || !chartUrl) {canvases[0].closest(".charts").hidden=true;return;}
      if(!chartLoader) {
        chartLoader=new Promise(resolve=>{
          const script=document.createElement("script");script.src=chartUrl;script.onload=()=>resolve(window.Chart);script.onerror=()=>resolve(null);
          document.head.append(script);
        });
      }
      chartLoader.then(Chart=>{
        if(disposed||!canvases[0].isConnected)return;
        if(!Chart){canvases[0].closest(".charts").hidden=true;return;}
        const surface=getComputedStyle(body),color=(key,fallback)=>surface.getPropertyValue(key).trim()||fallback;
        const accent=color("--md-primary","#4c5c92"), bad=color("--md-error","#b3261e"), muted=color("--md-on-surface-variant","#45464e"),grid=color("--md-outline-variant","#c5c6cf");
        for(const canvas of canvases){
          const kind=canvas.dataset.plot,isBar=kind==="written", points=[...runs].reverse(),format=kind==="duration"?minLabel:fmtSize;
          const values=points.map(r=>kind==="duration"?r.duration:kind==="written"?r.size:(r.sourceBytes!=null?r.sourceBytes/1048576:(s.copies.find(c=>c.runId===r.id)?.files||[]).reduce((sum,f)=>sum+Number(f.size||0),0)/1048576));
          const colors=points.map(r=>r.status==="failed"?bad:accent);
          graphs.push(new Chart(canvas,{type:isBar?"bar":"line",data:{labels:points.map(r=>stamp(r.startedAt)),datasets:[{data:values,borderColor:accent,backgroundColor:isBar?colors:accent,pointBackgroundColor:colors,pointBorderColor:colors,pointRadius:2,pointHoverRadius:7,borderWidth:2,tension:.2,spanGaps:true}]},
            options:{responsive:true,maintainAspectRatio:false,animation:false,color:muted,interaction:{mode:"index",intersect:false},
              plugins:{legend:{display:false},tooltip:{callbacks:{label:item=>format(item.raw)}}},scales:{x:{ticks:{color:muted,maxTicksLimit:5,callback:index=>fdate(dayOfRun(points[index]),{day:"2-digit",month:"2-digit"})},grid:{display:false}},y:{beginAtZero:true,ticks:{color:muted,maxTicksLimit:5,callback:value=>format(value)},grid:{color:grid}}},
              onClick:(event,elements)=>{const hit=points[elements[0]?.index];if(hit)routeTo("runs/"+hit.id);}
            }}));
        }
      });
    }

    function machineTask(s) {
      const q=findTask(s,sub);
      if(!q) return empty(t("Задание удалено.","This task was deleted."))+link("nav",msg("agents.title"),"machines");
      const m=s.machines.find(x=>x.id===q.machineId), runs=recent(s,q),past=runs.filter(r=>Date.now()-runDate(r)<=90*DAY_MS);

      const r=runs[0],canChange=m?.online&&m.allowRemote;
      return '<p class="crumbs">'+link("nav",msg("agents.title"),"machines")+' › '+link("machine",machineName(s,q.machineId),q.machineId)+'</p><div class="page-head"><h1>'+escapeLabel(q.name)+' '+status(taskState(s,q))+'</h1><div class="page-tools">'+button("run-now",glyph("play")+w("task.action.run"),q.id,"primary",!m?.online)+routeLink("edit/"+m.id+"/"+q.id,glyph("pencil")+w("task.action.edit"),"button-link")+'<details class="dropdown"><summary>'+w("common.more")+glyph("chevron")+'</summary><div class="dropdown-menu">'+button("toggle-task",glyph("power")+w(q.enabled?"task.action.disable":"task.action.enable"),q.id,"menu-item",!canChange)+button("delete-task",glyph("trash")+w("task.action.delete"),q.id,"menu-item danger",!canChange)+'</div></details></div><p class="page-meta"><span>'+escapeLabel(q.source)+' → '+escapeLabel(q.destination)+'</span></p></div>'+block(msg("task.state"),props([
        ["tasks.col.schedule",e(schedule(q))+' <span class="note">('+w("task.agent_time",{zone})+')</span>'],["tasks.col.next",e(nextRun(q)?.text||"—")],["tasks.col.last_run",r?link("run",stamp(r.startedAt),r.id):"—"],["tasks.col.last_success",e(stamp(runs.find(r=>r.status==="success")?.startedAt))],["tasks.col.revision",e(q.revision || 1)]
      ]))+(active(s)?.taskId===q.id?block(msg("task.now"),progress(s,active(s))):"")+taskCharts(s,past)+block(msg("task.problems"),attention(s,s.issues.filter(i=>i.taskId===q.id&&!i.closed)))+expectedRuns(s,q,runs)+block(msg("agent.runs"),runTable(s,runs,false));
    }
    function problems(s) {
      function records(items,closed) {
        if(!items.length) return closed?empty(msg("problems.closed.none")):'<p class="all-good">'+w("dashboard.no_problems")+'</p>';
        return '<ul role="list" class="problem-records">'+items.map(i=>{
          const r=findRun(s,i.runId);
          return '<li class="problem-record" id="problem-'+e(i.id)+'"><div class="problem-record-main">'+chip(msg("problem.kind.error"),closed?"muted":"fail")+'<p class="problem-record-message">'+e(issueMessage(s,i))+'</p>'+button("delete-issue",w("problems.delete"),i.id,"link danger-link")+'</div><dl class="problem-record-facts"><div><dt>'+w("problems.col.agent")+'</dt><dd>'+link("machine",machineName(s,i.machineId),i.machineId)+'</dd></div><div><dt>'+w("problems.col.task")+'</dt><dd>'+link("task",tr(findTask(s,i.taskId)?.name||r?.taskName),i.taskId)+'</dd></div></dl><dl class="problem-record-facts problem-record-timing"><div><dt>'+w("problems.col.opened")+'</dt><dd>'+(r?link("run",stamp(r.startedAt),r.id):"—")+'</dd></div><div><dt>'+w("problems.col.notify")+'</dt><dd>—</dd></div></dl></li>';
        }).join("")+'</ul>';
      }
      return '<h1>'+w("nav.problems")+'</h1><p class="hint problems-intro">'+w("problems.hint")+'</p>'+[false,true].map(c=>block(msg(c?"problems.closed.title":"problems.open.title"),records(s.issues.filter(i=>!!i.closed===c),c))).join("");
    }
    function filteredRuns(s) {
      return orderedRuns(s).filter(r=>(!ui.runFilter||r.machineId===ui.runFilter)&&(!ui.outcome||r.status===ui.outcome)
        &&(!ui.runFrom||clockDay(dayOfRun(r))>=ui.runFrom)&&(!ui.runTo||clockDay(dayOfRun(r))<=ui.runTo)&&(!ui.hours||Date.now()-runDate(r)<=DAY_MS));
    }
    function runView(s) {
      const r=(sub!=="24h"&&sub!=="machine")?findRun(s,sub):null;
      if(sub&&!r&&!["24h","machine"].includes(sub)) return empty(t("Отчёт запуска больше недоступен.","The report is no longer available."))+link("nav",msg("runs.title"),"runs");
      if(!r) {
        const rows=filteredRuns(s), has=ui.runFilter||ui.outcome||ui.runFrom||ui.runTo||ui.hours;
        return '<h1>'+w("runs.title")+(ui.hours?" · "+w("runs.filter.hours",{n:24}):"")+'</h1><form id="mon-runs-filter" class="filters">'+field(msg("runs.filter.agent"),selectMachines(s,"mon-run-machine",ui.runFilter,msg("common.all")))+
          field(msg("runs.filter.status"),'<select id="mon-outcome">'+option("",msg("common.all"),ui.outcome)+["success","warning","failed","cancelled","running"].map(code=>option(code,msg("status."+(code==="failed"?"error":code==="cancelled"?"aborted":code)),ui.outcome)).join("")+'</select>')+
          field(msg("common.from"),'<input name="from" type="date" value="'+e(ui.runFrom||"")+'">')+field(msg("common.to"),'<input name="to" type="date" value="'+e(ui.runTo||"")+'">')+'<button type="submit" class="secondary">'+w("common.apply")+'</button>'+(has?button("clear-runs",w("common.reset"),"","link"):"")+button("export",glyph("download")+w("runs.export"))+'</form><section class="panel"><p class="note">'+w("runs.total",{n:rows.length})+' · '+w("runs.total.written",{bytes:fmtSize(rows.reduce((n,r)=>n+r.size,0))})+'</p>'+runTable(s,rows)+'</section>';
      }
      const q=findTask(s,r.taskId);
      const log=(r.log||[]).map(tr).join("\n");
      const started=stamp(r.startedAt), bytes=fmtSize(r.size);
      return '<p class="crumbs">'+link("nav",msg("runs.title"),"runs")+' › '+link("machine",machineName(s,r.machineId),r.machineId)+' · '+link("task",taskName(s,r),r.taskId)+'</p><h1>'+w("run.title",{time:started})+' '+status(stateCode(r))+'</h1>'+(r.status==="failed"?'<div class="flash flash-error">'+escapeLabel(r.log?.at(-1))+'</div>':"")+
        '<div class="columns">'+block(msg("run.summary"),props([["runs.col.type",w("backup."+(q?.type||"full"))],["runs.col.trigger",w("trigger."+trigger(s,r))],["run.started",e(started)],["run.finished",e(stamp(new Date(runDate(r)+r.duration*60000).toISOString()))],["runs.col.duration",e(minLabel(r.duration))]]))+
        block(msg("run.volume"),props([["run.processed",e(checkedFiles(s,r))],["runs.col.written",e(bytes)],["run.errors",r.status==="failed"?"1":"0"],["run.warnings","0"],["run.verify",r.verified?chip(msg("run.verify.ok"),"ok"):w("run.verify.none")]]))+'</div>'+
        block(msg("run.destinations"),table(["run.destination","runs.col.status","run.bytes"],[[escapeLabel(r.destination),status(stateCode(r)),e(bytes)]]))+
        block(msg("run.log"),button("download-log",w("run.log.download",{size:fmtSize(new Blob([log]).size/1048576)}),r.id,"link")+'<pre class="log">'+e(log)+'</pre>');
    }
    const hoursRuler = () => ["00:00","06:00","12:00","18:00","24:00"].map(v=>"<span>"+v+"</span>").join("");
    const clockPattern = 'pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxlength="5" placeholder="HH:MM" required';
    function storageFilter(s) {
      const hosts=[...new Set(backupTasks(s).flatMap(q=>q.hosts))].sort();
      if(ui.storage&&!hosts.includes(ui.storage)) ui.storage="";
      return '<div class="filters analytics-filters analytics-storage">'+field(msg("analytics.storage"),'<select id="mon-storage">'+option("",msg("analytics.storage.all"),ui.storage)+hosts.map(h=>option(h,h,ui.storage)).join("")+'</select>')+'</div>';
    }
    function windowForm(s) {
      const savedStart=s.settings.windowStart||"22:00",savedEnd=s.settings.windowEnd||"04:00";
      const start=ui.windowDraft?.start??savedStart,end=ui.windowDraft?.end??savedEnd;
      const first=minutes(clockValid(start)?start:savedStart),last=minutes(clockValid(end)?end:savedEnd);
      const clocks=[["start","from",start],["end","to",end]].map(([name,key,value])=>'<label for="mon-win-'+name+'">'+w("analytics.window."+key)+'</label><input id="mon-win-'+name+'" class="clock-input" name="'+name+'" value="'+e(value)+'" '+clockPattern+'><input class="window-slider" type="range" min="0" max="1439" step="1" value="'+(name==='start'?first:last)+'" data-clock="'+name+'" aria-label="'+w("analytics.window."+key)+'" aria-valuetext="'+e(value)+'">').join("");
      const label=first===last?msg("analytics.window.full"):start+" → "+end+(last<first?" · "+msg("analytics.window.tomorrow"):"");
      return '<details class="panel analytics-window"'+(view==="planner"?' open':'')+'><summary>'+w("analytics.window.title")+' <span class="window-caption"><span data-window-caption>'+e(label)+'</span> · '+e(zone)+'</span></summary><form id="mon-window"><div class="window-editor">'+clocks+'<div class="window-track"><div class="window-band'+(last<=first?" overnight":"")+'" style="--first:'+Math.min(first,last)/DAY*100+'%;--last:'+Math.max(first,last)/DAY*100+'%"></div><div class="analytics-scale">'+hoursRuler()+'</div></div></div><div class="analytics-actions"><button class="secondary" type="submit">'+w("common.save")+'</button><span class="note" data-window-unsaved'+(ui.windowDraft?'':' hidden')+'>'+e(t("Окно изменено. Сохраните его перед подбором времени.","The window has changed. Save it before arranging start times."))+'</span></div></form></details>';
    }
    function calendar(s) {
      const m=new Date(ui.month*DAY_MS),first=Date.UTC(m.getUTCFullYear(),m.getUTCMonth(),1)/DAY_MS,
        next=Date.UTC(m.getUTCFullYear(),m.getUTCMonth()+1,1)/DAY_MS, limit=today+HORIZON-1, tasks=scoped(s);
      const pref=preparedPrefs(s);
      const now=new Date(), nowMin=today*DAY+now.getHours()*60+now.getMinutes();
      const reported=s.runs.map(r=>{
        const q=findTask(s,r.taskId), d=new Date(r.startedAt);
        const task={id:r.taskId,taskId:r.taskId,machineId:r.machineId,name:r.taskName||q?.name||r.taskId,
          duration:r.duration,destination:r.destination||q?.destination};
        task.hosts=groupHosts(s,task);
        return {...interval(task,d.getHours()*60+d.getMinutes(),dayOfRun(r)),run:r};
      }).filter(row=>row.task.hosts.length&&(!ui.storage||row.task.hosts.includes(ui.storage)));
      const load=day=>{
        const start=day*DAY+pref.start,end=start+pref.span;
        const upcoming=[];
        for(let d=day-1;d<=day+1;d++) for(const q of tasks) if(scheduled(q,d)){
          const slot=interval(q,minutes(q.time),d);
          if(slot.start>=nowMin) upcoming.push(slot);
        }
        const rows=[...reported,...upcoming].filter(r=>r.start<end&&r.end>start).sort((a,b)=>a.start-b.start);
        const pairs=[];
        for(let i=0;i<rows.length;i++) for(let j=i+1;j<rows.length;j++) if(storageConflict(rows[i],rows[j])) pairs.push([rows[i],rows[j]]);
        return {start,end,rows,pairs,late:rows.filter(r=>r.end>end).length, period:nowMin>=end?"fact":nowMin<start?"forecast":"mixed"};
      };
      const dateTitle=day=>fdate(day,{day:"2-digit",month:"2-digit",year:"numeric"});
      let cells=Array.from({length:7},(_,i)=>'<span class="calendar-weekday">'+w("weekday."+(i+1))+'</span>').join("");
      cells+='<span aria-hidden="true"></span>'.repeat((new Date(first*DAY_MS).getUTCDay()+6)%7);
      const selected=load(ui.day);
      for(let d=first;d<next;d++){
        const num=d-first+1;
        if(d<today-30||d>limit){cells+='<span class="calendar-disabled">'+num+'</span>';continue;}
        const {rows,pairs,late,period}=d===ui.day?selected:load(d);
        const label=[dateTitle(d),msg("analytics.calendar."+period),msg("analytics.calendar.runs",{n:rows.length}),
          ...(pairs.length?[msg("analytics.calendar.conflicts",{n:pairs.length})]:[]),...(late?[msg("analytics.calendar.late",{n:late})]:[])].join(" · ");
        cells+='<a href="#monitor/optimization/calendar" data-action="day" data-id="'+d+'" class="calendar-date'+(d===today?' today':'')+'"'+(d===ui.day?' aria-current="date"':'')+' aria-label="'+e(label)+'" title="'+e(label)+'"><span>'+num+'</span><span class="calendar-signals" aria-hidden="true">'+(rows.length?'<i class="signal-load"></i>':'')+(pairs.length?'<i class="signal-overlap"></i>':'')+(late?'<i class="signal-late"></i>':'')+'</span></a>';
      }
      const {rows,pairs,start,end,period,late}=selected;
      const eventLink=r=>link(r.run?"run":"task",machineName(s,r.task.machineId)+" · "+tr(r.task.name),r.run?r.run.id:r.task.taskId);
      const monthName=msg("analytics.month.names").split("|")[m.getUTCMonth()]+" "+m.getUTCFullYear();
      const monthNav='<div class="analytics-actions calendar-nav">'+button("month","‹","-1","secondary",first<=today-30,'aria-label="'+w("analytics.month.previous")+'"')+button("month","›","1","secondary",next>limit,'aria-label="'+w("analytics.month.next")+'"')+button("today",w("analytics.today"),"","link")+'</div>';
      const signals=["load","overlap","late"].map(key=>'<span><i class="signal-'+key+'"></i>'+w("analytics.signal."+key)+'</span>').join("");
      const last=[...rows].sort((a,b)=>b.end-a.end)[0];
      const details='<div class="analytics-heading"><h2>'+w("analytics.calendar.day",{date:dateTitle(ui.day)})+'</h2><span class="calendar-period">'+w("analytics.calendar."+period)+'</span></div><p>'+e(pref.span===DAY?msg("analytics.window.full"):time(start)+" → "+time(end)+(time(end)<time(start)?" · "+msg("analytics.window.tomorrow"):""))+'</p>'+
        (last?'<p>'+w(last.run?"analytics.calendar.actual_finish":"analytics.calendar.expected_finish",{time:time(last.end)})+" · "+eventLink(last)+'</p>':'')+(late?'<p>'+chip(msg("analytics.calendar.late",{n:late}),"warn")+'</p>':'')+
        '<p>'+w("analytics.calendar.conflicts",{n:pairs.length})+'</p><ul class="analytics-conflicts">'+pairs.map(([a,b])=>{
          const gap=Math.min(a.end,b.end)-Math.max(a.start,b.start);
          return '<li>'+eventLink(a)+" / "+eventLink(b)+" · "+w(gap>0?"analytics.overlap":"analytics.gap",{time:minLabel(Math.abs(gap))})+'<small>'+e(a.task.hosts.filter(h=>b.task.hosts.includes(h)).join(", "))+'</small></li>';
        }).join("")+'</ul>'+routeLink("optimization/planner",w("analytics.view.planner"),"secondary");
      const timeline=rows.map(r=>{
        const x=1000*Math.max(0,r.start-start)/(end-start),width=Math.max(2,1000*(Math.min(end,r.end)-start)/(end-start)-x);
        return '<div class="analytics-slot'+(!r.run?" estimate":"")+'"><div class="analytics-caption">'+eventLink(r)+'<span>'+time(r.start)+' – '+time(r.end)+' · '+w(r.run?"analytics.calendar.fact":"analytics.calendar.forecast")+' · '+e(r.task.hosts.join(", "))+'</span></div><svg viewBox="0 0 1000 8" preserveAspectRatio="none" aria-hidden="true"><rect x="'+x+'" width="'+width+'" height="8" rx="2"/></svg></div>';
      }).join("");
      return '<div class="analytics-calendar"><section class="panel calendar-panel"><div class="analytics-heading"><h2>'+e(monthName)+'</h2>'+monthNav+'</div><div class="analytics-month">'+cells+'</div><div class="calendar-legend">'+signals+'</div></section><section class="panel calendar-detail">'+details+'</section></div>'+
        block(msg("analytics.load"),'<p class="hint">'+w("analytics.intervals",{zone})+' '+w("analytics.margin")+'</p><details><summary>'+w("analytics.estimates.title")+'</summary><p class="hint">'+w("analytics.estimates")+'</p></details>'+(rows.length?'<div class="analytics-scale"><span>'+time(start)+'</span><span>'+time((start+end)/2)+'</span><span>'+time(end)+'</span></div>'+timeline:empty(msg("analytics.day.empty"))));
    }
    function durations(s) {
      const median=arr=>{const a=[...arr].sort((x,y)=>x-y),mid=Math.floor(a.length/2);return a.length%2?a[mid]:(a[mid-1]+a[mid])/2;};
      const found=[];
      for(const q of s.tasks) {
        const hosts=groupHosts(s,q);
        if(!hosts.length||(ui.storage&&!hosts.includes(ui.storage)))continue;
        const runs=recent(s,q).filter(r=>r.status==="success" && Date.now()-runDate(r)<=HORIZON*DAY_MS);
        const [r,...older]=runs, sample=older.slice(0,7);
        if(sample.length<3)continue;
        const typical=median(sample.map(r=>r.duration));
        if(r.duration<Math.max(1.25*typical,typical+5))continue;
        const overlap=s.runs.filter(other=>other.machineId!==r.machineId && groupHosts(s,other).some(h=>hosts.includes(h)) && runDate(other)<runDate(r)+r.duration*60000 && runDate(other)+other.duration*60000>runDate(r)).length;
        found.push([link("run",machineName(s,q.machineId)+" · "+tr(q.name),r.id),minLabel(r.duration),minLabel(typical),fmtSize(r.size)+" / "+fmtSize(median(sample.map(r=>r.size))),overlap]);
      }
      return block(msg("analytics.slow"),'<p class="hint">'+w("analytics.slow.hint")+'</p>'+(found.length?table(["analytics.task","analytics.duration.actual","analytics.duration.typical","analytics.volume","analytics.concurrent"],found):'<p>'+w("analytics.slow.empty")+'</p>'));
    }
    function verify(s) {
      const tasks=s.tasks.filter(q=>q.verify || Number(q.verifyEvery)>0),ordered=orderedRuns(s);
      const rows=tasks.flatMap(q=>paths(q).map(path=>{
        const runs=ordered.filter(r=>r.taskId===q.id&&(!r.destination||r.destination===path));
        const latest=runs.find(r=>r.status==="success"), checked=runs.find(r=>r.status==="success"&&r.verified);
        const date=r=>r?link("run",stamp(r.startedAt),r.id):'<span class="secondary-line">'+w("analytics.no.report")+'</span>';
        return '<tr><th scope="row">'+link("task",tr(q.name),q.id)+'<span class="secondary-line">'+e(machineName(s,q.machineId))+'</span></th><td>'+e(storeHost({destination:path})||path)+'<span class="secondary-line">'+e(path)+'</span></td><td>'+date(latest)+'</td><td><span class="verified-date">'+date(checked)+'</span></td><td>'+date(checked)+'</td><td><span class="check-count">0</span></td></tr>';
      }));
      return block(msg("analytics.copies"),'<p class="hint">'+w("analytics.copies.hint")+'</p>'+(rows.length?'<div class="table-wrap verification-surface"><table class="verification-table"><thead><tr>'+["task","destination","last.success","verified.copy","last.check","bad"].map(k=>'<th scope="col">'+w("analytics."+k)+'</th>').join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table></div>':empty(msg("analytics.copies.empty"))));
    }
    function optSettings(s) {
      const list=s.history || [], hosts=[...new Set(s.tasks.flatMap(rawHosts))].sort(), aliases=s.settings.storageAliases||{};
      const history=list.map(h=>{
        const rows=h.changes.map(c=>{const q=findTask(s,c.taskId);return '<li><strong>'+e(q?machineName(s,q.machineId)+" · "+tr(q.name):c.taskId)+'</strong> · '+e(c.from+" → "+c.to)+'<small class="history-current">'+w("analytics.history.current",{times:q?starts(q).join(", "):"—"})+'</small></li>';}).join("");
        const title=h.scope==="bulk"?msg("analytics.history.bulk",{n:new Set(h.changes.map(c=>findTask(s,c.taskId)?.machineId)).size}):machineName(s,h.machineId);
        return '<div class="history-batch"><div class="analytics-actions"><details><summary><strong>'+e(title)+'</strong> · '+e(stamp(h.at))+' · admin <span class="hint">'+w("analytics.plan.machine",{n:h.changes.length})+'</span></summary><ul>'+rows+'</ul></details>'+button("restore-history",w("analytics.history.restore"),h.id,"secondary",!restorable(s,h))+'</div></div>';
      }).join("");
      let hostForm=empty(msg("analytics.groups.empty"));
      if(hosts.length===1 && !aliases[hosts[0]]) hostForm='<p>'+w("analytics.groups.single",{host:hosts[0]})+'</p>';
      else if(hosts.length) hostForm=hosts.map(host=>'<form class="filters analytics-filters" data-alias="'+e(host)+'">'+field(host,'<input maxlength="120" type="text" name="alias" placeholder="'+w("analytics.group.name")+'" value="'+e(aliases[host]||"")+'">')+'<button class="secondary">'+w("common.save")+'</button></form>').join("");
      return block(msg("analytics.history.title"),'<p class="hint">'+w("analytics.history.hint")+'</p>'+(history||empty(msg("analytics.history.empty"))))+block(msg("analytics.groups"),'<p>'+w("analytics.groups.hint")+'</p>'+hostForm);
    }
    const selected = id=>ui.picked===null||ui.picked.includes(id);
    const allMachines = s=>s.machines.filter(m=>scoped(s).some(q=>q.machineId===m.id));
    function lane(q, s) {
      const value=val(q), n=minutes(value),end=n+Math.min(DAY,q.duration||1);
      const tip=schedule(q)+" · "+zone+" · "+msg("analytics.plan.minutes",{n:q.duration}), name=tr(q.name);
      const aria=e(msg("analytics.plan.start")+" · "+machineName(s,q.machineId)+" · "+name);
      const disabled=!editable(s,q)?" disabled":"";
      return '<div class="analytics-plan-task mon-plan-row" data-row="'+e(q.id)+'"><strong class="plan-task-name" tabindex="0">'+e(name)+'<span class="plan-tooltip">'+e(tip)+'</span></strong><div class="plan-start"><div class="plan-lane"><div class="plan-rail mon-track" style="--start:'+n/DAY*100+'%"><span class="plan-interval mon-bar" style="width:'+(Math.min(DAY,end)-n)/DAY*100+'%"></span><span class="plan-interval continuation mon-bar" style="width:'+Math.max(0,end-DAY)/DAY*100+'%"></span><output class="plan-time" aria-hidden="true">'+e(value)+'</output><input class="plan-slider" type="range" min="0" max="1439" value="'+n+'" aria-label="'+aria+'" aria-valuetext="'+e(value)+'" data-slide="'+e(q.id)+'"'+disabled+'></div></div><div class="analytics-lane-controls">'+button("arrange-slot","→",q.id,"secondary",!!disabled,'title="'+w("analytics.plan.auto_slot")+'" aria-label="'+w("analytics.plan.auto_slot")+' · '+e(name)+'"')+'<input class="clock-input" type="text" '+clockPattern+' data-time="'+e(q.id)+'" value="'+e(ui.invalidTimes?.[q.id]??value)+'" aria-label="'+aria+'"'+disabled+'></div></div></div>';
    }
    function draftControls(s,edits) {
      const problem=problemWithDraft(s,edits);
      const reason=problem || (!edits.length?t("Изменений пока нет. Нажмите «Расставить выбранные» или измените время задания.","No changes yet. Choose Arrange selected or edit a task’s start time."):"");
      return '<div class="analytics-actions analytics-apply"><span>'+w("analytics.plan.changes",{n:new Set(edits.map(q=>q.taskId)).size})+'</span>'+button("apply",w("analytics.plan.apply"),"","primary",!!reason,'aria-describedby="mon-apply-reason"')+button("reset-draft",w("analytics.plan.reset"),"","secondary",!edits.length&&!Object.keys(ui.invalidTimes||{}).length)+'</div><p id="mon-apply-reason" class="'+(problem?'mon-plan-issue':'note')+'"'+(reason?'':' hidden')+'>'+e(reason)+'</p>';
    }
    function planner(s) {
      const tasks=scoped(s), all=allMachines(s), term=(ui.planSearch||"").toLowerCase();
      const machines=all.filter(m=>!term || tr(m.name).toLowerCase().includes(term)||tasks.some(q=>q.machineId===m.id && tr(q.name).toLowerCase().includes(term)));
      const limit=ui.limit==="all"?Math.max(1,machines.length):(Number(ui.limit)||5);
      ui.page=Math.max(0,Math.min(ui.page||0,Math.ceil(machines.length/limit)-1));
      const start=ui.page*limit,shown=machines.slice(start,start+limit);
      const folded=ui.folded||[], allFolded=shown.length>0&&shown.every(m=>folded.includes(m.id));
      const amount=all.filter(m=>selected(m.id)).length, edits=changed(s);
      const list=shown.map(m=>{
        const rows=tasks.filter(q=>q.machineId===m.id),collapsed=folded.includes(m.id);
        const title=e(tr(m.name)), taskCount=new Set(rows.map(q=>q.taskId)).size;
        return '<div class="analytics-machine"><div class="analytics-machine-row">'+button("arrange-machine","→",m.id,"secondary",!rows.some(q=>editable(s,q)),'aria-label="'+w("analytics.plan.auto_machine")+' · '+title+'" title="'+w("analytics.plan.auto_machine")+'"')+'<label><input type="checkbox" data-machine="'+e(m.id)+'"'+(selected(m.id)?" checked":"")+'>'+title+'</label><span class="hint">'+w("analytics.plan.machine",{n:taskCount})+'</span>'+button("fold",collapsed?"+":"−",m.id,"secondary",false,'aria-label="'+w(collapsed?"analytics.plan.expand":"analytics.plan.collapse")+' · '+title+'" aria-expanded="'+(!collapsed)+'"')+'</div>'+
          (collapsed?'':'<div class="plan-ruler" aria-hidden="true"><div class="plan-hours">'+hoursRuler()+'</div></div>'+rows.map(q=>lane(q,s)).join(""))+'</div>';
      }).join("");
      const last=s.history?.[0];
      return '<section class="panel analytics-planner"><div class="analytics-heading"><div><h2>'+w("analytics.view.planner")+'</h2><p class="hint">'+w("analytics.plan.horizon",{days:HORIZON})+'</p></div>'+button("arrange",w("analytics.plan.bulk"),"","primary",!tasks.some(q=>editable(s,q)&&selected(q.machineId)))+'</div>'+
        '<div class="analytics-actions"><label><input type="checkbox" id="mon-all-machines"'+(amount&&amount===all.length?' checked':'')+'> '+w("analytics.plan.all")+'</label><span class="hint">'+w("analytics.plan.selected",{n:amount,total:all.length})+'</span><label class="analytics-machine-search">'+w("analytics.plan.search")+' <input id="mon-plan-search" type="search" value="'+e(ui.planSearch||"")+'"></label></div>'+
        '<div class="analytics-plan-grid"><div class="analytics-toggle-row">'+button("fold-all",w(allFolded?"analytics.plan.expand_all":"analytics.plan.collapse_all"),"","link",!shown.length)+'</div>'+(list||empty(msg(tasks.length?"analytics.plan.no_results":"analytics.plan.empty")))+'</div>'+
        '<div class="analytics-actions analytics-pagination">'+button("page","‹","-1","secondary",!ui.page,'aria-label="'+w("analytics.page.previous")+'"')+'<span class="hint">'+w("analytics.plan.range",{from:machines.length?start+1:0,to:start+shown.length,total:machines.length})+'</span>'+button("page","›","1","secondary",start+limit>=machines.length,'aria-label="'+w("analytics.page.next")+'"')+
        field(msg("analytics.page.size"),'<select id="mon-page-size">'+["5","10","25","50","all"].map(n=>option(n,n==="all"?msg("analytics.page.all"):n,ui.limit||"5")).join("")+'</select>')+'</div>'+
        '<div id="mon-draft-controls">'+draftControls(s,edits)+'</div>'+
        (last?'<details><summary>'+w("analytics.plan.last")+'</summary><ul>'+last.changes.map(c=>'<li>'+escapeLabel(findTask(s,c.taskId)?.name||c.taskId)+' · '+e(c.from)+' → '+e(c.to)+'</li>').join("")+'</ul></details>'+button("undo",w("analytics.plan.undo"),last.id,"secondary",!restorable(s,last)):'')+'</section>';
    }
    function optimization(s) {
      const views=[["calendar","calendar"],["planner","planner"],["duration","duration"],["verify","protection"],["settings","settings"]];
      return '<header class="analytics-heading analytics-title"><h1>'+w("nav.analytics")+'</h1>'+(!["verify","settings"].includes(view)?storageFilter(s):'')+'</header>'+
        tabs(views.map(([path,key])=>["optimization/"+path,"analytics.view."+key]),"optimization/"+view)+
        (["calendar","planner"].includes(view)?windowForm(s):"")+
        ({calendar,planner,duration:durations,verify,settings:optSettings})[view](s);
    }
    function settings(s) {
      const current=["notifications","integrations"].includes(sub)?"settings/"+sub:"settings";
      const head='<h1>'+w("settings.title")+'</h1>'+tabs([["settings","settings.tab.general"],["settings/notifications","settings.tab.notifications"],["settings/integrations","integrations.title"],["groups","groups.title"]],current);
      const values=s.settings.monitor || {}, input=(key,type="text",val="",attrs="")=>'<input type="'+type+'" name="'+key+'" value="'+e(val)+'" '+attrs+'>';
      const disabled='<p class="note">'+e(networkHint())+'</p>';
      if(sub==="notifications") {
        const sample=(key,kind="text",val="")=>field(msg("notifications."+key),input(key,kind,val,"disabled"));
        return head+'<p class="hint">'+w("notifications.hint")+'</p><div class="columns">'+block("Telegram",'<p class="hint">'+w("notifications.telegram.hint")+'</p><fieldset disabled class="stack">'+sample("telegram_token","password")+sample("telegram_chat_ids")+sample("telegram_proxy")+'<div class="buttons"><button>'+w("common.save")+'</button><button class="secondary">'+w("notifications.test.telegram")+'</button></div></fieldset>'+disabled)+block(msg("notifications.email"),'<fieldset disabled class="stack">'+sample("smtp_host")+sample("smtp_port","number",587)+sample("smtp_encryption","text","STARTTLS")+sample("smtp_user")+sample("smtp_password","password")+sample("mail_from")+sample("mail_to")+'<div class="buttons"><button>'+w("common.save")+'</button><button class="secondary">'+w("notifications.test.email")+'</button></div></fieldset>'+disabled)+'</div>'+block(msg("notifications.latest"),empty(msg("notifications.latest.none")));
      }
      if(sub==="integrations") return head+block(msg("integrations.wall"),'<p class="hint">'+w("integrations.wall.hint")+'</p>'+props([["integrations.wall.url",routeLink("wall",w("integrations.wall.open"),"button-link")]]))+block(msg("integrations.zabbix"),'<p class="hint">'+w("integrations.zabbix.hint")+'</p>'+props([["integrations.zabbix.url_macro","<code>{$CUSTOS.URL}</code> = <code>https://demo.invalid</code>"],["integrations.zabbix.token_macro","<code>{$CUSTOS.TOKEN}</code> = —"],["integrations.zabbix.endpoints",'<code>/api/zabbix/status<br>/api/zabbix/discovery/agents<br>/api/zabbix/discovery/tasks<br>/api/health</code>']])+disabled);
      const settingsFields = {
        general:[["server_name","text","CUSTOS"],["default_language","select",lang],["heartbeat_interval_s","s",20,10,3600],["offline_after_min","min",15,1,10080],["logout_after_days","days",7,0,365]],
        thresholds:[["missed_grace_min","min",15,1,1440],["stale_days","days",7,1,365],["anomaly_drop_pct","pct",30,1,99],["anomaly_growth_factor","times",2,1.01,1000],["space_warn_days","days",14,0,365]],
        retention:[["history_months","months",12,1,120],["log_days","days",90,1,3650]],
        networks:[["ip_allow_site","textarea",""],["ip_allow_agents","textarea",""]]
      };
      return head+block(msg("settings.agents"),'<p class="hint">'+w("settings.agents.hint")+'</p>'+props([["settings.connection",routeLink("connect",w("nav.install"),"button-link")],["settings.server_fingerprint","<code>DEMO · 06 8D CF 50 2A</code>"]]))+
        Object.entries(settingsFields).map(([group,fields])=>'<form data-settings="'+group+'" class="panel settings-group"><h2>'+w("settings."+group)+'</h2><div class="field-grid">'+(group==="networks"?'<p class="hint field-wide">'+e(networkHint())+'</p>':'')+fields.map(([key,type,initial,min,max])=>{
          const val=key==="server_name"?(s.settings.serverName||initial):(values[key]??initial);
          let control;
          if(type==="select") control='<select name="'+key+'">'+option("ru","Русский",val)+option("en","English",val)+'</select>';
          else if(type==="textarea") control='<textarea name="'+key+'" rows="3" placeholder="192.168.1.0/24" disabled></textarea>';
          else if(type==="text") control=input(key,type,val,'maxlength="100" required');
          else control='<span class="unit-input">'+input(key,"number",val,'min="'+min+'" max="'+max+'" step="'+(type==="times"?"any":"1")+'" required')+'<span class="unit">'+w("settings.unit."+type)+'</span></span>';
          const hint=["default_language","heartbeat_interval_s","offline_after_min","logout_after_days","missed_grace_min","space_warn_days"].includes(key)?"settings."+key+".hint":key==="anomaly_growth_factor"?"settings.anomaly.hint":"";
          return '<label class="field">'+w("settings."+key)+control+(hint?'<span class="note">'+w(hint)+'</span>':'')+'</label>';
        }).join("")+'</div><div class="form-buttons"><button type="submit"'+(group==="networks"?" disabled":"")+'>'+w("common.save")+'</button></div></form>').join("");
    }
    function arrange(s,singleMachine=null,onlySlot=null,demonstrate=null) {
      ui.arrangeIssue="";
      if(ui.windowDraft) {note(problemWithDraft(s,[]),true);return;}
      const all=slots(s).filter(q=>q.enabled&&["weekly","daily","monthly"].includes(q.schedule));
      const visible=new Set(scoped(s).map(q=>q.id));
      const {start,span}=preparedPrefs(s);
      const moving=all.filter(q=>visible.has(q.id)&&editable(s,q) && (onlySlot?q.id===onlySlot:singleMachine?q.machineId===singleMachine:selected(q.machineId)));
      if(!moving.length) return;
      const rule=makeRule(all,today);
      const ordered=[...moving].sort((a,b)=>b.duration-a.duration || a.id.localeCompare(b.id));
      function availableStart(q,fixed,plannedTime,move) {
        for(let offset=0;offset+q.duration<=span;offset++) {
          const at=(start+offset)%DAY;
          if(move && at===minutes(q.time))continue;
          if(!rule(q,at,plannedTime,fixed))return time(at);
        }
        return null;
      }
      function fit(moveTarget) {
        const fixed=all.filter(q=>!moving.includes(q));
        const planned=new Map();
        const get=q=>planned.get(q.id)||val(q);
        for(const q of ordered) {
          const at=availableStart(q,fixed,get,q.id===moveTarget);
          if(at===null)return null;
          planned.set(q.id,at);
          fixed.push(q);
        }
        return planned;
      }
      const localSlots=moving.filter(q=>q.machineId===LOCAL_MACHINE);
      const target=demonstrate || (ui.step && lessonEdit(localSlots)?.id);
      let planned=fit(target);
      if(!planned && target)planned=fit(null);
      if(!planned) {
        const longest=ordered[0];
        const interval=time(start)+"–"+time(start+span);
        const description=tr(longest.name)+" · "+minLabel(longest.duration)+". ";
        ui.arrangeIssue=t("Не удалось разместить задания в окне ","Could not fit the tasks in the window ")+interval+". "+description+t("Расширьте и сохраните окно или отметьте меньше машин.","Extend and save the window, or select fewer machines.");
        note(ui.arrangeIssue,true);
        return;
      }

      // A packed NAS can leave the longest task exactly one start time. Try
      // another local slot against the full plan, keeping the other starts.
      if(target && localSlots.every(q=>planned.get(q.id)===q.time)) {
        const plannedTime=q=>planned.get(q.id)||val(q);
        for(const q of localSlots) {
          const at=availableStart(q,all,plannedTime,true);
          if(at!==null) {
            planned.set(q.id,at);
            break;
          }
        }
      }
      if(target && localSlots.every(q=>planned.get(q.id)===q.time)) {
        // A no-op must preserve existing drafts. A saved change can be reviewed
        // only if its slot still matches the agent and fits the current window.
        if(!changed(s).length && !problemWithDraft(s,[])) {
          for(const batch of s.history||[]) {
            const saved=batch.changes.find(c=>clockValid(c.from) && c.from!==c.to && localSlots.some(q=>
              c.taskId===q.taskId && (c.slot??0)===q.slot && c.to===q.time && !problemWithDraft(s,[q])));
            if(!saved)continue;
            ui.receipt={...saved,slot:saved.slot??0,machineId:LOCAL_MACHINE,recordedAt:batch.at};
            ui.lessonSlot=saved.slot ? saved.taskId+"@"+saved.slot : saved.taskId;
            ui.step=3;
            note(t("Расписание уже применено. Сверьте сохранённое изменение.","This schedule was already applied. Review the saved change."));
            return;
          }
        }
        ui.arrangeIssue=t("В этом окне свободного времени для переноса не нашлось. Чтобы попробовать другое расписание, измените границы окна и сохраните их.","No alternative start was found in this window. To try a different schedule, change the window and save it.");
        note(ui.arrangeIssue,true);
        return;
      }
      for(const q of moving) {
        delete ui.original[q.id];
        setDraft(q,planned.get(q.id));
      }
      ui.arrangedFor=target;
      ui.confirm=false;
      checkTourDraft(s);
      const edits=changed(s);
      const reason=problemWithDraft(s,edits);
      if(reason)note(reason,true);
      else note(edits.length?t("Время подобрано. Просмотрите черновик.","Times arranged. Review your draft."):t("Это расписание уже подходит для выбранного окна.","This schedule already fits the selected window."));
    }
    function remember(draft, changes) {
      const machines=new Set(changes.map(c=>findTask(draft,c.taskId)?.machineId));
      const machineId=machines.size===1?[...machines][0]:null;
      const mark={id:store.id(),at:new Date().toISOString(),scope:machineId?"machine":"bulk",machineId,changes};
      const items=[mark,...(draft.history||[])];
      let count=0;
      draft.history=items.filter(h=>{
        if(h.scope!==mark.scope || h.machineId!==mark.machineId) return true;
        count++;
        return count<=3;
      });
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
    function commit() {
      const latest=store.read(), edits=changed(latest);
      if(!canApply(latest,edits)) {note(problemWithDraft(latest,edits)||t("Черновик уже совпадает с расписанием на машине.","The draft already matches the schedule on the machine."),true);return;}
      const changes=edits.map(q=>({taskId:q.taskId,slot:q.slot,from:q.time,to:val(q)}));
      store.update(s=>{for(const c of changes) setTime(s,c,c.to);remember(s,changes);});
      ui.draft={};ui.original={};ui.invalidTimes={};ui.confirm=false;
      ui.undoUntil=Date.now()+5000;
      const localEdit=lessonEdit(edits);
      if(ui.step && localEdit) {
        const applied=changes.find(c=>c.taskId===localEdit.taskId && c.slot===localEdit.slot);
        ui.lessonSlot=localEdit.id;
        ui.receipt={...applied,machineId:LOCAL_MACHINE};
        ui.step=4;
      }
      note(t("Изменения расписания применены.","Schedule changes applied."));
    }
    function undo(id) {
      const done=store.read().history.find(h=>h.id===id);
      if(!restorable(store.read(),done)) return;
      store.update(s=>{for(const c of done.changes) setTime(s,c,c.from);s.history=s.history.filter(h=>h.id!==id);});
      ui.draft={};ui.original={};ui.invalidTimes={};ui.confirm=false;
      ui.undoUntil=0;
      if(ui.step && ui.receipt && done.changes.some(c=>c.taskId===ui.receipt.taskId && c.slot===ui.receipt.slot)) {
        ui.receipt=null;
        ui.step=2;
      }
      note(t("Прежнее расписание восстановлено.","Previous schedule restored."));
    }
    function lessonTarget(s) {
      const tasks=backupTasks(s).filter(q=>q.machineId===LOCAL_MACHINE);
      return tasks.find(q=>q.id===ui.lessonSlot) || tasks.find(q=>q.id==="office-docs") || tasks[0];
    }
    function lessonEdit(edits) {
      return edits.find(q=>q.machineId===LOCAL_MACHINE && q.id===ui.lessonSlot) ||
        edits.find(q=>q.machineId===LOCAL_MACHINE);
    }
    function checkTourDraft(s) {
      if(ui.step!==2 && ui.step!==3)return;
      const edits=changed(s), local=lessonEdit(edits);
      if(local && canApply(s,edits)) {
        ui.lessonSlot=local.id;
        ui.step=3;
      } else if(!sameReceipt(s)) {
        ui.step=2;
      }
    }
    function sameReceipt(s) {
      const r=ui.receipt, q=r && findTask(s,r.taskId);
      return q?.machineId===LOCAL_MACHINE && starts(q)[r.slot]===r.to &&
        !ui.windowDraft && !Object.keys(ui.invalidTimes||{}).length && !changed(s).length;
    }
    function clientLink(path,label) {
      const href=new URL(document.querySelector('[data-lab-app="client"]').href);
      href.hash="#client/"+path;
      return '<a class="button-link" data-action="client" data-id="'+e(path)+'" href="'+e(href.href)+'">'+e(label)+'</a>';
    }
    const tourRoute=step=>step===1?"optimization/calendar":"optimization/planner";
    function focusTour() {
      const heading=body.querySelector(".mon-tour h2");
      heading?.focus({preventScroll:true});
      heading?.closest(".mon-tour")?.scrollIntoView({block:"nearest"});
    }
    function moveTour(step) {
      ui.step=step;
      ui.note="";ui.arrangeIssue="";
      if(route!==tourRoute(step))routeTo(tourRoute(step));
      else {draw();focusTour();}
    }
    function tour(s) {
      if(!ui.step || ["connect","updates"].includes(ctx.course?.phase?.()))return "";
      const task=lessonTarget(s), receipt=ui.receipt, stored=receipt && findTask(s,receipt.taskId);
      const workstation=machineName(s,LOCAL_MACHINE);
      const step=ui.step;
      const titles=[
        t("Откройте «Подбор времени»","Open Schedule planner"),
        t("Подберите время для задания Windows","Find a start time for the Windows task"),
        t("Проверьте новое расписание","Review the new schedule"),
        t("Расписание применено","Schedule applied")
      ];
      const next=(action,label,disabled=false)=>button(action,e(label),"","primary",disabled);
      let text="", summary="", action="";
      const edits=changed(s), local=lessonEdit(edits);
      if(route!==tourRoute(step)) {
        text=t("Вернитесь к текущему шагу, чтобы продолжить обучение.","Return to the current step to continue the walkthrough.");
        action=next("tour-resume",t("Перейти к шагу","Return to step"));
      } else if(step===4 && receipt && stored?.machineId===LOCAL_MACHINE) {
        const current=starts(stored)[receipt.slot];
        summary=machineName(s,stored.machineId)+" · "+tr(stored.name)+" · "+receipt.from+" → "+receipt.to;
        text=current===receipt.to
          ?t("Клиент получил новое время. Его можно проверить в поле «Расписание» этой же карточки. Обучение можно завершить.","The client has the new start time. You can check it under Schedule on the same task card. You can now finish the walkthrough.")
          :t("После применения расписание изменилось. Сейчас на машине указано ","The schedule changed after this edit. The machine now reports ")+(current||"—")+".";
        action=clientLink("tasks/"+encodeURIComponent(receipt.taskId),t("Открыть задание в клиенте","Open this task in the client"));
      } else if(!s.machines.some(m=>m.id===LOCAL_MACHINE)) {
        summary="OFFICE-PC · Windows";
        text=t("Подключите OFFICE-PC, чтобы его задания появились в календаре Monitor. После подключения вы вернётесь к подбору времени.","Connect OFFICE-PC so its tasks appear on the Monitor calendar. The lesson returns to the planner after the machine is connected.");
        action=next("tour-enroll",t("Подключить OFFICE-PC","Connect OFFICE-PC"));
      } else if(!task || (step===4 && !stored)) {
        text=t("Для подбора нужно включённое задание этой машины с фиксированным временем и сетевым хранилищем. Проверьте задания в клиенте.","The planner needs an enabled task on this machine with a fixed start time and shared storage. Check the tasks in the client.");
        action=clientLink("tasks",t("Открыть задания Windows","Open Windows tasks"));
      } else if(!editable(s,task)) {
        summary=workstation+" · "+tr(task.name);
        text=t("Проверьте в настройках клиента связь с Monitor и разрешение менять задания. Затем вернитесь к подбору времени.","Check the Monitor connection and permission to edit tasks in the client settings. Then return to the planner.");
        action=clientLink("settings",t("Открыть настройки клиента","Open client settings"));
      } else if(step===1) {
        summary=workstation+" · "+tr(task.name)+" · "+task.time;
        text=t("Сравните задания на суточной шкале. У этой машины и соседних заданий общее хранилище ","Compare tasks on the 24-hour timeline. This machine and the other tasks share ")+task.hosts[0]+".";
        action=next("tour-next",t("Открыть подбор времени","Open schedule planner"));
      } else if(step===2) {
        summary=workstation+" · "+tr(task.name)+" · "+task.time;
        const reason=problemWithDraft(s,edits);
        text=reason || ui.arrangeIssue || t("Нажмите «Расставить выбранные» или передвиньте метку задания OFFICE-PC на суточной шкале.","Choose Arrange selected or move an OFFICE-PC task marker on its timeline.");
        if(ui.windowDraft || (ui.arrangeIssue && !reason)) {
          action=next("tour-window",ui.windowDraft?t("Проверить и сохранить окно","Review and save window"):t("Изменить окно копирования","Edit backup window"));
        } else {
          action=next("tour-next",(local && !reason) || sameReceipt(s)?t("Перейти к проверке","Review schedule"):msg("analytics.plan.bulk"));
          if(reason)action+=button("tour-inspect",e(t("Посмотреть черновик","Inspect draft")),"","secondary");
        }
      } else if(step===3) {
        if(local) {
          summary=workstation+" · "+tr(local.name)+" · "+local.time+" → "+val(local);
          const original=ui.arrangedFor && slots(s).find(q=>q.id===ui.arrangedFor && q.id!==local.id && val(q)===q.time);
          const retained=original ? t("Прежнее время задания «","The start time for “")+tr(original.name)+t("» останется ","” will stay at ")+original.time+". " : "";
          text=problemWithDraft(s,edits) || retained+t("Нажмите «Применить изменения», сверьте часы в диалоге и подтвердите новое расписание.","Choose Apply changes, review the times in the dialog and confirm the new schedule.");
          action=next("apply",msg("analytics.plan.apply"),!canApply(s,edits));
        } else if(sameReceipt(s)) {
          summary=workstation+" · "+tr(stored.name)+" · "+receipt.from+" → "+receipt.to;
          text=receipt.recordedAt ? t("В истории сохранено изменение от ","The change was saved on ")+stamp(receipt.recordedAt)+t(". Часы на машине совпадают. Перейдите к проверке в клиенте.",". The machine reports the same time. Continue to the client check.")
            :t("Вы уже подтвердили это изменение. Новый запуск запланирован в клиенте.","You have already confirmed this change. The client has the new start time.");
          action=next("tour-next",t("Проверить в клиенте","Check in client"));
        } else {
          text=t("Подготовьте новое время для задания Windows на предыдущем шаге.","Prepare a new time for a Windows task in the previous step.");
          action=next("tour-plan",t("Подобрать время","Arrange start times"));
        }
      }
      const back=step>1?button("tour-back",e(t("Назад","Back")),"","secondary"):ctx.course?.active()?button("tour-updates",e(t("К обновлениям","Back to updates")),"","secondary"):"";
      const progress=ctx.course?.active()?t("Обучение Monitor · 3 / 3 · Шаг ","Monitor walkthrough · 3 / 3 · Step "):t("Обучение · ","Walkthrough · ");
      const end=step===4?next("tour-end",t("Завершить обучение","Finish walkthrough")):button("tour-end",t("Выйти","Exit"),"","mon-text");
      return '<section class="mon-tour" aria-label="'+e(t("Обучение","Walkthrough"))+'"><div class="mon-tour-copy"><small>'+e(progress)+step+' / 4</small><h2 tabindex="-1">'+e(titles[step-1])+'</h2>'+(summary?'<strong class="mon-tour-task">'+e(summary)+'</strong>':'')+muted(text)+'</div><div class="mon-actions">'+back+action+end+'</div></section>';
    }
    const monitorRead = () => store.monitorRead ? store.monitorRead() : store.read();
    let disposed=false,dialog=null,undoTimer;
    const graphs=[];
    const activeFlags = () => slots(monitorRead());
    const routeTo=v=>{ui.note="";ui.confirm=false;go(v);};
    function draw() {
      if(disposed||dialog?.open)return;
      clearTimeout(undoTimer);
      const s=monitorRead(), ids=new Set(slots(s).map(q=>q.id));
      for(const id of Object.keys(ui.draft)) if(!ids.has(id)){delete ui.draft[id];delete ui.original[id];}
      for(const id of Object.keys(ui.invalidTimes||{}))if(!ids.has(id))delete ui.invalidTimes[id];
      if(ui.step && rawTab==="optimization" && view==="calendar")ui.step=1;
      if(ui.step===1 && rawTab==="optimization" && view==="planner")ui.step=2;
      const content=rawTab==="task"?machineTask(s):rawTab==="tasks"||tab==="machines"?machineView(s):tab==="runs"?runView(s):tab==="problems"?problems(s):tab==="optimization"?optimization(s):tab==="settings"?settings(s):overview(s);
      for(const chart of graphs.splice(0)) chart.destroy();
      body.innerHTML=tour(s)+(ui.note?'<div class="flash '+(ui.noteError?'flash-error':'flash-success')+' mon-feedback" role="status">'+e(ui.note)+'</div>':'')+content;
      if(tab==="optimization"&&view==="planner"&&ui.undoUntil>Date.now()&&s.history[0]){
        const last=s.history[0], toast=document.createElement("div");
        toast.className="analytics-toast";toast.setAttribute("role","status");
        toast.innerHTML=w("analytics.plan.queued_message")+button("undo",w("analytics.plan.undo"),last.id,"secondary",!restorable(s,last));
        body.append(toast);undoTimer=setTimeout(()=>toast.remove(),Math.max(1,ui.undoUntil-Date.now()));
      }
      if(rawTab==="task") plot(s,orderedRuns(s).filter(r=>r.taskId===sub && Date.now()-runDate(r)<=90*DAY_MS));
      const titleEl=body.querySelector("h1");
      if(titleEl)ctx.title((titleEl.firstChild?.textContent||titleEl.textContent).trim());
    }
    function startTour(event) {
      if(event?.detail?.resume && ui.savedStep){
        const step=ui.savedStep;
        ui.savedStep=null;
        moveTour(step);
        return;
      }
      ui.savedStep=null;
      const s=monitorRead();
      ui.lessonSlot=null;ui.receipt=null;ui.arrangedFor=null;
      const target=lessonTarget(s);
      ui.lessonSlot=target?.id;
      ui.storage=target?.hosts[0] || "";
      ui.picked=[LOCAL_MACHINE];
      ui.planSearch="";ui.page=0;
      ui.folded=(ui.folded||[]).filter(mid=>mid!==LOCAL_MACHINE);
      ui.day=ui.month=today+1;
      moveTour(1);
    }
    function confirmAction(title,message,html,okLabel,cb, action="confirm-local") {
      dialog=document.createElement("dialog");dialog.className="mon-dialog";dialog.setAttribute("aria-labelledby","mon-dialog-heading");
      const opener=document.activeElement,returnAction=opener?.dataset?.action;
      dialog.innerHTML='<h2 id="mon-dialog-heading">'+e(title)+'</h2><p>'+e(message)+'</p>'+html+
        '<div class="analytics-actions"><button type="button" class="secondary" data-close autofocus>'+w("common.cancel")+'</button><button type="button" class="primary" data-action="'+action+'">'+e(okLabel)+'</button></div>';
      body.append(dialog);
      dialog.querySelector("[data-close]").onclick=()=>dialog.close();
      dialog.querySelector("[data-action]").onclick=ev=>{ev.stopPropagation();dialog.close("ok");};
      dialog.addEventListener("close",()=>{const accept=dialog.returnValue==="ok",value=dialog.querySelector("[name=value]")?.value;dialog.remove();dialog=null;if(accept)cb(value);if(!disposed){draw();if(accept && ui.step===4 && action==="commit")focusTour();else body.querySelector('[data-action="'+returnAction+'"]')?.focus({preventScroll:true});}},{once:true});
      dialog.showModal();
    }
    const changeList=rows=>'<ul class="analytics-confirm-list">'+rows.map(([name,from,to])=>'<li>'+e(name)+' · '+e(from)+' → '+e(to)+'</li>').join("")+'</ul>';
    let drag=null;
    function pointing(event) {
      const rail=event.target.closest(".plan-rail");
      const bounds=rail.getBoundingClientRect();
      return Math.max(0,Math.min(1439,Math.round((event.clientX-bounds.left)*1440/bounds.width)));
    }
    function pointer(event) {
      const slider=event.target.closest("[data-slide]");
      if(!slider||slider.disabled||typeof slider.setPointerCapture!=="function")return;
      if(event.type==="pointerdown"){
        if(event.button!==0||drag)return;
        const q=activeFlags().find(q=>q.id===slider.dataset.slide),previous=Number(slider.value),where=pointing(event);
        if(!q||!Number.isFinite(where))return;
        const delta=(where-previous+DAY)%DAY;
        drag={id:event.pointerId,offset:delta<q.duration?delta:0,previous};
        event.preventDefault();slider.focus({preventScroll:true});slider.setPointerCapture(event.pointerId);slider.closest(".plan-lane").classList.add("dragging");
      }
      if(!drag||drag.id!==event.pointerId)return;
      if(event.type==="lostpointercapture"||event.type==="pointercancel"){
        slider.value=drag.previous;drag=null;slider.closest(".plan-lane").classList.remove("dragging");input({target:slider});return;
      }
      slider.value=(pointing(event)-drag.offset+DAY)%DAY;input({target:slider});
      if(event.type==="pointerup"){
        drag=null;slider.closest(".plan-lane").classList.remove("dragging");
        if(slider.hasPointerCapture(event.pointerId))slider.releasePointerCapture(event.pointerId);
        change({target:slider});
      }
    }
    const selectedTaskName=(s,q)=>machineName(s,q.machineId)+" · "+tr(q.name);
    function download(name,blob) {
      const url=URL.createObjectURL(blob), a=document.createElement("a");
      a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    }
    function click(event) {
      const el=event.target.closest("[data-action]");
      if(!el||!body.contains(el)||el.disabled)return;
      const {action,id}=el.dataset,s=monitorRead(),beforeStep=ui.step;
      if(el.tagName==="A"){if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();}
      switch(action){
        case "nav":routeTo(id);return;
        case "client":ctx.open("client",id);return;
        case "tour":startTour();return;
        case "tour-end":{
          const completed=ui.step===4;
          ui.step=0;ui.savedStep=null;ui.receipt=null;
          if(ctx.course?.active())ctx.course.finish();
          if(completed)note(t("Обучение завершено. Применённое расписание сохранено.","Walkthrough complete. The applied schedule is saved."));
          break;
        }
        case "tour-updates":window.CustosMonitorLab.closeTutorial();ctx.course.backToUpdates();return;
        case "tour-enroll":window.CustosMonitorLab.closeTutorial();ctx.course.enrollForPlanner();return;
        case "tour-resume":moveTour(ui.step);return;
        case "tour-window":{
          const form=body.querySelector("#mon-window");
          form.closest("details").open=true;
          form.elements[ui.windowDraft && clockValid(form.elements.start.value) ? "end" : "start"].focus({preventScroll:true});
          form.scrollIntoView({block:"center"});
          return;
        }
        case "tour-inspect":{
          const controls=body.querySelector("#mon-draft-controls");
          controls.tabIndex=-1;controls.focus({preventScroll:true});
          controls.scrollIntoView({block:"center"});
          return;
        }
        case "tour-back":moveTour(Math.max(1,ui.step-1));return;
        case "tour-plan":
        case "tour-next":{
          if(action==="tour-next" && ui.step===1){moveTour(2);return;}
          if(action==="tour-next" && ui.step===3 && sameReceipt(s)){moveTour(4);return;}
          if(action==="tour-next" && ui.step===2 && ((lessonEdit(changed(s)) && canApply(s,changed(s))) || sameReceipt(s))){moveTour(3);return;}
          const target=lessonTarget(s);
          if(!target || !editable(s,target))return;
          ui.step=2;ui.storage=target.hosts[0];ui.picked=[LOCAL_MACHINE];
          arrange(s,LOCAL_MACHINE,null,target.id);
          break;
        }
        case "rename-machine":case "group-machine":{
          const m=s.machines.find(m=>m.id===id);if(!m)return;
          const rename=action==="rename-machine",input=rename?'<input name="value" maxlength="255" value="'+escapeLabel(m.name)+'">':'<select name="value">'+option("",msg("groups.none"),m.groupId||"")+(s.groups||[]).map(g=>option(g.id,g.name,m.groupId)).join("")+'</select>';
          confirmAction(msg(rename?"agent.rename.title":"agent.group.title"),tr(m.name),field(msg(rename?"agent.display_name":"agent.group"),input)+(rename?'':routeLink("groups",w("agent.group.manage"))),msg("common.save"),value=>{
            store.update(d=>{const target=d.machines.find(m=>m.id===id);if(!target)return;
              if(rename){target.hostname ||= target.name;target.name=value.trim()||target.hostname;}else target.groupId=value||null;});
          });return;
        }
        case "filter-machine":ui.machineFilter=id;break;
        case "delete-issue":
          confirmAction(msg("problems.delete"),msg("problems.delete.confirm"),"",msg("problems.delete"),()=>{
            store.update(d=>{d.issues=d.issues.filter(i=>i.id!==id);if(d.lastReport)d.lastReport.issues=d.lastReport.issues.filter(i=>i.id!==id);});note(msg("problems.delete"));
          });return;
        case "delete-task":case "toggle-task":{
          const q=findTask(s,id),m=s.machines.find(m=>m.id===q?.machineId);
          if(!q||!m?.online||!m.allowRemote)return;
          const remove=action==="delete-task",label=msg(remove?"task.action.delete":q.enabled?"task.action.disable":"task.action.enable");
          confirmAction(label,remove?msg("task.confirm.delete",{name:tr(q.name)}):label+" · "+tr(q.name),"",label,()=>{
            store.update(d=>{const task=findTask(d,id);if(!task)return;if(remove)d.tasks=d.tasks.filter(q=>q.id!==id);else task.enabled=!task.enabled;});
            if(remove)routeTo("machines/"+m.id);
          });return;
        }
        case "run-now":{
          const runId=store.run(id,"success");if(runId){routeTo("runs/"+runId);return;}break;
        }
        case "month":{const m=new Date(ui.month*DAY_MS);ui.month=Date.UTC(m.getUTCFullYear(),m.getUTCMonth()+Number(id),1)/DAY_MS;ui.day=Math.min(today+HORIZON-1,Math.max(today-30,ui.month));break;}
        case "today":ui.month=ui.day=today;break;
        case "day":ui.day=Number(id);break;
        case "fold":{const set=new Set(ui.folded||[]);if(set.has(id))set.delete(id);else set.add(id);ui.folded=[...set];break;}
        case "fold-all":{const visible=[...body.querySelectorAll("[data-action=fold]")].map(b=>b.dataset.id),previous=new Set(ui.folded||[]),fold=!visible.every(id=>previous.has(id));for(const id of visible)if(fold)previous.add(id);else previous.delete(id);ui.folded=[...previous];break;}
        case "page":ui.page+=Number(id);break;
        case "arrange":arrange(s);break;
        case "arrange-machine":arrange(s,id);break;
        case "arrange-slot":arrange(s,null,id);break;
        case "reset-draft":ui.draft={};ui.original={};ui.invalidTimes={};ui.note="";ui.arrangeIssue="";checkTourDraft(s);break;
        case "apply":{
          const edits=changed(s);if(!canApply(s,edits))return;
          confirmAction(msg("analytics.plan.apply"),msg("analytics.plan.warning"),changeList(edits.map(q=>[selectedTaskName(s,q),q.time,val(q)])),t("Подтвердить расписание","Confirm schedule"),commit,"commit");return;
        }
        case "undo":undo(id);break;
        case "restore-history":{
          const item=s.history.find(h=>h.id===id);if(!restorable(s,item))return;
          confirmAction(msg("analytics.history.restore"),msg("analytics.history.confirm"),changeList(item.changes.map(c=>[selectedTaskName(s,findTask(s,c.taskId)),c.to,c.from])),msg("analytics.history.restore"),()=>undo(id));return;
        }
        case "heat":{
          const [mid,d]=id.split("|");ui.runFilter=mid;ui.outcome="";ui.runFrom=ui.runTo=clockDay(Number(d));ui.hours=false;routeTo("runs");return;
        }
        case "clear-runs":ui.outcome=ui.runFilter=ui.runFrom=ui.runTo="";ui.hours=false;if(sub){routeTo("runs");return;}break;
        case "download-log":{const r=findRun(s,id);if(r)download("custos-run.log",new Blob([(r.log||[]).map(tr).join("\r\n")],{type:"text/plain;charset=utf-8"}));return;}
        case "export":{
          // Spreadsheet readers treat some cell prefixes as formulas, even inside CSV quotes.
          const cell=v=>'"'+(/^[=+@\-\t\r]/.test(String(v))?"'":"")+String(v).replaceAll('"','""')+'"';
          const rows=filteredRuns(s).map(r=>[stamp(r.startedAt),machineName(s,r.machineId),taskName(s,r),msg("status."+stateCode(r)),minLabel(r.duration),fmtSize(r.size)]);
          rows.unshift(["runs.col.started","runs.col.agent","runs.col.task","runs.col.status","runs.col.duration","runs.col.written"].map(key=>msg(key)));
          download("custos-runs.csv",new Blob(["\uFEFF"+rows.map(row=>row.map(cell).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));return;
        }
        default:return;
      }
      draw();
      if(ui.step>beforeStep || (ui.arrangeIssue && el.closest(".mon-tour")))focusTour();
      else [...body.querySelectorAll("[data-action]")].find(b=>b.dataset.action===action&&b.dataset.id===id)?.focus({preventScroll:true});
    }
    function refreshDraftFeedback(s) {
      checkTourDraft(s);
      const controls=body.querySelector("#mon-draft-controls");
      if(controls)controls.innerHTML=draftControls(s,changed(s));
      const guide=body.querySelector(".mon-tour");
      if(guide)guide.outerHTML=tour(s);
    }
    function syncWindow(form,input) {
      const name=input.dataset.clock||input.name,box=form.elements[name],slider=form.querySelector('[data-clock="'+name+'"]');
      if(!box||!slider)return;
      if(input===slider)box.value=time(Number(slider.value));
      else if(clockValid(box.value))slider.value=minutes(box.value);
      const start=form.elements.start.value,end=form.elements.end.value,s=monitorRead();
      const changed=start!==(s.settings.windowStart||"22:00") || end!==(s.settings.windowEnd||"04:00");
      const wasChanged=!!ui.windowDraft;
      ui.arrangeIssue="";
      ui.windowDraft=changed?{start,end}:null;
      form.querySelector("[data-window-unsaved]").hidden=!changed;
      if(wasChanged!==changed)refreshDraftFeedback(s);
      if(!clockValid(start)||!clockValid(end))return;
      slider.setAttribute("aria-valuetext",box.value);
      const a=minutes(start),b=minutes(end),band=form.querySelector(".window-band");
      band.style.setProperty("--first",Math.min(a,b)*100/DAY+"%");band.style.setProperty("--last",Math.max(a,b)*100/DAY+"%");band.classList.toggle("overnight",b<=a);
      form.closest("details").querySelector("[data-window-caption]").textContent=a===b?msg("analytics.window.full"):start+" → "+end+(a>b?" · "+msg("analytics.window.tomorrow"):"");
    }
    function paintLane(q,row,at) {
      const n=minutes(at),track=row.querySelector(".plan-rail"),slider=row.querySelector("[data-slide]");
      slider.value=n;slider.setAttribute("aria-valuetext",at);
      row.querySelector("output").textContent=at;
      track.style.setProperty("--start",100*n/DAY+"%");const bars=track.querySelectorAll(".mon-bar");
      bars[0].style.width=100*Math.min(q.duration,DAY-n)/DAY+"%";bars[1].style.width=100*Math.max(0,Math.min(n,q.duration-(DAY-n)))/DAY+"%";
    }
    function editClock(el) {
      const s=monitorRead(),q=slots(s).find(q=>q.id===el.dataset.time);
      if(!q||!editable(s,q))return;
      ui.arrangeIssue="";
      if(clockValid(el.value)) {
        const updated=val(q)!==el.value || Object.hasOwn(ui.invalidTimes||{},q.id);
        if(!updated)return;
        setDraft(q,el.value);
        paintLane(q,el.closest("[data-row]"),el.value);
      } else {
        ui.invalidTimes||={};
        if(ui.invalidTimes[q.id]===el.value)return;
        ui.invalidTimes[q.id]=el.value;
      }
      el.setAttribute("aria-invalid",String(!clockValid(el.value)));
      // Updating the feedback leaves the input in place. A click on Apply can
      // now follow a typed time without a blur redraw removing that button.
      refreshDraftFeedback(s);
    }
    function input(event) {
      const el=event.target;
      if(el.closest("#mon-window")){syncWindow(el.form,el);return;}
      if(["mon-plan-search","mon-machine-search"].includes(el.id)) {
        const plan=el.id==="mon-plan-search";ui[plan?"planSearch":"machineSearch"]=el.value;if(plan)ui.page=0;
        const id=el.id,pos=el.selectionStart;draw();const field=body.querySelector("#"+id);field?.focus({preventScroll:true});if(field)field.setSelectionRange(pos,pos);return;
      }
      if(el.hasAttribute("data-time")){editClock(el);return;}
      if(!el.hasAttribute("data-slide"))return;
      const q=activeFlags().find(q=>q.id===el.dataset.slide);if(!q)return;
      const row=el.closest("[data-row]"),at=time(Number(el.value));
      paintLane(q,row,at);
      row.querySelector("[data-time]").value=at;
    }
    function change(event) {
      const el=event.target,s=monitorRead();ui.note="";
      if(el.hasAttribute("data-time")){editClock(el);return;}
      if(el.id==="mon-storage"){ui.storage=el.value;ui.page=0;}
      else if(el.id==="mon-machine-group")ui.machineGroup=el.value;
      else if(el.id==="mon-page-size"){ui.limit=el.value;ui.page=0;}
      else if(el.id==="mon-all-machines")ui.picked=el.checked?null:[];
      else if(el.hasAttribute("data-machine")){const picked=new Set(ui.picked===null?s.machines.map(m=>m.id):ui.picked);if(el.checked)picked.add(el.dataset.machine);else picked.delete(el.dataset.machine);ui.picked=[...picked];}
      else if(el.hasAttribute("data-slide")){
        const q=slots(s).find(q=>q.id===el.dataset.slide);
        if(!q||!editable(s,q)||!el.reportValidity())return;
        setDraft(q,time(Number(el.value)));ui.confirm=false;
        checkTourDraft(s);
      }else return;
      const attr=["data-slide","data-time","data-machine"].find(k=>el.hasAttribute(k));
      draw();if(attr)[...body.querySelectorAll("["+attr+"]")].find(b=>b.getAttribute(attr)===el.getAttribute(attr))?.focus({preventScroll:true});else if(el.id)body.querySelector("#"+el.id)?.focus({preventScroll:true});
    }
    function submit(event) {
      const form=event.target;event.preventDefault();if(!form.reportValidity())return;
      if(form.id==="mon-runs-filter"){
        ui.runFilter=form.querySelector("#mon-run-machine").value;ui.outcome=form.querySelector("#mon-outcome").value;
        ui.runFrom=form.elements.from.value;ui.runTo=form.elements.to.value;
        if(sub==="machine"){routeTo("runs");return;}
      }else if(form.id==="mon-window"){
        const start=form.elements.start.value,end=form.elements.end.value;
        ui.windowDraft=null;ui.arrangeIssue="";
        store.update(s=>{s.settings.windowStart=start;s.settings.windowEnd=end;});checkTourDraft(monitorRead());note(t("Окно сохранено.","Backup window saved."));
      }else if(form.hasAttribute("data-alias")){
        const host=form.dataset.alias,alias=form.elements.alias.value.trim();
        store.update(s=>{s.settings.storageAliases ||= {};if(alias)s.settings.storageAliases[host]=alias;else delete s.settings.storageAliases[host];});
      }else if(form.id==="mon-agent-settings"){
        const entries=Object.fromEntries(new FormData(form)),current=store.read().machines.find(m=>m.id===sub);
        if(!current?.online||!current.allowRemote)return;
        if(!current.os.toLowerCase().includes("linux")) entries.allowAll=entries.allowAll==="1";
        store.update(d=>{if(sub==="workstation")Object.assign(d.settings.clientPreferences ||= {},entries);
          else Object.assign(d.machines.find(m=>m.id===sub).preferences ||= {},entries);});
        routeTo("machines/"+sub);return;
      }else if(form.hasAttribute("data-settings")){
        const entries=Object.fromEntries(new FormData(form));
        store.update(s=>{s.settings.monitor=Object.assign(s.settings.monitor||{},entries);if(entries.server_name)s.settings.serverName=entries.server_name.trim();});note(t("Настройки сохранены.","Settings saved."));
      }else return;
      draw();
    }
    root.addEventListener("custos-tutorial",startTour);
    ctx.setNav(navItems,["tasks","task"].includes(rawTab)?"machines":tab,routeTo);
    ctx.title(title);
    body.addEventListener("click",click);body.addEventListener("change",change);body.addEventListener("input",input);body.addEventListener("submit",submit);
    draw();
    if(rawTab==="machines" && detail==="storage")body.querySelector("#mon-storages")?.scrollIntoView?.({block:"start"});
    const pointerTypes=["pointerdown","pointermove","pointerup","pointercancel","lostpointercapture"];
    for(const type of pointerTypes)body.addEventListener(type,pointer);
    let lastProgress=JSON.stringify(store.activeRun?.());
    const unsub=store.subscribe(()=>{
      const now=JSON.stringify(store.activeRun?.());
      if(now!==lastProgress) {
        lastProgress=now;
        if(!["overview","machines","task"].includes(rawTab) || detail==="settings" || dialog?.open || drag) return;
      }
      draw();
    });
    return ()=>{disposed=true;clearTimeout(undoTimer);for(const type of pointerTypes)body.removeEventListener(type,pointer);for(const chart of graphs)chart.destroy();unsub();root.removeEventListener("custos-tutorial",startTour);if(dialog?.open)dialog.close();body.removeEventListener("click",click);body.removeEventListener("change",change);body.removeEventListener("input",input);body.removeEventListener("submit",submit);};
  }
  window.CustosMonitorLab={mount,nav,closeTutorial(){
    const ui=mount.ui;
    if(ui?.step){ui.savedStep=ui.step;ui.step=0;}
  },clientReview(taskId){
    const ui=mount.ui;
    return ui?.step===4 && ui.receipt?.taskId===taskId ? {...ui.receipt} : null;
  },reset:()=>{delete mount.ui;}};
})();
