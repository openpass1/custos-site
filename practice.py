"""Small, shareable CUSTOS exercises backed by the local demo workspace."""

from html import escape


def practice_meta(page):
    t = page.t
    return {
        "client/practice": (
            t("Вернуть заметки о парке", "Restore the park notes"),
            t("Найдите копию Notes.txt с записью про липы и восстановите её в отдельную папку.",
              "Find the copy of Notes.txt about linden trees and restore it to a separate folder."),
        ),
        "monitor/practice": (
            t("Распределить задания по времени", "Space out backup tasks"),
            t("Настройте три компьютера так, чтобы они по очереди записывали копии на общий NAS.",
              "Arrange the start times so three computers can take turns backing up to the same NAS."),
        ),
        "try/missed": (
            t("Проверить пропущенный запуск", "Review a missed backup"),
            t("Сравните расписание с историей запусков и сделайте свежую копию общей папки.",
              "Compare the schedule with the run history and make a fresh backup of the shared folder."),
        ),
        "try/storage": (
            t("Сделать копию в двух местах", "Back up to two places"),
            t("Добавьте к сетевой папке второй диск и запустите одно задание для обоих хранилищ.",
              "Add a second drive alongside the network folder and run one task for both destinations."),
        ),
        "try/volume": (
            t("Сравнить содержимое копий", "Compare backup contents"),
            t("Задайте фильтр для рабочей папки и посмотрите, как Monitor замечает изменения в числе файлов.",
              "Try a filter on a project folder and see how Monitor detects a change in the file count."),
        ),
        "try/space": (
            t("Оценить свободное место", "Estimate how long storage will last"),
            t("Измените ежедневный прирост данных и посмотрите, на сколько дней хватит места на диске.",
              "Adjust the daily growth rate to see how long the available space could last."),
        ),
    }[page.route]


def _notes(page):
    t, icon = page.t, page.icon
    return f'''
    <div class="ex-split">
      <div class="ex-rail">
        <h2>{icon("history")}{t("Версии файла","File versions")}</h2>
        <div class="ex-versions" id="versions" role="group" aria-label="{t("Дата копии","Backup date")}"></div>
      </div>
      <div class="ex-view">
        <div class="ex-file">
          <h2>{icon("file-text")}Notes.txt</h2>
          <div class="ex-note" id="note" aria-live="polite"></div>
        </div>
        <div class="ex-ctrl">
          <button type="button" class="button" id="restore">{icon("folder-output")}{t("Восстановить в другую папку","Restore to another folder")}</button>
          <button type="button" class="button" id="save-file" hidden>{icon("download")}{t("Скачать Notes.txt","Download Notes.txt")}</button>
        </div>
        <p class="ex-result" id="recovered" role="status"></p>
      </div>
    </div>'''


def _schedule(page):
    t, icon = page.t, page.icon
    return f'''
    <div class="ex-view">
      <div class="ex-side ex-schedule">
        <h2>{icon("server")}NAS-01 <span id="night"></span></h2>
        <div class="ex-ctrl">
          <button type="button" class="button" id="arrange">{icon("wand-sparkles")}{t("Расставить","Arrange tasks")}</button>
          <button type="button" class="button" id="apply" hidden disabled>{icon("check")}{t("Применить в демо","Apply in the demo")}</button>
          <button type="button" class="outline" id="undo" hidden>{icon("rotate-ccw")}{t("Вернуть расписание","Undo changes")}</button>
          <button type="button" class="textlink" id="discard" title="{t("Отменить правки","Discard edits")}" aria-label="{t("Отменить правки","Discard edits")}" hidden>{icon("rotate-ccw")}<span>{t("Отменить правки","Discard edits")}</span></button>
        </div>
      </div>
      <div class="ex-chart" id="chart"></div>
      <p class="ex-muted">{t("Полосы можно двигать. Между заданиями оставьте больше 10 минут.",
                            "Drag the bars or enter a time. Leave more than 10 minutes between tasks.")}</p>
      <p class="ex-result" id="overlap" role="status"></p>
      <div id="synced" class="ex-sync" hidden>
        <span>{icon("panels-top-left")}Monitor <strong></strong></span>
        <span>{icon("laptop")}OFFICE-PC <strong></strong></span>
        <a class="textlink" href="{page.link("client")}#client/tasks/office-docs">{t("Проверить в клиенте","Check in the client")}</a>
      </div>
    </div>'''


