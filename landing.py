"""Small, server-rendered entry points. The inline demo reads the same data as the lab."""

from html import escape

from practice import practice_meta

SCENES = {
    "client/practice": ("restore", "folder-clock"),
    "try/storage": ("storage", "copy"),
    "monitor/practice": ("schedule", "calendar-range"),
    "try/missed": ("missed", "clock"),
    "try/volume": ("volume", "files"),
    "try/space": ("space", "chart-pie"),
}


def live_demo(page):
    t, icon = page.t, page.icon
    return f'''<div class="live-demo" id="live-demo" hidden>
      <div class="live-bar">
        <div class="live-choice" role="group" aria-label="{t('Выберите демо', 'Choose a demo')}">
          <button type="button" aria-pressed="true" aria-controls="week-view" data-live="week">{icon('panels-top-left')}Monitor</button>
          <button type="button" aria-pressed="false" aria-controls="file-view" data-live="file">{icon('history')}{t('Версии файла','File versions')}</button>
        </div>
        <span class="live-label">{t('Демо', 'Demo')}</span>
      </div>
      <section id="week-view">
        <div class="live-caption">
          <h2>{t("Копии за неделю", "Last seven days")}</h2><span id="week-range"></span>
        </div>
        <table class="week-table" aria-label="{t("История резервных копий", "Backup history")}">
          <thead><tr id="week-days"></tr></thead><tbody id="week-grid"></tbody>
        </table>
        <div class="live-result" id="week-result">
          <div class="live-message" aria-live="polite">
            <strong id="week-title"></strong><span id="week-detail"></span>
            <progress hidden id="week-progress" max="100" aria-label="{t('Ход копирования','Backup progress')}"></progress>
          </div>
          <button class="button" type="button" id="week-run">{icon('play')}{t('Запустить','Run backup')}</button>
          <a class="textlink" id="week-open" href="{page.link('monitor')}" hidden>{t("В Monitor","Open Monitor")}{icon('arrow-up-right')}</a>
        </div>
        <div class="live-end"><span>{t("Учебные данные","Sample data")}</span>
          <a href="{page.link('try/missed')}" id="week-more">{t('Подробнее о запуске','View task details')}{icon('chevron-right')}</a>
          <button type="button" id="week-back" hidden>{t('К сводке','Back to overview')}</button>
        </div>
      </section>
      <section id="file-view" hidden>
        <div class="live-caption"><h2>Notes.txt</h2><span>OFFICE-PC</span></div>
        <div class="note-dates" id="note-dates" role="group" aria-label="{t("Дата копии","Backup date")}"></div>
        <div class="note-paper">{icon('notebook-text')}<div id="note-text" aria-live="polite"></div></div>
        <div class="live-result">
          <div class="live-message" aria-live="polite"><strong id="note-target"></strong><span id="note-hint"></span></div>
          <button class="button" type="button" id="note-restore">{t("Восстановить","Restore")}</button>
          <button class="textlink" type="button" id="note-save" hidden>{icon("download")}{t("Скачать файл","Download file")}</button>
        </div>
        <div class="live-end"><span>{t("Учебные данные","Sample data")}</span>
          <a href="{page.link('client/practice')}">{t("Подробнее о версиях","Explore file versions")}{icon("chevron-right")}</a>
        </div>
      </section>
      <div id="live-icons" hidden>{icon("monitor")}{icon("laptop")}{icon("server")}{icon("check")}</div>
    </div>'''


def hero(page):
    t, icon = page.t, page.icon
    return f'''<section class="cover">
      <div class="scenery" aria-hidden="true"></div>
      <div class="wrap cover-layout">
        <div class="cover-copy">
          <div class="platforms">Windows <b></b> macOS <b></b> Linux</div>
          <h1>{t('Резервные копии', 'Backups')}<br><span>{t('там, где удобно', 'where you want them')}</span></h1>
          <p>{t("CUSTOS сохраняет файлы и базы данных по расписанию. Выберите диск, сервер или облако, а если нужно — сразу несколько мест.",
                "CUSTOS backs up files and databases on a schedule. Choose a drive, a server, a cloud service or several destinations at once.")}</p>
          <div class="cover-actions">
            {page.button(t("Попробовать в браузере","Try in your browser"),"try","button","circle-play")}
            {page.button(t("Скачать","Download"),"downloads","outline","download")}
          </div>
          <a class="free" href="https://github.com/openpass1/custos">{icon("github")}{t("Бесплатно, с открытым кодом","Free and open source")} <span>·</span> GPLv3</a>
        </div>
        {live_demo(page)}
        <a id="live-fallback" class="screenshot" href="{page.link('monitor')}">
          <img src="{page.assets}site-dashboard-{page.lang}.webp" alt="{t('Открыть демо Monitor','Open the Monitor demo')}">
        </a>
      </div>
    </section>'''


