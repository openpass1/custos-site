const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = readFileSync(join(__dirname, 'assets/lab-store.js'), 'utf8');

function createTab({lang = 'en', page = 'demo/', project = '/project', contents = new Map(), storageBlocked = false} = {}) {
  const localStorage = {
    getItem(key) {
      if (storageBlocked) throw new Error('Storage disabled');
      return contents.get(key) ?? null;
    },
    setItem(key, value) { contents.set(key, value); }
  };
  const window = new EventTarget();
  runInNewContext(source, {
    window, localStorage, TextEncoder, location: {pathname: project + '/' + lang + '/' + page}
  });
  return window.CustosLabStore.create(lang);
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

test('Monitor first receives the workstation and its existing runs after explicit enrollment', () => {
  const contents = new Map();
  const store = createTab({contents});
  const workstation = state => state.machines.find(machine => machine.id === 'workstation');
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
  assert.deepEqual(names, ['Estimate.csv', 'Ledger.csv', 'Summary.txt']);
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
  assert.ok(files.some(file => file.path.endsWith('Estimate.csv')));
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
