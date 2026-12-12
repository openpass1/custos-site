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
  page.setDefaultTimeout(7000);
  const el = selector => page.locator(selector);
  const go = path => page.goto(root + lang + '/' + path);

  await go('');
  assert.equal(await el('#week-grid button').count(), 21);
  await el('#week-grid .done').first().click();
  assert.match(await el('#week-open').getAttribute('href'), /#monitor\/runs\/.+/);
  await el('#week-back').click();
  await el('#week-run').click();
  const report = el('#week-open');
  await report.waitFor();
  const event = new URL(await report.getAttribute('href')).hash;
  assert.match(event, /^#monitor\/runs\/.+/);
  await report.click();
  await el('.cm-app').waitFor();
  assert.equal(new URL(page.url()).hash, event);

  // The chosen file is synthesized by the demo and should be the only download.
  await go('');
  assert.equal(await el('#week-run').isVisible(), false);
  await el('[data-live=file]').click();
  const sample = await el('#note-text').textContent();
  assert.match(sample, /липы|lindens/);
  const download = page.waitForEvent('download');
  await el('#note-restore').click();
  await el('#note-save').click();
  const file = await download;
  assert.equal(file.suggestedFilename(), 'Notes.txt');
  assert.equal(fs.readFileSync(await file.path(), 'utf8').trim(), sample);
  await el('#file-view a').click();
  await el('#versions button').nth(1).click();
  await el('#restore').click();
  await el('#ex-lab').click();
  await page.waitForURL(/#client\/restore\/.+/);

  await go('try/storage/');
  await el('#add').click();
  await el('#run').click();
  await el('#report').click();
  await page.waitForURL(/#client\/history\/.+/);
  await go('monitor/practice/');
  await el('#arrange').click();
  await el('#apply').click();
  await el('#undo').click();
  await el('#arrange').waitFor();

  await go('demo/?app=client&pair=1');
  await el('#pair-edit').click();
  await el('dialog.ce-editor[open] [name=times]').fill('22:45');
  await el('[data-ce-action=save]').click();
  await el('dialog.ce-editor[open]').waitFor({state:'detached'});
  assert.deepEqual(await el('.pair-schedule').allTextContents(), ['23:00 → 22:45','23:00 → 22:45']);
  await el('[data-lab-app=monitor]').click();
  assert.match(await el('.cm-app').innerText(), /22:45/);
  await el('#lab-tutorial').click();
  await el('#lab-lessons').waitFor();
  await page.keyboard.press('Escape');
  await el('#lab-reset').click();
  await el('#lab-reset-dialog [value=reset]').click();
  await go('');
  await el('#week-run').waitFor();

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