def destinations(page):
    t, icon = page.t, page.icon
    categories = [
        ("hard-drive", t("Диски и папки","Drives and folders"), t("Локальная папка, другой диск, USB","Local folder, another drive or USB"),
         t("На Windows можно выбрать внешний накопитель по метке тома. CUSTOS найдёт его, даже если изменится буква диска.",
           "On Windows, choose an external drive by its volume label. CUSTOS can find it even if the drive letter changes."), "recipes/usb-nas"),
        ("network", t("Сетевые папки","Network shares"), "SMB, NAS",
         t("Укажите общую папку на компьютере или NAS. Если туда пишут несколько машин, Monitor поможет подобрать время для каждой.",
           "Choose a shared folder on a computer or NAS. When several devices use the same storage, Monitor can help schedule each one."), "guides/windows-smb-nas"),
        ("server", t("Файловые серверы","File servers"), "SFTP, FTP, FTPS, WebDAV",
         t("Настройте подключение к файловому серверу. Для передачи через интернет выбирайте SFTP, FTPS или WebDAV по HTTPS.",
           "Set up a connection to a file server. For transfers over the internet, choose SFTP, FTPS or WebDAV over HTTPS."), "guides/storage-destinations"),
        ("boxes", t("Объектные хранилища","Object storage"), t("Amazon S3, MinIO и аналоги","Amazon S3, MinIO and others"),
         t("Подойдут Amazon S3 и совместимые сервисы. В бакетах с поддержкой Object Lock можно защитить копии от удаления.",
           "Use Amazon S3 or compatible services. Buckets with Object Lock can protect backups against deletion."), "guides/storage-destinations"),
        ("cloud", t("Облачные диски","Cloud drives"), t("Google Диск, Яндекс Диск, Dropbox","Google Drive, Yandex Disk, Dropbox"),
         t("Подключите свой аккаунт и сохраняйте архивы ZIP или файлы без сжатия. Для Linux без графической оболочки есть подключение из терминала.",
           "Sign in to your account to store ZIP archives or uncompressed files. Headless Linux agents can connect from the terminal."), "guides/cloud-drives"),
    ]
    blocks = []
    for symbol, title, caption, detail, guide in categories:
        blocks.append(f'''<details class="destination" name="destinations">
          <summary>{icon(symbol)}<span><strong>{title}</strong><small>{caption}</small></span>{icon('chevron-down')}</summary>
          <div><p>{detail}</p><a class="textlink" href="{page.link(guide)}">{t('Как настроить','Set up')}{icon("chevron-right")}</a></div>
        </details>''')
    return f'''<section class="wrap band destinations" id="features">
      <div class="section-top"><h2>{t("Куда сохранять копии", "Where to store backups")}</h2>
      <a class="textlink" href="{page.link('try/storage')}">{t("Попробовать два хранилища", "Try two destinations")}{icon('chevron-right')}</a></div>
      <div class="dest-list">{"".join(blocks)}</div>
    </section>'''


def scene_links(page, routes):
    rows = []
    for route in routes:
        key, symbol = SCENES[route]
        title, about = practice_meta(type(page)(page.lang, route))
        rows.append(f'''<a href="{page.link(route)}" class="scene-link scene-{key}">
          <span class="scene-mark">{page.icon(symbol)}</span>
          <div><h3>{escape(title)}</h3><p>{escape(about)}</p></div>{page.icon("chevron-right")}
        </a>''')
    return '<div class="scene-links">' + "".join(rows) + '</div>'


