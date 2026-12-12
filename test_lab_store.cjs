const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = ['assets/lab-store.js','tools/previous-demo-fixture.js'].map(file=>readFileSync(join(__dirname,file),'utf8')).join('\n');

function createTab({lang = 'en', page = 'demo/', project = '/project', contents = new Map(), storageBlocked = false, practice = false, globals = {}, isolated = false} = {}) {
  const localStorage = {
    getItem(key) {
      if (storageBlocked) throw new Error('Storage disabled');
      return contents.get(key) ?? null;
    },
    setItem(key, value) { contents.set(key, value); }
  };
  const window = new EventTarget();
  runInNewContext(source, {
    window, localStorage, TextEncoder, ...globals, location: {pathname: project + '/' + lang + '/' + page}
  });
  return practice ? window.CustosPracticeStore.create(lang,{isolated}) : window.CustosLabStore.create(lang,{isolated});
}

test('the client filter determines which file versions can be recovered', () => {
  const store = createTab();
  store.update(state => {
    const task = state.tasks.find(item => item.id === 'office-docs');
    task.filters = 'Invoices\\*.CSV;Notes.???';
    task.verify = false;
  });
  const runId = store.run('office-docs', 'success', {local: true});
  const state = store.read();
  const copy = state.copies.find(item => item.runId === runId);
  assert.deepEqual(Array.from(copy.files, item => item.path).sort(), ['Invoices/Invoice.csv', 'Notes.txt']);
  assert.ok(copy.files.every(item => item.size === Buffer.byteLength(item.content)));
  assert.equal(state.runs.find(run => run.id === runId).verified, false);

  const before = state.copies.length;
  const cancelled = store.run('office-docs', 'cancelled', {local: true});
  assert.equal(store.read().runs.find(run => run.id === cancelled).status, 'cancelled');
  assert.equal(store.read().copies.length, before);
});

test('training disconnects the initial workstation and re-enrolls it with existing runs', () => {
  const contents = new Map();
  const store = createTab({contents});
  const workstation = state => state.machines.find(machine => machine.id === 'workstation');
  assert.equal(store.monitorRead().machines.length, 3);
  assert.equal(workstation(store.read()).online, true);
  store.disconnectWorkstation();
  assert.equal(workstation(store.read()).connected, false);
  assert.equal(workstation(store.read()).online, false);
  const localRun = store.run('office-docs', 'success', {local:true});
  assert.ok(localRun);
  assert.equal(workstation(store.monitorRead()), undefined);
  assert.ok(!store.monitorRead().tasks.some(task => task.id === 'office-docs'));
  assert.ok(!store.monitorRead().runs.some(run => run.id === localRun));
  assert.equal(store.connectWorkstation('https://another-monitor.example'), false);
  assert.equal(workstation(store.monitorRead()), undefined);
  assert.equal(store.connectWorkstation(' ' + store.connectionLine() + ' ', {allowRemote:false}), true);
  const reopened = createTab({contents, page:'monitor/'});
  const report = reopened.monitorRead();
  assert.ok(workstation(report).online);
  assert.equal(workstation(report).allowRemote, false);
  assert.ok(report.runs.some(run => run.id === localRun));
  assert.ok(report.tasks.some(task => task.id === 'office-docs'));
});

test('Monitor retains the last report until the enrolled client reconnects', () => {
  const store = createTab();
  assert.equal(store.connectWorkstation(store.connectionLine()), true);
  const toggle = online => store.update(state => {
    state.machines.find(machine => machine.id === 'workstation').online = online;
  });
  toggle(false);
  assert.equal(store.run('office-docs'), null);
  assert.ok(store.monitorRead().tasks.some(task => task.id === 'office-docs'));
  const localRun = store.run('office-docs', 'success', {local: true});
  assert.ok(localRun);
  assert.ok(store.read().copies.some(item => item.runId === localRun));
  assert.ok(!store.monitorRead().runs.some(item => item.id === localRun));
  assert.ok(!store.monitorRead().copies.some(item => item.runId === localRun));
  assert.equal(store.connectWorkstation('https://another-monitor.example'), false);
  assert.ok(!store.monitorRead().runs.some(item => item.id === localRun));
  assert.equal(store.connectWorkstation(' ' + store.connectionLine() + ' '), true);
  assert.ok(store.monitorRead().runs.some(item => item.id === localRun));
  assert.ok(store.monitorRead().copies.some(item => item.runId === localRun));
});

