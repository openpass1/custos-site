"""Shared interface for exploring CUSTOS directly and learning in a separate session."""

from html import escape

# Older bookmarked pages now open the appropriate part of the full application.
LEGACY = {
    "client/practice": "restore", "monitor/practice": "planner",
    "try/storage": "storage", "try/missed": "missed", "try/space": "space", "try/volume": "volume",
}


def lessons(t):
    return {
        "backup": ("client/tasks", "folder-clock", t("Первая копия по расписанию", "Your first scheduled backup"),
            t("Создайте задание для папки проекта, задайте время и проверьте копию.", "Set a time to back up a project folder and check the result.")),
        "restore": ("client/tasks/office-docs", "history", t("Восстановление файлов", "Restore files"),
            t("В задании «Рабочие документы» восстановите проект парка в отдельную папку. Найдите удалённую строку в Notes.txt.", "Restore the park project from the “Office documents” backup to a separate folder. Find the deleted line in Notes.txt.")),
        "storage": ("client/tasks/office-docs", "copy", t("Два места для копий", "Two backup destinations"),
            t("Добавьте диск к сетевой папке и проверьте оба назначения.", "Add a drive alongside a network share and check both destinations.")),
        "connect": ("monitor/overview", "network", t("Клиент и Monitor", "Client and Monitor"),
            t("Подключите OFFICE-PC, запустите копирование из Monitor и откройте журнал в клиенте.", "Connect OFFICE-PC, start a backup in Monitor and open the client log.")),
        "missed": ("monitor/overview", "clock", t("Пропуск в расписании", "A missed backup"),
            t("Найдите пропуск на FILES-01, запустите задание и откройте отчёт.", "Find a missed backup on FILES-01, run the task and open its report.")),
        "planner": ("monitor/overview", "calendar-range", t("Расписание для общего NAS", "Schedule backups to a NAS"),
            t("Разведите задания по времени и проверьте изменения.", "Spread out tasks and review the schedule changes.")),
        "space": ("monitor/overview", "hard-drive", t("Свободное место на диске", "Free disk space"),
            t("Узнайте, где осталось меньше всего места и какие копии там лежат.", "Find the drive with the least space and explore its backups.")),
        "volume": ("monitor/overview", "chart-no-axes-column", t("Объём копий за сутки", "Backup volume in 24 hours"),
            t("Найдите самый большой запуск на STUDIO-MAC и сравните его с предыдущим.", "Find the largest run on STUDIO-MAC and compare it with the previous one.")),
        "updates": ("monitor/overview", "download", t("Обновление клиента", "Client updates"),
            t("Загрузите пакет для Windows и проверьте новую версию на OFFICE-PC.", "Save a Windows update and check the new version on OFFICE-PC.")),
    }


def lesson_controls(page):
    t = page.t
    results = {
        "backup": t("Клиент сделал первую копию папки проекта и проверил её. Следующие копии он будет делать по расписанию.",
                    "The client backed up the project folder and verified the backup. Future backups will run on schedule."),
        "restore": t("Вы восстановили проект в отдельную папку и нашли в Notes.txt строку о посадке деревьев. Текущие файлы остались на месте.",
                     "You restored a copy of the project with the missing line about planting trees in Notes.txt. Your current files are untouched."),
        "storage": t("За один запуск клиент записал копию в сетевую папку и на отдельный диск.",
                     "The client wrote to the network share and a separate drive in one run."),
        "connect": t("OFFICE-PC получил команду из Monitor. В журнале клиента вы нашли тот же запуск и результат копирования.",
                     "OFFICE-PC received the command from Monitor. You found the same run and backup result in the client log."),
        "missed": t("Задание «Общие папки» на FILES-01 сохранило копию на NAS-01. В журнале вы увидели результат проверки.",
                    "The “Shared folders” task on FILES-01 saved a backup to NAS-01. You checked the verification result in the log."),
        "planner": t("Теперь задания пишут на NAS в разное время. В истории можно проверить и отменить изменения.",
                     "The tasks now write to the NAS at different times. You can review or undo changes in the history."),
        "space": t("Вы определили, какой диск нужно проверить, и нашли копии, которые занимают на нём место.",
                   "You identified which drive to check and found the backups stored on it."),
        "volume": t("Вы сравнили, сколько данных записало одно и то же задание за два последовательных запуска.",
                    "You compared the amount of data written by the same task in two consecutive runs."),
        "updates": t("Monitor сохранил пакет для Windows, а OFFICE-PC получил его при следующей проверке и сообщил новую версию.",
                     "Monitor saved the Windows package. OFFICE-PC received it at check-in and reported the new version."),
    }
    items = []
    for key, (start, icon, title, about) in lessons(t).items():
        items.append(f'''<a data-lesson="{key}" data-start="{start}" data-result="{escape(results[key])}" href="{page.link('try')}?lesson={key}">
          <span class="lesson-icon">{page.icon(icon)}{page.icon('check')}</span>
          <span><strong>{escape(title)}</strong><small>{escape(about)}</small></span>
          {page.icon("chevron-right")}</a>''')
    return f'''
    <button class="demo-action" type="button" id="lab-tutorial" aria-haspopup="dialog" aria-controls="lab-lessons">
      {page.icon("book-open")}<span><span class="training-long">{t("Интерактивное ", "Interactive ")}</span>{t("обучение", "training")}</span>
    </button>
    <dialog id="lab-lessons" aria-labelledby="lab-lessons-title" aria-describedby="lab-lessons-info">
      <div class="lesson-heading">
        <h2 id="lab-lessons-title">{t("Интерактивное обучение", "Interactive training")}</h2>
        <form method="dialog"><button class="demo-dismiss" aria-label="{t("Закрыть", "Close")}">×</button></form>
      </div>
      <p id="lab-lessons-info">{t("Мастер подскажет, куда нажать, и проверит результат. У каждого урока свои учебные данные. Ваши задания в демостенде сохранятся.",
           "Follow the highlights and check the result in the app. Each lesson uses its own sample data. Your demo tasks stay intact.")}</p>
      <div id="lab-lesson-options">{"".join(items)}</div>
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
    <div class="lab-page" id="workspace" data-default-app="{default}" data-entry="{page.link('try')}" data-default-lesson="{LEGACY.get(page.route, '')}" data-assets="{page.assets}">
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
        <a href="{page.link("guides")}">{t("Руководства","Guides")}{page.icon("chevron-right")}</a>
      </div>
      <p id="lab-announcement" class="lab-sr" role="status" aria-live="polite"></p>
      <dialog id="lab-reset-dialog" aria-labelledby="lab-reset-title">
        <h2 id="lab-reset-title">{t("Вернуть исходные демоданные?", "Restore the original sample data?")}</h2>
        <p>{t("Вы потеряете созданные задания, запуски и восстановленные файлы в обоих приложениях в этом браузере.", "This clears tasks, runs and recovered files from both apps in this browser.")}</p>
        <form method="dialog" class="lab-dialog-actions">
          <button class="lab-button" value="cancel" autofocus>{t("Отмена","Cancel")}</button>
          <button class="lab-button is-primary" value="reset">{t("Сбросить демо","Reset demo")}</button>
        </form>
      </dialog>
    </div>'''
