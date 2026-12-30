"""Public CUSTOS 2.0 guides. They describe the development branch, independently of release availability."""

from html import escape
from template_tour import tour_examples

VERSION_ROUTES = ("v2", "v2/home", "v2/business", "v2/panel", "v2/admin", "v2/author", "v2/migration")

# Pin the documentation to the same revision as the platform comparison.
SOURCE = "https://github.com/openpass1/custos/blob/309319797fd8d6b4817ee7462c68b16847a51374/"

META = {
    "v2": (
        ("Что нового в CUSTOS 2.0", "What’s new in CUSTOS 2.0"),
        ("Подписанные шаблоны, проверка состава и восстановление по квитанции. Сравните функции клиентов и разберите вымышленные примеры.",
         "Explore signed templates, backup selection and recovery with a receipt. Compare platforms and see the steps with fictional data."),
    ),
    "v2/home": (
        ("Резервная копия домашних документов", "Back up your personal documents"),
        ("Как выбрать документы по типу файла, заметить пропущенные фотографии и открыть копию с другого диска. Пример для Windows x64 и Linux Desktop в CUSTOS 2.0.",
         "Find out which documents a filter includes, spot missing photos and open a restored file from another drive in CUSTOS 2.0 for Windows x64 and Linux Desktop."),
    ),
    "v2/business": (
        ("Резервная копия заказов и вложений", "Back up orders and attachments"),
        ("Как сохранить SQLite вместе с файлами заказов в CUSTOS 2.0, согласовать паузу в работе и проверить восстановленную базу на отдельной машине.",
         "Use CUSTOS 2.0 to back up an SQLite database and its order files. Plan a pause in writes and verify the restored data on a separate machine."),
    ),
    "v2/panel": (
        ("Панель управления CUSTOS 2.0", "CUSTOS 2.0 Control Panel"),
        ("Как заметить пропущенный запуск, проверить результат записи на каждый диск и разобраться в предупреждениях о неполной копии. Пример из Панели CUSTOS 2.0.2.",
         "Spot a missed backup, check the last write to each destination and understand incomplete backup warnings. See the CUSTOS 2.0.2 Control Panel in use."),
    ),
    "v2/admin": (
        ("Восстановление по квитанции на новом компьютере", "Restore with a receipt on a new computer"),
        ("Что сохранить до потери машины и как проверить цепочку копий, файлы и дампы на чистом компьютере. Возможности и ограничения квитанций CUSTOS 2.0.",
         "Learn what to keep before losing a machine and how to check backup chains, files and database exports on a clean computer with CUSTOS 2.0 recovery receipts."),
    ),
    "v2/author": (
        ("Как создать подписанный шаблон копирования", "Create a signed backup template"),
        ("Как собрать правила копирования в CUSTOS 2.0, передать их без своих путей и паролей, проверить издателя и обновить правила с учётом местных изменений.",
         "Create CUSTOS 2.0 backup rules without sharing your paths or passwords. Verify a publisher, compare local edits and issue a new revision."),
    ),
    "v2/migration": (
        ("Как подготовиться к переходу с CUSTOS 1.x на 2.0", "Prepare to move from CUSTOS 1.x to 2.0"),
        ("Проверьте старые копии, сохраните доступ к архивам и подготовьте возврат к прежней установке. Чем отличаются экспорт заданий, шаблон и квитанция.",
         "Test older backups, keep archive access and plan how to return to your previous installation. Compare task exports, portable templates and recovery receipts."),
    ),
}


def version_meta(page) -> tuple[str, str]:
    title, summary = META[page.route]
    return page.t(*title), page.t(*summary)


def _link(page, route, label, icon, style="textlink"):
    path, _, fragment = route.partition("#")
    path, _, query = path.partition("?")
    url = (page.link(path) if path else "") + ("?" + query if query else "") + ("#" + fragment if fragment else "")
    return f'<a class="{style}" href="{escape(url)}">{page.icon(icon)}<span>{escape(label)}</span></a>'


def _hero(page, lead, primary, secondary, example, rows):
    t = page.t
    status = t("CUSTOS 2.0 · В разработке", "CUSTOS 2.0 · In development")
    date = t("29 декабря 2026 г.", "29 December 2026")
    entries = "".join(
        f'<li><span>{page.icon(icon)}</span><div><strong>{escape(title)}</strong>'
        f'<p>{escape(value)}</p></div></li>' for icon, title, value in rows
    )
    return f'''<header class="v2-top">
        <div class="v2-intro">
          <div class="v2-status"><span class="eyebrow">{status}</span><time datetime="2026-12-29">{date}</time></div>
          <h1>{escape(version_meta(page)[0])}</h1>
          <p>{escape(lead)}</p>
          <div class="v2-actions">{_link(page, *primary, "button")}{_link(page, *secondary, "outline")}</div>
          <p class="v2-release">
            <span>{t("В Preview 2.0.0 от 21 декабря 2026 г. ещё нет мастеров переносимых шаблонов и восстановления по квитанции.",
                     "The 2.0.0 Preview released on 21 December 2026 predates the portable template and receipt recovery wizards.")}</span>
            <a href="{page.link("downloads")}#setup">{t("Стабильная версия 1.x", "Stable 1.x downloads")}</a>
            <a href="{page.link("downloads")}#preview">{t("Доступность Preview", "Preview availability")}</a></p>
        </div>
        <figure class="v2-example">
          <figcaption>{escape(example)}</figcaption>
          <ul>{entries}</ul>
        </figure>
      </header>'''


def _answers(page, pairs):
    rows = "".join(f'<div><dt>{escape(q)}</dt><dd>{escape(a)}</dd></div>' for q, a in pairs)
    return f'''<section id="questions" class="v2-answers">
      <h2>{page.t("Частые вопросы", "Common questions")}</h2><dl>{rows}</dl>
    </section>'''


def _walkthrough(page, anchor, title, steps, note_title, note, links):
    entries = "".join(f'<li><h3>{escape(label)}</h3><p>{escape(body)}</p></li>' for label, body in steps)
    actions = "".join(_link(page, *link) for link in links)
    return f'''<section class="v2-walk" id="{anchor}">
      <div><h2>{escape(title)}</h2><ol>{entries}</ol></div>
      <aside><h3>{page.icon("shield-check")}{escape(note_title)}</h3>
        <p>{escape(note)}</p><div class="v2-related">{actions}</div>
      </aside>
    </section>'''