test('starting another training course removes only the workstation connection', () => {
  const contents = new Map();
  const store = createTab({contents});
  assert.equal(store.connectWorkstation(store.connectionLine(), {allowRemote:false}), true);
  const localRun = store.run('office-docs', 'success', {local:true});
  const before = store.read();
  store.disconnectWorkstation();
  const reopened = createTab({contents});
  const after = reopened.read();
  assert.equal(after.generation, before.generation);
  assert.equal(after.machines.find(m => m.id === 'workstation').connected, false);
  assert.equal(after.lastReport, undefined);
  assert.ok(after.copies.some(copy => copy.runId === localRun));
  assert.ok(!reopened.monitorRead().machines.some(machine => machine.id === 'workstation'));
  assert.equal(reopened.connectWorkstation(reopened.connectionLine()), true);
  assert.ok(reopened.monitorRead().runs.some(run => run.id === localRun));
  assert.equal(reopened.monitorRead().machines.find(m => m.id === 'workstation').allowRemote, false);
});

test('opening an existing demo expands the sample fleet once and preserves edits', () => {
  const contents = new Map();
  const demo = createTab({contents});
  const oldSeed = new Set(['office-docs', 'office-accounts', 'office-handbook', 'cad', 'shares']);
  const runId = demo.run('office-docs', 'success', {local:true});
  demo.update(state => {
    state.tasks = state.tasks.filter(task => oldSeed.has(task.id));
    for (const list of ['runs','copies','issues']) {
      state[list] = state[list].filter(item => oldSeed.has(item.taskId));
    }
    state.tasks.find(task => task.id === 'office-docs').time = '20:47';
    const workstation = state.machines.find(machine => machine.id === 'workstation');
    workstation.connected = true;
    workstation.online = true;
    workstation.lastSeen = '2026-12-04T10:00:00Z';
    delete state.connectionRevision;
    delete state.settings.expandedFleet;
  });
  const upgraded = createTab({page:'monitor/', contents});
  const state = upgraded.read();
  assert.ok(state.tasks.length > oldSeed.size);
  assert.equal(state.tasks.find(task => task.id === 'office-docs').time, '20:47');
  assert.ok(state.runs.some(run => run.id === runId));
  assert.ok(!upgraded.monitorRead().machines.some(machine => machine.id === 'workstation'));
  const sample = state.tasks.find(task => task.id === 'office-invoices');
  assert.ok(sample && upgraded.taskFiles(sample).length > 0);
  upgraded.update(draft => { draft.tasks = draft.tasks.filter(task => task.id !== sample.id); });
  assert.ok(!createTab({contents}).read().tasks.some(task => task.id === sample.id));
});

test('changing language or reloading preserves work, and reset starts a new generation', () => {
  const contents = new Map();
  const ru = createTab({lang: 'ru', contents});
  const start = ru.read();
  const runId = ru.run('office-docs', 'success', {local:true});
  assert.equal(ru.label('Office documents'), 'Рабочие документы');
  const en = createTab({lang: 'en', contents});
  assert.equal(en.label('Office documents'), 'Office documents');
  assert.ok(en.read().runs.some(item => item.id === runId));
  assert.equal(en.read().generation, start.generation);
  en.reset();
  const reset = ru.read();
  assert.ok(reset.generation);
  assert.notEqual(reset.generation, start.generation);
  assert.equal(reset.runs.length, start.runs.length);
  assert.ok(!reset.runs.some(item => item.id === runId));
});

