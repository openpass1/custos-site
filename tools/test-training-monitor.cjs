'use strict';

const assert = require('node:assert/strict');

// Run this with the same page for all the Monitor lessons. Each must start on a fresh fleet.
module.exports = async function testMonitorTraining(page, root, lang) {
  const local = (ru,en)=>lang==='ru'?ru:en;
  async function begin(lesson) {
    await page.goto(root+lang+'/try/?lesson='+lesson+'#monitor/overview');
    await page.locator('#workspace[data-training="'+lesson+'"][data-training-step="1"]').waitFor();
    assert.equal(await page.locator('.mon-tour').count(),0);
  }
  async function step(number,selector) {
    const current = page.locator('#workspace[data-training-step="'+number+'"]');
    const target = current.locator(selector+'[data-coach-target]');
    await target.waitFor();
    return target;
  }
  async function click(number,selector) {
    const target = await step(number,selector);
    await target.click();
  }
  async function completed() {
    await page.locator('#workspace[data-training-complete]').waitFor();
  }
  const log = 'details[data-monitor-run] > summary';
  const report = () => new URL(page.url()).hash;
  await begin('missed');
  await click(1,'.dash-main a[href="#monitor/task/shares"]');
  await click(2,'button[data-action="run-now"][data-id="shares"]');
  await step(3,log);
  const remoteRun = report();
  assert.match(remoteRun,/^#monitor\/runs\/.+/);
  // Repeat the job by mistake. Only the original report resolved the alert.
  await page.locator('.crumbs a[href="#monitor/task/shares"]').click();
  await page.locator('button[data-action="run-now"][data-id="shares"]').click();
  assert.notEqual(report(),remoteRun);
  await page.locator('[data-coach-action="recover"]').click();
  await step(3,log);
  assert.equal(report(),remoteRun);
  await click(3,log);
  await step(4,'[data-monitor-run][open] a[href="#monitor/task/shares"]');
  assert.match(await page.locator('details[open] pre.log').textContent(),local(/Проверка копии выполнена/,/Backup verified/));
  await click(4,'[data-monitor-run][open] a[href="#monitor/task/shares"]');
  await click(5,'[data-closed-slot] a[href="'+remoteRun+'"]');
  await completed();
  assert.equal(report(),remoteRun);

  await begin('planner');
  await click(1,'.dash-heat a[href="#monitor/optimization/calendar"]');
  const storage = await step(2,'#mon-storage');
  await storage.selectOption('nas-01');
  await click(3,'.analytics-tabs a[href="#monitor/optimization/planner"]');
  const field = page.locator('[data-time="office-docs"]');
  assert.equal(await field.inputValue(),'23:00');
  await step(4,'button[data-action="arrange"]');
  await page.locator('#mon-all-machines').click();
  await click(4,'#mon-all-machines');
  await page.locator('#mon-win-start').fill('20:00');
  await (await step(4,'#mon-win-start')).fill('22:00');
  await click(4,'button[data-action="arrange"]');
  await step(5,'button[data-action="apply"]');
  const planned = await field.inputValue();
  assert.notEqual(planned,'23:00');
  await click(5,'button[data-action="apply"]');
  await step(6,'dialog[open] [data-action="commit"]');
  assert.ok((await page.locator('.analytics-confirm-list').textContent()).includes('23:00 → '+planned));
  // An accidental cancellation must keep the same draft available to review.
  await page.keyboard.press('Escape');
  await click(6,'button[data-action="apply"]');
  await click(6,'dialog[open] [data-action="commit"]');
  // Undo must lead to a usable draft step, not a link to a missing history entry.
  await step(7,'.analytics-tabs a[href="#monitor/optimization/settings"]');
  await page.locator('.analytics-planner [data-action="undo"]').click();
  await click(4,'button[data-action="arrange"]');
  await click(5,'button[data-action="apply"]');
  await click(6,'dialog[open] [data-action="commit"]');
  await click(7,'.analytics-tabs a[href="#monitor/optimization/settings"]');
  const history = await step(8,'details[data-schedule-entry] > summary');
  const scheduleHint = await page.locator('.coach-text').innerText();
  const taskLabel = 'OFFICE-PC · '+(lang==='ru'?'Рабочие документы':'Office documents');
  assert.ok(scheduleHint.includes(taskLabel) && scheduleHint.includes('23:00 → '+planned));
  await history.click();
  await completed();
  const entry = await page.locator('details[data-schedule-entry][open]').textContent();
  assert.ok(entry.includes(taskLabel) && entry.includes('23:00 → '+planned));

  await begin('space');
  await click(1,'a.tile[href="#monitor/machines/workstation/storage"]');
  await click(2,'[data-storage-task] summary');
  await step(3,'[data-storage-task] details[open] a');
  await page.locator('[data-storage-task] details[open] summary').click();
  await click(3,'[data-storage-task] summary');
  const latest = await step(3,'[data-storage-task] details[open] a');
  const expected = await latest.getAttribute('href');
  await latest.click();
  await click(4,log);
  await completed();
  assert.equal(report(),expected);
  assert.match(await page.locator('details[open] pre.log').textContent(),local(/Проверка копии выполнена/,/Backup verified/));

  await begin('volume');
  await click(1,'a.tile[href="#monitor/runs/24h"]');
  const machine = await step(2,'#mon-run-machine');
  // Choosing another computer must not advance the lesson.
  await machine.selectOption('files');
  await machine.selectOption('design');
  // An unrelated filter should get its own correction instead of suggesting Show forever.
  await page.locator('#mon-outcome').selectOption('failed');
  await (await step(3,'#mon-outcome')).selectOption('');
  const show = await step(3,'#mon-runs-filter [type="submit"]');
  assert.ok((await page.locator('.coach-text').textContent()).includes(await show.textContent()));
  await click(3,'#mon-runs-filter [type="submit"]');
  const largest = await step(4,'tbody a[href^="#monitor/runs/"]');
  const first = await largest.getAttribute('href');
  await largest.click();
  const task = await step(5,'.crumbs a[href^="#monitor/task/"]');
  const taskPath = await task.getAttribute('href');
  const size = await page.locator('.columns .panel').nth(1).locator('dd').nth(1).textContent();
  await task.click();
  const prior = await step(6,'.row-links tbody a[href^="#monitor/runs/"]');
  const second = await prior.getAttribute('href');
  assert.notEqual(first,second);
  await prior.click();
  await completed();
  assert.equal(report(),second);
  assert.equal(await page.locator('.crumbs a[href^="#monitor/task/"]').getAttribute('href'),taskPath);
  assert.equal(await page.locator('.columns .panel').nth(1).locator('dd').nth(1).textContent(),size);
};
