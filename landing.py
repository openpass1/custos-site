"""The home page doubles as a guide to backup sources and destinations."""
from html import escape


def backup_map(page):
    t, icon = page.t, page.icon
    # Compact labels for the map, with setup details in the same markup for the
    # interactive plan and readers without JavaScript.
    sources = [
        ("files", "folders", t("Файлы и папки","Files and folders"),
         t("На компьютере","On this computer"),
         t("Копировать папку проекта", "Copy a project folder"),
         t("В клиенте создайте задание. В «Источниках» добавьте папку проекта. Если нужны только отдельные файлы, укажите маску, например *.pdf.",
           "Create a task in the client. Under Sources, add the project folder. Use a pattern such as *.pdf to include only certain files."),
         "guides/windows-install"),
        ("share", "network", t("Сетевая папка","Network share"),
         "SMB, NAS",
         t("Копировать общую папку","Back up a shared folder"),
         t(r"В «Источниках» укажите сетевой путь, например \\NAS\Projects. Проверьте, что учётная запись, от которой работает задание, может читать эту папку.",
           r"Add a network path such as \\NAS\Projects under Sources. Check that the account running the task can read this share."),
         "guides/windows-smb-nas"),
        ("db", "database", t("Базы данных","Databases"),
         "MySQL, MariaDB, PostgreSQL",
         t("Сохранять выгрузки баз", "Save SQL dumps"),
         t("Укажите подключение к MySQL, MariaDB или PostgreSQL. Выберите базы для выгрузки. При каждом запуске CUSTOS подготовит SQL-файлы. Для восстановления их импортируют в СУБД.",
           "Set up a MySQL, MariaDB or PostgreSQL connection. Choose which databases to export. CUSTOS creates SQL files at each run. To restore a database, import these files into your database server."),
         "recipes/database-dumps"),
        ("linux", "server", t("Сервер Linux","Linux server"),
         t("Сайты и базы по SSH", "Sites and data via SSH"),
         t("Копировать файлы с Linux по SSH", "Back up Linux files over SSH"),
         t("Установите на сервере скрипт только для чтения custos-helper. В отдельном задании клиента укажите подключение по SSH и выберите файлы сайтов или выгрузки баз.",
           "Set up the read-only custos-helper script on the server. Create a separate task, configure SSH and select website files or database dumps."),
         "guides/linux-ssh-source"),
    ]
    targets = [
        ("disk", "hard-drive", t("Диски и папки","Drives and folders"),
         t("Локально или USB","Local storage or USB"),
         t("на диск", "a drive"),
         t("Создайте папку для копий на другом диске. В Windows внешний накопитель можно выбрать по метке тома. CUSTOS найдёт его, даже если изменится буква.",
           "Choose a folder on another drive. On Windows, select an external drive by its volume label so CUSTOS can find it even when its drive letter changes."),
         "recipes/usb-nas"),
        ("smb", "network", t("Сетевые папки","Network shares"), "SMB, NAS",
         t("в сетевую папку", "a network share"),
         t("Укажите отдельную общую папку с правами на запись. Если на один NAS пишут несколько машин, Monitor поможет развести задания по времени.",
           "Choose a separate share with write access. If several machines use one NAS, Monitor can stagger their schedules."),
         "guides/windows-smb-nas"),
        ("server", "server", t("Файловые серверы","File servers"), "SFTP, FTP, FTPS, WebDAV",
         t("на файловый сервер", "a file server"),
         t("В «Назначениях» выберите протокол и укажите адрес сервера и каталог. Для передачи через интернет используйте SFTP, FTPS или WebDAV по HTTPS.",
           "Choose a protocol under Destinations and enter the server address and folder. For transfers over the internet, use SFTP, FTPS or WebDAV over HTTPS."),
         "guides/storage-destinations"),
        ("s3", "boxes", t("Объектные хранилища","Object storage"), "Amazon S3, MinIO",
         t("в хранилище S3", "S3 storage"),
         t("Добавьте S3 или совместимый сервис, укажите бакет и проверьте доступ. В бакетах с поддержкой Object Lock можно защитить копии от удаления.",
           "Add an S3-compatible service, specify a bucket and check access. If the bucket supports Object Lock, you can protect backups from deletion."),
         "guides/storage-destinations#webdav-s3"),
        ("cloud", "cloud", t("Облачные диски","Cloud drives"),
         t("Google Диск, Яндекс Диск, Dropbox","Google Drive, Yandex Disk, Dropbox"),
         t("в облако", "a cloud drive"),
         t("Подключите свой аккаунт и выберите папку на облачном диске. Для этого назначения подойдут ZIP или файлы без сжатия.",
           "Connect your account and select a folder on your cloud drive. Use ZIP or uncompressed files for this destination."),
         "guides/cloud-drives"),
    ]
    instructions = []
    def choices(items, source):
        group = "source" if source else "destination"
        field = "radio" if source else "checkbox"
        labels = []
        for key, symbol, title, caption, phrase, detail, guide in items:
            route, sep, section = guide.partition("#")
            checked = "checked" if key in ("files", "disk", "cloud") else ""
            labels.append(f'''<label class="map-choice map-{key}">
              <input type="{field}" name="{group}" value="{key}" {checked} data-phrase="{escape(phrase)}">
              <span class="map-mark">{icon(symbol)}</span>
              <span class="map-name"><strong>{title}</strong><small>{caption}</small></span>
              <span class="map-flag">{icon("check")}</span>
            </label>''')
            protocol = ""
            if key == "server":
                protocol = f'''<label class="map-protocol">{t("Протокол","Protocol")}
                  <select id="map-protocol"><option value="sftp">SFTP</option>
                    <option value="ftp">FTP / FTPS</option><option value="webdav">WebDAV</option>
                  </select></label>'''
            instructions.append(f'''<li data-plan="{key}">
              <h3>{title}</h3><p>{detail}</p>{protocol}
              <a href="{page.link(route)}{sep}{section}">{t("Инструкция", "Read guide")}{icon("chevron-right")}</a>
            </li>''')
        return "".join(labels)

    left = choices(sources, True)
    right = choices(targets, False)
    return f'''<section class="backup-map" id="backup-map" aria-label="{t("Выбор источника и хранилищ","Choose a source and storage")}">
      <div class="map-columns">
        <fieldset class="map-sources"><legend>{t("Что копировать", "What to back up")}</legend>
          <div class="map-choices">{left}</div>
        </fieldset>
        <div class="map-bridge" aria-hidden="true">
          <svg id="map-lines" focusable="false"></svg>
          <div class="map-hub"><img src="{page.assets}custos.svg" width="30" height="30" alt=""></div>
        </div>
        <fieldset class="map-targets"><legend>{t("Куда сохранять", "Where to save")}</legend>
          <div class="map-choices">{right}</div>
        </fieldset>
      </div>
      <div class="map-bottom">
        <div class="map-sentence" aria-live="polite" aria-atomic="true">
          <span id="map-summary"></span>
          <small>{t("Можно выбрать несколько хранилищ", "You can select multiple destinations")}</small>
        </div>
        <button id="map-open" type="button" class="textlink" aria-controls="map-guide" aria-haspopup="dialog">
          {t("Как настроить","Setup steps")}{icon("chevron-right")}
        </button>
      </div>
      <noscript><a class="textlink" href="{page.link('guides/storage-destinations')}">{t("Выбор хранилища", "Choosing storage")}{icon("chevron-right")}</a></noscript>
    </section>
    <dialog id="map-guide" aria-labelledby="map-title">
      <form method="dialog"><button aria-label="{t('Закрыть','Close')}">{icon('x')}</button></form>
      <h2 id="map-title">{t("Настройка задания","Set up your task")}</h2>
      <p class="map-guide-intro"></p>
      <ol>{"".join(instructions)}
        <li><h3>{t("Расписание и проверка","Schedule and verification")}</h3>
          <p>{t("Выберите время запуска и сохраните задание. Запустите копирование вручную и проверьте результат в журнале. Восстановите несколько файлов в другую папку.",
            "Set a start time and save the task. Run it manually and review the log. Try restoring a few files to a separate folder.")}</p>
          <a href="{page.link('guides/backup-schedule')}">{t("Настроить расписание","Schedule a backup")}{icon('chevron-right')}</a>
        </li>
      </ol>
      <div class="map-links">
        <a id="map-install" class="button" href="{page.link('downloads')}#setup">{t("Подобрать установку","Choose installers")}</a>
        <a id="map-lesson" class="textlink" href="{page.link('try')}?lesson=backup">{icon("book-open")}<span></span></a>
      </div>
    </dialog>'''