test('when browser storage is blocked a backup remains usable in the current page', () => {
  const store = createTab({storageBlocked: true});
  assert.equal(store.persistent(), false);
  const runId = store.run('office-docs', 'success', {local: true});
  assert.ok(store.read().copies.some(item => item.runId === runId));
  assert.equal(store.connectWorkstation(store.connectionLine()), true);
  assert.ok(store.monitorRead().copies.some(item => item.runId === runId));
  store.reset();
  assert.ok(!store.read().runs.some(item => item.id === runId));
});

test('direct product pages share the existing demo fleet in both languages and offline builds', () => {
  const contents = new Map();
  const demo = createTab({contents});
  assert.equal(demo.connectWorkstation(demo.connectionLine()), true);
  const runId = demo.run('office-docs');
  for (const [lang, page] of [['ru', 'client/'], ['en', 'monitor/'], ['en', 'client/index.html'], ['ru', 'monitor/index.html']]) {
    const store = createTab({lang, page, contents});
    assert.ok(store.monitorRead().runs.some(run => run.id === runId), lang + '/' + page);
  }
  const otherProject = createTab({project: '/another-project', page: 'client/', contents});
  assert.ok(!otherProject.read().runs.some(run => run.id === runId));
});

test('a saved copy uses the selected sample folders and the two filter lists', () => {
  const store = createTab();
  store.update(state => {
    const task = state.tasks.find(item => item.id === 'office-docs');
    task.sources = store.sources().slice(0, 2);
    task.filters = '*.csv;*.txt';
    task.exclude = 'Notes.*';
    task.excludeDirs = 'Invoices';
  });
  const runId = store.run('office-docs', 'success', {local: true});
  const copy = store.read().copies.find(item => item.runId === runId);
  const names = Array.from(copy.files, file => file.path.split(/[\\/]/).pop()).sort();
  assert.deepEqual(names, ['Ledger.csv', 'Plan.csv', 'Summary.txt']);
});

test('turning off subfolders skips nested files only for the chosen source', () => {
  const store = createTab();
  store.update(state => {
    const task = state.tasks.find(item => item.id === 'office-docs');
    const [projects, finance] = store.sources();
    task.sources = [projects, finance];
    task.recursion = {[projects]: false, [finance]: true};
  });
  const runId = store.run('office-docs', 'success', {local:true});
  const files = store.read().copies.find(item => item.runId === runId).files;
  assert.ok(files.some(file => file.path.endsWith('Plan.csv')));
  assert.ok(!files.some(file => file.path.endsWith('Invoices/Invoice.csv')));
  assert.ok(files.some(file => file.path.endsWith('Reports/Summary.txt')));
});

test('client task card and editor preview use the same local schedule slots', () => {
  const window = {};
  runInNewContext(readFileSync(join(__dirname, 'assets/lab-task-editor.js'), 'utf8'), {window, Date, Intl});
  const {describeSchedule} = window.CustosTaskEditor;
  const workdays = {schedule:'daily', weekdays:[1, 2, 3, 4, 5], times:['18:30', '9:00', '18:30'], catchUp:false};
  const friday = new Date(2026, 11, 4, 12);
  const preview = describeSchedule(workdays, 'en', friday, 3);
  assert.match(preview.text, /weekdays.*09:00.*18:30/i);
  assert.deepEqual(Array.from(preview.upcoming, date => date.getTime()), [
    new Date(2026, 11, 4, 18, 30), new Date(2026, 11, 7, 9), new Date(2026, 11, 7, 18, 30)
  ].map(date => date.getTime()));
  assert.match(describeSchedule(workdays, 'ru', friday).text, /будням.*09:00.*18:30/);
  const week = {schedule:'weekly', weekdays:[1, 5], times:['08:30', '17:00']};
  assert.equal(describeSchedule(week, 'ru', new Date(2026, 11, 4, 17)).upcoming[0].getTime(),new Date(2026, 11, 7, 8, 30).getTime());
  for(const days of [[-1], [31], [29, 30], [31, -1]]) {
    const month = {schedule:'monthly', monthdays:days, time:'04:20'};
    assert.equal(describeSchedule(month, 'ru', new Date(2027, 1, 1)).upcoming[0].getTime(),new Date(2027, 1, 28, 4, 20).getTime());
  }
  const month = {schedule:'monthly', monthdays:[1, -1, 31], time:'04:20'};
  assert.match(describeSchedule(month, 'en', new Date(2028, 1, 26)).text, /the 1st and the last day/);
  assert.equal(describeSchedule(month, 'en', new Date(2028, 1, 26)).upcoming[0].getTime(), new Date(2028, 1, 29, 4, 20).getTime());
  const interval = {schedule:'interval', weekdays:[2, 4], interval:40};
  const thursday = new Date(2026, 11, 3, 10, 0);
  assert.equal(describeSchedule(interval,'en',thursday).upcoming[0].getTime(),new Date(2026, 11, 3, 10, 40).getTime());
  assert.equal(describeSchedule({schedule:'manual'},'en',friday).upcoming.length,0);
});

