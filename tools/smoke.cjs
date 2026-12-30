/* Optional browser checks. Run against a local build served over HTTP, e.g.
 * node tools/smoke.cjs http://127.0.0.1:4318/
 * Requires Playwright and Chromium only on the developer's computer.
 */
'use strict';

const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const root = (process.argv[2] || 'http://127.0.0.1:4318/').replace(/\/?$/, '/');
const executablePath = process.env.CHROMIUM_PATH ||
  (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);

async function check(browser, lang, width) {
  const page = await browser.newPage({
    viewport: {width, height: 860},
    reducedMotion: 'reduce',
    colorScheme: lang === 'ru' ? 'light' : 'dark'
  });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  page.setDefaultTimeout(12500);
  page.on('pageerror', err => console.error(page.url(),err.message));
  const el = selector => page.locator(selector);
  const go = path => page.goto(root + lang + '/' + path);

  // The home page describes a backup plan without opening the demo store.
  await go('');
  assert.equal(await el('#backup-map input[name="source"]').count(), 4);
  assert.equal(await el('#backup-map input[name="destination"]').count(), 5);
  assert.match(await el('#carbonio-title').textContent(), /Carbonio CE/);
  const option = key => el('#backup-map [value="'+key+'"]');
  await option('db').check();
  await option('cloud').uncheck();
  await option('disk').uncheck();
  assert.ok(await el('#map-open').isDisabled());
  await option('server').check();
  await option('s3').check();
  await el('#map-open').click();
  assert.equal(await el('#map-guide li[data-plan]:visible').count(), 3);
  assert.ok(await el('#map-guide li[data-plan=db]').isVisible());
  await el('#map-protocol').selectOption('webdav');
  await page.reload();
  for (const key of ['db','s3','server']) assert.ok(await option(key).isChecked());
  await el('#map-open').click();
  assert.equal(await el('#map-protocol').inputValue(), 'webdav');
  await el('#map-install').click();
  assert.ok(await el('[name=storage][value=webdav]').isChecked());
  assert.ok(await el('[name=storage][value=s3]').isChecked());
  await go('');
  await el('.cover-actions .button').click();
  await el('#workspace .cw-list').waitFor();
  assert.equal(await el('[data-lesson]').count(), 9);
  await el('#lab-tutorial').click();
  await el('#lab-lessons [data-lesson=backup]').click();
  await el('[data-coach-target][data-act=new]').waitFor();
  await el('[data-coach-action=exit]:visible').click();
  await el('#workspace:not([data-training]) .cw-list').waitFor();
  await el('[data-lab-app=monitor]').click();
  await el('.cm-app').waitFor();
  assert.equal(await el('[data-coach-ui]').count(), 0);

  // The free-play store must survive all the lessons.
  await go('demo/?app=client&pair=1');
  await el('#pair-edit').click();
  await el('dialog.ce-editor[open] [name=times]').fill('22:45');
  await el('[data-ce-action=save]').click();
  await el('dialog.ce-editor[open]').waitFor({state:'detached'});
  assert.deepEqual(await el('.pair-schedule').allTextContents(), ['23:00 → 22:45','23:00 → 22:45']);
  await el('[data-lab-app=monitor]').click();
  assert.match(await el('.cm-app').innerText(), /22:45/);
  const savedDemo = () => page.evaluate(() => {
    const key = Object.keys(localStorage).find(key=>key.startsWith('custos-demo:'));
    return localStorage.getItem(key);
  });
  const before = await savedDemo();
  assert.ok(before);
  for (const section of ['client','storage','monitor','connect']) {
    await require('./test-training-' + section + '.cjs')(page,root,lang);
    await el('[data-coach-ui] [data-coach-action=choose]').waitFor();
    assert.equal(before === await savedDemo(),true,section+' affected free exploration');
    console.log(lang,width,section,'OK');
  }
  await el('[data-coach-action=choose]').click();
  assert.equal(await el('[data-lesson].completed').count(), 9);
  await page.keyboard.press('Escape');
  await el('[data-coach-action=exit]:visible').first().click();
  await el('#workspace:not([data-training])').waitFor();
  await go('try/?pair=1');
  assert.deepEqual(await el('.pair-schedule').allTextContents(), ['22:45','22:45']);
  await el('#lab-reset').click();
  await el('#lab-reset-dialog [value=reset]').click();
  await el('.cw-list').waitFor();
  assert.deepEqual(await el('.pair-schedule').allTextContents(), ['23:00','23:00']);

  await go('v2/panel/');
  assert.equal(await el('.v2-panel .screenshot').count(), 3);
  for (const name of ['overview', 'targets', 'templates']) {
    const trigger = el('#thumb-panel-2-' + name);
    const viewer = el('#view-panel-2-' + name);
    await trigger.click();
    await viewer.waitFor();
    await viewer.locator('img').evaluate(image => image.decode());
    const zoom = viewer.locator('.viewer-zoom');
    await zoom.click();
    assert.equal(await zoom.getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Escape');
    await viewer.waitFor({state:'hidden'});
    await page.waitForFunction(id => document.activeElement?.id === id, await trigger.getAttribute('id'));
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  await go('guides/');
  await el('#guide-query').fill(lang === 'ru' ? 'облачный диск' : 'cloud drive');
  await el('[data-guide-link]:visible').first().click();
  await page.waitForURL(/cloud-drives\//);
  await go('downloads/');
  await el('[name=os][value=windows]').check();
  await el('[name=os][value=headless]').check();
  if (await el('.sp-storage:not([open])').count()) await el('#sp-dest').click();
  await el('[name=storage][value=cloud]').check();
  assert.ok(await el('[name=monitor][value=none]').isDisabled());
  assert.equal(await el('.sp-package:visible').count(), 3);
  await el('header .locale').click();
  await el('#setup').waitFor();
  assert.ok(await el('[name=os][value=headless]').isChecked());
  assert.ok(await el('[name=storage][value=cloud]').isChecked());
  assert.deepEqual(errors, []);
  console.log(lang, width, 'OK');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    await check(browser, 'ru', 1366);
    await check(browser, 'en', 360);
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
