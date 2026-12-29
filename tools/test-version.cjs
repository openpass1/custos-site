/* Browser checks for both languages. Serve only the generated project pages on loopback. */
'use strict';
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { serve, executablePath } = require('./test-templates.cjs');

async function check(browser, base, lang, width, scripts = true) {
  const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce',
    colorScheme: lang === 'ru' ? 'light' : 'dark', javaScriptEnabled: scripts});
  const errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === new URL(base).origin) return route.continue();
    errors.push(route.request().url());
    return route.abort();
  });
  const el = selector => page.locator(selector);
  async function layout() {
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, [page.url(), width, overflow].join(' '));
    assert.equal(await el('h1').count(), 1);
    assert.deepEqual(errors, []);
  }
  async function go(path) {
    await page.goto(base + lang + '/' + path);
    await layout();
  }
  async function tourStep(step) {
    await el('#template-tour').waitFor({state: 'visible'});
    assert.equal(await el('#template-tour').getAttribute('data-step'), String(step));
    assert.equal(await el('[data-tour-step]:visible').count(), 1);
    await layout();
  }
  await go('v2/tour/');
  if (!scripts || !await el('#template-tour').count()) {
    assert.ok(await el('#tour-static').isVisible());
    if (!scripts) assert.ok(await el('[data-share]').isHidden());
    console.log(lang, width, 'written walkthrough OK');
    await page.close();
    return;
  }
  const examples = await el('input[name=tour-example]').evaluateAll(nodes => nodes.map(n => n.value));
  await go('');
  assert.equal(await el('#next .next-paths a').count(), 4);
  await el('.cover-next').click();
  assert.equal(new URL(page.url()).hash, '#next');
  for (const route of ['v2/', 'v2/admin/', 'v2/author/', 'v2/migration/']) {
    await go(route);
    assert.ok(await el('.site-trail').isVisible());
    if (route === 'v2/') {
      assert.equal(await el('#platforms, #questions').count(), 2);
    }
    if (route === 'v2/migration/') assert.ok(await el('#migration-checklist').isVisible());
  }
  for (const [path, name] of [['home', 'documents'], ['business', 'orders']]) {
    await go('v2/' + path + '/');
    await el('.v2-top a[href*="tour/"]').click();
    await page.waitForLoadState('load');
    if (!examples.includes(name)) {
      assert.ok(await el('#tour-static').isVisible());
      continue;
    }
    await tourStep(1);
    assert.ok(await el('#tour-' + name).isChecked());
    await el('#tour-next').press('Enter');
    await tourStep(2);
    await el('#tour-place').selectOption(name === 'orders' ? 'south' : 'north');
    await el('#tour-next').click();
    await tourStep(3);
    await el('#tour-back').click();
    await tourStep(2);
    await el('#tour-next').click();
    if (name === 'orders') {
      await el('#tour-next').click();
      assert.ok(await el('#tour-error').isVisible());
      assert.ok(await el('#tour-pause:focus').count());
      await el('#tour-pause').press('Space');
    } else assert.ok(await el('#tour-pause').isHidden());
    await el('#tour-next').click();
    await tourStep(4);
    for (const problem of ['wrong', 'busy']) {
      await el('#tour-condition').selectOption(problem);
      await el('#tour-local').click();
      assert.ok(await el('#tour-error').isVisible());
      assert.ok(await el('#tour-result').isHidden());
    }
    await el('#tour-condition').selectOption('ready');
    const first = name === 'orders' ? 'sftp' : 'local';
    await el('#tour-' + first).click();
    assert.ok(await el('#tour-result').isHidden());
    assert.ok(await el('#tour-' + first).isDisabled());
    await el(first === 'local' ? '#tour-sftp' : '#tour-local').click();
    assert.ok(await el('#tour-result').isVisible());
    await layout();
    await el('#tour-reset').click();
    await tourStep(1);
    assert.ok(await el('#tour-' + name).isChecked());
  }
  await go('downloads/?os=desktop&arch=arm64#setup');
  const files = await el('#sp-result [data-sp-arch]:visible').evaluateAll(nodes => nodes.map(n => n.dataset.spArch));
  assert.ok(files.every(cpu => cpu === 'arm64'), JSON.stringify(files));
  if (await el('#sp-result [data-sp-arch=arm64]').count()) assert.ok(files.length > 0);
  await go('downloads/#preview');
  await el('header .locale').click();
  assert.equal(new URL(page.url()).hash, '#preview');
  await layout();
  console.log(lang, width, 'website, tour and downloads OK');
  await page.close();
}

(async () => {
  const server = http.createServer(serve);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({executablePath});
    const base = 'http://127.0.0.1:' + server.address().port + '/custos-site/';
    for (const lang of ['ru', 'en']) {
      for (const width of [320, 390, 1031, 1366]) await check(browser, base, lang, width);
      await check(browser, base, lang, 390, false);
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
