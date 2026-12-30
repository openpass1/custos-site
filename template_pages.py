"""Static catalog views. Only the checked document supplies the selection and restore rules."""

from collections import Counter
from html import escape

CONTRIBUTE = "https://github.com/openpass1/custos-site/blob/main/README.md#template-catalog"
EXAMPLES = {"documents", "orders"}
ENGINES = {
    "mysql": "MySQL", "mariadb": "MariaDB", "postgresql": "PostgreSQL", "mssql": "SQL Server",
    "sqlite": "SQLite", "firebird": "Firebird", "oracle": "Oracle", "mongodb": "MongoDB",
}
TYPES = {
    "files": ("Только файлы", "Files only", "folders"),
    "database": ("Только базы данных", "Databases only", "database"),
    "quiesce": ("Файлы и базы данных", "Files and databases", "boxes"),
}


def _item(page, items):
    slug = page.route.removeprefix("templates/")
    return next(item for item in items if item["slug"] == slug)


def template_meta(page, items) -> tuple[str, str]:
    if page.route == "templates":
        return (
            page.t("Шаблоны резервного копирования", "Backup templates"),
            page.t("Сравните правила копирования файлов и баз данных, скачайте подписанный шаблон CUSTOS и узнайте, как проверить издателя и восстановить данные.",
                   "Compare file and database backup rules, download a signed CUSTOS template and learn how to verify the publisher and test a restore."),
        )
    item = _item(page, items)
    return (item["title"][page.lang] + page.t(" · Шаблон копирования", " · Backup template"),
            item["description"][page.lang])


def _status(page, example=False):
    text = page.t("CUSTOS 2.0 · В разработке", "CUSTOS 2.0 · In development")
    if example:
        text += page.t(" · Учебный пример", " · Sample template")
    return f'<p class="eyebrow tp-status">{text}</p>'


def _share(page):
    t = page.t
    return f'''<section class="tp-share">
      <div>
        <h2>{t("Как поделиться своими правилами", "Share your own rules")}</h2>
        <p>{t("В клиенте выберите «Создать шаблон копирования». Начните с нуля или выберите источники из своего задания. Проверьте название, имена входов и маски на личные данные. Подпишите описание своим ключом.",
              "Choose “Create a backup template” in the client. Start from scratch or select sources from your task. Check the title, input names and filters for private information. Sign the description with your own key.")}</p>
        <p>{t("Для личного обмена передайте только файл", "To share privately, send only the")} <code>.custos-template</code>{t(".", " file.")}
          {t("Сообщите отпечаток отдельно. Закрытый ключ и пароль оставьте у себя.",
             "Send the fingerprint through a separate trusted channel. Keep the private key and password to yourself.")}</p>
      </div>
      <div>
        <h3>{t("Публикация в каталоге", "Publish in the catalog")}</h3>
        <p>{t("Предложите шаблон и описание на двух языках через pull request в репозитории сайта.",
              "Propose a template and descriptions in both languages through a pull request in the website repository.")}</p>
        <a class="textlink" href="{CONTRIBUTE}">{page.icon("github")}{t("Правила публикации на GitHub", "Contribution guide on GitHub")}</a>
      </div>
    </section>'''


def _card(page, item):
    t, doc = page.t, item["definition"]
    kind = doc["consistency"]
    ru, en, icon = TYPES[kind]
    details = []
    if doc["sources"]:
        details.append(t("Источники файлов", "File inputs") + " · " + str(len(doc["sources"])))
    details.extend(dict.fromkeys(ENGINES[db["engine"]] for db in doc["databases"]))
    if kind == "quiesce":
        details.append(t("Ручной запуск", "Manual runs"))
    example = t("Учебный пример", "Sample template") if item["slug"] in EXAMPLES else ""
    return f'''<li class="tp-entry tp-{kind}">
      <a class="tp-card" href="{escape(page.link('templates/' + item['slug']))}">
        <div class="tp-kind"><span>{page.icon(icon)}{t(ru, en)}</span><small>{example}</small></div>
        <h2>{escape(item["title"][page.lang])}</h2>
        <p>{escape(item["description"][page.lang])}</p>
        <ul class="tp-tags">{"".join(f"<li>{label}</li>" for label in details)}</ul>
        <span class="tp-action">{t("Правила и скачивание", "Rules and download")}{page.icon("chevron-right")}</span>
      </a>
    </li>'''


