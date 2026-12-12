/* Optional offline artwork tool. Run with Node and Playwright installed:
 *   node tools/social-cards.cjs                # all languages and topics
 *   node tools/social-cards.cjs home restore   # selected topics
 * Set CHROMIUM_PATH for a system browser. The site build only copies the PNGs.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const assets = path.resolve(__dirname, '../assets');
const folder = path.join(assets, 'social');
const read = file => fs.readFileSync(path.join(assets, file));
const icon = name => read(`icons/${name}.svg`).toString();
const logo = read('custos.svg').toString();
const valley = read('valley.svg').toString('base64');
const font = name => read(`fonts/inter-${name}.woff2`).toString('base64');

const styles = `
@font-face { font-family:Inter; font-weight:100 900; src:url(data:font/woff2;base64,${font('latin')}) }
@font-face { font-family:Inter; font-weight:100 900; src:url(data:font/woff2;base64,${font('cyrillic')}); unicode-range:U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116 }
:root { --ink:#122244; --blue:#1c53cf; --green:#11765b; --amber:#a4640e;
        --muted:#546786; --line:#dce6f6; --soft:#eaf1ff; --mint:#dbf5e9; --honey:#ffedc8 }
* { box-sizing:border-box }
body {
  margin:0; width:1200px; height:630px; color:var(--ink);
  font:530 23px/1.26 Inter,sans-serif; letter-spacing:-.025em; font-variant-numeric:tabular-nums;
  /* Repeat one scanline to keep PNG size down without losing the gradient. */
  background:linear-gradient(90deg,#f9fbff 5%,#f0f6ff 49%,#dceaff) left top/100% 1px repeat-y;
  overflow:hidden;
}
body:not(.home)::before, body:not(.home)::after {
  content:""; position:absolute; border:2px solid #fff9; border-radius:50%;
  left:900px; top:315px; transform:translate(-50%,-50%); width:641px; height:641px;
}
body:not(.home)::after { width:812px; height:812px; border-color:#fff8 }
.home::before {
  position:absolute; content:""; inset:auto 0 0; height:381px;
  background:url(data:image/svg+xml;base64,${valley}) center bottom/100% 100% no-repeat;
}
.home main { padding-bottom:68px }
main { position:absolute; inset:0; z-index:1; display:flex; align-items:center; justify-content:space-between; padding:0 66px 0 74px }
svg { flex:none; width:31px; height:31px; stroke-width:2 }
section { width:546px }
header, h2, footer, .row, .label, .result, .legend, .legend span, .mark { display:flex; align-items:center }
header { gap:12px; font-size:37px; font-weight:785; line-height:1; letter-spacing:-.052em }
header svg { width:53px; height:53px; margin-left:-5px }
h1 { margin:47px 0 35px -4px; font-size:78px; line-height:1.04; letter-spacing:-.051em; font-weight:690 }
h1 span { display:block; white-space:nowrap; width:fit-content }
h1 span:last-child { color:var(--blue) }
footer { color:var(--muted); font-size:28px; font-weight:510; line-height:1.38; letter-spacing:-.029em; white-space:pre }
aside {
  background:white; width:464px; padding:33px 34px 32px;
  border-radius:32px; border:1px solid #dfeaf9;
  box-shadow:0 23px 49px #2c60af1a,0 6px 12px #2c60af0d;
}
h2 { gap:15px; font-size:28px; font-weight:670; letter-spacing:-.04em; margin:0 0 24px }
h2 svg { color:var(--blue); width:34px; height:34px }
.mark { width:50px; height:50px; border-radius:15px; justify-content:center; flex:none; color:var(--blue); background:var(--soft) }
.mark svg { width:28px; height:28px }
.row { border-top:1px solid var(--line); padding:19px 0; gap:15px; font-weight:590 }
.row:last-child { padding-bottom:0 }
.row > :last-child { margin-left:auto; color:var(--muted); font-weight:510; font-size:21px }
.row > svg:last-child { color:var(--blue); width:27px }
.row > svg.lucide-circle-check { color:var(--green) }
.result { border-top:1px solid var(--line); padding-top:21px; gap:10px; font-size:22px; color:var(--green); font-weight:620 }
.result svg { width:26px; height:26px }
.week { display:grid; grid-template-columns:repeat(8,1fr); gap:8px; align-items:center; justify-items:center; margin-bottom:25px }
.week b { font-size:18px; font-weight:560; color:var(--muted); margin:0 0 4px }
.week > svg { color:var(--muted); width:27px; height:27px }
.week i { display:grid; place-items:center; width:41px; height:41px; border-radius:11px; background:var(--mint); color:#138265 }
.week i svg { width:24px; height:24px; stroke-width:2.8 }
.week i.pending { color:var(--amber); background:var(--honey) }
.week i.pending svg { stroke-width:2.3 }
.legend { padding-top:20px; border-top:1px solid var(--line); gap:27px; font-size:21px; font-weight:570 }
.legend span { gap:9px; color:var(--green) }
.legend span+span { color:var(--amber) }
.legend svg { width:23px; height:23px }
.note { border-radius:16px; background:#f1f6ff; padding:22px 24px; margin-bottom:22px }
.note strong { font-size:25px; letter-spacing:-.025em; font-weight:650 }
.note p { margin:14px 0 0; font-size:22px; line-height:1.4; font-weight:480 }
.note em { display:block; color:var(--blue); font-style:normal; font-weight:600 }
.branch { position:relative; padding-left:45px }
.branch::before, .branch::after { position:absolute; left:15px; width:25px; border:solid #a3bfef; border-width:0 0 3px 3px; border-radius:0 0 0 13px; content:"" }
.branch::before { top:-21px; height:62px }
.branch::after { top:40px; height:93px }
.branch .row { background:#f2f7ff; border:0; border-radius:17px; padding:15px; margin-bottom:14px }
.branch .row:last-child { margin:0 }
.branch .mark { background:white }
.ticks { display:flex; justify-content:space-between; font-size:18px; font-weight:530; color:var(--muted) }
.lanes { margin:7px 0 21px; background:repeating-linear-gradient(90deg, var(--line) 0 1px, transparent 1px 33.333%); border-right:1px solid var(--line) }
.lanes div { padding:12px 0; border-top:1px solid var(--line) }
.lanes i { display:block; height:28px; border-radius:8px; background:#3069df }
.lanes div:nth-child(2) i { background:#6b96f7 }
.lanes div:last-child i { background:#138265 }
.label { justify-content:space-between; margin:26px 0 12px; font-size:22px; color:var(--muted) }
.label b { font-weight:640; color:var(--ink) }
.bar { height:21px; background:#edf2fa; border-radius:10px; margin-bottom:26px }
.bar i { display:block; height:100%; border-radius:inherit; background:#3069df }
.bar+.label+.bar i { background:#138265 }
.row.warn .mark { background:var(--honey); color:var(--amber) }
.row.warn strong { color:var(--amber) }
.row.ok .mark { background:var(--mint); color:var(--green) }
.row.ok strong { color:var(--green) }
`;

function panel(symbol, heading, content) {
  return `<aside><h2>${icon(symbol)}${heading}</h2>${content}</aside>`;
}

function row(symbol, label, end = icon('chevron-right'), tone = '') {
  return `<div class="row ${tone}"><span class="mark">${icon(symbol)}</span><div>${label}</div>${end}</div>`;
}

const result = (label, symbol = 'circle-check') => `<div class="result">${icon(symbol)}${label}</div>`;
const tag = text => `<strong>${text}</strong>`;
const bar = (label, amount, width) => `
  <div class="label">${label}<b>${amount}</b></div><div class="bar"><i style="width:${width}%"></i></div>`;

function week(t, machines = false) {
  const days = t('Пн Вт Ср Чт Пт Сб Вс', 'Mo Tu We Th Fr Sa Su').split(' ');
  const items = machines ? ['laptop', 'monitor', 'server'] : ['cloud', 'hard-drive', 'server'];
  const matrix = items.flatMap((name, i) => [
    icon(name),
    ...days.map((_, day) => (day === 5 && i === 2)
      ? `<i class="pending">${icon('clock')}</i>` : `<i>${icon('check')}</i>`)
  ]);
  return panel('calendar-days', t('Копии за неделю', 'Backups this week'), `
    <div class="week"><b></b>${days.map(day => `<b>${day}</b>`).join('')}${matrix.join('')}</div>
    <div class="legend"><span>${icon('circle-check')}${t('20 копий', '20 backups')}</span>
    <span>${icon('clock')}${t('1 пропуск', '1 missed')}</span></div>`);
}

function schedule(t) {
  // 22:00–04:00. Three tasks, each with a gap before the next start.
  const ranges = [[35, 90], [140, 60], [230, 50]];
  const lanes = ranges.map(([start, duration]) =>
    `<div><i style="margin-left:${start / 3.6}%;width:${duration / 3.6}%"></i></div>`);
  return panel('server', 'NAS-01', `
    <div class="ticks"><span>22:00</span><span>00:00</span><span>02:00</span><span>04:00</span></div>
    <div class="lanes">${lanes.join('')}</div>
    ${result(t('Без пересечений', 'No overlaps'))}`);
}

function destinations(t, first, second) {
  return panel('folder-open', t('Документы', 'Documents'), `<div class="branch">${
    [first, second].map(([symbol, name]) => row(symbol, name, icon('circle-check'))).join('')
  }</div>`);
}

// A vertical bar denotes a deliberate line break. The final line uses the brand colour.
function cards(t) {
  const docs = t('Документы', 'Documents');
  const drive = ['hard-drive', t('Диск D', 'Drive D')];
  const nas = ['server', 'NAS-01'];
  const daily = t('Ежедневно', 'Daily');
  const systems = 'Windows  ·  macOS  ·  Linux';
  const actions = [
    ['history', t('Восстановить файл', 'Restore a file')],
    ['clock', t('Проверить запуск', 'Check a run')],
    ['calendar-days', t('Подобрать время', 'Schedule a task')]
  ];
  return {
    home: [
      t('Резервные копии|там, где удобно', 'Backups where|you want them'), systems, week(t)
    ],
    try: [
      t('Демо|в браузере', 'Try it in|your browser'),
      t('На учебных данных, без установки', 'Sample data, no installation'),
      panel('circle-play', t('Сценарии', 'Scenarios'),
        actions.map(([symbol, name]) => row(symbol, name)).join(''))
    ],
    restore: [
      t('Как вернуть|прежнюю|версию файла', 'Restore an|earlier version|of a file'),
      t('Заметки о проекте парка', 'Notes from a park project'),
      panel('file-text', 'Notes.txt', `
        <div class="note"><strong>${t('Проект парка', 'Park project')}</strong>
        <p>${t('Проверить освещение у входа.', 'Check the lights at the entrance.')}
        <em>${t('Посадить три липы у пруда.', 'Plant three lindens by the pond.')}</em></p></div>
        ${result(t('В другую папку', 'To a separate folder'), 'folder-output')}`)
    ],
    schedule: [
      t('Три компьютера,|один NAS', 'Three computers,|one NAS'),
      t('Как распределить время запуска', 'How to space out backup tasks'), schedule(t)
    ],
    missed: [
      t('Пропущенный|запуск', 'A missed|backup'),
      t('Как проверить ночное задание', 'How to check an overnight task'),
      panel('folder-clock', t('Общие папки', 'Shared folders'),
        row('check', t('Вчера', 'Yesterday'), tag('01:50'), 'ok') +
        row('clock', t('Пропуск', 'Missed run'), tag('01:50'), 'warn') +
        row('circle-check', t('Новая копия', 'New backup'), tag('08:15'), 'ok'))
    ],
    storage: [
      t('Одно задание,|две копии', 'One task,|two backups'),
      t('Сетевая папка и отдельный диск', 'A network share and a local drive'),
      destinations(t, nas, drive)
    ],
    space: [
      t('На сколько дней|хватит места?', 'How long will|storage last?'),
      t('Прогноз для общего хранилища', 'Estimate space on a shared drive'),
      panel('hard-drive', 'NAS-01',
        bar(t('Свободно сегодня', 'Free today'), t('825 ГБ', '825 GB'), 100) +
        bar(t('Через две недели', 'In two weeks'), t('615 ГБ', '615 GB'), 615 / 825 * 100) +
        result(t('Прирост 15 ГБ в сутки', 'Growing by 15 GB per day'), 'chart-no-axes-column'))
    ],
    volume: [
      t('Что вошло|в копию?', 'What made it|into the backup?'),
      t('Проверка фильтра файлов', 'Check a file filter'),
      panel('files', t('Число файлов', 'File count'),
        bar(t('Все файлы', 'All files'), 4, 100) +
        bar(t('Только TXT', 'TXT only'), 1, 25) +
        result('Notes.txt', 'file-text'))
    ],
    client: [
      t('Клиент|для Windows', 'Windows|client'),
      t('Настройка задания в демо', 'Set up a sample task'),
      panel('laptop', 'OFFICE-PC',
        row('folders', docs, tag('NAS-01')) +
        row('calendar-days', daily, tag('23:00')) +
        row('archive', t('Формат', 'Format'), tag('7z')))
    ],
    monitor: [
      t('Панель|Monitor', 'Monitor|dashboard'),
      t('Задания и отчёты в одном месте', 'Tasks and reports in one place'), week(t, true)
    ],
    guides: [
      t('Руководства|по CUSTOS', 'CUSTOS|guides'),
      t('От установки до восстановления', 'From installation to recovery'),
      panel('book-open', t('Разделы', 'Chapters'),
        row('download', t('Установка', 'Installation')) +
        row('hard-drive', t('Хранилища', 'Storage')) +
        row('history', t('Восстановление', 'Recovery')))
    ],
    recipes: [
      t('Практические|примеры', 'Backup|examples'),
      t('Настройка и проверка копий', 'Set up and check your backups'),
      panel('list-checks', t('Задачи', 'Tasks'),
        row('usb', t('Копия на USB', 'Back up to USB')) +
        row('cloud', t('Копия в облаке', 'Add cloud storage')) +
        row('database', t('Выгрузка базы', 'Export a database')))
    ],
    downloads: [
      t('Скачать|CUSTOS', 'Download|CUSTOS'), t('Клиенты и Monitor', 'Clients and Monitor'),
      panel('download', t('Клиенты', 'Clients'),
        row('laptop', 'Windows', tag('EXE')) + row('monitor', 'macOS', tag('PKG')) +
        row('server', 'Linux', tag('DEB  /  RPM')))
    ],
    'usb-nas': [
      t('На USB-диск|и на NAS', 'Back up to USB|and a NAS'),
      t('Флешка по метке и папка по SMB', 'A USB drive and an SMB share'),
      destinations(t, ['usb', 'USB'], nas)
    ],
    'cloud-backup': [
      t('На диске|и в облаке', 'Local and|cloud backups'),
      t('Google Диск, Яндекс Диск, Dropbox', 'Google Drive, Yandex Disk, Dropbox'),
      destinations(t, drive, ['cloud', t('Облако', 'Cloud drive')])
    ],
    'cobian-backup': [
      t('Перенос из|Cobian Backup 11', 'Move from|Cobian Backup 11'),
      t('Импорт заданий в клиент Windows', 'Import tasks in the Windows client'),
      panel('file-stack', 'MainList.lst',
        row('folders', docs, tag('22:00')) + row('folder-open', t('Проекты', 'Projects'), tag('23:00')) +
        row('clock', t('Задания', 'Tasks'), tag(t('Отключены', 'Disabled'))))
    ],
    'telegram-alerts': [
      t('Уведомления|в Telegram', 'Telegram|alerts'),
      t('Если задание пропустило запуск', 'When a scheduled backup is missed'),
      panel('bell', 'CUSTOS Monitor', `
        <div class="note"><strong>FILES-01</strong>
        <p>${t('Общие папки', 'Shared folders')}<em>${t('Пропущен запуск в 01:50', 'Missed the 01:50 backup')}</em></p></div>
        ${result(t('Машина была на связи', 'The computer was online'))}`)
    ],
    'self-hosted-monitor': [
      t('Monitor|в своей сети', 'Host Monitor|on your network'),
      t('Одна панель для разных систем', 'One dashboard across platforms'),
      panel('network', t('Машины', 'Machines'),
        row('laptop', 'OFFICE-PC', tag('Windows')) + row('monitor', 'STUDIO-MAC', tag('macOS')) +
        row('server', 'FILES-01', tag('Linux')))
    ],
    'database-dumps': [
      t('Дампы|баз данных', 'Database|backups'),
      'MySQL  ·  MariaDB  ·  PostgreSQL',
      panel('database', 'db', row('file-text', 'mysql/park.sql', icon('circle-check')) +
        row('file-text', 'mysql/_users.sql', icon('circle-check')) + row('file-text', 'README.txt', icon('circle-check')))
    ]
  };
}

async function generate() {
  const selected = process.argv.slice(2);
  const browserPath = process.env.CHROMIUM_PATH ||
    (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const browser = await chromium.launch({executablePath: browserPath, headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1200, height: 630}, offline: true});
    fs.mkdirSync(folder, {recursive: true});
    for (const lang of ['ru', 'en']) {
      const topics = cards((ru, en) => lang === 'ru' ? ru : en);
      for (const key of selected) {
        if (!Object.hasOwn(topics, key)) throw new Error(`Unknown topic: ${key}`);
      }
      for (const [key, [title, caption, diagram]] of Object.entries(topics)) {
        if (selected.length && !selected.includes(key)) continue;
        const name = `${key}-${lang}.png`;
        const heading = title.split('|').map(line => `<span>${line}</span>`).join('');
        await page.setContent(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${styles}</style>
          <body class="${key}"><main><section><header>${logo} CUSTOS</header><h1>${heading}</h1><footer>${caption}</footer></section>
          ${diagram}</main></body></html>`);
        await page.evaluate(async filename => {
          await document.fonts.ready;
          for (const [tag, min] of [['h1', 55], ['footer', 23]]) {
            const node = document.querySelector(tag);
            while (node.scrollWidth > node.clientWidth) {
              const size = parseInt(getComputedStyle(node).fontSize, 10);
              if (size <= min) throw new Error(`${filename} ${tag}: text too long`);
              node.style.fontSize = `${size - 1}px`;
            }
          }
          for (const node of document.querySelectorAll('section,aside,aside *')) {
            const r = node.getBoundingClientRect();
            if (r.x < 40 || r.right > 1160 || r.y < 42 || r.bottom > 588) {
              throw new Error(`${filename}: diagram outside safe area`);
            }
          }
        }, name);
        const png = await page.screenshot({type: 'png'});
        fs.writeFileSync(path.join(folder, name), png);
        console.log(name, Math.round(png.length / 1024), 'KiB');
      }
    }
  } finally {
    await browser.close();
  }
}

generate().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