def _sources(page):
    t = page.t
    client = t("client/README.ru.md", "client/README.md")
    docs = {
        "panel": ("server/CHANGELOG.md", t("Изменения Панели (англ.)", "Panel release notes")),
        "install": (t("server/INSTALL.md", "server/INSTALL.en.md"), t("Установка Панели", "Panel installation")),
        "recover_panel": (t("server/RECOVERY.md", "server/RECOVERY.en.md"), t("Восстановление Панели", "Panel recovery")),
        "client": (client, t("Руководство клиента", "Client manual")),
        "templates": ("docs/portable-templates.ru.md", t("Шаблоны и восстановление", "Templates and recovery (Russian)")),
        "support": ("docs/parity.ru.md", t("Сравнение платформ", "Platform comparison (Russian)")),
        "database": ("client/database-providers.ru.md", t("Выгрузка баз данных", "Database exports (Russian)")),
        "exchange": ("client/tests/Custos.Linux.Tests/TemplateExchangeTests.cs", t("Тест обмена на Linux", "Linux exchange test")),
        "recovery": ("client/tests/Custos.Linux.Tests/RecoveryReceiptTests.cs", t("Тест восстановления на Linux", "Linux receipt test")),
    }
    by_route = {
        "v2": ("client", "support", "templates"),
        "v2/home": ("client", "templates"),
        "v2/business": ("database", "templates"),
        "v2/panel": ("panel", "install", "recover_panel"),
        "v2/admin": ("templates", "recovery"),
        "v2/author": ("templates", "exchange"),
        "v2/migration": ("client", "support", "templates"),
    }
    links = []
    # Pin the walkthrough to the revision that includes distribution review and the updated guides.
    source = ("https://github.com/openpass1/custos/blob/50f02e1d80115230d00bec2857ecd1ae32e10368/"
              if page.route == "v2/panel" else SOURCE)
    for key in by_route[page.route]:
        path, label = docs[key]
        lang = "ru" if path.endswith((".ru.md", "/INSTALL.md", "/RECOVERY.md")) else "en"
        links.append(f'<a href="{source}{path}" hreflang="{lang}">{escape(label)}{page.icon("arrow-up-right")}</a>')
    if page.route in ("v2", "v2/migration"):
        for tag in ("client-v2.0.0", "server-v2.0.0"):
            links.append(f'<a href="https://github.com/openpass1/custos/releases/tag/{tag}">{tag} Preview{page.icon("arrow-up-right")}</a>')
    return f'''<div class="v2-sources">
      <strong>{t("Источники на GitHub", "Sources on GitHub")}</strong>{"".join(links)}
    </div>'''


def _platforms(page):
    t = page.t
    rows = (
        ("Windows x64", t("Обычные задания, восемь СУБД, поиск копий в папке и возврат на новую машину.",
                          "Standard tasks, eight database engines, folder search and recovery on a new machine."), True),
        ("Linux Desktop", t("Те же операции с файлами и БД. Дополнительно можно настроить профили приложений Linux.",
                            "The same file and database operations, plus Linux application profiles."), True),
        ("macOS", t("Файлы, восемь СУБД и обычное восстановление. Поддерживаются Intel и Apple silicon.",
                    "Files, eight database engines and ordinary restore on Intel and Apple silicon."), False),
        ("Windows Legacy", t("Файлы, MySQL, MariaDB и PostgreSQL. Облачные диски отключены.",
                             "Files, MySQL, MariaDB and PostgreSQL. Cloud drives are disabled."), False),
        ("Linux CLI", t("Проверка и запуск готовых заданий. Возврат обычной копии по папке без исходного задания.",
                        "Check and run existing tasks. Locate a backup by folder and restore it without the original task."), False),
        (t("Панель с агентом Linux", "Control Panel with a Linux agent"),
         t("С местным разрешением можно создать файловое задание, запустить его и вернуть данные в отдельную папку.",
           "With local permission, create a file backup task, run it and restore its data to a separate folder."), False),
    )
    label = t("Шаблоны и квитанции", "Templates and receipts")
    lines = []
    for name, description, supported in rows:
        result = t("Да", "Yes") if supported else t("Нет", "No")
        marker = page.icon("check") if supported else ""
        lines.append(f'''<tr role="row"><th scope="row" role="rowheader">{escape(name)}</th>
          <td role="cell">{escape(description)}</td><td role="cell" class="v2-support">
            <span aria-hidden="true">{label} · </span>{marker}{result}</td></tr>''')
    return f'''<section id="platforms" class="v2-platforms">
      <h2>{t("Что работает на моей платформе?", "What works on my platform?")}</h2>
      <p>{t("Таблица описывает разработки после Preview 2.0.0. В последнем столбце указаны местные мастера подписанных шаблонов и возврата по квитанции. Для применения правил и восстановления нужны права администратора.",
            "This comparison covers features in development after the 2.0.0 Preview. The last column refers to local wizards for signed templates and recovery with a receipt. Applying rules and restoring data require administrator access.")}</p>
      <table role="table" aria-label="{t("Возможности CUSTOS 2.0", "CUSTOS 2.0 capabilities")}">
        <thead role="rowgroup"><tr role="row">
          <th role="columnheader" scope="col">{t("Интерфейс", "Interface")}</th>
          <th role="columnheader" scope="col">{t("Работа с копиями", "Backup and restore")}</th>
          <th role="columnheader" scope="col">{label}</th>
        </tr></thead>
        <tbody role="rowgroup">{"".join(lines)}</tbody>
      </table>
      <p>{t("Восемь СУБД — SQLite, PostgreSQL, MariaDB, MySQL, Microsoft SQL Server, Firebird, Oracle и MongoDB. Заранее проверьте наличие совместимых утилит и права службы. Для серверных БД выполните пробную выгрузку.",
            "The eight engines are SQLite, PostgreSQL, MariaDB, MySQL, Microsoft SQL Server, Firebird, Oracle and MongoDB. Check that compatible tools are installed and the service has access. Test a real export for server databases.")}</p>
    </section>'''


def _tour_link(page, samples, preferred=None):
    if preferred in samples or (preferred is None and samples):
        route = "v2/tour" + (f"?example={preferred}" if preferred else "")
        return route, page.t("Пройти пример", "Try the example"), "circle-play"
    if preferred:
        return "v2/tour?example=" + preferred, page.t("Порядок действий", "Walkthrough"), "book-open"
    # The tour keeps the written instructions even when all packages have been withdrawn.
    return "v2/tour", page.t("Порядок действий", "Walkthrough"), "book-open"