test('the previous demo and free exploration keep the same project-local browser key', () => {
  const contents = new Map();
  const home = createTab({contents,lang:'ru',page:'',practice:true});
  assert.ok(contents.has('custos-demo:v1:/project'));
  const restored = home.restore(home.notes()[1].copyId);
  for (const page of ['client/practice/','monitor/practice/index.html','try/missed/','index.html','try/', 'monitor/', 'client/']) {
    const listing = createTab({contents,page}).read();
    assert.equal(listing.restored[0].id,restored.id,page);
  }
  assert.equal(createTab({project:'/elsewhere',contents}).read().restored.length,0);
});

test('sample documents match the language of the lesson without changing stored backups', () => {
  const contents = new Map();
  const ru = createTab({lang:'ru',contents});
  const en = createTab({lang:'en',contents});
  const examples = store => store.read().copies.find(copy=>copy.taskId==='office-docs').files;
  for (const app of [ru,en]) {
    const files = examples(app);
    assert.deepEqual(files,app.files(app.sources()[0]));
    assert.ok(files.every(file=>file.size===Buffer.byteLength(file.content)));
    assert.ok(files.every(file=>/[А-Яа-я]/.test(file.content)===(app===ru)));
  }
  assert.match(examples(ru).find(file=>file.path==='Plan.csv').content,/Пруд,3/);
  assert.match(examples(en).find(file=>file.path==='Plan.csv').content,/Pond,3/);
});

test('three park notes are real sample files and downloading a restored note keeps its bytes', async () => {
  let blob, clicked = false;
  const anchor = {click(){clicked=true;},remove(){}};
  const globals = {document:{createElement:()=>anchor,body:{appendChild(){}}},Blob,
    URL:{createObjectURL(value){blob=value;return 'blob:test';},revokeObjectURL(){}},setTimeout:f=>f()};
  const contents = new Map();
  const app = createTab({lang:'ru',practice:true,contents,globals});
  const versions = app.notes();
  assert.equal(versions.length,3);
  assert.equal(new Set(versions.map(q=>q.content)).size,3);
  assert.match(versions[1].content,/три липы/);
  const item = app.restore(versions[1].copyId);
  assert.equal(app.restore(versions[1].copyId).id,item.id);
  assert.ok(item.folder.startsWith('C:\\RestoreTest\\'));
  assert.equal(app.download(item.id),true);
  assert.ok(clicked);
  assert.equal(anchor.download,'Notes.txt');
  assert.equal(await blob.text(),item.content);
  assert.equal(item.size,blob.size);
  assert.equal(app.download('absent'),false);
  assert.equal(app.restore('absent'),null);
  const other = createTab({practice:true,contents});
  assert.match(other.notes()[1].content,/three lindens/);
  assert.equal(other.store.read().restored[0].content,item.content);
  assert.equal(other.notes()[1].copyId,item.copyId);
  assert.notEqual(other.restore(item.copyId).folder,item.folder);
});