def _browser(page, items):
    t = page.t
    if not items:
        return f'<p class="tp-empty">{t("В каталоге пока нет шаблонов. Ниже описано, как предложить свой.", "The catalog is empty. See below to contribute a template.")}</p>'
    counts = Counter(item["definition"]["consistency"] for item in items)
    listing = '<ul class="tp-grid">' + "".join(_card(page, item) for item in items) + "</ul>"
    if len(counts) == 1:
        return listing
    # Sibling selectors work offline and leave every detail page discoverable without a script.
    choices = [("all", t("Все", "All"), len(items))]
    choices.extend((key, t(ru, en), counts[key]) for key, (ru, en, _) in TYPES.items() if counts[key])
    filters = "".join(
        f'<input class="tp-choice" type="radio" name="scope" id="tp-{key}"{" checked" if key == "all" else ""}>'
        f'<label for="tp-{key}">{label} <span>{count}</span></label>'
        for key, label, count in choices
    )
    return f'''<fieldset class="tp-picker">
      <legend>{t("Что нужно сохранить?", "What do you need to back up?")}</legend>
      {filters}{listing}
    </fieldset>'''


def _index(page, items):
    t = page.t
    title, _ = template_meta(page, items)
    return f'''<div class="wrap tp-page">
      <div class="tp-intro">
        <div>{_status(page)}<h1>{title}</h1>
          <p class="tp-lead">{t("Выберите правила отбора. Свои папки, базы данных и место хранения вы укажете в клиенте. Для скачивания регистрация не нужна.",
                                 "Choose what to include. You’ll select your own folders, databases and storage in the client. Download without an account.")}</p>
        </div>
        <aside class="tp-support">
          <h2>{page.icon("monitor")}{t("Совместимость", "Compatibility")}</h2>
          <p>{t("Мастер шаблонов разрабатывается для Windows x64 и Linux Desktop. Минимальная версия клиента и службы по формату — 2.0.0. Проверьте наличие мастера в сборке. В предварительном выпуске от 21 декабря 2026 года его ещё нет.",
                "The template wizard is in development for Windows x64 and Linux Desktop. The format requires client and service version 2.0.0 or later. Check that the build includes the wizard. The 21 December 2026 preview does not have it.")}</p>
        </aside>
      </div>
      {_browser(page, items)}
      <section class="tp-trust">
        <h2>{page.icon("shield-check")}{t("Перед применением", "Before you apply a template")}</h2>
        <ol class="tp-pair">
          <li><h3>{t("Проверьте файл", "Check the file")}</h3>
            <p>{t("Сравните SHA-256 скачанного файла со значением в карточке. Откройте шаблон в клиенте. Он проверит подпись и покажет правила без запуска копирования.",
                  "Compare the downloaded file’s SHA-256 with the value on its page. Open the template in the client to check its signature and review the rules without running a backup.")}</p></li>
          <li><h3>{t("Подтвердите издателя", "Confirm the publisher")}</h3>
            <p>{t("Запросите у издателя полный отпечаток ключа по другому доверенному каналу. Сайт и файл могут быть подменены вместе. Без независимого подтверждения ограничьтесь просмотром.",
                  "Get the publisher’s full key fingerprint through a separate trusted channel. The site and file could be replaced together. Until you have independent confirmation, stop at the review step.")}</p></li>
        </ol>
      </section>
      {_share(page)}
    </div>'''


def _terms(entries):
    return '<dl class="tp-terms">' + "".join(
        f"<div><dt>{label}</dt><dd>{value}</dd></div>" for label, value in entries
    ) + "</dl>"


def _codes(values):
    return " ".join(f'<code dir="ltr">{escape(value)}</code>' for value in values)


def _identity(page, doc):
    t = page.t
    return _terms([
        (t("Название в файле", "Title in the file"), escape(doc["title"])),
        (t("ID шаблона", "Template ID"), _codes([doc["id"]])),
        (t("Редакция", "Revision"), str(doc["revision"])),
        (t("Минимальная версия клиента", "Minimum client version"), escape(doc["minimumClient"])),
        (t("Требования", "Capabilities"), _codes(doc["requires"])),
    ])