def _overview(page, samples):
    t = page.t
    hero = _hero(
        page,
        t("Передайте правила копирования в подписанном шаблоне. Получатель выберет свои папки и сможет проверить восстановление по отдельной квитанции. Все данные в примере вымышлены.",
          "Share backup rules in a signed template. The recipient chooses their folders and can verify a restore with a separate receipt. The example uses fictional data."),
        _tour_link(page, samples),
        ("#platforms", t("Сравнить платформы", "Compare platforms"), "monitor"),
        t("Пример · Счета за декабрь", "Example · December invoices"),
        [
            ("file-text", t("Правило автора", "Author’s rule"), t("Сохранять PDF из папки и подпапок", "Include PDFs in a folder and its subfolders")),
            ("folders", t("Выбор получателя", "Recipient’s choice"), t("Папка «Счета» → USB-диск и сервер SFTP", "Invoices folder → USB drive and SFTP server")),
            ("shield-check", t("Проверка возврата", "Recovery check"), t("Открыть один и тот же счёт с обеих копий", "Open the same invoice from each backup")),
        ],
    )
    choices = (
        ("v2/home", "laptop", t("Домашний компьютер", "Home computer"),
         t("Сверьте список документов и найдите файлы, которые пропускают фильтры.",
           "Check the document list and spot files your filters leave out.")),
        ("v2/business", "database", t("Малый бизнес", "Small business"),
         t("Верните заказы с вложениями и сверьте сумму в базе с суммой в PDF.",
           "Restore orders and attachments. Match the database total to the invoice PDF.")),
        ("v2/admin", "server", t("Администратор", "Administrator"),
         t("Подготовьте запасной компьютер и проверьте цепочку копий по квитанции.",
           "Set up a spare machine and verify a backup chain against a receipt.")),
        ("v2/author", "file-stack", t("Автор шаблона", "Template author"),
         t("Подпишите правила, передайте файл и выпустите следующую редакцию.",
           "Sign your rules, share the file and publish a new revision.")),
    )
    paths = "".join(
        f'<a href="{page.link(route)}">{page.icon(icon)}<div><h3>{escape(title)}</h3><p>{escape(about)}</p></div>'
        f'{page.icon("chevron-right")}</a>' for route, icon, title, about in choices
    )
    start = f'''<section class="v2-paths">
      <h2>{t("Что вы хотите проверить?", "What would you like to test?")}</h2>
      <div>{paths}</div>
      <nav class="v2-actions">
        {_link(page, "v2/panel", t("Посмотреть Панель управления 2.0", "Explore the 2.0 Control Panel"), "panels-top-left")}
        {_link(page, "v2/migration", t("Подготовить переход с 1.x", "Plan a move from 1.x"), "history")}
      </nav>
    </section>'''
    faqs = _answers(page, [
        (t("Что попадёт в резервную копию?", "What goes into the backup?"),
         t("Проверка показывает количество и объём выбранных файлов, примеры и причины исключений. Сверьте важные имена и каждое назначение. Успешная проверка доступа ещё не гарантирует, что хватит места или завершится выгрузка базы.",
           "The preview lists file counts, sizes, examples and reasons for exclusions. Check important names and each destination. A successful access check cannot guarantee enough space or a complete database export.")),
        (t("Как защитить данные паролем?", "How do I protect my data with a password?"),
         t("Включите шифрование ZIP или 7z в задании. Такие архивы используют AES-256. Сохраните пароль отдельно. Подпись шаблона позволяет проверить правила, но их текст виден каждому получателю.",
           "Turn on encryption for ZIP or 7z in the task. Encrypted archives use AES-256. Keep the password separately. A template signature lets you verify the rules. Anyone with the file can read them.")),
        (t("Нужна ли Панель управления?", "Do I need CUSTOS Control Panel?"),
         t("Настольные клиенты работают со своей службой. Для обмена шаблонами достаточно файла и независимой проверки отпечатка издателя. Для возврата потребуются сами копии и доступ к хранилищу.",
           "Desktop clients use their local service. You can share templates as files and verify the publisher’s fingerprint separately. To restore data, you need the actual backups and access to their storage.")),
    ])
    return hero + start + _platforms(page) + faqs


def _home(page, samples):
    t = page.t
    hero = _hero(
        page,
        t("В папке с договорами лежат таблицы и фотографии чеков. Как убедиться, что сохраняется и то и другое? Разберите пример для Windows x64 и Linux Desktop.",
          "You keep spreadsheets and photos of receipts alongside your contracts. How can you check that both are safe? Follow this example for Windows x64 and Linux Desktop."),
        ("templates/documents", t("Посмотреть правила", "View the rules"), "file-text") if "documents" in samples
        else ("#documents", t("Настроить вручную", "Set up manually"), "list-checks"),
        _tour_link(page, samples, "documents"),
        t("Пример отбора · Рабочие документы", "Sample selection · Work documents"),
        [
            ("check", t("Договор.pdf", "Contract.pdf"), t("Подходит под маску *.pdf", "Matches the *.pdf filter")),
            ("x", t("Чек.jpg", "Receipt.jpg"), t("Фотографий в списке форматов нет", "Photos are missing from the list of formats")),
            ("x", "cache/draft.pdf", t("Исключена вся папка cache", "The entire cache folder is excluded")),
        ],
    )
    steps = _walkthrough(page, "documents", t("От выбора папки до первой проверки", "From picking a folder to testing a restore"), [
        (t("Сравните правила со своими файлами", "Compare the rules with your files"),
         t("Допустим, вы отобрали PDF, DOCX, XLSX, ODT, ODS и TXT. Посмотрите на расширения важных файлов, включая те, что лежат в подпапках. Для фотографий добавьте нужные маски в собственное задание.",
           "Suppose you selected PDF, DOCX, XLSX, ODT, ODS and TXT. Check the extensions of important files, including those in subfolders. Add filters for the photo formats you use to your own task.")),
        (t("Подготовьте два места хранения", "Choose two destinations"),
         t("Например, выберите внешний диск и сетевую папку на отдельном устройстве. Проверьте доступ службы к обоим местам. Изучите исключения и сохраните задание выключенным.",
           "Try an external drive and a shared folder on a separate device. Check that the service can reach both. Review the exclusions and save the task disabled.")),
        (t("Сделайте пробную копию", "Make a test backup"),
         t("Настройте шифрование и срок хранения. Запустите копирование вручную и сверьте результат для каждого места. Убедитесь, что в копии есть и договор, и снимок чека.",
           "Set encryption and retention. Run the task manually and check the result for each destination. Look for both the contract and the photo of the receipt.")),
        (t("Откройте возвращённые документы", "Open the restored documents"),
         t("Восстановите одну дату с каждого носителя в свою пустую папку вне источника. Откройте PDF и фото, сравните их с оригиналами. После успешной проверки включите расписание.",
           "Restore the same date from each device to a separate empty folder outside the source. Open the PDF and the photo, compare them with the originals and then enable the schedule.")),
    ], t("Как проверить автора", "Verify the author"),
        t("В этом примере данные вымышлены. Прежде чем применить чужой шаблон, узнайте полный отпечаток ключа у автора независимо. Если сверить его нельзя, ограничьтесь просмотром и создайте правила вручную.",
          "This example uses fictional data. Before applying someone else’s template, confirm the full key fingerprint with its author independently. If you cannot, inspect the rules and recreate them manually."), [
            ("guides/restore-files", t("Возврат файлов в 1.x", "Restore files in 1.x"), "folder-output"),
            ("v2/admin", t("Проверка по квитанции", "Recovery with a receipt"), "shield-check"),
        ])
    return hero + steps + _answers(page, [
        (t("Файл исключён маской, но всё равно копируется. Почему?", "Why did an excluded file still get copied?"),
         t("Маски действуют при обходе папок. Если файл добавлен отдельным источником, он копируется независимо от масок. Удалите отдельную строку источника и повторите проверку состава.",
           "Filters apply when scanning folders. A file added as an individual source is copied regardless of the filters. Remove the individual source entry and preview the selection again.")),
    ])