test('a missed online slot has no run and only a successful run resolves it in the full Monitor', () => {
  const contents = new Map();
  const app = createTab({practice:true,contents,page:'try/missed/'});
  const monitor = createTab({contents,page:'monitor/'});
  const missed = app.missed();
  assert.equal(missed.online,true);
  assert.equal(missed.machine,'FILES-01');
  assert.equal(missed.time,'01:50');
  assert.equal(missed.closed,false);
  assert.equal(monitor.read().runs.some(r=>r.taskId==='shares' && r.startedAt===missed.slotAt),false);
  monitor.run('shares','failed');
  assert.equal(app.missed().closed,false);
  const run = monitor.run('shares');
  assert.equal(app.missed().closed,true);
  assert.equal(app.missed().slotAt,missed.slotAt);
  assert.equal(app.retry().id,run);
  assert.equal(monitor.read().issues.find(i=>i.kind==='missed').closedRunId,run);
  monitor.reset();
  assert.equal(app.retry().verified,true);
  assert.equal(monitor.read().issues.find(i=>i.kind==='missed').closed,true);
});

test('a short NAS plan uses Monitor history, leaves more than ten minutes and supports undo', () => {
  const contents = new Map();
  const app = createTab({practice:true,contents,page:'monitor/practice/'});
  const client = createTab({contents,page:'client/'});
  const planned = app.plan();
  assert.equal(planned.rows.length,3);
  assert.equal(planned.neighbors.length,3);
  assert.equal(planned.canApply,true);
  assert.equal(app.plan({}).valid,false);
  const positions = Object.fromEntries(planned.rows.map(q=>[q.taskId,q.to]));
  // The invoice task ends at 22:18. A 10-minute margin is still a conflict.
  assert.equal(app.applyPlan({...positions,'office-docs':'22:28'}),null);
  assert.equal(app.plan({...positions,'office-docs':'22:29'}).valid,true);
  assert.equal(app.plan({...positions,cad:'00:10'}).valid,false);
  assert.equal(app.plan({...positions,cad:'00:11'}).valid,true);
  assert.equal(app.applyPlan({...positions,shares:'03:55'}),null);
  assert.equal(app.applyPlan({...positions,shares:'99:61'}),null);
  const applied = app.applyPlan();
  assert.equal(applied.canUndo,true);
  assert.equal(applied.applied,true);
  const state = client.read();
  assert.equal(state.history.length,1);
  assert.equal(state.history[0].scope,'bulk');
  for(const row of planned.rows) assert.equal(state.tasks.find(q=>q.id===row.taskId).time,row.to);
  assert.equal(app.undoPlan().applied,false);
  assert.equal(client.read().history.length,0);
  assert.equal(client.read().tasks.find(q=>q.id==='office-docs').time,'23:00');
});

test('a local schedule edit after an exercise cannot be overwritten by undo', () => {
  const app = createTab({practice:true});
  app.applyPlan();
  app.store.update(s=>{
    const task = s.tasks.find(q=>q.id==='office-docs');
    task.time='18:42';
    task.times=['18:42'];
  });
  assert.equal(app.undoPlan(),null);
  assert.equal(app.store.read().tasks.find(q=>q.id==='office-docs').time,'18:42');
  app.store.disconnectWorkstation();
  assert.equal(app.plan().canApply,false);
  assert.equal(app.applyPlan(),null);
});

test('a local run writes to two destinations once and never replaces an existing custom target', () => {
  const app = createTab({practice:true,storageBlocked:true});
  const run = app.duplicate();
  assert.equal(run.destinations.length,2);
  assert.equal(run.destinations[1],app.duplicatePath());
  const state = app.store.monitorRead();
  const copies = state.copies.filter(c=>c.runId===run.id);
  assert.equal(copies.length,2);
  assert.equal(copies[0].files.length,copies[1].files.length);
  assert.equal(app.store.capacity('workstation',app.duplicatePath()).free,81920);
  assert.equal(app.store.capacity('files',run.destinations[0]).free,844800);
  assert.equal(app.duplicate().destinations.length,2);
  assert.equal(app.notes().length,3);
  app.store.update(s=>{s.tasks.find(q=>q.id==='office-docs').destinations[1]='D:\\Custom';});
  assert.equal(app.duplicate(),null);
  assert.equal(app.store.read().tasks.find(q=>q.id==='office-docs').destinations[1],'D:\\Custom');
});

