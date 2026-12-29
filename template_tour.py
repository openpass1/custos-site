"""An offline exercise based on two reviewed catalog examples. No paths or credentials are collected."""

from html import escape


def tour_meta(page) -> tuple[str, str]:
    return (
        page.t("От шаблона до восстановления", "From template to restore"),
        page.t("Попробуйте CUSTOS 2.0 на вымышленных данных. Выберите шаблон, укажите источники и проверьте восстановление с диска и сервера SFTP.",
               "Try CUSTOS 2.0 with fictional data. Choose a template, match it to your sources and test recovery from an external drive and an SFTP server."),
    )


def _walkthrough(page):
    t = page.t
    steps = (
        (t("Выберите шаблон", "Choose a template"),
         t("Для документов нужны правила отбора файлов. У заказа есть ещё запись в SQLite, которая ссылается на вложение. Сверьте полный отпечаток ключа с автором по независимому каналу.",
           "Documents need file selection rules. An order also has a record in SQLite that points to its attachment. Confirm the full key fingerprint with the author through a separate trusted channel.")),
        (t("Укажите свои источники", "Match your sources"),
         t("Подставьте свою папку и, для заказов, файл базы. Выберите внешний диск и сервер SFTP. Проверьте доступ, состав и исключения. Сохраните задание выключенным.",
           "Select your folder and, for orders, the database file. Choose an external drive and an SFTP server. Check access, contents and exclusions. Save the task disabled.")),
        (t("Сделайте две копии", "Back up to both destinations"),
         t("Для заказов приостановите запись в файлы и базу на всё время ручного запуска. Дождитесь завершения, возобновите запись и проверьте журнал. Сохраните квитанцию каждой копии отдельно от носителя.",
           "For orders, pause writes to both files and the database for the entire manual backup. Resume writes when it finishes and review the log. Keep each receipt separate from its backup media.")),
        (t("Верните данные по очереди", "Restore from each destination"),
         t("Для каждой копии откройте её доверенную квитанцию и выберите отдельную пустую локальную папку. Сверьте инструкцию, восстановите данные и откройте документы. Для заказов проверьте связь записи с вложением в изолированной копии приложения.",
           "For each backup, open its trusted receipt and choose a separate empty local folder. Review the instructions, restore the data and open the documents. For orders, test the link to the attachment in an isolated copy of the application.")),
    )
    rows = "".join(f"<li><h3>{heading}</h3><p>{body}</p></li>" for heading, body in steps)
    return f'''<section id="tour-static">
      <h2>{t("Как пройти этот путь в клиенте", "How to do this in the client")}</h2>
      <ol>{rows}</ol>
    </section>'''


def tour_examples(items):
    # Keep the exercise useful when one example leaves the catalog. Only offer the sample
    # file lists while the verified rules still describe the situations illustrated here.
    examples = {}
    for item in items:
        slug, doc = item["slug"], item["definition"]
        folders, db, rules = doc["sources"], doc["databases"], doc["filters"]
        if len(folders) != 1 or folders[0]["kind"] != "folder" or not folders[0]["recursive"]:
            continue
        if slug == "orders" and doc["consistency"] == "quiesce" and len(db) == 1 and db[0]["engine"] == "sqlite":
            if not any(rules.values()):
                examples[slug] = item
        elif slug == "documents" and doc["consistency"] == "files":
            if ({"*.pdf", "*.xlsx"} <= set(rules["include"]) and rules["exclude"] == ["~$*"]
                    and rules["excludeDirs"] == ["cache"] and rules["skipTemp"] and rules["skipSystem"]
                    and not rules["skipHidden"]):
                examples[slug] = item
    return [examples[name] for name in ("orders", "documents") if name in examples]


def _choose(page, samples):
    t = page.t
    choices = []
    for index, item in enumerate(samples):
        slug = item["slug"]
        if slug == "orders":
            icon = "database"
            hint = t("Папка вложений и база SQLite", "Attachment folder and SQLite database")
        else:
            icon = "folders"
            hint = t("Папка с правилами отбора файлов", "Folder with file selection rules")
        choices.append(f'''<label class="tt-choice">
          <input type="radio" name="tour-example" value="{slug}" id="tour-{slug}"{" checked" if index == 0 else ""}>
          <span>{page.icon(icon)}<span><strong>{escape(item["title"][page.lang])}</strong><small>{hint}</small></span></span>
        </label>''')
    return f'''<section data-tour-step="1">
      <h2 tabindex="-1" id="tour-choose">{t("Что будем копировать?", "What would you like to back up?")}</h2>
      <fieldset aria-labelledby="tour-choose">{"".join(choices)}</fieldset>
      <p class="tt-tip">{page.icon("shield-check")}<span>{t("В примере получатель уже сверил полный отпечаток ключа с автором по независимому каналу.",
                   "In this example, the recipient has already confirmed the full key fingerprint with the author through a separate trusted channel.")}</span></p>
    </section>'''