def _business(page, samples):
    t = page.t
    hero = _hero(
        page,
        t("У заказа в SQLite есть счёт в PDF. Если счёт заменили во время копирования, после возврата суммы могут разойтись. В примере для Windows x64 и Linux Desktop проверяем обе части вместе.",
          "An order in SQLite has a PDF invoice. If someone replaces it during backup, the totals may disagree after recovery. This Windows x64 and Linux Desktop example checks both parts together."),
        _tour_link(page, samples, "orders"),
        ("templates/orders", t("Состав шаблона", "Template contents"), "boxes") if "orders" in samples
        else ("#orders", t("Настроить вручную", "Set up manually"), "list-checks"),
        t("Вымышленный заказ № 42", "Fictional order #42"),
        [
            ("database", t("Запись в базе", "Database row"), t("Заказ № 42 на сумму 8 400 ₽", "Order #42 for $84.00")),
            ("file-text", t("Вложение", "Attachment"), "invoice-42.pdf"),
            ("check", t("После возврата", "After recovery"), t("В открытом из заказа PDF те же 8 400 ₽", "The PDF opened from the order also shows $84.00")),
        ],
    )
    steps = _walkthrough(page, "orders", t("Как сохранить заказ целиком", "Keep each order and its files together"), [
        (t("Разделите источники", "Keep the sources separate"),
         t("Добавьте файл SQLite как источник базы данных, а папку с вложениями как отдельный источник файлов. Файл базы держите за пределами каталога. Иначе в выборку могут попасть его рабочие копии и журналы.",
           "Add the SQLite file as a database source and the attachments folder as a separate file source. Keep the database outside that folder so the live database and its journal files cannot enter the file selection.")),
        (t("Определите, кто приостанавливает запись", "Decide who will pause writes"),
         t("Учитывайте сайт, фоновые службы и обмен данными. До ручного запуска остановите запись в обе части и дождитесь завершения текущих операций. Сохраняйте паузу до конца копирования и назначьте того, кто возобновит работу даже при ошибке.",
           "Include the website, background services and imports. Before starting manually, pause writes to both parts and let running operations finish. Keep writes paused until the backup ends. Assign someone to resume them even on failure.")),
        (t("Верните данные на отдельный стенд", "Restore in isolation"),
         t("Для каждого хранилища выберите ту же дату и новую пустую папку. Откройте восстановленную SQLite без старых файлов WAL и SHM, выполните PRAGMA integrity_check. Используйте только полные выгрузки.",
           "For each destination, choose the same date and a fresh empty folder. Open the recovered SQLite database without old WAL or SHM files and run PRAGMA integrity_check. Use complete exports only.")),
        (t("Откройте счёт из заказа", "Open the invoice from the order"),
         t("Подключите тестовую копию приложения к восстановленным данным. Сверьте номер, сумму и содержимое PDF. Повторите проверку для предыдущей даты. При расхождении сохраните исходные копии и выясните причину.",
           "Connect a test instance of the application to the recovered data. Check the order number, amount and PDF contents. Repeat for an earlier date. If anything differs, preserve the backups and investigate.")),
    ], t("Если запись нельзя остановить", "If writes cannot pause"),
        t("Смешанный шаблон запускают вручную. Он не останавливает приложение. Для непрерывной записи понадобится проверенный механизм согласованного снимка конкретного приложения. Совпадение контрольных сумм файлов не гарантирует, что они относятся к одной операции.",
          "A mixed template requires a manual run. It cannot stop the application. Continuous writes need a tested, application-specific way to capture consistent data. Matching file checksums cannot establish that the files belong to the same transaction."), [
            ("v2#platforms", t("Поддерживаемые СУБД", "Supported engines"), "database"),
            ("v2/admin", t("Проверить две даты", "Test two dates"), "history"),
        ])
    return hero + steps + _answers(page, [
        (t("Можно ли восстановить сервер баз данных автоматически?", "Will CUSTOS restore my database server automatically?"),
         t("CUSTOS возвращает файлы выгрузок. Для серверных СУБД импортируйте их вручную совместимыми утилитами на отдельном стенде. Сверьте владельцев, права, число строк и последние операции перед запуском приложения.",
           "CUSTOS restores export files. For server databases, import them manually with compatible tools on an isolated test system. Check owners, permissions, row counts and recent transactions before starting the application.")),
    ])


