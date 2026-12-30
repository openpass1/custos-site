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
body::before, body::after {
  content:""; position:absolute; border:2px solid #fff9; border-radius:50%;
  left:900px; top:315px; transform:translate(-50%,-50%); width:641px; height:641px;
}
body::after { width:812px; height:812px; border-color:#fff8 }
main { position:absolute; inset:0; z-index:1; display:flex; align-items:center; justify-content:space-between; padding:0 66px 0 74px }
svg { flex:none; width:31px; height:31px; stroke-width:2 }
section { width:546px }
header, h2, footer, .row, .label, .result, .mark { display:flex; align-items:center }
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
.home main { padding-inline:64px 56px }
.home section { width:515px }
.flow {
  position:relative; width:530px; height:450px; padding:0;
  background:none; box-shadow:none; border:none;
}
.flow h2 {
  position:absolute; top:3px; justify-content:center;
  font-size:21px; font-weight:610; color:var(--muted); letter-spacing:-.02em;
}
.source { left:0; width:170px }
.target { right:0; width:211px }
.point {
  position:absolute; display:flex; align-items:center; gap:12px;
  height:64px; padding:0 15px; border:1px solid #dfe9fb; border-radius:18px;
  color:var(--ink); background:white; font-size:22px; font-weight:590;
  box-shadow:0 6px 15px #2c60af10,0 2px 6px #2c60af08;
}
.point svg { color:var(--blue); width:29px; height:29px }
.point.selected { border:2px solid #5b8bff; padding:0 14px }
.point.selected svg:last-child { margin-left:auto; color:var(--green); width:25px; height:25px }
.wires { position:absolute; inset:0; width:100%; height:100%; color:#91b0de; stroke-width:3 }
.wires .active { color:#3870e1 }
.junction {
  position:absolute; left:206px; top:208px; width:74px; height:74px;
  display:grid; place-items:center; background:white; border-radius:24px;
  box-shadow:0 6px 15px #214fb329,0 0 0 6px #4e88ee12;
}
.junction svg { width:53px; height:53px }
.try .tutorial {
  display:flex; align-items:center; justify-content:center; gap:12px;
  background:var(--blue); color:white; border-radius:14px; padding:15px;
  font-size:22px; font-weight:600; margin-top:5px;
}
.try .tutorial svg { width:27px; height:27px }
.monitor .row strong { padding:7px 12px; border-radius:11px; font-size:19px; font-weight:580 }
.monitor .row.ok strong { background:var(--mint) }
.monitor .row.warn strong { background:var(--honey) }
.monitor .row.active strong { color:var(--blue); background:var(--soft) }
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

function backupFlow(t) {
  const sources = [
    ['folders', t('Папки', 'Folders')],
    ['database', t('Базы', 'Database')],
    ['server', t('Сервер', 'Server')]
  ];
  const targets = [
    ['hard-drive', t('Диск / USB', 'Drive / USB')],
    ['network', 'NAS', true],
    ['server', 'SFTP / FTP'],
    ['boxes', 'S3'],
    ['cloud', t('Облако', 'Cloud'), true]
  ];
  const node = (side, y, [symbol, label, active]) =>
    `<div class="point ${side}${active ? ' selected' : ''}" style="top:${y - 32}px">
      ${icon(symbol)}${label}${active ? icon('circle-check') : ''}
    </div>`;
  // Use the same centre lines for the ports and their connectors.
  const sourceY = i => 115 + i * 130;
  const targetY = i => 81 + i * 82;
  function branch(x1, y1, x2, y2) {
    if (y1 === y2) return `M${x1} ${y1} H${x2}`;
    const r = 9, offset = Math.sign(y2 - y1) * r;
    const mid = Math.floor((x1 + x2) / 2);
    return `M${x1} ${y1} H${mid - r} q${r} 0 ${r} ${offset}
      V${y2 - offset} q0 ${offset} ${r} ${offset} H${x2}`;
  }
  const paths = targets.map(([, , active], i) => {
    const y = targetY(i);
    return `<path class="${active ? 'active' : ''}" d="${branch(280, 245, 314, y)} M308 ${y - 5} l6 5 -6 5"/>`;
  });
  return `<aside class="flow">
    <h2 class="source">${t('Источники', 'Sources')}</h2>
    <h2 class="target">${t('Хранилища', 'Storage')}</h2>
    <svg class="wires" viewBox="0 0 530 450" fill="none" stroke="currentColor"
        stroke-linecap="round" stroke-linejoin="round">
      ${sources.map((_, i) => `<path class="active" d="${branch(170, sourceY(i), 206, 245)}"/>`).join('')}
      ${paths.join('')}
    </svg>
    ${sources.map((item, i) => node('source', sourceY(i), item)).join('')}
    <div class="junction">${logo}</div>
    ${targets.map((item, i) => node('target', targetY(i), item)).join('')}
  </aside>`;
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
  return {
    home: [
      t('Копии файлов|и баз данных', 'File and database|backups'), systems, backupFlow(t)
    ],
    v2: [
      t('Что нового|в CUSTOS 2.0', 'What’s new|in CUSTOS 2.0'),
      t('Обзор версии в разработке', 'Development preview'),
      panel('file-stack', t('От правил до возврата', 'From rules to restore'),
        row('copy', t('Шаблон', 'Template'), tag(t('Подпись', 'Signed'))) +
        row('folders', t('Папки и база', 'Files and DB'), tag('SQLite')) +
        row('shield-check', t('Квитанция', 'Receipt'), tag('SHA-256')))
    ],
    panel: [
      t('Панель|управления 2.0', 'Control Panel|2.0'),
      t('Пример из тестовой сборки', 'A development build example'),
      panel('panels-top-left', t('Последняя запись', 'Last successful write'),
        row('hard-drive', t('Диск', 'Disk'), tag(t('30 дек.', '30 Dec')), 'ok') +
        row('server', t('Сеть', 'NAS'), tag(t('28 дек.', '28 Dec')), 'warn') +
        result(t('Сверить даты', 'Compare dates'), 'clock'))
    ],
    templates: [
      t('Шаблоны|копирования', 'Backup|templates'),
      t('CUSTOS 2.0 в разработке', 'CUSTOS 2.0 in development'),
      panel('file-stack', t('Выберите правила', 'Choose your rules'),
        row('file-text', t('Документы', 'Documents')) +
        row('database', t('Заказы и файлы', 'Orders and files')) +
        result(t('Свои пути и хранилища', 'Your own paths and storage'), 'folders'))
    ],
    tour: [
      t('Верните базу|и вложения', 'Recover orders|and attachments'),
      t('Учебный пример CUSTOS 2.0', 'CUSTOS 2.0 walkthrough'),
      panel('folder-output', t('Две копии', 'Two copies'),
        row('hard-drive', t('Локальный диск', 'Local disk'), icon('circle-check')) +
        row('server', t('Сервер SFTP', 'SFTP server'), icon('circle-check')) +
        result(t('Проверить возврат', 'Test recovery'), 'shield-check'))
    ],
    try: [
      t('Демо клиента|в браузере', 'Try the client|in your browser'),
      t('На учебных данных, без установки', 'Sample data, no installation'),
      panel('laptop', t('Клиент Windows', 'Windows client'),
        row('folder-open', docs, tag('NAS-01')) +
        row('clock', daily, tag('23:00')) +
        `<div class="tutorial">${icon('book-open')}${t('Интерактивное обучение', 'Interactive training')}</div>`)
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
      t('Свободное|место на диске', 'Free space|on your drive'),
      t('Хранилища в CUSTOS Monitor', 'Storage in CUSTOS Monitor'),
      panel('hard-drive', 'OFFICE-PC',
        row('hard-drive', t('Диск D', 'Drive D'),tag(t('80 ГБ', '80 GB'))) +
        row('server', 'NAS-01',tag(t('825 ГБ', '825 GB'))) +
        result(t('Просмотр копий', 'Explore backups'), 'folder-clock'))
    ],
    volume: [
      t('Объём копий|за сутки', 'Backup volume|in 24 hours'),
      t('Сравнение запусков в Monitor', 'Compare runs in Monitor'),
      panel('laptop', 'STUDIO-MAC',
        bar(t('Чертежи', 'Design drawings'), t('890 МБ', '890 MB'), 100) +
        bar(t('Готовые материалы', 'Deliverables'),t('225 МБ', '225 MB'),225 / 890 * 100) +
        result(t('К отчёту о запуске', 'View run report'), 'chart-no-axes-column'))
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
      t('Задания и отчёты в одном месте', 'Tasks and reports in one place'),
      panel('monitor-check', t('Резервные копии', 'Backups'),
        row('laptop', 'OFFICE-PC', tag(t('Готово', 'Complete')), 'ok') +
        row('monitor', 'STUDIO-MAC', tag(t('Копирование', 'Running')), 'active') +
        row('server', 'FILES-01', tag(t('Пропуск', 'Missed')), 'warn'))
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