test('upgrading a previous visitor preserves edits, restores, enrollment and existing reports', () => {
  const contents = new Map();
  const old = createTab({contents});
  old.disconnectWorkstation();
  const receipt = old.run('shares');
  old.update(state=>{
    delete state.practiceRevision;
    state.issues = [];
    state.tasks.find(q=>q.id==='office-docs').time = '20:01';
    state.restored.push({id:'mine',path:'Notes.txt',content:'Prior restore'});
    for (const copy of state.copies.filter(c=>c.taskId==='office-docs')) {
      copy.files = [{path:'Estimate.csv',content:'Sample'},{path:'Notes.txt',content:'Deliver the approved estimate to the project office.\n'}];
    }
  });
  const practice = createTab({contents,practice:true,page:'client/practice/'});
  assert.equal(practice.notes().length,3);
  assert.match(practice.notes()[1].content,/lindens/);
  const updated = practice.store.read();
  assert.ok(updated.runs.some(run=>run.id===receipt));
  assert.equal(updated.tasks.find(q=>q.id==='office-docs').time,'20:01');
  assert.equal(updated.restored[0].content,'Prior restore');
  assert.equal(practice.missed(),null);
  assert.ok(!practice.store.monitorRead().machines.some(m=>m.id==='workstation'));
});

test('Monitor links a missed heatmap cell to the task, then a completed slot to the actual run', () => {
  const app = createTab({practice:true});
  const body = Object.assign(new EventTarget(),{querySelector(){return null;}});
  const window = {};
  const code = ['lab-monitor.js','monitor-locale-en.js'].map(file=>readFileSync(join(__dirname,'assets',file),'utf8')).join('\n');
  runInNewContext(source+'\n'+code,{window,TextEncoder,clearTimeout,document:{createElement:()=>body}});
  const ctx = {
    root:Object.assign(new EventTarget(),{replaceChildren(){}}),store:app.store,lang:'en',
    t:(ru,en)=>en,msg:key=>window.CustosMonitorLocale[key],monitorIcon:()=>'',setNav(){},title(){}
  };
  function render(route) {
    const unmount = window.CustosMonitorLab.mount(ctx,route);
    unmount();
    return body.innerHTML;
  }
  app.store.setActiveRun({taskId:'office-docs',machineId:'workstation',step:'copy',percent:50});
  assert.match(render('task/office-docs'),/data-action="run-now" data-id="office-docs" disabled/);
  app.store.setActiveRun(null);
  assert.match(render('overview'),/href="#monitor\/task\/shares" class="heat heat-missed"/);
  const receipt = app.retry();
  const expected = 'href="#monitor/runs/'+receipt.id+'" class="" >'+ctx.msg('closed_by.run');
  for (const route of ['task/shares','problems']) assert.ok(render(route).includes(expected),route);
  assert.match(render('overview'),/heat heat-missed/);
  assert.ok(app.applyPlan());
  assert.ok(render('optimization/settings').includes('23:00 → 22:30'));
});

test('an isolated exercise does not open, overwrite or subscribe to the visitor’s existing demo', () => {
  const contents = new Map();
  const prior = createTab({contents});
  prior.disconnectWorkstation();
  const previous = [...contents.values()][0];
  const isolated = createTab({practice:true,isolated:true,contents});
  assert.equal(isolated.store.persistent(),false);
  assert.equal(isolated.store.monitorRead().machines.length,3);
  assert.ok(isolated.applyPlan());
  assert.ok(isolated.retry());
  assert.ok(isolated.restore(isolated.notes()[1].copyId));
  isolated.store.reset();
  assert.equal([...contents.values()][0],previous);
  assert.equal(prior.monitorRead().machines.length,2);
});