def _panel(page, _samples):
    t = page.t
    overview = page.shot("panel-2-overview", t(
        "Сводка Панели управления CUSTOS 2.0.2 на учебных данных",
        "CUSTOS Control Panel 2.0.2 dashboard with sample data"))
    targets = page.shot("panel-2-targets", t(
        "Результаты резервного копирования по назначениям в Панели 2.0.2",
        "Backup results by destination in Control Panel 2.0.2"))
    hero = f'''<header class="v2-top v2-panel">
      <div class="v2-intro">
        <div class="v2-status">
          <span class="eyebrow">{t("Панель 2.0.2 · В разработке", "Panel 2.0.2 · In development")}</span>
          <time datetime="2026-12-30">{t("30 декабря 2026 г.", "30 December 2026")}</time>
        </div>
        <h1>{escape(version_meta(page)[0])}</h1>
        <p>{t("Утром вы открываете сводку. Какие машины пропустили запуск? Где копия записалась только на один диск? Из сводки перейдите к машине и проверьте каждое назначение.",
              "Which machines missed a backup overnight? Which jobs wrote to only one disk? Start on the dashboard, then open a machine and check each destination.")}</p>
        <div class="v2-actions">
          {_link(page, "#destinations", t("Разобрать пример", "See an example"), "hard-drive", "button")}
          {_link(page, "v2/migration", t("Переход с 1.x", "Moving from 1.x"), "history")}
        </div>
        <p class="v2-release">{t("Панель 2.0.2 пока не выпущена. Снимки сделаны в тестовой сборке на вымышленных данных.",
                                 "Panel 2.0.2 has not been released. These screenshots show a test build with fictional data.")}
          <a href="{page.link("downloads")}#monitor">{t("Стабильная версия Панели", "Stable Panel downloads")}</a>
        </p>
      </div>
      <figure>{overview}<figcaption>{t("Все шесть машин на связи. Из 11 заданий девять в норме, одно выполняется, одно завершилось с ошибкой.",
                                      "All six machines are online. Of the 11 tasks, nine are healthy, one is running and one has failed.")}</figcaption></figure>
    </header>'''
    example = f'''<section id="destinations" class="v2-panel v2-panel-example">
      <div>
        <h2>{t("На диске копия есть. А в сетевой папке?", "The local disk has a copy. What about the network folder?")}</h2>
        <p>{t("Откройте «Файловый сервер» и найдите «Документы» в разделе «Копии по назначениям». 30 декабря в 01:05 задание записало копию на локальный диск. Запись в сетевую папку сорвалась второй раз подряд.",
              "Open File server and find Documents under Backups by destination. On 30 December at 01:05 the task wrote a local copy. The write to the network folder failed for the second day in a row.")}</p>
        <p>{t("Зелёная отметка в строке сетевой папки относится к копии от 28 декабря. Агент проверил её в 01:07 того же дня. Восстановите доступ к папке, повторите задание и сверьте дату последней записи на обоих носителях.",
              "The green check for the network folder applies to the 28 December copy. The agent verified it at 01:07 that day. After restoring access to the folder, rerun the task and check the last write date for both destinations.")}</p>
      </div>
      <figure>{targets}<figcaption>{t("Для сравнения, «Проекты» 30 декабря записались на оба носителя.",
                                    "The Projects task wrote to both destinations on 30 December.")}</figcaption></figure>
    </section>'''
    checks = _walkthrough(page, "checks", t("Как проверить предупреждение", "Investigate a warning"), [
        (t("Сверьте дату с расписанием", "Check the schedule"),
         t("Месячное задание может быть в порядке через три недели после запуска. Для него важны дата следующего запуска и допустимая задержка.",
           "A three-week-old backup can be on time for a monthly task. Check the next scheduled date and the allowed delay.")),
        (t("Откройте раздел «Запуски»", "Open Runs"),
         t("Найдите запись за нужный день и причину сбоя. Прерванная попытка не обновляет дату последней успешной копии.",
           "Find the run for that day and read the reported cause. An interrupted attempt leaves the previous successful copy date in place.")),
        (t("Верните данные в отдельную папку", "Restore to a separate folder"),
         t("Сверьте нужные файлы и откройте их. Для приложения проверьте базу вместе с вложениями на тестовой машине.",
           "Check that the files you need are present and open them. For an application, test the database and attachments together on a spare computer.")),
    ], t("Что означает «неполная копия»?", "What does an incomplete backup mean?"),
        t("Например, часть файлов пропущена при чтении. Даже если все записанные байты прошли проверку, недостающие файлы придётся искать в другой копии.",
          "For example, the backup may have skipped unreadable files. Even if every stored byte verifies, you still need another copy for the missing files."), [
            ("v2/admin", t("Проверка по квитанции", "Check a recovery receipt"), "shield-check"),
            ("v2/business", t("База и вложения", "Database and attachments"), "database"),
        ])
    review = page.shot("panel-2-templates", t(
        "Проверка рассылки шаблона. Видны новое расписание и причина отказа на одной из машин.",
        "Template review showing the new schedule and why one machine will be skipped."))
    distribution = f'''<section id="distribution" class="v2-panel v2-distribution">
      <div>
        <h2>{t("Кто получит задание из шаблона?", "Which machines will receive the task?")}</h2>
        <p>{t("Администратор выбрал четыре компьютера. На трёх можно создать задание на 20:30 по местному времени. На машине «Дизайн» запрещено удалённое изменение заданий. Она пропустит рассылку.",
              "The administrator selected four computers. Three can receive the new task scheduled for 20:30 local time. The Design computer blocks remote edits, so the Panel will skip it.")}</p>
        <p>{t("Перед подтверждением сверьте расписание, действия и подключения. Если состав группы поменялся, Панель попросит проверить список ещё раз. Введённый пароль получат все подходящие машины с этой учётной записью.",
              "Check schedules, actions and connections before confirming. If group membership changes, the Panel asks you to review the list again. A new password goes to every eligible machine using that account.")}</p>
        {_link(page, "v2/author", t("Как передать шаблон другому пользователю", "Share a template with another user"), "file-stack")}
      </div>
      <figure>{review}<figcaption>{t("При просмотре команды ещё не отправлены. Решение о доступе остаётся за владельцем машины.",
                                     "Reviewing the list queues no commands. The machine’s owner controls remote access.")}</figcaption></figure>
    </section>'''
    questions = _answers(page, [
        (t("Нужна ли Панель для обмена шаблонами?", "Do I need the Panel to share a template?"),
         t("Нет. Для подписанного файла .custos-template нужен клиент Windows x64 или Linux Desktop с мастером шаблонов. В Preview 2.0.0 от 21 декабря 2026 г. мастера ещё нет. Получатель отдельно сверяет отпечаток ключа и выбирает свои папки и подключения. В самой Панели администратор может разослать внутренний шаблон своим машинам.",
           "No. To create a signed .custos-template file, use a Windows x64 or Linux desktop build with the template wizard. The 21 December 2026 Preview 2.0.0 lacks this wizard. The recipient checks the key fingerprint separately and selects local folders and connections. In the Panel, administrators can deploy internal templates to their own machines.")),
        (t("Как безопасно показать сводку на телевизоре?", "How can I display the dashboard on a shared screen?"),
         t("В настройках «Zabbix и настенный экран» выберите «В общем помещении · скрывать имена и пути». Дождитесь обновления всех экранов и проверьте, что видно на каждом. Ссылка содержит секрет доступа. При утечке замените его. Все учётные записи Панели имеют права администратора.",
           "Under Settings → Zabbix and wall screen, select “Shared room · hide names and paths”. Wait for all displays to refresh and review what each one shows. The link contains a secret. Rotate it if the link is exposed. All Panel accounts have administrative access.")),
        (t("Что сохранить для восстановления самой Панели?", "What do I need to recover the Panel itself?"),
         t("Сохраните согласованные копии базы, конфигурации и серверных ключей в защищённом месте. Отдельно нужны резервные копии ваших файлов и доступ к хранилищам. Для проверки разверните Панель в изолированной сети и сверьте отпечаток ключа.",
           "Keep a consistent copy of the database, configuration and server keys in protected storage. Keep your file backups and storage credentials separately. Test the Panel in an isolated network and verify its key fingerprint.")),
    ])
    return hero + example + checks + distribution + questions