def _place(page, samples):
    t = page.t

    def binding(slot, north, south):
        return f'''<div><dt><code>{escape(slot)}</code></dt>
            <dd data-north="{north}" data-south="{south}">{north}</dd></div>'''

    bindings = []
    for item in samples:
        doc = item["definition"]
        label = t("Вложения", "Attachments") if doc["databases"] else t("Документы", "Documents")
        rows = binding(doc["sources"][0]["slot"], t("Север", "North") + " · " + label, t("Юг", "South") + " · " + label)
        if doc["databases"]:
            rows += binding(doc["databases"][0]["slot"], "north.sqlite", "south.sqlite")
        bindings.append(f'<dl class="tt-bindings" data-example="{item["slug"]}">{rows}</dl>')
    return f'''<section data-tour-step="2" hidden>
      <h2 tabindex="-1">{t("Подставьте свои данные", "Match the template to your data")}</h2>
      <label class="tt-field" for="tour-place">{t("Чьи данные сохранить?", "Whose data will you back up?")}</label>
      <select id="tour-place">
        <option value="north">{t("Мастерская «Север»", "North workshop")}</option>
        <option value="south">{t("Мастерская «Юг»", "South workshop")}</option>
      </select>
      <div aria-live="polite" aria-atomic="true">{"".join(bindings)}</div>
      <p>{t("Имена входов задал автор. Вы выбираете свои источники и места хранения. Пути, учётные записи и пароли остаются у вас.",
            "The author named the inputs. You choose the sources and destinations. Paths, accounts and passwords stay with you.")}</p>
    </section>'''


def _copy(page, mixed):
    t = page.t
    pause = ""
    if mixed:
        pause = f'''<div data-example="orders">
          <p>{t("Запускайте копирование вручную. Перед каждым запуском остановите запись в базу и вложения до конца копирования. CUSTOS не останавливает приложение за вас.",
                "Run this backup manually. Before each run, pause writes to the database and attachments until the backup finishes. CUSTOS cannot stop the application for you.")}</p>
          <label class="tt-pause"><input type="checkbox" id="tour-pause">
            <span>{t("В примере запись в обе части приостановлена", "In this example, writes to both parts are paused")}</span>
          </label>
        </div>'''
    return f'''<section data-tour-step="3" hidden>
      <h2 tabindex="-1">{t("Проверьте состав копии", "Check what will be copied")}</h2>
      <p>{t("В примере служба проверила доступ к обоим хранилищам. Вы сохранили задание выключенным. Теперь можно запустить первую копию вручную.",
            "In our example, the service checked access to both destinations. You saved the task disabled. You can now run the first backup manually.")}</p>
      {pause}
      <p data-example="documents">{t("Сверьте список с правилами. Например, PDF из папки cache пропускается, даже если его расширение подходит.",
                                   "Compare the list with the rules. A PDF in the cache folder is skipped even though the extension matches.")}</p>
    </section>'''


def _restore(page):
    t = page.t
    return f'''<section data-tour-step="4" hidden>
      <h2 tabindex="-1">{t("Испытайте обе копии", "Test both backups")}</h2>
      <p>{t("Копирование завершено.", "The backup has finished.")}
        <span data-example="orders">{t("Запись можно возобновить.", "You can resume writes.")}</span>
        {t("Вы сохранили квитанции отдельно от копий. На новом компьютере для каждой копии выберите её квитанцию и отдельную пустую локальную папку.",
           "You saved the receipts separately from the backups. On a new computer, use the matching receipt and a different empty local folder for each backup.")}</p>
      <label class="tt-field" for="tour-condition">{t("Условия пробного восстановления", "Test restore conditions")}</label>
      <select id="tour-condition">
        <option value="ready">{t("Условия соблюдены", "All conditions met")}</option>
        <option value="wrong">{t("Другая квитанция", "Wrong receipt")}</option>
        <option value="busy">{t("Папка не пуста", "Folder contains files")}</option>
      </select>
      <div class="tt-restore">
        <button type="button" class="button" id="tour-local">{page.icon("hard-drive")}{t("Вернуть с диска", "Restore from drive")}</button>
        <button type="button" class="button" id="tour-sftp">{page.icon("server")}{t("Вернуть с SFTP", "Restore from SFTP")}</button>
      </div>
      <p id="tour-status" role="status" aria-atomic="true"></p>
    </section>'''