def _missed(page):
    t, icon = page.t, page.icon
    return f'''
    <div class="ex-split">
      <div class="ex-rail">
        <h2>{icon("server")}<span id="host"></span></h2>
        <div class="ex-info" id="task-name"></div>
        <ol class="ex-log" id="log"></ol>
      </div>
      <div class="ex-view">
        <span class="ex-caption">{t("Запуск по расписанию","Scheduled backup")}</span>
        <strong class="ex-number" id="at"></strong>
        <div aria-live="polite">
          <h2 id="miss-title"></h2>
          <p class="ex-result" id="miss-text"></p>
        </div>
        <div class="ex-ctrl">
          <button type="button" class="button" id="inspect">{icon("list-checks")}{t("Проверить запуск","Check the run")}</button>
          <button type="button" class="button" id="retry" hidden>{icon("play")}{t("Запустить сейчас","Run now")}</button>
          <a class="textlink" href="{page.link("monitor")}#monitor/task/shares" id="report" hidden>{icon("file-text")}{t("Посмотреть отчёт в Monitor","View report in Monitor")}</a>
          <button type="button" class="textlink" id="replay" hidden>{icon("rotate-ccw")}{t("Повторить на исходных данных","Try with the original sample")}</button>
        </div>
      </div>
    </div>'''


def _storage(page):
    t, icon = page.t, page.icon
    return f'''
    <div class="ex-split">
      <div class="ex-rail">
        <h2>{icon("laptop")}OFFICE-PC</h2>
        <div class="ex-info" id="task-name"></div>
        <div class="ex-label">{t("Папка с файлами","Source folder")}</div>
        <div class="ex-path" id="source"></div>
        <div class="ex-label">{t("Расписание","Schedule")}</div>
        <div id="schedule"></div>
      </div>
      <div class="ex-view">
        <h2>{t("Куда сохранить копии","Backup destinations")}</h2>
        <ul class="ex-targets">
          <li>{icon("network")}<span id="primary-path"></span>{icon("check")}</li>
          <li id="extra" hidden>{icon("hard-drive")}<span id="extra-path"></span>{icon("check")}</li>
        </ul>
        <div class="ex-ctrl">
          <button type="button" class="button" id="add">{icon("hard-drive")}{t("Добавить диск D","Add drive D")}</button>
          <button type="button" class="button" id="run" hidden>{icon("play")}{t("Запустить задание","Run task")}</button>
          <a class="textlink" href="{page.link("client")}#client/tasks/office-docs" id="report" hidden>{icon("file-text")}{t("Открыть историю в клиенте","View run in client")}</a>
          <button type="button" class="textlink" id="replay" hidden>{icon("rotate-ccw")}{t("Повторить на исходных данных","Try with the original sample")}</button>
        </div>
        <p class="ex-result" role="status" id="duplicate-result"></p>
      </div>
    </div>'''


def _volume(page):
    t, icon = page.t, page.icon
    return f'''
    <div class="ex-split">
      <div class="ex-rail">
        <h2>{icon("folders")}<span id="task-name"></span></h2>
        <div class="ex-info">{t("Какие файлы включить","Include files")}</div>
        <div class="ex-switch" role="group" aria-label="{t("Фильтр файлов","File filter")}">
          <button type="button" data-filter="*" aria-pressed="false">{t("Все файлы","All files")}</button>
          <button type="button" data-filter="*.txt" aria-pressed="true">{t("Только TXT","TXT only")}</button>
        </div>
        <ul id="file-list" class="ex-files"></ul>
      </div>
      <div class="ex-view">
        <h2>{t("Файлы в источнике","Source file count")}</h2>
        <div class="ex-meter">
          <div class="ex-side"><span id="reference"></span><strong id="typical"></strong></div>
          <div class="ex-track"><div id="reference-bar"></div></div>
          <div class="ex-side"><span>{t("С учётом фильтра","With this filter")}</span><strong id="sample-count"></strong></div>
          <div class="ex-track"><div id="sample-bar"></div></div>
        </div>
        <p class="ex-result" id="difference" role="status"></p>
        <p class="ex-muted">{t("Monitor сравнивает число файлов и размер источника с предыдущими запусками. Фильтр в этом примере не меняет задание на стенде.",
                                "Monitor compares file count and source size with previous runs. This filter previews the result without editing the demo task.")}</p>
      </div>
    </div>'''