def _admin(page, samples):
    t = page.t
    hero = _hero(
        page,
        t("Сохраните квитанцию заранее. Если исходная машина недоступна, в Windows x64 и Linux Desktop можно проверить цепочку обычных копий и восстановить файлы без прежнего задания и Панели.",
          "Save a receipt in advance. If the original computer is gone, Windows x64 and Linux Desktop can verify a standard backup chain and restore files without the old task or CUSTOS Control Panel."),
        ("#rehearsal", t("Порядок проверки", "Recovery checklist"), "list-checks"),
        _tour_link(page, samples),
        t("Учебные данные · Две даты и два хранилища", "Sample data · Two dates, two destinations"),
        [
            ("usb", t("Внешний диск", "External drive"), t("Квитанции за 10 и 17 декабря", "Receipts for 10 and 17 December")),
            ("server", t("Сетевое хранилище", "Network storage"), t("Свои квитанции за те же даты", "Separate receipts for the same dates")),
            ("folder-output", t("Четыре проверки", "Four restore tests"), t("Для каждой своя пустая папка", "A fresh empty folder for each test")),
        ],
    )
    steps = _walkthrough(page, "rehearsal", t("Проверка на чистой машине", "Rehearse on a clean machine"), [
        (t("Сохраните квитанции до потери машины", "Export receipts before losing the machine"),
         t("После успешной копии откройте восстановление по заданию. Выберите назначение и дату, сохраните файл .custos-receipt. Повторите для каждой нужной точки. Используйте отдельное доверенное хранилище с защитой от подмены.",
           "After a successful run, open recovery by task. Pick a destination and date and save the .custos-receipt file. Repeat for every point you need. Use separate, trusted storage protected against tampering.")),
        (t("Подготовьте доступ к данным", "Prepare access to the data"),
         t("На другой машине войдите как администратор. Проверьте доступ к хранилищу, пароль архивов, все звенья цепочки и части архивов. Подготовьте пустую локальную папку без ссылок вне копий. На Linux нужны владелец root, режим 0700 и защищённые родительские каталоги.",
           "Sign in as an administrator on another machine. Check storage access, archive passwords, the backup chain and all archive volumes. Choose an empty local folder outside the backups without links. On Linux it needs root ownership, mode 0700 and protected parent directories.")),
        (t("Сверьте инструкцию до записи", "Review the plan before writing files"),
         t("Найдите копию по папке или хранилищу. Откройте доверенную квитанцию и запросите инструкцию. CUSTOS сверит манифесты с квитанцией. Проверьте порядок наборов, пути, пропуски и конфликты. Сохраните инструкцию вне целевой папки.",
           "Find the backup by folder or storage location. Open the trusted receipt and request the recovery guide. CUSTOS compares the manifests with the receipt. Review the chain order, paths, omissions and conflicts. Save the guide outside the target folder.")),
        (t("Восстановите и сверьте результат", "Restore and check the result"),
         t("Подтвердите источник и выберите «Восстановить по квитанции». До конца операции ограничьте доступ к папке. CUSTOS проверит размер и SHA-256 каждого файла до сохранения под конечным именем. Сверьте журнал и откройте контрольные документы. При ошибке часть проверенных файлов может остаться. Повторите в другой пустой папке.",
           "Confirm the source and choose to restore with the receipt. Restrict access to the target until recovery ends. CUSTOS verifies the size and SHA-256 of each file before giving it its final name. Review the log and open sample documents. Some verified files may remain after an error. Retry in a different empty folder.")),
    ], t("Какие наборы подходят?", "Which sets qualify?"),
        t("Подходят отдельные папки, ZIP и 7z с полными контрольными суммами файлов и дампов. В некоторых 7z суммы отсутствуют. Для зеркала, записи поверх набора, профилей приложений и SSH-источников действуют другие правила. Helper 2 остаётся пилотным проектом.",
          "Separate folders, ZIP and 7z sets need all file and dump checksums. Some 7z sets lack them. Mirrors, in-place sets, application profiles and SSH sources use different procedures. Helper 2 remains a pilot."), [
            ("v2/business", t("Проверить приложение", "Check an application"), "database"),
            ("guides/linux-restore", t("Обычный возврат на Linux", "Ordinary Linux restore"), "folder-output"),
        ])
    return hero + steps + _answers(page, [
        (t("Можно ли получить квитанцию из старого архива?", "Can I make a receipt from an older archive?"),
         t("Нужна полная история записи выбранной цепочки в службе. Если её нет, проверьте источник перед обычным восстановлением. Для будущих возвратов начните с новой полной копии.",
           "The service needs its original records for the whole chain. If those are missing, verify the source before an ordinary restore. Start a new full backup for future recovery.")),
        (t("Как проверить длинную цепочку?", "How do I check a long chain?"),
         t("Проведите пробное восстановление. Поддерживаются до 512 наборов и квитанция до 512 КиБ. Предел для одного манифеста — 128 МиБ, для всех вместе — 512 МиБ. Служба проверяет общий размер при чтении копии. Для больших списков файлов чаще делайте полную копию.",
           "Run a test restore. A chain can contain up to 512 sets and the receipt can be up to 512 KiB. Each manifest is limited to 128 MiB, with a combined limit of 512 MiB checked when reading the backup. For large file lists, make full backups more often.")),
        (t("Чем защищена квитанция?", "How is the receipt protected?"),
         t("Квитанция не подписана. Подмена и копии, и квитанции лишает проверку смысла. Передавайте квитанцию независимо по доверенному каналу. Имена наборов могут раскрыть название машины или задания.",
           "Receipts are unsigned. Anyone able to replace both the backup and its receipt could defeat the check. Share the receipt independently through a trusted channel. Set names can reveal machine or task names.")),
    ])


