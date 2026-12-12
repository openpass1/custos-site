'use strict';

const assert = require('node:assert/strict');

module.exports = async function testStorageTraining(page, root, lang) {
  const local = (ru, en) => lang==='ru' ? ru : en;
  const share = '\\\\NAS-01\\Backup\\Office', disk = local('D:\\Backups\\Office','E:\\Backups');
  const workspace = page.locator('#workspace[data-training=storage]');
  const step = async (n,selector) => {
    await page.locator('#workspace[data-training-step="'+n+'"]').waitFor({timeout:12000});
    // Native editor dialogs live outside the workspace.
    const target = page.locator(selector+'[data-coach-target]');
    await target.waitFor();
    return target;
  };
  const click = async (n,selector) => (await step(n,selector)).click();
  const edit = async () => {
    await step(1,'button');
    if (!await page.locator('[data-act=edit][data-coach-target]').isVisible()) await click(1,'[data-act=more]');
    await click(1,'[data-act=edit][data-id=office-docs]');
    await step(2,':is([data-ce-page=destinations],.ce-compact select)');
  };
  const toolbar = async action => {
    const control = page.locator('.cw-toolbar [data-act='+action+']:visible').first();
    if (!await control.isVisible()) await page.locator('[data-act=more]').click();
    await control.click();
  };

  await page.goto(root+lang+'/try/?lesson=storage');
  await workspace.waitFor();
  assert.equal(await page.locator('.cw-selected[data-row-id]').getAttribute('data-row-id'),'office-docs');
  await edit();
  const name = page.locator('.ce-editor [name=name]');
  await name.fill('   ');
  await step(2,'.ce-editor [name=name]');
  await name.fill('777');
  await page.keyboard.press('Escape');
  await edit();
  assert.notEqual(await name.inputValue(),'777');
  await name.fill('777');
  const compact = '.ce-compact select[name=page]';
  if (await page.locator(compact).isVisible()) await (await step(2,compact)).selectOption('destinations');
  else await click(2,'[data-ce-page=destinations]');
  const add = '[data-ce-action=add-destination]';
  await step(3,add);
  const destinations = page.locator('.ce-cards .ce-card b');
  assert.deepEqual(await destinations.allTextContents(),[share]);
  // Opening the existing share must not invite the user to overwrite it.
  await page.locator('[data-ce-action=edit-destination]').click();
  await click(3,'.ce-picker footer [data-ce-action=dismiss]');
  await click(3,add);
  const kind = '.ce-picker select[name=kind]', path = '.ce-picker select[name=path]';
  const ok = '[data-ce-action=accept]';
  await step(4,ok);
  assert.equal(await page.locator(kind).inputValue(),'local');
  assert.equal(await page.locator(path).inputValue(),'D:\\Backups');
  await page.keyboard.press('Escape');
  await click(3,add);
  await step(4,ok);
  await page.locator(kind).selectOption('unc');
  await (await step(4,kind)).selectOption(local('local','usb'));
  await page.locator(path).selectOption(disk);
  await click(4,ok);
  await step(5,'[data-ce-action=save]');
  assert.deepEqual(await destinations.allTextContents(),[share,disk]);
  await click(5,'[data-ce-action=save]');
  await step(6,'[data-act=run][data-id=office-docs]');
  const card = await page.locator('.cw-card').textContent();
  assert.ok(card.includes(share+'\n'+disk));
  assert.match(card,/777/);
  const run = '[data-act=run][data-id=office-docs]';
  await click(6,run);
  await page.locator('#workspace[data-training-step="7"]').waitFor();
  await toolbar('pause');
  await page.locator('[data-coach-target]:is([data-act=more],[data-act=pause])').waitFor();
  await toolbar('stop');
  await click(6,run);
  await click(8,'[data-act=bottom][data-id=runs]');
  const log = '.cw-history [data-act=run-detail]';
  const latest = await step(9,log);
  assert.ok((await page.locator('.coach-text').innerText()).includes(await latest.innerText()));
  const row = latest.locator('xpath=ancestor::tr');
  assert.match(await row.textContent(),local(/Вручную/,/Manual/));
  assert.equal(await row.locator('.cw-success').count(),1);
  await latest.click();
  const search = await step(10,'#cl-run-query');
  await page.keyboard.press('Escape');
  await click(9,log);
  await step(10,'#cl-run-query');
  await page.locator('#cl-run-level').selectOption('error');
  await (await step(10,'#cl-run-level')).selectOption('all');
  const label = local('Назначение','Destination');
  await search.fill('777');
  assert.equal(await page.locator('.cw-runline:not([hidden])').count(),0);
  await search.fill('NAS-01');
  await page.locator('.cw-runline:not([hidden])').waitFor();
  assert.equal(await workspace.getAttribute('data-training-step'),'10');
  await search.fill(label.slice(0,4).toUpperCase());
  const close = '.cl-dialog-foot [data-act=close]';
  await step(11,close);
  await page.locator('#cl-run-query').fill('');
  await step(10,'#cl-run-query');
  await search.fill(label);
  await step(11,close);
  const paths = await page.locator('.cw-runline:not([hidden]) span').allTextContents();
  assert.deepEqual(paths,[label+' · '+share,label+' · '+disk]);
  assert.equal(await workspace.getAttribute('data-training-complete'),null);
  await click(11,close);
  await page.locator('#workspace[data-training-complete]').waitFor();

  // Two backups from one run must be distinguishable even with matching dates and task names.
  await toolbar('restore');
  const versions = page.locator('label:has([name=restore-version])').filter({hasText:'777'});
  await versions.first().waitFor();
  assert.equal(await versions.count(),2);
  for (const path of [share,disk]) {
    const option = versions.filter({hasText:path});
    assert.equal(await option.count(),1);
    await option.click();
    await page.locator('[data-act=restore-file]').click();
    assert.ok((await page.locator('.cl-dialog[open]').innerText()).includes(path));
    const choose = page.locator('[data-coach-action=choose]');
    await choose.waitFor({state:'hidden'});
    await page.locator('.cl-dialog-foot [data-act=close]').click();
    await choose.waitFor({state:'visible'});
  }
};