def _download(page, item):
    t = page.t
    name = item["slug"] + ".custos-template"
    url = "../" * (page.depth + 1) + "templates/" + name
    title = t("Скачать шаблон", "Download template")
    return f'''<aside class="tp-download" aria-label="{title}">
      <a class="button" download="{escape(name)}" href="{escape(url)}">{page.icon("download")}{title}</a>
      <p class="tp-filename"><bdi>{escape(name)}</bdi> · {len(item["data"])} {t("Б", "B")}</p>
      <p>{t("Нужен стандартный клиент для Windows x64 или Linux Desktop с мастером шаблонов.",
            "Requires the standard Windows x64 or Linux desktop client with the template wizard.")}</p>
      {_identity(page, item["definition"])}
      <nav class="tp-contents" aria-label="{t("В этой карточке", "On this page")}">
        <a class="textlink" href="#verify">{page.icon("shield")}{t("Как проверить файл", "Verify the file")}</a>
        <a class="textlink" href="#setup">{page.icon("list-checks")}{t("Настройка задания", "Task setup")}</a>
        <a class="textlink" href="#restore">{page.icon("history")}{t("Пробное восстановление", "Test a restore")}</a>
      </nav>
    </aside>'''


def _inputs(page, doc):
    t = page.t
    rows = []
    for source in doc["sources"]:
        if source["kind"] == "file":
            role = t("Отдельный локальный файл", "Single local file")
        elif source["recursive"]:
            role = t("Папка с обходом подпапок", "Folder including subfolders")
        else:
            role = t("Папка без подпапок", "Folder without subfolders")
        rows.append((_codes([source["slot"]]), role))
    for database in doc["databases"]:
        engine = ENGINES[database["engine"]]
        hint = t("локальный файл базы", "local database file") if engine == "SQLite" else t("подключение и выбор базы", "connection and database selection")
        rows.append((_codes([database["slot"]]), f"{engine} · {hint}"))
    return f'''<section class="tp-block">
      <h2>{t("Что нужно указать", "Inputs to provide")}</h2>
      <p>{t("Для каждого имени из подписанного шаблона выберите свой источник. Пути, учётные записи и назначения останутся на вашей стороне.",
            "Each name comes from the signed template. Choose your own source for each one. Paths, accounts and destinations stay on your side.")}</p>
      {_terms(rows)}
    </section>'''


def _filters(page, doc):
    if not doc["sources"]:
        return ""
    t, rules = page.t, doc["filters"]
    skip = [label for key, label in (
        ("skipHidden", t("скрытые файлы и папки", "hidden files and folders")),
        ("skipSystem", t("системные файлы и папки", "system files and folders")),
        ("skipTemp", t("временные файлы", "temporary files")),
    ) if rules[key]]
    none = t("Нет", "None")
    rows = [
        (t("Включать файлы", "Include files"), _codes(rules["include"]) or t("Любые имена", "All names")),
        (t("Исключать файлы", "Exclude files"), _codes(rules["exclude"]) or none),
        (t("Пропускать папки", "Skip folders"), _codes(rules["excludeDirs"]) or none),
        (t("Пропускать по атрибуту", "Skip by attribute"), ", ".join(skip) or none),
    ]
    return f'''<section class="tp-block">
      <h2>{t("Какие файлы попадут в копию", "Which files are included")}</h2>
      {_terms(rows)}
      <p>{t("Маски действуют при обходе папок. Регистр букв не важен, исключения имеют приоритет. Отдельно указанный файл копируется независимо от масок.",
            "Patterns apply when scanning folders. Matching is case-insensitive and exclusions take priority. A file selected individually is copied regardless of the patterns.")}</p>
    </section>'''


def _warnings(page, doc):
    t = page.t
    parts = []
    if doc["consistency"] == "quiesce":
        parts.append((t("Приостановите запись в файлы и базы данных", "Pause writes to files and databases"),
                      t("Запускайте задание вручную. До каждого запуска приостановите запись приложения в файлы и базы данных. Возобновите её только после завершения копирования. CUSTOS не останавливает приложение автоматически.",
                        "Run the task manually. Before each backup, pause application writes to both files and databases. Resume writes only when the backup finishes. CUSTOS cannot pause the application for you.")))
    if any(db["engine"] in ("postgresql", "mysql", "mariadb") for db in doc["databases"]):
        parts.append((t("Учётные записи всего сервера", "Server-wide accounts"),
                      t("Для PostgreSQL, MySQL и MariaDB потребуется согласие на выгрузку пользователей и ролей всего сервера. Защитите файл _users.sql с правами и возможными хешами паролей.",
                        "PostgreSQL, MySQL and MariaDB require approval to export server-wide users and roles. Protect _users.sql as it can contain grants and password hashes.")))
    return "".join(f'''<section class="tp-warning">
        <h2>{page.icon("triangle-alert")}{heading}</h2><p>{body}</p>
      </section>''' for heading, body in parts)


