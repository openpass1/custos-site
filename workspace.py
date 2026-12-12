"""Static shell around the two browser-local CUSTOS applications."""


def lesson_controls(page):
    t = page.t
    lessons = (
        ("connect", "network", t("Подключить компьютер", "Connect a computer")),
        ("updates", "download", t("Загрузить пакет обновления", "Download an update package")),
        ("optimization/calendar", "calendar-range", t("Разнести задания на NAS", "Reschedule tasks on a NAS")),
        ("templates", "list-checks", t("Применить шаблон задания", "Apply a task template")),
    )
    items = "".join(
        f'<button type="button" data-lesson-app="monitor" data-lesson-view="{view}">'
        f'{page.icon(icon)}{label}{page.icon("chevron-right")}</button>'
        for view, icon, label in lessons
    )
    return f'''
    <button class="demo-action" type="button" id="lab-tutorial" aria-haspopup="dialog" aria-controls="lab-lessons">
      {page.icon("book-open")}{t("Уроки", "Lessons")}
    </button>
    <dialog id="lab-lessons" aria-labelledby="lab-lessons-title">
      <div class="lesson-heading">
        <h2 id="lab-lessons-title">{t("Что хотите попробовать?", "What would you like to try?")}</h2>
        <form method="dialog"><button class="demo-dismiss" aria-label="{t("Закрыть", "Close")}">×</button></form>
      </div>
      <h3>{t("Уроки Monitor", "Monitor lessons")}</h3>
      <div id="lab-lesson-options">{items}</div>
      <h3>{t("Полный курс", "Full walkthrough")}</h3>
      <div class="lesson-courses">
        <button type="button" data-lesson-app="client" data-lesson-view="tasks">
          {page.icon("laptop")}<strong>{t("Клиент Windows", "Windows client")}</strong>
          <span>{t("Создайте задание, запустите копирование, восстановите файлы и подключите компьютер к Monitor.", "Set up a task, run a backup, restore files and connect the computer to Monitor.")}</span>
        </button>
        <button type="button" data-lesson-app="monitor" data-lesson-view="course">
          {page.icon("panels-top-left")}<strong>CUSTOS Monitor</strong>
          <span>{t("Подключите компьютер, загрузите пакет обновления и проверьте новое расписание в клиенте.", "Connect a computer, download an update package and check the new schedule in the client.")}</span>
        </button>
      </div>
      <p>{t("В начале полного курса OFFICE-PC отключится от Monitor. Задания и копии сохранятся.", "At the start of a full walkthrough, OFFICE-PC disconnects from Monitor. Tasks and backups are kept.")}</p>
      <a class="textlink" href="{page.link('try')}">{t("Короткие упражнения", "Quick exercises")}{page.icon("chevron-right")}</a>
    </dialog>'''


def pair_panel(page):
    t = page.t
    outputs = []
    for app, icon, label in (("client", "laptop", "OFFICE-PC"), ("monitor", "panels-top-left", "Monitor")):
        outputs.append(f'''
        <button type="button" class="pair-output" data-pair-app="{app}">
          <span class="pair-product">{page.icon(icon)}{label}{page.icon("chevron-right")}</span>
          <span class="pair-schedule"></span>
          <span class="pair-result"></span>
          <progress hidden max="100" aria-label="{t("Ход копирования", "Backup progress")}"></progress>
        </button>''')
    return f'''
    <section id="lab-pair" hidden aria-labelledby="pair-label">
      <div class="pair-task">
        <label id="pair-label" for="pair-task">{t("Общее задание", "Shared task")}</label>
        <select id="pair-task"></select>
      </div>
      <div class="pair-outputs">
        {outputs[0]}<span class="pair-bridge" aria-hidden="true">{page.icon("network")}</span>{outputs[1]}
      </div>
      <div class="pair-actions">
        <button class="demo-action" type="button" id="pair-edit">{page.icon("clock")}{t("Расписание","Schedule")}</button>
        <button class="demo-action" type="button" id="pair-run">{page.icon("play")}{t("Запустить", "Run backup")}</button>
      </div>
      <p class="lab-sr" id="pair-summary" role="status" aria-atomic="true"></p>
    </section>'''


def render_workspace(page):
    t = page.t
    default = "monitor" if page.route == "monitor" else "client"
    return f'''
    <div class="lab-page" id="workspace" data-default-app="{default}" data-assets="{page.assets}">
      <div class="demo-toolbar">
        <h1 class="demo-heading">{t("Демостенд","Demo workspace")}</h1>
        <nav class="lab-switch" aria-label="{t("Приложения демостенда","Demo applications")}">
          <a href="{page.link('client')}" data-lab-app="client">{page.icon("laptop")}{t("Клиент","Client")}<span>Windows</span></a>
          <a href="{page.link('monitor')}" data-lab-app="monitor">{page.icon("panels-top-left")}Monitor</a>
        </nav>
        <button type="button" class="demo-action" id="lab-pair-toggle" aria-pressed="false" aria-controls="lab-pair"
          title="{t("Показать одно задание в клиенте и Monitor", "Show the same task in the client and Monitor")}">
          {page.icon("network")}{t("Вместе", "Together")}
        </button>
        <div class="demo-controls">
          {lesson_controls(page)}
          <button type="button" class="demo-action" id="lab-reset" aria-haspopup="dialog"
            aria-label="{t("Сбросить демо", "Reset demo")}" title="{t("Сбросить демо", "Reset demo")}">
            {page.icon("rotate-ccw")}<span>{t("Сбросить", "Reset")}</span>
          </button>
        </div>
      </div>
      {pair_panel(page)}
      <div class="lab-desktop">
        <div class="lab-frame">
          <section class="lab-work" aria-labelledby="lab-view-title">
            <span class="lab-sr" id="lab-view-title">{t("Задания","Tasks")}</span>
            <div id="lab-panel"></div>
            <noscript><p>{t("Для работы демостенда включите JavaScript в браузере.", "Enable JavaScript in your browser to use the demo workspace.")}</p></noscript>
          </section>
        </div>
      </div>
      <div class="demo-footnote">
        <p>{t("Учебные данные", "Sample data")} <span id="lab-save-hint"></span></p>
        <a href="{page.link("try")}">{t("Короткие упражнения","Quick exercises")}{page.icon("chevron-right")}</a>
      </div>
      <p id="lab-announcement" class="lab-sr" role="status" aria-live="polite"></p>
      <dialog id="lab-reset-dialog" aria-labelledby="lab-reset-title">
        <h2 id="lab-reset-title">{t("Вернуть исходные демоданные?", "Restore the original sample data?")}</h2>
        <p>{t("Вы потеряете созданные задания, запуски и восстановленные файлы в обоих приложениях и упражнениях в этом браузере.", "This clears tasks, runs and recovered files from both apps and exercises in this browser.")}</p>
        <form method="dialog" class="lab-dialog-actions">
          <button class="lab-button" value="cancel" autofocus>{t("Отмена","Cancel")}</button>
          <button class="lab-button is-primary" value="reset">{t("Сбросить демо","Reset demo")}</button>
        </form>
      </dialog>
    </div>'''