def showcase(page):
    t, icon = page.t, page.icon
    return f'''<section class="showcase" id="apps"><div class="wrap band">
      <div class="section-top"><h2>{t('Как работает CUSTOS','How CUSTOS works')}</h2>
        <div class="show-switch" role="group" aria-label="{t('Компонент CUSTOS','CUSTOS component')}" hidden>
          <button type="button" data-app-box="client" aria-pressed="true">{icon('laptop')}{t("Клиент","Client")}</button>
          <button type="button" data-app-box="monitor" aria-pressed="false">{icon('panels-top-left')}Monitor</button>
        </div>
      </div>
      <div class="app-box" id="about-client">
        <div class="app-copy">
          <h3>{t("На вашем компьютере","On your computer")}</h3>
          <p>{t('Клиент сам копирует файлы в выбранные хранилища. На Windows, macOS и Linux Desktop можно начать с одной папки без установки Monitor.',
               'The client sends files straight to your storage. On Windows, macOS and Linux Desktop, start with a single folder without installing Monitor.')}</p>
          <ul>
            <li>{icon('folder-clock')}{t("Копирование по расписанию и по запросу","Scheduled and on-demand backups")}</li>
            <li>{icon('lock-keyhole')}{t("Архивы ZIP и 7z с шифрованием","Encrypted ZIP and 7z archives")}</li>
            <li>{icon('history')}{t("Восстановление на выбранную дату","Restore from a date you choose")}</li>
          </ul>
          {page.button(t('Попробовать клиент Windows', 'Try the Windows client'), 'client', 'outline', 'circle-play')}
        </div>
        {page.shot("client-main-window", t("Задания и история запусков в CUSTOS для Windows", "Tasks and run history in CUSTOS for Windows"))}
      </div>
      <div class="app-box" id="about-monitor">
        <div class="app-copy">
          <h3>{t("На вашем сервере", "On your server")}</h3>
          <p>{t("CUSTOS Monitor получает расписания, статусы и журналы с подключённых машин. Сами копии идут из клиента прямо в хранилище.",
             "CUSTOS Monitor receives schedules, status reports and logs from connected machines. Backups go directly from each client to storage.")}</p>
          <ul>
            <li>{icon("monitor-check")}{t("Запуски, пропуски и результаты проверок","Runs, missed backups and verification results")}</li>
            <li>{icon("bell")}{t("Уведомления в Telegram и по почте","Telegram and email notifications")}</li>
            <li>{icon("calendar-range")}{t("Удалённое управление заданиями","Remote task management")}</li>
          </ul>
          {page.button(t("Открыть демо Monitor","Open Monitor demo"), "monitor","outline","circle-play")}
        </div>
        {page.shot("site-dashboard",t("Сводка и история запусков в CUSTOS Monitor", "Overview and run history in CUSTOS Monitor"))}
      </div>
      <div class="flow">
        <div class="flow-nodes" role="img" aria-label="{t('Клиент отправляет статусы в Monitor и получает от него задания. Копии идут от клиента прямо в хранилище.',
             'The client reports its status to Monitor and receives tasks from it. Backups go directly from the client to storage.')}">
          <div><span>{icon('panels-top-left')}</span>Monitor</div>
          <div class="flow-arrows">
            <span>{t("Статусы","Status")}</span><i class="back"></i>
            <i></i><span>{t("Задания","Tasks")}</span>
          </div>
          <div><span>{icon('laptop')}</span>{t("Клиент","Client")}</div>
          <div class="flow-arrows"><span>{t("Копии","Backups")}</span><i></i></div>
          <div><span>{icon('hard-drive')}</span>{t('Хранилище','Storage')}</div>
        </div>
        <div><h3>{t("Клиент и Monitor вместе","Client and Monitor together")}</h3>
        <p>{t("Измените расписание и проследите за запуском в обоих приложениях.",
              "Change the schedule and follow the same backup in both apps.")}</p></div>
        <a class="textlink" href="{page.link('demo')}?app=client&amp;pair=1">{t("Открыть стенд", "Open demo")}{icon("chevron-right")}</a>
      </div>
    </div></section>'''