def _verification(page, item):
    t = page.t
    example = ""
    if item["slug"] in EXAMPLES:
        example = f'''<p class="tp-example">{t("Этот учебный пример подписан демонстрационным ключом. Его закрытая часть недоступна для выпуска новых редакций. Чтобы изменить правила, создайте отдельный шаблон с новым ID и подпишите своим ключом.",
                                           "This sample uses a demonstration key. Its private key is unavailable for new revisions. To adapt these rules, create a separate template with a new ID and sign it with your own key.")}</p>'''
    filename = escape(item["slug"] + ".custos-template")
    return f'''<section class="tp-block tp-verify" id="verify">
      <h2>{t("Как проверить шаблон", "Verify the template")}</h2>
      <ol class="tp-checks">
        <li><h3>{t("Сверьте SHA-256 скачанного файла", "Check the downloaded file’s SHA-256")}</h3>
          <code class="tp-digest" dir="ltr">{escape(item["sha256"])}</code>
          <details><summary>{t("Как получить контрольную сумму", "How to calculate the checksum")}</summary>
            <p>{t("В папке со скачанным файлом выполните команду для своей системы. При сравнении регистр букв не важен.", "Run the command for your system in the download folder. Uppercase and lowercase letters are equivalent.")}</p>
            <p>Windows PowerShell</p><code dir="ltr">Get-FileHash -Algorithm SHA256 -LiteralPath {filename}</code>
            <p>Linux</p><code dir="ltr">sha256sum -- {filename}</code>
          </details>
          <p>{t("При несовпадении остановитесь. Значение выше относится ко всему файлу. В клиенте поле «Хеш описания» относится только к подписанным правилам.",
                "Stop if the checksums differ. The value above covers the entire file. The client’s “Description hash” covers only the signed rules.")}</p>
        </li>
        <li><h3>{t("Подтвердите отпечаток ключа издателя", "Confirm the publisher key fingerprint")}</h3>
          <p>{t("В клиенте выберите «Открыть шаблон копирования…». Подпись и правила можно проверить без подключения к службе. Копирование при этом не запустится.",
                "Choose “Open a backup template…” in the client. You can check the signature and read the rules offline. Opening the file does not run a backup.")}</p>
          <p class="tp-key-label">{t("Отпечаток ключа издателя (SHA-256)", "Publisher key fingerprint (SHA-256)")}</p>
          <code class="tp-digest" dir="ltr">{escape(item["publisher"])}</code>
          <p><strong>{t("Запросите у издателя все 64 знака по независимому доверенному каналу.",
                         "Obtain all 64 characters from the publisher through an independent trusted channel.")}</strong>
             {t("Введите в мастере значение из этого канала. Страница и файл могут быть подменены одновременно. Если издатель неизвестен или отпечатки различаются, ограничьтесь просмотром.",
                "Enter the value from that channel in the wizard. The page and the file could be replaced together. If the publisher is unknown or the fingerprints differ, stop at the review step.")}</p>
        </li>
      </ol>
      {example}
    </section>'''


def _setup(page, doc):
    t = page.t
    schedule = (t("Для совместного копирования оставьте ручной запуск.", "Keep manual runs for combined backups.")
                if doc["consistency"] == "quiesce" else t("Задайте расписание или оставьте ручной запуск.", "Set a schedule or keep manual runs."))
    return f'''<section class="tp-block" id="setup">
      <h2>{t("Как создать задание", "Create a task")}</h2>
      <ol class="tp-steps">
        <li>{t("Если вы смотрели файл без службы, подключитесь к ней как локальный администратор и откройте шаблон заново. Подтвердите издателя и выберите источники, учётные записи и отдельное хранилище для копий.",
                "If you reviewed the file offline, connect to the service as a local administrator and reopen the template. Confirm the publisher, then choose sources, accounts and separate backup storage.")} {schedule}</li>
        <li>{t("Разрешите проверку, если в хранилище можно создавать папки, записывать и удалять пробные файлы. Сверьте план службы с ожидаемым составом копии.",
                "Allow the service check only where it may create folders, write test files and delete them. Compare the plan with the files and databases you expect to back up.")}</li>
        <li>{t("Подтвердите сохранение выключенного задания. По умолчанию оно создаёт полную копию без шифрования и автоудаления. Проверьте права на хранилище и свободное место перед первым запуском.",
                "Confirm to save a disabled task. It defaults to full backups without encryption or automatic deletion. Review storage permissions and free space before the first run.")}</li>
      </ol>
    </section>'''


