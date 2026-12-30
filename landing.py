"""CUSTOS home. Keep the stable setup map separate from the features in development."""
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
         t("Укажите подключение к MySQL, MariaDB или PostgreSQL и выберите базы для выгрузки. Проверьте доступ к утилитам экспорта. При каждом запуске CUSTOS подготовит SQL-файлы.",
           "Set up a MySQL, MariaDB or PostgreSQL connection and select the databases. Check access to the export tools. CUSTOS creates SQL files at each run."),
         "recipes/database-dumps"),
        ("linux", "server", t("Сервер Linux","Linux server"),
         t("Сайты и базы по SSH", "Sites and data via SSH"),
         t("Копировать файлы с Linux по SSH", "Back up Linux files over SSH"),
         t("Установите на сервере скрипт только для чтения custos-helper. В отдельном задании укажите подключение по SSH и выберите файлы сайтов или выгрузки баз. На работающем сервере содержимое может измениться по ходу копирования.",
           "Set up the read-only custos-helper script on the server. Create a separate task, configure SSH and select website files or database dumps. Data on a running server can change during the backup."),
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
         t("Добавьте S3 или совместимый сервис, укажите бакет и проверьте доступ. Для защиты от удаления настройте Object Lock в поддерживаемом бакете и используйте отдельные наборы копий.",
           "Add an S3-compatible service, specify a bucket and check access. To protect backups from deletion, configure Object Lock in a supported bucket and use separate backup sets."),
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
          <small id="map-hint">{t("Можно выбрать несколько хранилищ", "You can choose multiple destinations")}</small>
        </div>
        <button id="map-open" type="button" class="textlink" aria-controls="map-guide" aria-haspopup="dialog">
          {t("Как настроить","Setup steps")}{icon("chevron-right")}
        </button>
      </div>
      <noscript><div class="map-fallback">
        {page.button(t("Выбор хранилища", "Choose storage"), "guides/storage-destinations", "textlink", "hard-drive")}
        {page.button(t("Проверка восстановления", "Test a restore"), "guides/restore-files", "textlink", "history")}
      </div></noscript>
    </section>
    <dialog id="map-guide" aria-labelledby="map-title">
      <form method="dialog"><button aria-label="{t('Закрыть','Close')}">{icon('x')}</button></form>
      <h2 id="map-title">{t("Настройка задания в CUSTOS 1.x","Set up a task in CUSTOS 1.x")}</h2>
      <p class="map-guide-intro"></p>
      <p class="map-advice" id="map-format" aria-live="polite"></p>
      <ol>{"".join(instructions)}
        <li><h3>{t("Расписание и первый запуск","Schedule and first run")}</h3>
          <p>{t("Выберите время запуска и сохраните задание. Запустите копирование вручную и проверьте в журнале результат по каждому назначению.",
            "Set a start time and save the task. Run it manually and check the log for the result at each destination.")}</p>
          <a href="{page.link('guides/backup-schedule')}">{t("Настроить расписание","Schedule a backup")}{icon('chevron-right')}</a>
        </li>
        <li><h3>{t("Пробное восстановление","Test a restore")}</h3>
          <p id="map-recovery"></p>
          <a href="{page.link('guides/restore-files')}">{t("Восстановить в другую папку","Restore to another folder")}{icon('chevron-right')}</a>
          <a id="map-database-guide" href="{page.link('guides/database-backups')}">{t("Проверить выгрузку базы","Check a database dump")}{icon('chevron-right')}</a>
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
          <a class="cover-next" href="#next">{t("CUSTOS 2.0 в разработке", "CUSTOS 2.0 in development")}{icon("chevron-down")}</a>
          <h1>{t("Резервные копии", "Back up your files")} <span>{t("на диске и в облаке", "to a drive and the cloud")}</span></h1>
          <p>{t("CUSTOS 1.x сохраняет файлы и базы данных по расписанию сразу в несколько хранилищ. Чтобы вернуть прежнюю версию, выберите дату и восстановите копию в другую папку.",
                "CUSTOS 1.x backs up files and databases to multiple destinations on a schedule. To recover an earlier version, choose a date and restore to a separate folder.")}</p>
          <div class="platforms">Windows <b></b> macOS <b></b> Linux</div>
          <div class="cover-actions">
            {page.button(t("Демо в браузере","Browser demo"),"try","button","circle-play")}
            {page.button(t("Скачать 1.x","Download 1.x"),"downloads","outline","download")}
          </div>
          <small class="cover-note">{t("В демо используются вымышленные данные.", "The demo uses fictional data.")}</small>
          <a class="free" href="https://github.com/openpass1/custos">{icon("github")}{t("Бесплатно, с открытым кодом","Free and open source")} <span>·</span> GPLv3</a>
        </div>
        {backup_map(page)}
      </div>
    </section>'''


def next_version(page):
    t, icon = page.t, page.icon
    routes = [
        ("home", "laptop", t("Для дома", "At home"),
         t("Сохраните документы на двух носителях и верните прежнюю версию файла.",
           "Save documents in two places and recover an earlier version of a file.")),
        ("business", "database", t("Для бизнеса", "For a business"),
         t("Согласуйте паузу в работе приложения и проверьте базу вместе с вложениями.",
           "Plan a pause in writes and check the database together with its attachments.")),
        ("admin", "server", t("Администратору", "For administrators"),
         t("Сохраните квитанцию заранее и сверьте копию на другой машине.",
           "Save the receipt in advance and check the backup on another machine.")),
        ("author", "file-stack", t("Автору шаблона", "For template authors"),
         t("Подпишите правила, передайте отпечаток ключа и подготовьте следующую редакцию.",
           "Sign your rules, share your key fingerprint and prepare the next revision.")),
    ]
    cards = "".join(f'''<li><a href="{page.link('v2/' + route)}">
      <span class="next-icon">{icon(symbol)}</span>
      <div><h3>{name}</h3><p>{description}</p></div>{icon("chevron-right")}
    </a></li>''' for route, symbol, name, description in routes)
    steps = [
        ("database", t("Укажите файл SQLite и папку вложений", "Choose an SQLite file and an attachments folder")),
        ("clock", t("Подтвердите паузу записи на время копирования", "Confirm a pause in writes for the whole backup")),
        ("folder-output", t("Верните данные из двух хранилищ в пустые папки", "Restore from both destinations into empty folders")),
    ]
    demo = "".join(f"<li>{icon(symbol)}<span>{step}</span></li>" for symbol, step in steps)
    return f'''<section class="next-version" id="next" aria-labelledby="next-title">
      <div class="wrap band">
        <div class="next-intro">
          <div class="next-copy">
            <p class="eyebrow">{t("CUSTOS 2.0 · В разработке", "CUSTOS 2.0 · In development")}</p>
            <h2 id="next-title">{t("Шаблоны копирования и восстановление на другом компьютере",
                                   "Backup templates and recovery on another computer")}</h2>
            <p>{t("Для Windows x64 и Linux Desktop готовим обмен подписанными шаблонами. Автор задаёт правила отбора. Получатель сверяет отпечаток ключа по независимому каналу и указывает собственные папки, базы и хранилища.",
                  "We’re developing signed templates for Windows x64 and Linux Desktop. The author defines what to include. The recipient checks the key fingerprint through a separate trusted channel and selects their own folders, databases and storage.")}</p>
            <p>{t("Для восстановления без исходной машины можно будет заранее сохранить квитанцию отдельно от копии. По ней клиент сверит состав набора и проверит содержимое файлов при восстановлении.",
                  "To prepare for losing the original machine, you’ll be able to save a receipt separately from the backup. The client will use it to check the backup set and verify file contents during restore.")}</p>
            <div class="next-links">
              {page.button(t("Обзор 2.0 и платформы", "Explore 2.0 and compare platforms"), "v2", "textlink", "monitor-check")}
              {page.button(t("Каталог шаблонов", "Browse templates"), "templates", "textlink", "folders")}
            </div>
          </div>
          <aside class="next-demo" aria-labelledby="next-demo-title">
            <p class="eyebrow">{t("Учебный пример", "Interactive example")}</p>
            <h3 id="next-demo-title">{t("Заказы и вложения", "Orders and attachments")}</h3>
            <ol>{demo}</ol>
            <p>{t("При работе с настоящими данными остановите запись в обе части вручную до запуска и возобновите её только после завершения копирования.",
                  "With real data, pause writes to both the database and files manually before starting. Resume only after the backup finishes.")}</p>
            {page.button(t("Попробовать на примере", "Try the example"), "v2/tour", "button", "circle-play")}
            <small>{t("Все данные вымышлены. Установка не нужна.", "Uses fictional data. No installation needed.")}</small>
          </aside>
        </div>
        <nav class="next-paths" aria-label="{t("Сценарии CUSTOS 2.0", "CUSTOS 2.0 use cases")}">
          <ul>{cards}</ul>
        </nav>
        <div class="next-foot">
          <a class="textlink" href="{page.link('v2/panel')}">{t("Панель управления 2.0", "Control Panel 2.0")}{icon("chevron-right")}</a>
          <a class="textlink" href="{page.link('v2/migration')}">{t("Как подготовиться к переходу с 1.x", "Prepare to move from 1.x")}{icon("chevron-right")}</a>
          <a class="textlink" href="{page.link('downloads')}#preview">{t("Статус тестовых сборок", "Preview availability")}{icon("chevron-right")}</a>
        </div>
      </div>
    </section>'''


def showcase(page):
    t, icon = page.t, page.icon
    return f'''<section class="showcase" id="features"><div class="wrap band" id="apps">
      <div class="section-top">
        <div><p class="eyebrow">{t("Стабильная версия 1.x", "Stable version 1.x")}</p>
          <h2>{t("Как работает CUSTOS", "How CUSTOS works")}</h2>
        </div>
        <div class="show-switch" role="group" aria-label="{t('Компонент CUSTOS','CUSTOS component')}" hidden>
          <button type="button" data-app-box="client" aria-controls="about-client" aria-pressed="true">{icon('laptop')}{t("Клиент","Client")}</button>
          <button type="button" data-app-box="monitor" aria-controls="about-monitor" aria-pressed="false">{icon('panels-top-left')}Monitor</button>
        </div>
      </div>
      <div class="app-box" id="about-client">
        <div class="app-copy">
          <h3>{t("На вашем компьютере","On your computer")}</h3>
          <p>{t('Клиент сам копирует файлы в выбранные хранилища. На Windows, macOS и Linux Desktop можно начать с одной папки без установки Monitor.',
               'The client sends files straight to your storage. On Windows, macOS and Linux Desktop, start with a single folder without installing Monitor.')}</p>
          <ul>
            <li>{icon('folder-clock')}{t("Копирование по расписанию и по запросу","Scheduled and on-demand backups")}</li>
            <li>{icon('lock-keyhole')}{t("Шифрование ZIP и 7z в клиенте Windows","ZIP and 7z encryption on Windows")}</li>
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
            <li>{icon("calendar-range")}{t("Управление заданиями с разрешения владельца","Task management with the owner’s permission")}</li>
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
        <p>{t("Измените расписание и проследите за запуском в обоих приложениях. Данные на стенде вымышлены.",
              "Change the schedule and follow the same backup in both apps. The demo uses fictional data.")}</p></div>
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
        (t("Как сделать две копии за один запуск?", "How do I make two copies in one run?"),
         t("Добавьте к заданию два назначения, например внешний диск и сетевую папку. После первого запуска проверьте журнал каждого назначения и попробуйте восстановить файл из обеих копий по очереди.",
           "Add two destinations to one task, such as a USB drive and a network share. After the first run, check the log for each destination and restore a file from each copy in turn."), "recipes/usb-nas"),
        (t("Как настроить хранение версий?", "How do I keep older versions?"),
         t("В Windows можно хранить копии по числу, возрасту или схеме «дед, отец, сын» (GFS). Зависимые копии удаляются наборами. Для разных задач подойдут полные, инкрементальные, дифференциальные копии и зеркало.",
           "On Windows, keep backups by count, age or a grandfather-father-son (GFS) policy. Dependent backups are removed as sets. Choose full, incremental or differential backups, or a mirror."), "guides/backup-schedule"),
        (t("Можно ли копировать открытые файлы и базы данных?", "Can I back up open files and databases?"),
         t("В Windows можно читать открытые файлы через VSS. Для MySQL, MariaDB и PostgreSQL настройте выгрузку из СУБД. Если записи в базе ссылаются на файлы, приостановите изменения в обеих частях на всё время копирования. Отдельная выгрузка базы не гарантирует совпадения с файлами на тот же момент.",
           "Use VSS to read open files on Windows. Set up database exports for MySQL, MariaDB or PostgreSQL. If records refer to files, pause writes to both for the whole backup. A database export alone cannot guarantee that files and records reflect the same moment."), "recipes/database-dumps"),
        (t("Можно ли зашифровать копии?", "Can I encrypt my backups?"),
         t("В клиенте Windows можно включить шифрование AES-256 для архивов ZIP и 7z. На облачные диски сохраняйте такие архивы в формате ZIP. Храните пароль отдельно от копий и проверьте его при пробном восстановлении.",
           "The Windows client offers AES-256 encryption for ZIP and 7z archives. Use ZIP for encrypted backups to cloud drives. Keep the password separate from the backups and test it during a restore."), "guides/compression-verification"),
        (t("Как проверить, что файлы можно вернуть?", "How do I check that I can get my files back?"),
         t("Включите проверку архивов. Периодически восстанавливайте копию в отдельную пустую папку и открывайте несколько файлов для сравнения с оригиналами.",
           "Enable archive verification. Periodically restore a backup to a separate empty folder and open a few files to compare them with the originals."), "guides/restore-files"),
        (t("Когда нужен CUSTOS Monitor?", "When do I need CUSTOS Monitor?"),
         t("Панель помогает наблюдать за несколькими машинами, управлять заданиями из браузера и получать уведомления. На сервере Linux без графической оболочки задания настраивают через Monitor. Саму панель можно установить на Linux или Windows.",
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
        <span class="upcoming-status">{t("CUSTOS 2.0 · Экспериментальный профиль","CUSTOS 2.0 · Experimental profile")}</span>
        <h2 id="carbonio-title">{t("Carbonio CE на Linux","Carbonio CE on Linux")}</h2>
      </div>
      <div>
        <p>{t("Для установки на одном сервере разрабатывается профиль на основе снимка LVM. Проверка файлов подтверждает их целостность. Возможность запустить почту после восстановления ещё нужно подтвердить на отдельном стенде.",
             "A profile for single-server installations is in development using LVM snapshots. File checks confirm integrity. Recovery of a working mail service still needs validation in an isolated environment.")}</p>
        <details><summary>{t("Что проверять на стенде","What to test")}{icon("chevron-down")}</summary>
          <p>{t("На изолированной машине сверьте версии компонентов, почтовые ящики, LDAP и PostgreSQL. Проверьте запуск служб и доступ к контрольным сообщениям без соединения с рабочей сетью.",
                "On an isolated machine, check component versions, mailboxes, LDAP and PostgreSQL. Verify that services start and test messages can be opened without connecting to the production network.")}</p>
        </details>
      </div>
    </section>'''


def render_home(page):
    t = page.t
    return f'''{hero(page)}{next_version(page)}{showcase(page)}
    {explore(page)}{carbonio(page)}
    <section class="start-band"><div class="wrap">
      <div><h2>{t("Первая копия в CUSTOS 1.x", "Your first backup with CUSTOS 1.x")}</h2>
      <p>{t("Выберите систему и хранилище. Начните с одной папки и проверьте, что можете вернуть из копии нужный файл.",
            "Choose a system and storage. Start with one folder and make sure you can restore a file you need.")}</p></div>
      <div class="start-links"><a class="button" href="{page.link('downloads')}#setup">{t("Подобрать установку", "Plan my installation")}</a>
        {page.button(t("Примеры настройки","Setup examples"), "recipes","textlink","book-open")}</div>
    </div></section>'''