def _space(page):
    t, icon = page.t, page.icon
    return f'''
    <div class="ex-split">
      <div class="ex-rail">
        <h2>{icon("hard-drive")}NAS-01</h2>
        <div id="capacity" class="ex-space"></div>
        <label class="ex-side" for="growth">{t("Прирост в сутки","Daily growth")}<output for="growth" id="value"></output></label>
        <input id="growth" type="range" min="0" max="80" step="1" value="15">
        <div class="ex-side ex-caption"><span>0</span><span>{t("80 ГБ","80 GB")}</span></div>
      </div>
      <div class="ex-view">
        <h2>{t("Время до заполнения диска","Time until the drive fills up")}</h2>
        <strong class="ex-number" id="days" aria-live="polite"></strong>
        <div class="ex-meter">
          <div class="ex-side"><span>{t("Свободно сегодня","Free today")}</span><strong id="free"></strong></div>
          <div class="ex-track"><div id="current"></div></div>
          <div class="ex-side"><span>{t("Через две недели","In two weeks")}</span><strong id="projected"></strong></div>
          <div class="ex-track"><div id="future"></div></div>
        </div>
        <p class="ex-muted">{t("Здесь рост равномерный. Для прогноза в Monitor нужно измерить свободное место как минимум три раза за период от суток.",
                                "This example assumes steady growth. Monitor uses at least three free space readings taken over a day or more.")}</p>
      </div>
    </div>'''


def render_practice(page):
    t, icon = page.t, page.icon
    title, description = practice_meta(page)
    render, module, route, guide = {
        "client/practice": (_notes, "client", "restore", "restore-files"),
        "monitor/practice": (_schedule, "monitor", "optimization/planner", "monitor-optimization"),
        "try/missed": (_missed, "monitor", "task/shares", "monitor-operations"),
        "try/storage": (_storage, "client", "tasks/office-docs", "storage-destinations"),
        "try/volume": (_volume, "monitor", "task/office-docs", "monitor-operations"),
        "try/space": (_space, "monitor", "machines/files/storage", "monitor-operations"),
    }[page.route]
    client = module == "client"
    name = t("Клиент Windows", "Windows client") if client else "CUSTOS Monitor"
    open_label = t("Открыть демо клиента", "Open client demo") if client else t("Открыть демо Monitor", "Open Monitor demo")
    guide_link = page.link("guides/" + guide)
    if guide == "monitor-operations":
        guide_link += "#" + page.route.split("/")[-1]
    return f'''<div class="wrap ex-page" data-exercise="{page.route}">
      <a class="ex-back" href="{page.link("try")}">{icon("arrow-left")}{t("Все сценарии","All scenarios")}</a>
      <h1>{escape(title)}</h1>
      <p class="ex-intro">{escape(description)}</p>
      <section class="ex-board" aria-label="{t("Интерактивный пример","Interactive example")}">
        <div class="ex-top">
          <span>{icon("laptop" if client else "panels-top-left")}{name}</span>
          <span id="ex-data">{t("Учебные данные","Sample data")}</span>
        </div>
        <noscript><p class="ex-view">{t("Для примера нужен JavaScript. Можно также открыть руководство ниже.","Enable JavaScript for the example, or open the guide below.")}</p></noscript>
        <div id="ex-scene" hidden>{render(page)}</div>
        <div class="ex-view" id="ex-altered" hidden>
          <p role="status">{t("Задания на стенде изменились. Можно пройти этот пример отдельно и сохранить все свои настройки.",
                              "The demo tasks have changed. Try this example separately and keep your settings.")}</p>
          <div class="ex-ctrl">
            <button type="button" class="button" id="ex-sample">{icon("circle-play")}{t("Попробовать на исходных данных","Try with the original sample")}</button>
          </div>
        </div>
      </section>
      <p class="ex-muted" id="ex-limited" hidden>{t("Браузер не сохраняет изменения между страницами. Результат виден только здесь.",
                                                 "Your browser does not keep changes across pages. The result is only available here.")}</p>
      <nav class="ex-links" aria-label="{t("Продолжить","Continue")}">
        <a class="textlink" id="ex-lab" href="{page.link(module)}#{module}/{route}">{icon("circle-play")}{open_label}</a>
        <a class="textlink" href="{guide_link}">{icon("book-open")}{t("Руководство","Read guide")}</a>
        <a class="textlink" href="{page.link("downloads")}#setup">{icon("download")}{t("Подобрать установку","Choose what to install")}</a>
      </nav>
    </div>'''