def _restore(page, doc):
    t = page.t
    has_files, has_db = bool(doc["sources"]), bool(doc["databases"])
    sqlite = has_db and all(db["engine"] == "sqlite" for db in doc["databases"])
    steps = {
        "files": t("Восстановите файлы в отдельную пустую папку. Сохраните исходную структуру каталогов.",
                   "Restore the files to a separate empty folder. Keep the original folder structure."),
        "database": (t("Откройте восстановленную копию SQLite из подпапки db в изолированной тестовой среде. Не заменяйте рабочую базу.",
                       "Open the restored SQLite copy from the db subfolder in an isolated test environment. Keep the live database intact.")
                     if sqlite else
                     t("Проверьте выгрузки в подпапке db. Загрузите их в отдельную тестовую среду средствами соответствующей СУБД. Сначала изучите скрипты, владельцев и права.",
                       "Inspect the database exports in the db subfolder. Review scripts, owners and grants before loading data into an isolated test system with the matching database tools.")),
    }
    if has_files and has_db:
        steps["verify"] = t("Сверьте записи базы со связанными файлами. Выберите несколько записей за разные даты и откройте вложения в тестовой среде.",
                            "Compare database records with their files. Pick records from several dates and open their attachments in the test environment.")
    elif has_db:
        steps["verify"] = t("Проверьте целостность базы, таблицы и количество записей. Сверьте недавние изменения с исходными данными.",
                            "Check database integrity, tables and row counts. Compare recent changes with the source data.")
    else:
        steps["verify"] = t("Сравните список файлов с исходной папкой и правилами отбора. Проверьте контрольные суммы и откройте несколько документов только для чтения.",
                            "Compare the restored files with the sources and selection rules. Check known checksums and open sample documents read-only.")
    links = [page.button(t("Восстановление файлов", "Restoring files"), "guides/restore-files", "textlink", "book-open")]
    if has_db:
        links.append(page.button(t("Резервные копии баз данных", "Database backups"), "guides/database-backups", "textlink", "database"))
    instructions = "".join(f"<li>{steps[key]}</li>" for key in doc["restore"])
    return f'''<section class="tp-block" id="restore">
      <h2>{t("Пробное восстановление", "Test a restore")}</h2>
      <p>{t("После первой копии сохраните квитанцию выбранной точки отдельно от носителя с данными. При восстановлении откройте её и проверьте инструкцию до записи файлов. Используйте пустую локальную папку.",
            "After the first backup, save the recovery receipt for that restore point separately from the backup media. Open the receipt and review the instructions before writing files. Use an empty local folder.")}</p>
      <ol class="tp-steps">{instructions}</ol>
      <p>{t("Сверьте журнал и пропуски. При ошибках разберитесь в причине и повторите проверку в новой папке.",
            "Review the log and skipped items. Resolve errors and repeat the test in a new folder.")}</p>
      <div class="tp-links">{"".join(links)}</div>
    </section>'''


def _detail(page, item):
    t, doc = page.t, item["definition"]
    return f'''<article class="wrap tp-page tp-detail">
      <a class="textlink tp-back" href="{escape(page.link('templates'))}">{page.icon("arrow-left")}{t("Все шаблоны", "All templates")}</a>
      <div class="tp-layout">
        <div class="tp-head">
          {_status(page, item["slug"] in EXAMPLES)}
          <h1>{escape(item["title"][page.lang])}</h1>
          <p class="tp-lead">{escape(item["description"][page.lang])}</p>
          {_warnings(page, doc)}
        </div>
        {_download(page, item)}
        <div class="tp-rules">
          {_inputs(page, doc)}
          {_filters(page, doc)}
          {_verification(page, item)}
          {_setup(page, doc)}
          {_restore(page, doc)}
        </div>
      </div>
      {_share(page)}
    </article>'''


def render_templates(page, items) -> str:
    if page.route == "templates":
        return _index(page, items)
    return _detail(page, _item(page, items))
