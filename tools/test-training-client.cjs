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
  const project = local('Проект парка','Park project');
  await begin('backup','tasks');
  await click(1,'[data-act=new]');
  const name = await step(2,'.ce-editor input[name=name]');
  await name.fill(project);
  await tab(3,'sources');
  await click(4,'[data-ce-action=add-source]');
  const path = page.locator('.ce-picker select[name=path]');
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
  await click(8,'[data-ce-action=accept]');
  await tab(9,'schedule');
  await (await step(10,'.ce-editor input[name=times]')).fill('19:00');
  await tab(11,'archive');
  await (await step(12,'.ce-editor input[name=verifyRuns]')).fill('1');
  await click(13,'[data-ce-action=save]');
  const selected = page.locator('.cw-selected[data-row-id]');
  assert.match(await selected.textContent(),/19:00/);
  assert.ok((await selected.textContent()).includes(project));
  await click(14,'[data-act=run]');
  await click(16,'[data-act=bottom][data-id=runs]');
  await click(17,'[data-act=run-detail]');
  await step(18,'.cl-dialog-foot [data-act=close]');
  assert.match(await page.locator('.cw-runlines').textContent(),local(/Проверка копии выполнена/,/Backup verified/));
  await click(18,'.cl-dialog-foot [data-act=close]');
  await finish();

  await begin('restore','tasks/office-docs');
  assert.ok(!(await page.locator('.cw-table').textContent()).includes(project));
  if (!await page.locator('.cw-toolbar > [data-act=restore]').isVisible()) await click(1,'[data-act=more]');
  await click(1,'[data-act=restore]');
  const version = await step(2,'label:has([name=restore-version])');
  assert.ok(await version.locator('input').evaluate(input=>!input.checked));
  await version.click();
  await click(3,'label:has([name=restore-to][value=folder])');
  await step(4,'[data-act=restore-file]');
  assert.equal(await page.locator('#cl-restore-target').inputValue(),'C:\\Restore');
  await click(4,'[data-act=restore-file]');
  await step(5,'[data-act=do-restore]');
  // Cancelling should lead to the same review again without applying the restore.
  await page.locator('.cl-dialog-foot [data-act=close]').click();
  await click(5,'[data-act=restore-file]');
  await click(5,'[data-act=do-restore]');
  await click(6,'.cw-recovered summary');
  await click(7,'[data-act=view-file]');
  await step(8,'.cl-dialog-foot [data-act=close]');
  const preview = await page.locator('.cl-copy-preview pre').textContent();
  assert.match(preview,local(/Посадить три липы у пруда/,/Plant three lindens by the pond/));
  const [file] = await Promise.all([
    page.waitForEvent('download'), page.locator('[data-act=download-file]').click()
  ]);
  assert.equal(file.suggestedFilename(),'Notes.txt');
  assert.equal(require('node:fs').readFileSync(await file.path(), 'utf8'), preview);
  await click(8,'.cl-dialog-foot [data-act=close]');
  await finish();
};
