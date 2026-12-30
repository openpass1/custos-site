/* Local integration check for the English and Russian catalog. No external requests. */
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');

const output = path.resolve(__dirname, '../dist');
const offline = process.argv[2] && path.resolve(process.argv[2]);
const catalog = JSON.parse(fs.readFileSync(path.join(output, 'templates/catalog.json'))).items;
const executablePath = process.env.CHROMIUM_PATH ||
  (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);

function serve(req, res) {
  const url = new URL(req.url, 'http://localhost/');
  const prefix = '/custos-site/';
  if (!url.pathname.startsWith(prefix)) return res.writeHead(404).end();
  const file = path.resolve(output, decodeURIComponent(url.pathname.slice(prefix.length)),
    url.pathname.endsWith('/') ? 'index.html' : '');
  if (!file.startsWith(output + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return res.writeHead(404).end();
  }
  const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
    '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };
  res.writeHead(200, {'Content-Type': mime[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
}

async function check(browser, base, lang, width, local) {
  const page = await browser.newPage({viewport: {width, height: 900}, reducedMotion: 'reduce',
    colorScheme: lang === 'ru' ? 'light' : 'dark'});
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return (local ? url.protocol === 'file:' : url.origin === new URL(base).origin)
      ? route.continue() : route.abort();
  });
  const url = base + lang + '/templates/' + (local ? 'index.html' : '');
  async function checkLayout() {
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 1, [page.url(), width, overflow].join(' '));
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('#site-nav [aria-current=page]').count(), 1);
  }
  await page.goto(url);
  await checkLayout();
  assert.equal(await page.locator('.tp-card').count(), catalog.length);
  for (const id of await page.locator('.tp-choice').evaluateAll(nodes => nodes.map(n => n.id))) {
    await page.locator('label[for="' + id + '"]').click();
    const visible = page.locator('.tp-entry:visible');
    assert.ok(await visible.count() > 0);
    if (id !== 'tp-all') assert.equal(await page.locator('.tp-entry:visible:not(.' + id + ')').count(), 0);
  }
  for (const item of catalog) {
    await page.goto(url);
    if (await page.locator('#tp-all').count()) await page.locator('[for=tp-all]').click();
    await page.locator('.tp-card[href*="/' + item.slug + '/"]').click();
    await checkLayout();
    assert.equal(await page.locator('h1').innerText(), item.title[lang]);
    const link = page.locator('a[download]');
    assert.equal(await link.getAttribute('download'), item.slug + '.custos-template');
    if (!local) {
      const [file] = await Promise.all([page.waitForEvent('download'), link.click()]);
      const data = fs.readFileSync(await file.path());
      assert.equal(createHash('sha256').update(data).digest('hex').toUpperCase(), item.sha256);
      assert.equal(file.suggestedFilename(), item.slug + '.custos-template');
      await file.delete();
    }
    await page.locator('header .locale').click();
    assert.equal(await page.locator('h1').innerText(), item.title[lang === 'ru' ? 'en' : 'ru']);
    await checkLayout();
  }
  assert.deepEqual(errors, []);
  console.log(local ? 'offline' : 'http', lang, width, catalog.length, 'templates OK');
  await page.close();
}

module.exports = {serve, executablePath};

if (require.main === module) (async () => {
  const server = http.createServer(serve);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({executablePath});
    const base = 'http://127.0.0.1:' + server.address().port + '/custos-site/';
    for (const lang of ['ru', 'en']) {
      for (const width of [320, 390, 1031, 1366]) await check(browser, base, lang, width, false);
      if (offline) await check(browser, pathToFileURL(offline).href + '/', lang, 768, true);
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
