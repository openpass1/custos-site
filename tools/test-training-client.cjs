'use strict';

const assert = require('node:assert/strict');

// Run against the same built site and page as the other courses. Native editor
// dialogs are mounted on document.body, outside #workspace.
module.exports = async function testClientTraining(page, root, lang) {
  const local = (ru,en)=>lang==='ru'?ru:en;
  async function begin(key,view) {
    await page.goto(root+lang+'/try/?lesson='+key+'#client/'+view);
    await page.locator('#workspace[data-training="'+key+'"][data-training-step="1"]').waitFor();
    assert.equal(await page.locator('.cl-tourbox').count(),0);
  }
  async function step(number,selector) {
    await page.locator('#workspace[data-training-step="'+number+'"]').waitFor({timeout:12000});
    const control = page.locator(selector+'[data-coach-target]');
    await control.waitFor();
    return control;
  }
  const click = async (n,css)=>(await step(n,css)).click();
  async function tab(n, destination) {
    const compact = page.locator('.ce-compact select');
    if (await compact.isVisible()) await (await step(n,'.ce-compact select')).selectOption(destination);
    else await click(n,'[data-ce-page="'+destination+'"]');
  }
  async function finish() {
    await page.locator('#workspace[data-training-complete]').waitFor();
  }
  const project = local('777','My design files');
  const clock = page.locator('.coach-countdown');
  const name = page.locator('.ce-editor input[name=name]');
  const nameStep = () => step(2,'.ce-editor input[name=name]');
  const tick = n => clock.filter({hasText:new RegExp('\\b'+n+'\\b')}).waitFor();
  await begin('backup','tasks');
  await click(1,'[data-act=new]');
  await nameStep();
  // Focus, the default text and cursor movement must never start the timer.
  await name.press('End');
  await page.waitForTimeout(3150);
  assert.equal(await clock.isVisible(),false);
  await nameStep();
  await name.fill(local('Проект парка','Park project'));
  await tick(3);
  await name.fill('   ');
  await clock.waitFor({state:'hidden'});
  await page.waitForTimeout(3150);
  await nameStep();
  await name.fill('7');
  await tick(3);
  await tick(2);
  await name.pressSequentially('7');
  await tick(3);
  // A cancelled draft cannot advance the newly opened one.
  await page.keyboard.press('Escape');
  await click(1,'[data-act=new]');
  await nameStep();
  assert.equal(await clock.isVisible(),false);
  await name.fill('7');
  await tick(1);
  await name.fill(project);
  await tick(3);
  await tick(2);
  await tick(1);
  await nameStep();
  assert.equal(await name.inputValue(),project);
  assert.ok(await name.evaluate(field=>field===document.activeElement));
  await tab(3,'sources');
  assert.equal(await clock.isVisible(),false);
  await click(4,'[data-ce-action=add-source]');
  const path = page.locator('.ce-picker select[name=path]');
  await step(5,'[data-ce-action=accept]');
  await page.keyboard.press('Escape');
  await click(4,'[data-ce-action=add-source]');
  await step(5,'[data-ce-action=accept]');
  assert.equal(await path.inputValue(),'C:\\Office\\Projects');
  // A different folder must guide the user back to the path field.
  await path.selectOption({index:1});
  await (await step(5,'.ce-picker select[name=path]')).selectOption('C:\\Office\\Projects');
  await click(5,'[data-ce-action=accept]');
  await tab(6,'destinations');
  await click(7,'[data-ce-action=add-destination]');
  await step(8,'[data-ce-action=accept]');
  assert.equal(await path.inputValue(),'D:\\Backups');
  const kind = page.locator('.ce-picker select[name=kind]');
  await kind.selectOption('s3');
  await (await step(8,'.ce-picker select[name=kind]')).selectOption(local('local','usb'));
  assert.equal(await path.inputValue(),local('D:\\Backups','E:\\Backups'));
  await click(8,'[data-ce-action=accept]');
  await tab(9,'schedule');
  const time = local('07:35','19:00');
  const times = await step(10,'.ce-editor input[name=times]');
  await times.fill('25:61');
  await page.locator('.coach-hint').filter({hasText:'25:61'}).waitFor();
  assert.equal(await clock.isVisible(),false);
  await times.fill(time);
  await tick(3);
  await tab(11,'archive');
  const every = await step(12,'.ce-editor input[name=verifyRuns]');
  await every.fill('2');
  await every.fill('1');
  await step(13,'[data-ce-action=save]');
  assert.ok((await page.locator('.coach-text').innerText()).includes(time));
  await click(13,'[data-ce-action=save]');
  const selected = page.locator('.cw-selected[data-row-id]');
  assert.ok((await selected.textContent()).includes(time));
  assert.ok((await selected.textContent()).includes(project));
  await click(14,'[data-act=run]');
  await page.locator('#workspace[data-training-step="15"]').waitFor();
  await click(16,'[data-act=bottom][data-id=runs]');
  await click(17,'[data-act=run-detail]');
  await step(18,'.cl-dialog-foot [data-act=close]');
  await page.locator('#cl-run-level').selectOption('issues');
  await (await step(18,'#cl-run-level')).selectOption('all');
  await page.locator('#cl-run-query').fill('zzzz');
  await (await step(18,'#cl-run-query')).fill('');
  assert.match(await page.locator('.cw-runlines').textContent(),local(/Проверка копии выполнена/,/Backup verified/));
  await click(18,'.cl-dialog-foot [data-act=close]');
  await finish();

  await begin('restore','tasks/office-docs');
  assert.ok(!(await page.locator('.cw-table').textContent()).includes(project));
  // The goal must be clear even when Restore is hidden in the More menu.
  const prompt = page.locator('.coach-text');
  await step(1,'.cw-toolbar button');
  assert.match(await prompt.innerText(),local(/Notes\.txt.*парке.*посадке деревьев/,/park.*Notes\.txt.*planting trees/));
  if (!await page.locator('.cw-toolbar > [data-act=restore]').isVisible()) await click(1,'[data-act=more]');
  const restore = await step(1,'[data-act=restore]');
  assert.ok((await prompt.innerText()).includes(await restore.getAttribute('title')));
  await restore.click();
  const version = await step(2,'label:has([name=restore-version])');
  assert.ok((await prompt.innerText()).includes((await version.innerText()).split(' · ')[0]));
  assert.ok(await version.locator('input').evaluate(input=>!input.checked));
  await version.click();
  await click(3,'label:has([name=restore-to][value=folder])');
  await step(4,'[data-act=restore-file]');
  assert.equal(await page.locator('#cl-restore-target').inputValue(),'C:\\Restore');
  await page.locator('#cl-restore-target').fill('C:/Office/Projects/');
  await (await step(4,'#cl-restore-target')).fill('');
  await (await step(4,'#cl-restore-target')).fill('C:\\Restore\\777');
  await click(4,'[data-act=restore-file]');
  await step(5,'[data-act=do-restore]');
  assert.ok((await page.locator('.cl-dialog[open]').innerText()).includes('\\\\NAS-01\\Backup\\Office'));
  // Cancelling should lead to the same review again without applying the restore.
  await page.locator('.cl-dialog-foot [data-act=close]').click();
  await click(4,'[data-act=restore-file]');
  await click(5,'[data-act=do-restore]');
  await click(6,'.cw-recovered summary');
  await step(7,'[data-act=view-file]');
  await page.locator('.cw-recovered [data-act=view-file]:not([data-coach-target])').first().press('Enter');
  await step(7,'.cl-dialog-foot [data-act=close]');
  assert.match(await page.locator('.cl-copy-preview pre').textContent(),local(/Пруд,3/,/Pond,3/));
  assert.match(await page.locator('.coach-text').innerText(),/Notes\.txt/);
  await click(7,'.cl-dialog-foot [data-act=close]');
  await click(6,'.cw-recovered summary');
  await click(7,'[data-act=view-file]');
  await step(8,'.cl-dialog-foot [data-act=close]');
  const preview = await page.locator('.cl-copy-preview pre').textContent();
  assert.match(preview,local(/Посадить три липы у пруда/,/Plant three lindens by the pond/));
  assert.ok((await prompt.innerText()).includes(preview.trim().split('\n').at(-1).replace(/\.$/,'')));
  const [file] = await Promise.all([
    page.waitForEvent('download'), page.locator('[data-act=download-file]').click()
  ]);
  assert.equal(file.suggestedFilename(),'Notes.txt');
  assert.equal(require('node:fs').readFileSync(await file.path(), 'utf8'), preview);
  await click(8,'.cl-dialog-foot [data-act=close]');
  await finish();
};