def _author(page, samples):
    t = page.t
    hero = _hero(
        page,
        t("Настройте отбор файлов один раз и передайте правила коллеге. В мастере Windows x64 и Linux Desktop он укажет свои пути, учётные записи и хранилища. Для личного обмена достаточно файла и отдельной сверки издателя.",
          "Set up file selection once and share the rules with a colleague. In the Windows x64 or Linux Desktop wizard, they choose their own paths, accounts and storage. Private sharing needs a file and an independent publisher check."),
        ("#author-checklist", t("Как подписать правила", "How to sign rules"), "file-stack"),
        ("templates", t("Каталог шаблонов", "Template catalog"), "book-open"),
        t("Пример · Что передать коллеге", "Example · What to share"),
        [
            ("file-text", "reports.custos-template", t("Передайте подписанные правила", "Send the signed rules")),
            ("shield-check", t("Отпечаток ключа", "Key fingerprint"), t("Сверьте все 64 символа по другому каналу", "Confirm all 64 characters over another channel")),
            ("lock-keyhole", "author.custos-key", t("Оставьте закрытый ключ и пароль у себя", "Keep the private key and password to yourself")),
        ],
    )
    steps = _walkthrough(page, "author-checklist", t("Как передать правила копирования", "Share a set of backup rules"), [
        (t("Выберите, чем поделиться", "Choose what to share"),
         t("Как администратор откройте «Создать шаблон копирования». Начните с нуля или отметьте нужные источники в обычном задании. Чтобы передать фильтры, включите их явно. Без них выборка может стать шире.",
           "As an administrator, choose “Create a backup template”. Start from scratch or select sources from an ordinary task. Include filters explicitly. Leaving them out can expand the selection.")),
        (t("Назовите входы по назначению", "Name inputs by purpose"),
         t("Например, назовите папку reports и включите маску *.pdf. Для базы укажите только движок. Просмотрите весь текст перед подписью. Даже заголовок или маска могут выдать имя клиента.",
           "For example, name the folder input reports and include *.pdf. For a database, specify just the engine. Read the full text before signing. Even a title or a filter could disclose a customer’s name.")),
        (t("Подпишите и отправьте файл", "Sign and send the file"),
         t("Создайте ключ с отдельным паролем длиной от 12 символов. Сохраните резервную копию ключа и отдельно пароль. Подпишите проверенное описание. Отправьте только .custos-template. Сообщите отпечаток, например по знакомому номеру телефона.",
           "Create a signing key with a separate password of at least 12 characters. Back up the key and store the password separately. Sign the reviewed description. Send only the .custos-template file. Confirm the fingerprint by calling a known phone number, for example.")),
        (t("Проверьте установку у получателя", "Test the recipient’s setup"),
         t("Правила можно прочитать без подключения к службе. После сверки издателя местный администратор выбирает свои ресурсы, разрешает проверку доступа и подтверждает план. Задание сохраняется выключенным. Перед включением сделайте пробную копию и откройте восстановленные файлы.",
           "Anyone can inspect the rules offline. After checking the publisher, the local administrator selects resources, permits access checks and confirms the plan. The task is saved disabled. Make a trial backup and open restored files before enabling it.")),
    ], t("Что остаётся на машине?", "What stays local?"),
        t("В пакет не входят пути и пароли автора, серверы, имена баз, назначения, расписание, команды и права Helper. Пробная проверка у получателя может создать папку и временный файл в его хранилище. Отправка коллеге не публикует шаблон на сайте.",
          "The package omits the author’s paths, passwords, servers, database names, destinations, schedule, commands and Helper permissions. The recipient’s access test may create a folder and temporary file in their storage. Private sharing does not publish a template on the website."), [
            _tour_link(page, samples),
            ("v2/migration", t("Перенос своих заданий", "Move your own tasks"), "folder-output"),
        ])
    return hero + steps + _answers(page, [
        (t("Какая версия нужна получателю?", "Which version does the recipient need?"),
         t("Если шаблон требует версию от 2.0.0, проверьте также наличие мастера шаблонов в клиенте и поддержки шаблонов в службе. В Preview 2.0.0 от 21 декабря этой функции нет. Для применения нужен местный администратор и независимая сверка отпечатка.",
           "If the template requires version 2.0.0 or later, also check that the client includes the wizard and the service supports templates. The 21 December 2.0.0 Preview lacks this feature. A local administrator must verify the fingerprint independently before applying the template.")),
        (t("Как обновить правила?", "How do I update the rules?"),
         t("Откройте последнюю редакцию в мастере автора, измените маски и подпишите новый файл прежним ключом. Номер увеличится на один. При смене состава или типа входов нужен отдельный шаблон. Повторное открытие того же пакета не дублирует задание.",
           "Open the latest revision in the authoring wizard, change the filters and sign a new file with the same key. The revision increases by one. Adding, removing or changing input types requires a separate template. Reopening the same package does not duplicate the task.")),
        (t("Что произойдёт с местными изменениями?", "What happens to local changes?"),
         t("Мастер сохраняет совместимые местные привязки. Если обе стороны по-разному изменили маски, сравните три списка и выберите нужные правила. После обновления задание выключено. Заново проверьте выборку и восстановление.",
           "The wizard keeps compatible local settings. If both sides changed filters differently, compare the three lists and choose which rules to use. The task is disabled after the update. Test selection and recovery again.")),
        (t("Как вернуть предыдущую редакцию?", "How can I revert a revision?"),
         t("Сохраните файл установленной редакции. Откройте его и проверьте, осталась ли история последнего обновления. Доступен один шаг возврата правил. Пути, пароли и сами данные при этом сохраняются.",
           "Keep the currently installed package. Open it and check whether the last update is still in the local history. You can roll rules back one step. Paths, passwords and backed-up data stay unchanged.")),
    ])


