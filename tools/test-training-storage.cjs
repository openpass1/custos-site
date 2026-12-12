'use strict';

const assert = require('node:assert/strict');

module.exports = async function testStorageTraining(page, root, lang) {
  const local = (ru, en) => lang==='ru' ? ru : en;
  const share = '\\\\NAS-01\\Backup\\Office', disk = 'D:\\Backups';
  const workspace = page.locator('#workspace[data-training=storage]');
  const step = async (n,selector) => {
    await page.locator('#workspace[data-training-step="'+n+'"]').waitFor({timeout:12000});
    // Native editor dialogs live outside the workspace.
    const target = page.locator(selector+'[data-coach-target]');
    await target.waitFor();
    return target;
  };
  const click = async (n,selector) => (await step(n,selector)).click();

  await page.goto(root+lang+'/try/?lesson=storage');
  await workspace.waitFor();
  assert.equal(await page.locator('.cw-selected[data-row-id]').getAttribute('data-row-id'),'office-docs');
  if (!await page.locator('.cw-edit-tools [data-act=edit]').isVisible()) await click(1,'[data-act=more]');
  await click(1,'[data-act=edit][data-id=office-docs]');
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
  assert.equal(await page.locator(path).inputValue(),disk);
  await page.locator(kind).selectOption('usb');
  await (await step(4,kind)).selectOption('local');
  await step(4,ok);
  await page.locator(path).selectOption({index:1});
  await (await step(4,path)).selectOption(disk);
  await click(4,ok);
  await step(5,'[data-ce-action=save]');
  assert.deepEqual(await destinations.allTextContents(),[share,disk]);
  await click(5,'[data-ce-action=save]');
  await step(6,'[data-act=run][data-id=office-docs]');
  const card = await page.locator('.cw-card').textContent();
  assert.ok(card.includes(share+'\n'+disk));
  await click(6,'[data-act=run][data-id=office-docs]');
  await page.locator('#workspace[data-training-step="7"]').waitFor();
  await click(8,'[data-act=bottom][data-id=runs]');
  const log = '.cw-history [data-act=run-detail]';
  const latest = await step(9,log);
  const row = latest.locator('xpath=ancestor::tr');
  assert.match(await row.textContent(),local(/Вручную/,/Manual/));
  assert.equal(await row.locator('.cw-success').count(),1);
  await latest.click();
  const search = await step(10,'#cl-run-query');
  const label = local('Назначение','Destination');
  await search.fill('NAS-01');
  await page.locator('.cw-runline:not([hidden])').waitFor();
  assert.equal(await workspace.getAttribute('data-training-step'),'10');
  await search.fill(label);
  const close = '.cl-dialog-foot [data-act=close]';
  await step(11,close);
  const paths = await page.locator('.cw-runline:not([hidden]) span').allTextContents();
  assert.deepEqual(paths,[label+' · '+share,label+' · '+disk]);
  assert.equal(await workspace.getAttribute('data-training-complete'),null);
  await click(11,close);
  await page.locator('#workspace[data-training-complete]').waitFor();
};