def hero(page):
    t, icon = page.t, page.icon
    return f'''<section class="cover">
      <div class="wrap cover-layout">
        <div class="cover-copy">
          <div class="platforms">Windows <b></b> macOS <b></b> Linux</div>
          <h1>{t('Резервные копии', 'Backups')}<br><span>{t('там, где удобно', 'where you want them')}</span></h1>
          <p>{t("CUSTOS сохраняет файлы и базы данных по расписанию. Выберите источник и места для копий — покажем, как настроить задание.",
                "CUSTOS backs up files and databases on a schedule. Choose a source and one or more destinations to see how to set up your task.")}</p>
          <div class="cover-actions">
            {page.button(t("Попробовать в браузере","Try in your browser"),"try","button","circle-play")}
            {page.button(t("Скачать","Download"),"downloads","outline","download")}
          </div>
          <a class="free" href="https://github.com/openpass1/custos">{icon("github")}{t("Бесплатно, с открытым кодом","Free and open source")} <span>·</span> GPLv3</a>
        </div>
        {backup_map(page)}
      </div>
    </section>'''


def showcase(page):
    t, icon = page.t, page.icon
    return f'''<section class="showcase" id="features"><div class="wrap band" id="apps">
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
      <div class="flow" id="demos">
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
        <a class="textlink" href="{page.link('try')}?app=client&amp;pair=1">{t("Открыть стенд", "Open demo")}{icon("chevron-right")}</a>
      </div>
      <a class="training-entry" href="{page.link('try')}?learn=1">
        {icon("book-open")}<div><h3>{t("Интерактивное обучение","Interactive training")}</h3>
        <p>{t("Создайте задание, верните прошлую версию файла или подключите компьютер к Monitor. Мастер покажет каждый шаг в приложении.",
              "Create a task, restore an earlier file or connect a computer to Monitor. A guide walks you through each step in the app.")}</p></div>
        <span class="textlink">{t("Выбрать урок","Choose a lesson")}{icon("chevron-right")}</span>
      </a>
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


def carbonio(page):
    t, icon = page.t, page.icon
    return f'''<section class="wrap upcoming" aria-labelledby="carbonio-title">
      <div>
        <span class="upcoming-status">{t("В разработке","In development")}</span>
        <h2 id="carbonio-title">{t("Резервные копии Carbonio CE","Backups for Carbonio CE")}</h2>
      </div>
      <div>
        <p>{t("Готовим резервное копирование Carbonio CE на одном Linux-сервере. Почтовое хранилище, каталог LDAP и локальную базу PostgreSQL можно будет сохранить из общего снимка без остановки почты.",
             "We’re working on backups for single-server Carbonio CE installations on Linux. A shared snapshot will capture the mail store, LDAP directory and local PostgreSQL data while mail stays online.")}</p>
        <details><summary>{t("Как это устроено","How it works")}{icon("chevron-down")}</summary>
          <p>{t("Перед копированием CUSTOS проверит конфигурацию сервера. Для подготовки архива используется снимок LVM. Такой подход можно будет адаптировать и для других серверных приложений.",
                "Before a backup, CUSTOS will check the server configuration. The archive is prepared from an LVM snapshot. This approach could also be adapted to other server applications.")}</p>
        </details>
      </div>
    </section>'''


def render_home(page):
    t = page.t
    return f'''{hero(page)}{showcase(page)}{carbonio(page)}
    {explore(page)}
    <section class="start-band"><div class="wrap">
      <div><h2>{t("С чего начать", "Getting started")}</h2>
      <p>{t("Отметьте свои системы и хранилища, чтобы подобрать установщики и инструкции.",
            "Select your systems and storage to find the right installers and guides.")}</p></div>
      <div class="start-links"><a class="button" href="{page.link('downloads')}#setup">{t("Подобрать установку", "Plan my installation")}</a>
        {page.button(t("Примеры настройки","Setup examples"), "recipes","textlink","book-open")}</div>
    </div></section>'''