def _migration(page, _samples):
    t = page.t
    hero = _hero(
        page,
        t("Стабильный канал 1.x подходит для рабочих машин. Новые функции 2.0 ещё в разработке. Уже сейчас можно проверить старые копии, собрать пароли и подготовить безопасную проверку на отдельной машине.",
          "Use stable 1.x on production machines while new 2.0 features are in development. You can test existing backups, collect passwords and prepare a separate test machine now."),
        ("#migration-checklist", t("План перехода", "Migration checklist"), "list-checks"),
        ("guides/move-tasks", t("Перенос в 1.x", "Move tasks in 1.x"), "folder-output"),
        t("Три файла для разных задач", "Three files with different purposes"),
        [
            ("lock-keyhole", "custos-tasks-….json", t("Перенести свои задания на доверенную машину", "Move your tasks to a trusted machine")),
            ("file-stack", ".custos-template", t("Поделиться правилами с другим пользователем", "Share rules with another user")),
            ("shield-check", ".custos-receipt", t("Сверить цепочку копий для одного места и даты", "Check one destination and restore point")),
        ],
    )
    steps = _walkthrough(page, "migration-checklist", t("Проверка перед сменой версии", "Before changing versions"), [
        (t("Проверьте возврат в установленной версии", "Test recovery with your current version"),
         t("Запишите версии клиента, службы и Monitor, ОС и архитектуру. Сохраните установщик, защищённую копию настроек, ключи и пароли архивов. Верните несколько документов со старой и новой дат в разные пустые папки. Проверьте каждое хранилище.",
           "Record the client, service and Monitor versions, operating system and architecture. Keep the installer, protected settings backup, keys and archive passwords. Restore documents from an older and a recent date into separate empty folders. Test every destination.")),
        (t("Подберите пакет для стенда", "Find a package for testing"),
         t("Дождитесь проверенного пакета для вашей редакции, системы и процессора. Сверьте номер, канал и SHA-256 по описанию выпуска. На отдельной машине без доступа к рабочим хранилищам подготовьте тестовые данные и заранее проверьте возврат к прежней установке.",
           "Wait for a verified package for your edition, system and processor. Check the version, channel and SHA-256 against the release. Prepare test data on an isolated machine without production storage access. Rehearse restoring the previous installation.")),
        (t("Разделите обновление и перенос", "Distinguish upgrades from task transfers"),
         t("При обновлении на месте следуйте инструкции конкретного выпуска. На новой машине импортируйте только доверенный экспорт. В 2.0 оставьте задания отключёнными. Сверьте пути, учётные записи, команды, расписание и правила удаления. Совпадение ID может привести к замене местных правок.",
           "For an in-place upgrade, follow that release’s instructions. On a new machine import only a trusted export. In 2.0 keep tasks disabled. Review paths, accounts, commands, schedules and retention. A matching task ID can overwrite local edits.")),
        (t("Проверьте копию до переключения", "Verify recovery before switching over"),
         t("На стенде выполните полную копию и верните её в отдельную папку. Откройте документы и проверьте базу с вложениями. Если проверка не удалась, сохраните старую установку и её копии. При переходе убедитесь, что две службы не запускают одно задание одновременно.",
           "Make a full backup on the test system and restore it to a separate folder. Open documents and test database attachments. If the test fails, keep the old installation and backups intact. At cutover, make sure two services cannot run the same task simultaneously.")),
    ], t("Что защищает пароль экспорта?", "What does the export password protect?"),
        t("В 2.0 пароль шифрует только раздел сохранённых секретов. Имена, пути, адреса серверов, команды и аргументы остаются доступны для чтения и изменения. Закройте доступ к файлу и передайте его по защищённому каналу. Для обмена правилами используйте шаблон.",
          "In 2.0, the password encrypts only the saved secrets section. Names, paths, server addresses, commands and arguments remain readable and editable. Restrict access to the file and transfer it securely. Use a template to share rules."), [
            ("v2/author", t("Обмен шаблонами", "Share a template"), "file-stack"),
            ("v2#platforms", t("Различия платформ", "Compare platforms"), "monitor"),
        ])
    return hero + steps + _answers(page, [
        (t("Как в 2.0 называется Monitor?", "What is Monitor called in 2.0?"),
         t("Новое название — «Панель управления CUSTOS». В клиенте 1.x подключение находится в разделе «Сервер мониторинга».",
           "In 2.0, CUSTOS Monitor is called CUSTOS Control Panel. In a 1.x client, look for “Monitoring server”.")),
        (t("Что придётся настроить заново?", "What needs a fresh setup?"),
         t("Экспорт обычных заданий не переносит разрешения Helper 2, задания мастера БД Панели, привязки приложений и местную историю редакций шаблона. Заранее сохраните доступ к облаку, ключам и паролям архивов. Для старых копий без квитанций проверьте обычное восстановление.",
           "An ordinary task export leaves out Helper 2 permissions, tasks from the Control Panel database wizard, application bindings and local template revision history. Preserve cloud access, keys and archive passwords. Test ordinary recovery for older backups without receipts.")),
        (t("Можно ли уже устанавливать 2.0 на рабочие машины?", "Is 2.0 ready for production?"),
         t("21 декабря 2026 г. вышли предварительные сборки клиента и сервера 2.0.0. Проверяйте их на изолированном стенде с вымышленными данными. Для рабочих машин пока оставайтесь на стабильной версии 1.x.",
           "The 2.0.0 client and server previews were released on 21 December 2026. Test them in isolation with fictional data. Keep production machines on stable 1.x for now.")),
    ])


def render_version(page, items) -> str:
    samples = {item["slug"] for item in tour_examples(items)}
    render = {
        "v2": _overview,
        "v2/home": _home,
        "v2/business": _business,
        "v2/panel": _panel,
        "v2/admin": _admin,
        "v2/author": _author,
        "v2/migration": _migration,
    }
    return f'<div class="wrap v2-page">{render[page.route](page, samples)}{_sources(page)}</div>'