def _preview(page, samples):
    t = page.t
    rules = []
    for item in samples:
        doc = item["definition"]
        filters = doc["filters"]
        if doc["databases"]:
            rule = t("Все вложения, включая подпапки, и одна база SQLite. Обе части нужны на один момент времени.",
                     "All attachments, including subfolders, and one SQLite database. Both parts need to reflect the same point in time.")
        else:
            names = " ".join(f'<code>{escape(pattern)}</code>' for pattern in filters["include"])
            rule = t("Включены форматы", "Included formats") + f" {names}. " + t(
                "Пропускаем папку cache, файлы с префиксом ~$, системные и временные файлы.",
                "Exclude the cache folder, system files, temporary files and files starting with ~$.")
        rules.append(f'''<div data-example="{item["slug"]}">
          <h3>{escape(item["title"][page.lang])}</h3><p>{rule}</p>
          <a class="textlink" href="{page.link("templates/" + item["slug"])}">{t("Правила в каталоге", "See catalog rules")}{page.icon("chevron-right")}</a>
        </div>''')
    return f'''<aside class="tt-preview" aria-label="{t("Данные в примере", "Sample data")}">
      <div data-until="1" aria-live="polite">
        <p class="tt-caption">{page.icon("file-stack")}<span>.custos-template</span></p>
        {"".join(rules)}
      </div>
      <div data-from="2">
        <p class="tt-caption">{page.icon("folder-open")}<span data-north="{t("Мастерская «Север»", "North workshop")}" data-south="{t("Мастерская «Юг»", "South workshop")}"></span></p>
        <h3>{t("Состав набора", "Backup contents")}</h3>
      </div>
      <ul class="tt-files" data-example="orders">
        <li>{page.icon("file-text")}<span data-north="invoice-42.pdf" data-south="invoice-85.pdf"></span><small>PDF</small></li>
        <li>{page.icon("database")}<span data-north="north.sqlite" data-south="south.sqlite"></span><small>SQLite</small></li>
      </ul>
      <ul class="tt-files" data-example="documents">
        <li>{page.icon("file-text")}<span data-north="north.pdf" data-south="south.pdf"></span><small>PDF</small></li>
        <li>{page.icon("file-spreadsheet")}<span data-north="north.xlsx" data-south="south.xlsx"></span><small>XLSX</small></li>
        <li class="tt-skipped">{page.icon("x")}<span>cache/draft.pdf</span><small>{t("Пропуск", "Excluded")}</small></li>
      </ul>
      <p data-until="1" class="tt-footnote">{t("Имена файлов вымышлены. В шаблоне хранятся только правила.", "These filenames are fictional. The template contains the rules only.")}</p>
      <div data-from="2" class="tt-targets">
        <h3 data-until="3">{t("Куда копируем", "Backup destinations")}</h3>
        <h3 data-from="4">{t("Откуда возвращаем", "Restore sources")}</h3>
        <ul>
          <li id="tour-target-local">{page.icon("hard-drive")}<span>{t("Внешний диск", "External drive")}</span><small>{t("Папка A", "Folder A")}</small></li>
          <li id="tour-target-sftp">{page.icon("server")}<span>{t("Сервер SFTP", "SFTP server")}</span><small>{t("Папка B", "Folder B")}</small></li>
        </ul>
        <p class="tt-footnote" data-until="3">{t("В примере ключ сервера SFTP уже проверен.", "The SFTP host key has already been checked in this example.")}</p>
        <p class="tt-footnote" data-from="4">{t("Храните каждую квитанцию .custos-receipt отдельно от копии и защищайте от подмены. Квитанция не подписана.",
                                          "Keep each .custos-receipt file separate from its backup and protect it from tampering. Receipts are unsigned.")}</p>
      </div>
    </aside>'''


