'use strict';

const assert = require('node:assert/strict');

module.exports = async function testConnectTraining(page, root, lang) {
  const local = (ru,en) => lang==='ru'?ru:en;
  async function begin(key) {
    await page.goto(root+lang+'/try/?lesson='+key+'#monitor/overview');
    await page.locator('#workspace[data-training="'+key+'"][data-training-step="1"]').waitFor();
    assert.equal(await page.locator('.mon-tour, .cl-tourbox').count(),0);
  }
  async function step(number,selector) {
    const target = page.locator('#workspace[data-training-step="'+number+'"] '+selector+'[data-coach-target]');
    await target.waitFor();
    return target;
  }
  const click = async (n,css) => (await step(n,css)).click();
  const finish = () => page.locator('#workspace[data-training-complete]').waitFor();
  const recover = () => page.locator('[data-coach-action="recover"]').click();
  const press = css => page.locator(css).press('Enter');
  const machines = 'a.tile[href="#monitor/machines"]';
  const pc = 'a[href="#monitor/machines/workstation"]';
  const office = '[data-act="task"][data-id="office-docs"]';
  const history = '[data-act="bottom"][data-id="runs"]';
  const close = '.cl-dialog-foot [data-act="close"]';
  const online = '[data-option="online"]';
  const save = '[data-act="save-settings"]';
  async function reconnect(n) {
    await recover();
    await click(n,online);
    await click(n,save);
  }

  await begin('connect');
  await click(1,machines);
  await step(2,'a[href="#monitor/connect"]');
  assert.equal(await page.locator('#lab-panel '+pc).count(),0);
  // An unrelated page must offer a way back without restarting the lesson.
  await press('[data-lab-app="client"]');
  await recover();
  await click(2,'a[href="#monitor/connect"]');
  await step(3,'[data-mg="open-client-connection"]');
  const line = await page.locator('#mg-connection').inputValue();
  assert.match(line,/\.invalid#DEMO/);
  await press('.connect-tabs a[href="#monitor/connect/linux"]');
  await click(3,'.connect-tabs a[href="#monitor/connect"]');
  await click(3,'[data-mg="open-client-connection"]');
  await step(4,'[data-act="connect-server"]');
  const input = page.locator('#cl-connection-line');
  assert.equal(await input.inputValue(),line);
  // Repair a damaged connection string using the client's sample button.
  await input.fill('777');
  await input.press('Enter');
  await click(4,'[data-act="fill-connection"]');
  assert.equal(await input.inputValue(),line);
  await press('.cw-form-foot [data-act="main"]');
  await recover();
  await click(4,'[data-act="connect-server"]');
  await step(5,'[data-lab-app="monitor"]');
  assert.match(await page.locator('.cw-monitor-state').textContent(),local(/На связи с сервером/,/Connected to the server/));
  await click(5,'[data-lab-app="monitor"]');
  await click(6,machines);
  await step(7,pc);
  // Hiding OFFICE-PC with a filter must keep the same step reachable.
  await page.locator('#mon-machine-search').fill('FILES');
  await (await step(7,'#mon-machine-search')).fill('');
  await click(7,pc);
  await click(8,'.grid a[href="#monitor/task/office-docs"]');
  await click(9,'[data-action="run-now"][data-id="office-docs"]');
  await step(10,'[data-lab-app="client"]');
  const run = new URL(page.url()).hash.match(/^#monitor\/runs\/(.+)$/)?.[1];
  assert.ok(run);
  assert.equal(await page.locator('[data-monitor-run="'+run+'"]').count(),1);
  await click(10,'[data-lab-app="client"]');
  await step(11,history);
  await page.locator('[data-act="task"][data-id="office-accounts"]').press('Space');
  await click(11,office);
  await click(11,history);
  const remote = '[data-act="run-detail"][data-id="'+run+'"]';
  await step(12,remote);
  const row = page.locator('tr[data-run-id="'+run+'"]');
  assert.match(await row.textContent(),local(/Из Monitor/,/From Monitor/));
  assert.equal(await row.locator('.cw-success').count(),1);
  // A past run may also have succeeded. Its log must not finish the lesson.
  await page.locator('[data-act="run-detail"]:not([data-id="'+run+'"])').first().press('Enter');
  await click(12,close);
  await click(12,remote);
  await step(13,close);
  assert.match(await page.locator('.cw-runlines').textContent(),local(/Проверка копии выполнена/,/Backup verified/));
  await click(13,close);
  await finish();

  // The actual settings screen also accepts a manually pasted connection string.
  await page.locator('[data-coach-action="restart"]').click();
  await click(1,machines);
  await click(2,'a[href="#monitor/connect"]');
  await step(3,'[data-mg="open-client-connection"]');
  await press('[data-lab-app="client"]');
  await click(3,'[data-act="settings-menu"]');
  await click(3,'[data-act="settings"]');
  await step(4,'[data-act="fill-connection"]');
  await input.fill('  '+line+'  ');
  await step(4,'[data-act="connect-server"]');
  await input.press('Enter');
  await step(5,'[data-lab-app="monitor"]');
  await page.locator(online).press('Space');
  await press(save);
  await reconnect(5);
  await click(5,'[data-lab-app="monitor"]');
  await click(6,machines);
  await step(7,pc);
  await press('#lab-panel a[href="#monitor/task/office-docs"]');
  await step(9,'[data-action="run-now"][data-id="office-docs"]');

  await begin('updates');
  const version = JSON.parse(await page.locator('#lab-catalog').textContent()).find(p=>p.id==='windows-x64').version;
  const windows = '[data-form="save-package"][data-id="windows-x64"] button[type="submit"]';
  const machine = 'input[name="machines"][value="workstation"]';
  const assign = 'button[name="kind"][value="custos"]';
  const checkIn = '[data-mg="receive"]';
  await click(1,'.dash-side a[href="#monitor/updates"]');
  await step(2,windows);
  await page.locator('[data-form="save-package"][data-id="windows-legacy"] button').press('Enter');
  await click(2,windows);
  await click(3,'details.catalog-disclosure > summary');
  await step(4,machine);
  const saved = page.locator('details[open] .catalog-files').filter({has:page.locator('[data-id="windows-x64"]')});
  assert.equal(await saved.locator('strong').textContent(),version);
  // The default scope is the whole outdated fleet. Select the PC explicitly.
  await page.locator(assign).press('Enter');
  await click(4,'[data-mg="withdraw"]');
  await click(4,machine);
  await step(5,assign);
  assert.equal(await page.locator('[name="target"][value="selected"]').isChecked(),true);
  const wrong = 'input[name="machines"][value="design"]';
  await page.locator(wrong).press('Space');
  await click(5,wrong);
  await page.locator('[name="target"][value="outdated"]').press('Space');
  await click(5,'[name="target"][value="selected"]');
  await click(5,assign);
  await step(6,checkIn);
  assert.equal(await page.locator(checkIn).count(),1);
  const pcRow = page.locator('tr').filter({has:page.locator(machine)});
  assert.equal(await pcRow.locator(checkIn).count(),1);
  // A cancelled queue entry can be assigned again without restarting.
  await pcRow.locator('[data-mg="withdraw"]').press('Enter');
  await click(6,machine);
  await click(6,assign);
  await step(6,checkIn);
  await press('[data-lab-app="client"]');
  await press('[data-act="settings-menu"]');
  await press('[data-act="settings"]');
  await page.locator(online).press('Space');
  await press(save);
  await reconnect(6);
  await recover();
  await click(6,checkIn);
  await step(7,pc);
  assert.equal(await page.locator(checkIn).count(),0);
  assert.equal(await pcRow.locator('td').nth(2).textContent(),version);
  await click(7,pc);
  await click(8,'details.facts > summary');
  await finish();
  assert.ok((await page.locator('details.facts[open] .props dd').allTextContents()).includes(version));
  await page.locator('[data-lab-app="client"]').press('Enter');
  assert.equal(await page.locator('.cw-statusbar span:last-child').textContent(),'CUSTOS '+version);
};