def explore(page):
    t, icon = page.t, page.icon
    topics = [
        (t("Как настроить хранение версий?", "How do I keep older versions?"),
         t("В Windows можно хранить копии по числу, возрасту или схеме «дед, отец, сын» (GFS). Зависимые копии удаляются наборами. Для разных задач подойдут полные, инкрементальные, дифференциальные копии и зеркало.",
           "On Windows, keep backups by count, age or a grandfather-father-son (GFS) policy. Dependent backups are removed as sets. Choose full, incremental or differential backups, or a mirror."), "guides/backup-schedule"),
        (t("Можно ли копировать открытые файлы и базы данных?", "Can I back up open files and databases?"),
         t("В Windows CUSTOS использует снимки VSS для открытых файлов. Для MySQL, MariaDB и PostgreSQL можно задать выгрузку базы перед копированием. Файлы и дампы с Linux-сервера также можно забирать по SSH.",
           "CUSTOS can read open files using VSS on Windows and create dumps of MySQL, MariaDB and PostgreSQL databases. You can also pull files and dumps from a Linux server over SSH."), "recipes/database-dumps"),
        (t("Как проверить, что файлы можно вернуть?", "How do I check that I can get my files back?"),
         t("Включите проверку архивов. Периодически восстанавливайте копию в отдельную пустую папку и открывайте несколько файлов для сравнения с оригиналами.",
           "Enable archive verification. Periodically restore a backup to a separate empty folder and open a few files to compare them with the originals."), "guides/restore-files"),
        (t("Когда нужен CUSTOS Monitor?", "When do I need CUSTOS Monitor?"),
         t("Если вы хотите видеть несколько машин, управлять заданиями из браузера и получать уведомления. На Linux без графической оболочки задания настраивают через Monitor. Саму панель можно установить на Linux или Windows.",
           "Use it to check multiple machines, manage tasks in a browser and get notifications. A headless Linux agent needs Monitor for task setup. The dashboard runs on Linux or Windows."), "recipes/self-hosted-monitor"),
        (t("Можно ли перенести задания из Cobian Backup?", "Can I import tasks from Cobian Backup?"),
         t("Клиент Windows умеет импортировать задания из Cobian Backup 11. После импорта проверьте пути, расписание и пароли и выполните пробное копирование.",
           "The Windows client can import tasks from Cobian Backup 11. Review the paths, schedule and passwords, then run a test backup."), "recipes/cobian-backup"),
    ]
    more = "".join(f'''<details><summary>{question}{icon('chevron-down')}</summary>
      <p>{answer} <a href="{page.link(route)}">{t("Подробнее","Learn more")}</a></p></details>''' for question, answer, route in topics)
    privacy = 'https://github.com/openpass1/custos/blob/main/PRIVACY.md' + t('#по-русски','')
    return f'''<section class="wrap band insights">
        <div><h2>{t("Частые вопросы", "Common questions")}</h2>
        <div class="faq">{more}</div></div>
        <div class="privacy">{icon("shield-check")}
          <h2>{t("Открытый код и свои хранилища", "Open source, your storage")}</h2>
          <p>{t('CUSTOS распространяется бесплатно по лицензии GPLv3. У программы нет телеметрии. Ежедневную проверку обновлений на GitHub можно отключить.',
                'CUSTOS is free software under GPLv3. It has no telemetry. You can turn off the daily update check on GitHub.')}</p>
          <a class="textlink" href="{privacy}">{t("Какие данные передаются", "What data is sent")}{icon("external-link")}</a>
          <hr>
          <a class="textlink" href="https://github.com/openpass1/custos">{icon("github")}{t("Проект на GitHub","Project on GitHub")}</a>
          <a class="textlink" href="https://github.com/openpass1/custos/issues">{t("Предложить идею","Suggest an idea")}</a>
        </div>
      </section>'''


def render_home(page):
    t = page.t
    return f'''{hero(page)}{destinations(page)}{showcase(page)}
    <section class="wrap band samples" id="demos">
      <div class="section-top">
        <h2>{t("Попробуйте на учебных данных", "Try it with sample data")}</h2>
        <a class="textlink" href="{page.link('try')}">{t("Все сценарии", "All scenarios")}{page.icon('chevron-right')}</a>
      </div>
      {scene_links(page, ("client/practice", "try/storage", "monitor/practice"))}
    </section>
    {explore(page)}
    <section class="start-band"><div class="wrap">
      <div><h2>{t("С чего начать", "Getting started")}</h2>
      <p>{t("Отметьте свои системы и хранилища, чтобы подобрать установщики и инструкции.",
            "Select your systems and storage to find the right installers and guides.")}</p></div>
      <div class="start-links"><a class="button" href="{page.link('downloads')}#setup">{t("Подобрать установку", "Plan my installation")}</a>
        {page.button(t("Примеры настройки","Setup examples"), "recipes","textlink","book-open")}</div>
    </div></section>'''


def render_try(page):
    t, icon = page.t, page.icon
    return f'''<div class="wrap try-page inner">
      <div class="intro">
        <h1>{t("Попробовать CUSTOS", "Try CUSTOS")}</h1>
        <p>{t("Выберите короткую задачу или откройте полный стенд. Примеры работают в браузере на учебных данных, без регистрации и доступа к вашим файлам.",
              "Try a short exercise or open the full demo. The examples use sample data in your browser, with no sign-up or access to your files.")}</p>
      </div>
      <section class="examples">
        <div class="section-top"><h2>{t("Короткие сценарии", "Quick scenarios")}</h2>
          <a href="#workspace-options" class="textlink">{t('К полному стенду','Full demo')}{icon('chevron-down')}</a></div>
        {scene_links(page, SCENES)}
      </section>
      <section class="workspace-options" id="workspace-options">
        <h2>{t("Полный демостенд", "Full demo workspace")}</h2>
        <p>{t("Изучайте интерфейс самостоятельно или выберите «Уроки». Задания, копии и расписания общие для сценариев и стенда. Изменения хранятся в этом браузере, если разрешено локальное хранение.",
              "Explore on your own or choose Lessons. The exercises and the full demo share tasks, backups and schedules. Changes stay in this browser when local storage is available.")}</p>
        <div class="try-actions">
          <a class="button" href="{page.link('demo')}?app=client&amp;pair=1">{icon('network')}{t("Клиент и Monitor вместе", "Client and Monitor together")}</a>
          {page.button(t("Клиент Windows", "Windows client"), "client", "outline", "laptop")}
          {page.button("CUSTOS Monitor", "monitor", "outline", "panels-top-left")}
        </div>
      </section>
    </div>'''