def _exercise(page, samples):
    t = page.t
    steps = (t("Шаблон", "Template"), t("Источники", "Sources"), t("Копирование", "Backup"), t("Возврат", "Restore"))
    progress = "".join(f'<li><span>{i}</span><b>{label}</b></li>' for i, label in enumerate(steps, 1))
    errors = {
        "pause": t("Сначала подтвердите паузу. Иначе заказ и его вложение могут попасть в копию в разное время.",
                   "Confirm the pause first. Otherwise, an order and its attachment could be copied at different times."),
        "wrong": t("Квитанция относится к другой копии. Выберите верную квитанцию и пустую папку. Эта попытка не изменила файлы.",
                   "This receipt belongs to a different backup. Choose the matching receipt and an empty folder. This attempt left the files unchanged."),
        "busy": t("Восстановление по квитанции требует отдельной пустой папки. Выберите её и повторите попытку. Файлы не изменены.",
                  "Restoring with a receipt requires a separate empty folder. Choose one and try again. No files changed."),
    }
    error_text = "".join(f'<span data-error="{name}">{text}</span>' for name, text in errors.items())
    return f'''<div id="template-tour" data-step="1" hidden>
      <div class="tt-progress">
        <ol aria-label="{t("Ход примера", "Tour progress")}">{progress}</ol>
        <button id="tour-reset" type="button" class="textlink">{page.icon("rotate-ccw")}{t("Сначала", "Reset")}</button>
      </div>
      <div class="tt-work">
        <div class="tt-body">
          {_choose(page, samples)}
          {_place(page, samples)}
          {_copy(page, any(item["slug"] == "orders" for item in samples))}
          {_restore(page)}
          <p id="tour-error" role="alert" hidden>{page.icon("triangle-alert")}{error_text}</p>
        </div>
        {_preview(page, samples)}
        <div class="tt-actions">
          <button type="button" id="tour-back" class="outline">{page.icon("arrow-left")}{t("Назад", "Back")}</button>
          <button type="button" id="tour-next" class="button">
            <span data-next="1">{t("Выбрать источники", "Choose sources")}</span>
            <span data-next="2">{t("Проверить состав", "Review contents")}</span>
            <span data-next="3">{t("Сделать две копии", "Create both backups")}</span>
            {page.icon("chevron-right")}
          </button>
        </div>
      </div>
      <section id="tour-result" hidden>
        {page.icon("circle-check")}
        <div>
          <h2 tabindex="-1">{t("Обе копии восстановлены", "Both backups restored")}</h2>
          <p>{t("В примере файлы с диска попали в папку A, с сервера SFTP — в папку B. Для каждой копии совпали манифест, размеры и контрольные суммы файлов.",
                "In this example, the drive restored to folder A and the SFTP server to folder B. Both manifests matched their receipts, and file sizes and checksums matched.")}</p>
          <p data-example="orders">{t("В изолированной копии приложения откройте по очереди обе базы SQLite. Убедитесь, что", "In an isolated copy of the application, open each SQLite database in turn. Check that")}
             <span data-north="{t("заказ № 42", "order 42")}" data-south="{t("заказ № 85", "order 85")}"></span>
             {t("открывает вложение", "opens the attachment")} <code data-north="invoice-42.pdf" data-south="invoice-85.pdf"></code>.</p>
          <p data-example="documents">{t("Откройте PDF и таблицу в каждой папке. Проверьте, что видите нужную редакцию. Черновик из cache остался за пределами копии.",
                                       "Open the PDF and spreadsheet in each folder. Check that the versions are correct. The draft in cache was excluded.")}</p>
          <button class="textlink" id="tour-again" type="button">{page.icon("rotate-ccw")}{t("Пройти ещё раз", "Try again")}</button>
        </div>
      </section>
      <template id="tour-local-feedback">{t("Копия с диска проверена и восстановлена в папку A. Теперь верните копию с сервера SFTP.",
                                              "Drive backup verified and restored to folder A. Now restore the SFTP backup.")}</template>
      <template id="tour-sftp-feedback">{t("Копия с сервера SFTP проверена и восстановлена в папку B. Теперь верните копию с диска.",
                                             "SFTP backup verified and restored to folder B. Now restore the drive backup.")}</template>
    </div>'''


def render_tour(page, items) -> str:
    t = page.t
    title, _ = tour_meta(page)
    samples = tour_examples(items)
    return f'''<div class="wrap tt-page">
      <header class="tt-intro">
        <p class="eyebrow">{t("CUSTOS 2.0 · В разработке", "CUSTOS 2.0 · In development")}</p>
        <h1>{title}</h1>
        <p>{t("Пройдите пробное восстановление с диска и сервера SFTP. Все данные вымышлены. Пример работает в браузере без доступа к вашим файлам и серверам.",
              "Try restoring from an external drive and an SFTP server. All data is fictional. This exercise runs in your browser without accessing your files or servers.")}</p>
      </header>
      {_exercise(page, samples) if samples else ""}
      {_walkthrough(page)}
      <footer class="tt-more">
        <p>{t("Мастер шаблонов разрабатывается для стандартных клиентов Windows x64 и Linux Desktop.",
              "The template wizard is in development for the standard Windows x64 and Linux desktop clients.")}</p>
        <div>
          <a class="textlink" href="{page.link("templates")}">{page.icon("file-stack")}{t("Каталог шаблонов", "Template catalog")}</a>
          <a class="textlink" href="{page.link("v2/author")}">{page.icon("wand-sparkles")}{t("Создать свой шаблон", "Create a template")}</a>
          <a class="textlink" href="{page.link("v2")}">{page.icon("boxes")}{t("О версии 2.0", "About version 2.0")}</a>
        </div>
      </footer>
    </div>'''
