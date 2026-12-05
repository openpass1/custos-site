"""Generate the Russian and English static CUSTOS site. Python 3.10+, no dependencies."""
import argparse
import html
import json
import os
import shutil
from pathlib import Path

from handbook import load_guides, render_article, render_library

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "dist"
REPO = "https://github.com/openpass1/custos"
LANGS = ("ru", "en")
DOWNLOADS = json.loads((ROOT / "content/downloads.json").read_text(encoding="utf-8"))
GUIDES = load_guides(ROOT / "content" / "manuals", DOWNLOADS)
GUIDE_BY_SLUG = {guide["slug"]: guide for guide in GUIDES}
INSTALL_GUIDES = {
    "windows-x64": "windows-install",
    "windows-legacy": "windows-install#legacy",
    "macos-universal": "macos-install",
    "linux-desktop": "linux-desktop",
    "linux-headless": "linux-server",
    "monitor-windows": "monitor-windows",
    "monitor-linux": "monitor-linux",
}
PRODUCTS = ("client", "monitor")
LAB_ROUTES = (*PRODUCTS, "demo")
ROUTES = ["", *LAB_ROUTES, "downloads", "guides", "client/practice", "monitor/practice"] + ["guides/" + g["slug"] for g in GUIDES]
esc = html.escape


class Page:
    def __init__(self, language, route, offline=False):
        self.lang = language
        self.offline = offline
        self.route = route
        self.depth = len(route.split("/")) if route else 0
        self.assets = "../" * (1 + self.depth) + "assets/"

    def t(self, ru, en):
        return ru if self.lang == "ru" else en

    def link(self, route="", language=None):
        base = "../" * (1 + self.depth) + (language or self.lang) + "/"
        return base + (route.strip("/") + "/" if route else "") + ("index.html" if self.offline else "")

    def icon(self, name):
        svg = (ROOT / "assets/icons" / (name + ".svg")).read_text(encoding="utf-8")
        return svg.replace('<svg', '<svg aria-hidden="true" focusable="false"', 1).replace('class="lucide', 'class="icon lucide', 1)

    def button(self, text, route, kind="button", icon=""):
        return f'<a class="{kind}" href="{self.link(route)}">{self.icon(icon) if icon else ""}{text}</a>'

    def shot(self, name, alt, *, file=None):
        url = self.assets + (file or f"{name}-{self.lang}.webp")
        thumb, viewer, caption = (f"{prefix}-{name}" for prefix in ("thumb", "view", "caption"))
        enlarge = self.t("Увеличить", "Enlarge")
        full_size = self.t("Натуральный размер", "Actual size")
        close = self.t("Закрыть", "Close")
        return f'''
        <a class="screenshot" id="{thumb}" href="#{viewer}" aria-haspopup="dialog" aria-controls="{viewer}">
          <img src="{url}" loading="lazy" alt="{esc(alt)}">
          <span class="screenshot-action"><span class="zoom-glyph" aria-hidden="true"></span>{enlarge}</span>
        </a>
        <dialog class="image-viewer" id="{viewer}" aria-labelledby="{caption}">
          <div class="viewer-toolbar">
            <p id="{caption}">{esc(alt)}</p>
            <div class="viewer-controls">
              <button type="button" class="viewer-zoom" aria-label="{full_size}" title="{full_size}" aria-pressed="false" hidden>100%</button>
              <a class="viewer-close" href="#{thumb}"><span aria-hidden="true">×</span>{close}</a>
            </div>
          </div>
          <div class="viewer-frame" tabindex="0" role="region" aria-label="{esc(alt)}"><img src="{url}" loading="lazy" alt="{esc(alt)}"></div>
        </dialog>'''

    def lab_button(self, app):
        label = self.t("Открыть демо клиента", "Open client demo") if app == "client" else self.t("Открыть демо Monitor", "Open Monitor demo")
        return f'<a class="button lab-entry" href="{self.link(app)}">{self.icon("circle-play")}{label}</a>'

    def lesson_controls(self):
        t = self.t
        picker_label = t("Выбрать сценарий", "Choose a lesson")
        groups = (
            ("client", t("Клиент Windows", "Windows client"), (
                ("tasks", t("Настроить задание и подключить клиент к Monitor", "Set up a backup task and connect to Monitor")),
            )),
            ("monitor", "CUSTOS Monitor", (
                ("connect", t("Подключить учебную машину", "Connect a sample machine")),
                ("updates", t("Загрузить пакет обновления", "Download an update package")),
                ("optimization/calendar", t("Подобрать и применить время запуска", "Arrange and apply backup start times")),
                ("templates", t("Применить шаблон задания к машине", "Apply a task template to a machine")),
            )),
        )
        options = []
        for app, heading, lessons in groups:
            buttons = "".join(
                f'<button type="button" data-lesson-app="{app}" data-lesson-view="{view}">{esc(label)}</button>'
                for view, label in lessons
            )
            options.append(f'<div class="demo-lesson-group" role="group" aria-labelledby="lessons-{app}"><strong id="lessons-{app}">{esc(heading)}</strong>{buttons}</div>')
        return f'''<div class="demo-tutorial-split">
        <button type="button" class="lab-button demo-tutorial" id="lab-tutorial">{self.icon("book-open")}{t("Обучение","Tutorial")}</button>
        <details id="lab-lessons"><summary aria-label="{picker_label}" title="{picker_label}" aria-controls="lab-lesson-options">
        {self.icon("chevron-right")}</summary><div id="lab-lesson-options">{"".join(options)}</div></details></div>'''

    def lab(self):
        t = self.t
        default = self.route if self.route in PRODUCTS else "client"
        # Both modules are present on every entry so the portable copy shares its in-memory workspace.
        return f'''<div class="lab-page" id="workspace" data-default-app="{default}" data-assets="{self.assets}">
        <div class="demo-toolbar">
        <h1 class="demo-heading">{t("Демостенд","Demo workspace")}</h1>
        <nav class="lab-switch" aria-label="{t("Приложения демостенда","Demo applications")}">
        <a href="{self.link("client")}" data-lab-app="client">{self.icon("laptop")}{t("Клиент Windows","Windows client")}</a>
        <a href="{self.link("monitor")}" data-lab-app="monitor">{self.icon("panels-top-left")}Monitor</a></nav>
        <div class="demo-controls">
        {self.lesson_controls()}
        <button type="button" class="lab-button lab-reset" id="lab-reset">{self.icon("rotate-ccw")}{t("Сбросить демо","Reset demo")}</button></div></div>
        <div class="lab-desktop">
        <div class="lab-frame"><aside class="lab-rail"><p id="lab-product"></p><button id="lab-nav-toggle" type="button" aria-controls="lab-nav" aria-expanded="false">{self.icon("menu")}<span>{t("Разделы","Sections")}</span><strong id="lab-current-section"></strong></button><nav id="lab-nav" aria-label="{t("Разделы приложения","Application sections")}"></nav></aside>
        <section class="lab-work" aria-labelledby="lab-view-title"><span class="lab-sr" id="lab-view-title">{t("Задания","Tasks")}</span><div id="lab-panel"></div>
        <noscript><p>{t("Для работы демостенда включите JavaScript в браузере.","Enable JavaScript in your browser to use the demo workspace.")}</p></noscript></section></div></div>
        <div class="demo-footnote">
        <p><span>{t("Учебные данные","Sample data")}</span><span id="lab-save-hint"></span></p>
        <details class="demo-practice"><summary>{t("Короткие упражнения","Quick exercises")}</summary><ul>
        <li><a href="{self.link("client/practice")}">{t("Восстановить вчерашний файл","Restore yesterday’s file")}</a></li>
        <li><a href="{self.link("monitor/practice")}">{t("Разнести задания на одном NAS","Reschedule backups on one NAS")}</a></li>
        </ul></details></div>
        <p id="lab-announcement" class="lab-sr" role="status" aria-live="polite"></p>
        <dialog id="lab-reset-dialog" aria-labelledby="lab-reset-title"><h2 id="lab-reset-title">{t("Вернуть исходные демоданные?","Restore the original sample data?")}</h2>
        <p>{t("Созданные вами задания, запуски и восстановленные файлы исчезнут из демо клиента и Monitor в этом браузере.","This clears the tasks, runs and restored files you created in both demos in this browser.")}</p>
        <form method="dialog" class="lab-dialog-actions"><button class="lab-button" value="cancel" autofocus>{t("Отмена","Cancel")}</button>
        <button class="lab-button is-primary" value="reset">{t("Сбросить демо","Reset demo")}</button></form></dialog>
        </div>'''

    def getting_started(self):
        slug = "windows-smb-nas"
        guide = GUIDE_BY_SLUG[slug][self.lang]
        return f'<a class="guide-row" href="{self.link("guides/"+slug)}">{self.icon("book-open")}<div><h3>{esc(guide["title"])}</h3><p>{esc(guide["intro"])}</p></div></a>'

    def home(self):
        t = self.t
        demos = []
        for route, name, heading, desc, visual in [
            ("client", t("CUSTOS Клиент","CUSTOS Client"),t("Открыть клиент","Open the client"),t("Создайте задание и восстановите копию на выбранную дату в отдельную папку.","Create a task and restore a dated backup to a separate folder."),"files"),
            ("monitor","CUSTOS Monitor",t("Открыть Monitor","Open Monitor"),t("Найдите запуск своей машины и разведите задания на одном NAS.","Find your machine’s run and space out backups writing to the same NAS."),"bars")]:
            art = self.icon("file-spreadsheet") if visual == "files" else "<b></b><b></b><b></b>"
            demos.append(f'<a class="demo-card" href="{self.link(route)}"><span class="mini {visual}">{art}</span><div><span class="caption">{name}</span><h3>{heading}</h3><p>{desc}</p></div></a>')
        site_desc=t("Клиент записывает копии прямо в выбранное хранилище. Одно задание может писать в несколько назначений за один запуск.","The agent writes backups directly to your storage. A single task can write to several destinations in the same run.")
        return f'''
        <section class="hero"><div class="hero-wrap"><div class="hero-illustration"><img src="{self.assets}archive.webp" alt="" fetchpriority="high"></div>
        <div class="hero-copy"><div class="platforms">Windows <b>·</b> macOS <b>·</b> Linux</div>
        <h1>{t("Резервные копии","Backups")}<br><em>{t("на вашем<br> хранилище.","on your<br> own storage.")}</em></h1>
        <p>{t("Сохраняйте файлы на NAS, диск или в S3. Восстанавливайте нужную версию на выбранную дату.","Back up to a NAS, a drive or S3. Restore the version you need from a date you choose.")}</p>
        <div class="actions">{self.button(t("Скачать клиент","Download client"),"downloads","hero-button","download")}<a class="hero-link" href="{self.link('client')}">{self.icon("circle-play")}{t("Открыть демостенд","Open demo workspace")}</a></div></div>
        <div class="license-tag">{t("Открытый код","Open source")} · GPLv3</div></div></section>
        <section id="demos" class="wrap block"><div class="section-title"><h2>{t("Попробуйте в браузере","Try it in your browser")}</h2><p>{t("Без установки и регистрации","No install or sign-up")}</p></div><div class="demo-grid">{"".join(demos)}</div></section>
        <section class="lightband"><div class="wrap product"><div class="product-copy"><span class="eyebrow">{t("Клиент","Client")}</span><h2>{t("Одна машина или целый парк","One machine or a whole fleet")}</h2><p>{site_desc}</p>
        <ul class="feature-list"><li>{self.icon("hard-drive")}{t("Локальный диск, USB, сетевая папка","Local disks, USB drives and SMB shares")}</li><li>{self.icon("cloud")}{t("S3, SFTP, WebDAV и облачные диски","S3, SFTP, WebDAV and cloud drives")}</li><li>{self.icon("history")}{t("Расписание, глубина хранения и проверка копий","Schedules, retention and backup verification")}</li></ul>
        {self.button(t("Настроить копию на NAS","Set up a NAS backup"),"guides/windows-smb-nas","textlink")}</div>{self.shot("client-main-window",t("Клиент CUSTOS для Windows со списком заданий и их состоянием","CUSTOS for Windows showing backup tasks and their status"))}</div></section>
        <section class="wrap product reverse"><div class="product-copy"><span class="eyebrow">CUSTOS Monitor</span><h2>{t("Какие копии состоялись за ночь?","Which backups ran last night?")}</h2>
        <p>{t("Своя панель показывает историю запусков, пропуски и результаты проверок. Календарь помогает увидеть, когда несколько машин одновременно пишут на один NAS.","Your self-hosted dashboard shows completed runs, missed backups and verification results. Its calendar reveals when several machines write to the same NAS.")}</p>
        <p>{t("Файлы идут в назначение напрямую. Клиенты сами подключаются к Monitor и передают сведения о заданиях.","Files go directly to their destinations. Agents connect to Monitor to report task status.")}</p>
        {self.button(t("Открыть CUSTOS Monitor","Open CUSTOS Monitor"),"monitor","textlink")}</div>{self.shot("site-dashboard",t("Главная страница Monitor с историей запусков","Monitor dashboard with run history"))}</section>
        <section class="lightband"><div class="wrap block"><h2>{t("С чего начать","Getting started")}</h2><div class="guide-list">{self.getting_started()}</div></div></section>{self.capabilities()}'''

    def capabilities(self):
        t = self.t
        items = [
            (t("Как хранить несколько поколений копий?","How do I keep older backups?"), t("В клиенте Windows можно ограничить хранение по числу копий или по возрасту, а также выбрать схему GFS с дневными, недельными и месячными копиями. Зависимые копии удаляются наборами.", "On Windows, keep backups by count or age, or use GFS to retain daily, weekly and monthly copies. Dependent backups are removed as a set.")),
            (t("Можно ли сжать и проверить архив?","Can I compress and verify archives?"),t("Клиент Windows поддерживает ZIP и 7z, шифрование AES-256 и проверку новых и сохранённых копий. Для 7z можно подобрать число потоков и словарь под доступную память.", "The Windows client supports ZIP and 7z, AES-256 encryption, and verification of new and stored backups. You can tune the 7z thread count and dictionary to fit available memory.")),
            (t("Что с открытыми файлами и базами данных?","What about open files and databases?"),t("На Windows снимок VSS позволяет читать открытые файлы. Для MySQL, MariaDB и PostgreSQL предусмотрены дампы баз. При настройке укажите соответствующий тип источника и проверьте восстановление.", "On Windows, VSS snapshots allow the agent to read open files. Database dumps are available for MySQL, MariaDB and PostgreSQL. Choose the appropriate source type and verify recovery.")),
            (t("Когда нужен Monitor?","When do I need Monitor?"),t("На Windows, macOS и Linux Desktop задания можно настроить локально. Monitor объединяет результаты машин, может уведомлять через Telegram и почту и позволяет управлять заданиями при наличии разрешения. Для настройки заданий Linux-агента без графической оболочки используется Monitor.", "Set up tasks locally on Windows, macOS and Linux Desktop. Monitor brings machine results together, can alert via Telegram and email, and lets you manage tasks when authorized. Use Monitor to configure tasks on a headless Linux agent."))
        ]
        return '<section class="wrap block faq"><h2>'+t("Возможности CUSTOS","What CUSTOS can do")+'</h2>'+''.join('<details><summary>'+q+'</summary><p>'+answer+'</p></details>' for q,answer in items)+'</section>'

    def tour(self):
        t = self.t
        return f'''<section class="tour" aria-label="{t("Обучение","Guided tour")}"><div class="tour-start">{self.icon("mouse-pointer-click")}<span>{t("Можно пробовать самостоятельно или пройти сценарий с подсказками.","Explore freely or follow the guided walkthrough.")}</span><button class="outline" id="start-tour">{t("Пройти обучение","Start tutorial")}</button></div><div id="tour-panel" hidden><div class="tour-line"><strong id="tour-count"></strong><button class="textlink" id="end-tour">{t("Выйти из обучения","Exit tutorial")}</button></div><p id="tour-copy" aria-live="polite"></p><button class="outline" id="finish-tour" hidden>{t("Завершить","Finish")}</button></div></section>'''

    def demo(self, client):
        t = self.t
        title = t("Верните вчерашний файл.","Recover yesterday’s file.") if client else t("Три машины. Один NAS.","Three machines. One NAS.")
        desc = t("В этом упражнении в каждой копии одна смета. Сравните суммы, выберите вчерашнюю копию и восстановите её в другую папку.","Each backup in this exercise contains one estimate. Compare the totals, choose yesterday’s backup and restore it to a separate folder.") if client else t("Два задания пишут одновременно. Передвиньте одно из них, оставив между запусками десять минут после окончания предыдущего.","Two backups overlap. Move a task to leave ten minutes between the end of one backup and the start of the next.")
        bar = t("Восстановление копии","Restore a backup") if client else t("Подбор времени","Schedule planner")
        product = t("CUSTOS Клиент","CUSTOS Client") if client else "CUSTOS Monitor"
        return f'''<div class="wrap inner"><div class="intro"><span class="eyebrow">{product}</span><h1>{title}</h1><p>{desc}</p><div class="lab-product-entry">{self.lab_button("client" if client else "monitor")}<small>{t("Полное демо с сохранением в браузере","Full demo, saved in your browser")}</small></div></div>{self.tour()}
        <section class="window" id="demo" data-demo="{'client' if client else 'monitor'}"><div class="windowbar"><span>{self.icon("history" if client else "calendar-range")}{bar}</span><span class="sample">{t("Демоданные","Sample data")}</span></div>{self.client() if client else self.monitor()}</section>
        <div class="below"><a class="textlink" href="{self.link('monitor' if client else 'client')}">{t("Демо Monitor","Try Monitor") if client else t("Демо клиента","Try the client")}</a>{self.button(t("Скачать CUSTOS","Download CUSTOS"),"downloads","textlink","download")}</div></div>'''

    def client(self):
        t = self.t
        versions = "".join(f'<button data-version="{i}" aria-pressed="{str(i==0).lower()}">{self.icon("history")}<span>{day}<small>{when} · 09:00</small></span></button>' for i,(day,when) in enumerate(zip(t(["3 декабря","2 декабря","1 декабря"],["3 December","2 December","1 December"]),t(["Сегодня","Вчера","Вторник"],["Today","Yesterday","Tuesday"]))))
        return f'''<div class="recovery"><aside><h3>{t("Копии на NAS","Backups on NAS")}</h3><div class="versions">{versions}</div></aside><div class="file">
        <p class="crumb">{self.icon("folders")}{t("Документы / Тендер","Documents / Tender")}</p>
        <div class="dochead"><span class="docmark">{self.icon("file-spreadsheet")}</span><div><h2>{t("Смета.xlsx","Estimate.xlsx")}</h2><p id="version-date">09:00</p></div></div>
        <table class="estimate"><caption>{t("Сводка сметы","Estimate summary")}</caption><thead><tr><th>{t("Статья","Item")}</th><th>{t("Сумма, ₽","Amount, ₽")}</th></tr></thead><tbody><tr><td>{t("Материалы","Materials")}</td><td id="materials">184 500</td></tr><tr><td>{t("Работа","Labour")}</td><td id="labour">76 000</td></tr></tbody><tfoot><tr><th>{t("Итого","Total")}</th><td id="total">260 500</td></tr></tfoot></table>
        <button class="button" id="restore">{self.icon("folder-output")}{t("Восстановить в другую папку","Restore to another folder")}</button><div id="recovered" aria-live="polite"></div></div></div>'''

    def monitor(self):
        t = self.t
        machines = t(["Бухгалтерия","Проектный отдел","Файловый сервер"],["Accounts","Design team","File server"])
        tasks = t(["Документы","Чертежи","Общие папки"],["Documents","Drawings","Shared folders"])
        rows = "".join(f'<div class="machine"><div class="machine-name"><strong>{m}</strong><small>{tasks[i]}</small></div><div class="lane"><span class="bar" aria-hidden="true"></span><input type="range" min="0" max="{360-duration}" value="{start}" step="5" aria-label="{m}"></div></div>' for i,(m,duration,start) in enumerate(zip(machines,[90,60,50],[60,105,230])))
        return f'''<div class="planner"><div class="planner-head"><div class="storage">{self.icon("server")}<span>NAS-01<small>{t("Ночное окно","Backup window")} · 22:00–04:00</small></span></div><button class="outline" id="arrange">{self.icon("wand-sparkles")}{t("Расставить","Arrange tasks")}</button></div>
        <div class="ruler"><span></span><div><span>22:00</span><span>00:00</span><span>02:00</span><span>04:00</span></div></div>{rows}
        <div class="planner-status"><span id="overlap" role="status"></span><button class="textlink" id="reset">{self.icon("rotate-ccw")}{t("Сбросить","Reset")}</button></div>
        <div class="apply-line"><button class="button" id="apply" disabled>{t("Применить в демо","Apply in demo")}</button><span id="saved" aria-live="polite"></span><button class="textlink" id="undo" hidden>{t("Отменить","Undo")}</button></div></div>'''

    def downloads(self):
        t = self.t
        groups = []
        for group in DOWNLOADS["groups"]:
            variants=[]
            for v in group["variants"]:
                files=[]
                for f in v["files"]:
                    size = f["size"]/1048576
                    size_text = f'{size:.1f} {t("МБ","MB")}' if size>=1 else f'{round(f["size"]/1024)} {t("КБ","KB")}'
                    files.append(f'<a class="package" href="{esc(f["url"])}">{self.icon("download")}<span>{esc(f["label"][self.lang])}</span><small>{size_text}</small></a>')
                # When architectures ship separately, older rows carry their version in the ID.
                edition = v["id"].removesuffix("-" + v["version"])
                install_slug, _, anchor = INSTALL_GUIDES[edition].partition("#")
                install_url = self.link("guides/" + install_slug) + ("#" + anchor if anchor else "")
                variants.append(f'<article class="download-row" id="{esc(v["id"])}"><div><h3>{esc(v["label"][self.lang])}</h3><a class="release" href="{esc(v["releaseUrl"])}">v{esc(v["version"])}</a></div><div class="package-list">{"".join(files)}<div class="package-meta"><a href="{esc(install_url)}">{t("Установка","Installation")}</a><a href="{esc(v["checksumsUrl"])}">SHA256SUMS</a></div></div></article>')
            groups.append(f'<section class="group" id="{group["id"]}"><h2>{esc(group["label"][self.lang])}</h2>{"".join(variants)}</section>')
        jump="".join(f'<a href="#{g["id"]}">{esc(g["label"][self.lang])}</a>' for g in DOWNLOADS["groups"])
        return f'<div class="wrap inner"><div class="intro"><span class="eyebrow">CUSTOS</span><h1>{t("Скачать CUSTOS","Download CUSTOS")}</h1><p>{t("Выберите агент для компьютера или Monitor для своего сервера. Все файлы ведут на стабильные выпуски GitHub.","Choose an agent for your computer or Monitor for your server. Files come from stable GitHub releases.")}</p></div><nav class="jump" aria-label="{t("Платформы","Platforms")}">{jump}</nav>{"".join(groups)}</div>'

    def handbook_page(self):
        if self.route == "guides":
            search = {}
            for guide in GUIDES:
                sections = {}
                for section in guide[self.lang]["sections"]:
                    table = section.get("table", {})
                    fields = [
                        *section.get("paragraphs", []), *section.get("steps", []),
                        *section.get("bullets", []), section.get("note", ""), section.get("code", ""),
                        *table.get("headers", []), *(cell for row in table.get("rows", []) for cell in row),
                    ]
                    sections[section["id"]] = [section["title"], " ".join(fields)]
                search[guide["slug"]] = sections
            payload = json.dumps(search, ensure_ascii=False, separators=(",", ":")).replace("<", chr(92) + "u003c")
            return render_library(self, GUIDES) + f'<script type="application/json" id="guide-index">{payload}</script>'
        return render_article(self, GUIDE_BY_SLUG[self.route.split("/")[1]], GUIDES)

    def render(self, site_url):
        t = self.t
        labels = {"":t("Обзор","Overview"),"client":t("Клиент","Client"),"monitor":"Monitor","guides":t("Руководства","Guides"),"downloads":t("Скачать","Downloads")}
        titles = {"":t("Резервное копирование для Windows, macOS и Linux","Backup for Windows, macOS and Linux"),"monitor":t("Демостенд CUSTOS Monitor","CUSTOS Monitor demo"),"client":t("Демостенд клиента для Windows","Windows client demo"),"guides":labels["guides"],"downloads":labels["downloads"]}
        descriptions = {"":t("Копируйте файлы на своё хранилище. Попробуйте клиент CUSTOS и панель Monitor онлайн.","Back up files to your own storage. Explore the CUSTOS client and self-hosted Monitor in your browser."),"client":t("Создайте задание, запустите копирование и восстановите набор файлов в демоверсии клиента CUSTOS для Windows.","Create a task, run a sample backup and restore the backup set in the Windows client demo."),"monitor":t("Откройте отчёты машин и подберите время записи на общий NAS в учебной панели CUSTOS Monitor.","Review machine reports and reschedule backups to a shared NAS in the CUSTOS Monitor demo."),"downloads":t("Стабильные установщики клиентов CUSTOS и Monitor с контрольными суммами.","Stable CUSTOS backup agent and Monitor installers with checksums."),"guides":t("Как установить CUSTOS, настроить и проверить резервные копии, восстановить файлы и управлять заданиями в Monitor.", "Install CUSTOS, configure and verify backups, recover files and manage tasks in Monitor.")}
        titles["client/practice"] = t("Упражнение по восстановлению файла","File recovery exercise")
        titles["monitor/practice"] = t("Упражнение по подбору времени","Backup scheduling exercise")
        descriptions["client/practice"] = t("Восстановите вчерашнюю копию в отдельную папку и сверьте сумму в смете.","Restore yesterday’s backup to a separate sample folder and check the estimate.")
        descriptions["monitor/practice"] = t("Разведите задания трёх машин на одном NAS.","Reschedule backups from three machines sharing one NAS.")
        titles["demo"] = t("Демостенд клиента и Monitor","Client and Monitor demo workspace")
        descriptions["demo"] = t("Задайте время копирования, восстановите копию и подключите учебный клиент к Monitor. Проверьте новое расписание задания в обоих приложениях.","Schedule a backup, restore a copy and connect the sample client to Monitor. Check the same task’s schedule in both apps.")
        for g in GUIDES:
            titles["guides/"+g["slug"]]=g[self.lang]["title"]
            descriptions["guides/"+g["slug"]]=g[self.lang]["intro"]
        title=esc(titles[self.route])+" · CUSTOS"
        desc=esc(descriptions[self.route])
        def canonical(lang):
            return site_url.rstrip("/")+"/"+lang+"/"+(self.route+"/" if self.route else "")
        meta=""
        if site_url:
            meta=f'<link rel="canonical" href="{esc(canonical(self.lang))}"><meta property="og:url" content="{esc(canonical(self.lang))}"><meta property="og:image" content="{esc(site_url.rstrip("/")+"/assets/archive.webp")}">'
            meta+="".join(f'<link rel="alternate" hreflang="{lang}" href="{esc(canonical(lang))}">' for lang in LANGS)
        nav=[]
        for route in ["","client","monitor","guides"]:
            current = ' aria-current="page"' if route == self.route.split("/")[0] else ""
            product = f' data-site-product="{route}"' if route in PRODUCTS else ""
            nav.append(f'<a href="{self.link(route)}"{current}{product}>{labels[route]}</a>')
        other = "en" if self.lang=="ru" else "ru"
        if not self.route:
            body = self.home()
        elif self.route == "downloads":
            body = self.downloads()
        elif self.route in LAB_ROUTES:
            body = self.lab()
        elif self.route.endswith("/practice"):
            body = self.demo(self.route == "client/practice")
        else:
            body = self.handbook_page()
        scripts = ["gallery.js"] if not self.route else ["demos.js"] if self.route.endswith("/practice") else []
        extra_css = ""
        if self.route.split("/")[0] == "guides":
            scripts = ["handbook.js"]
            if self.route in ("guides/compression-verification", "guides/restore-files"):
                scripts.append("gallery.js")
            extra_css = f'<link rel="stylesheet" href="{self.assets}handbook.css">'
        if self.route in LAB_ROUTES:
            scripts = ["lab-store.js", f"monitor-locale-{self.lang}.js", "lab-client-material.js",
                       "lab-task-editor.js", "lab-client.js", "lab-monitor.js", "lab-management-release.js",
                       "lab-management.js", "lab-monitor-fields.js", "lab-monitor-frame.js", "lab-shell.js", "demo-entry.js"]
            styles = ["lab", "monitor-release", "lab-product-shell", "lab-client", "lab-task-editor",
                      "lab-monitor", "lab-management", "demo-entry"]
            extra_css = "".join(f'<link rel="stylesheet" href="{self.assets}{name}.css">' for name in styles)
            symbols = "".join(f'<template id="lab-icon-{path.stem}">{self.icon(path.stem)}</template>' for path in sorted((ROOT/"assets/icons").glob("*.svg")))
            # Local files cannot load an external SVG symbol sheet consistently across browsers.
            monitor_icons = (ROOT / "assets/monitor/icons.svg").read_text(encoding="utf-8")
            symbols += monitor_icons.replace("<svg ", '<svg aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden" ', 1)
            catalog = [
                dict(id=v["id"], label=v["label"][self.lang], version=v["version"], releaseUrl=v["releaseUrl"],
                     files=[dict(name=f["name"], url=f["url"]) for f in v["files"]])
                for group in DOWNLOADS["groups"] for v in group["variants"]
            ]
            payload = json.dumps(catalog,ensure_ascii=False).replace("<", chr(92) + "u003c")
            body += symbols + f'<script id="lab-catalog" type="application/json">{payload}</script>'
        script_tags = "".join(f'<script src="{self.assets}{name}" defer></script>' for name in scripts)
        doc = self.link("guides")
        return f'''<!doctype html>
<html lang="{self.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{title}</title><meta name="description" content="{desc}"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:type" content="website">{meta}<meta name="theme-color" content="#0a1020"><link rel="icon" href="{self.assets}custos.svg"><link rel="stylesheet" href="{self.assets}style.css">{extra_css}</head>
<body><a class="skip" href="#main">{t("К содержанию","Skip to content")}</a><header><div class="wrap top"><a class="brand" href="{self.link()}"><img src="{self.assets}custos.svg" width="31" height="31" alt="">CUSTOS</a>
<nav aria-label="{t("Разделы сайта","Site navigation")}">{"".join(nav)}</nav><div class="top-end"><a class="locale" lang="{other}" hreflang="{other}" aria-label="{t("English","Русский")}" href="{self.link(self.route,other)}">{other.upper()}</a>{self.button(t("Скачать","Download"),"downloads","nav-dl","download")}</div></div></header>
<main id="main">{body}</main>
<footer><div class="wrap foot"><a class="brand" href="{self.link()}"><img src="{self.assets}custos.svg" width="23" height="23" alt="">CUSTOS</a><div><a href="{doc}">{t("Документация","Documentation")}</a><a href="{REPO}/blob/main/PRIVACY.md">{t("Конфиденциальность","Privacy")}</a><a href="{REPO}">GitHub</a></div></div></footer>
{script_tags}</body></html>'''


def build(base, output=OUT, offline=False):
    output.mkdir(exist_ok=True)
    shutil.copytree(ROOT/"assets", output/"assets", dirs_exist_ok=True)
    for lang in LANGS:
        # An incremental build can outlive a published chapter. Retire only pages
        # written by this generator, leaving other files in a custom output alone.
        for prior in (output / lang / "guides").glob("*/index.html"):
            if (prior.parent.name not in GUIDE_BY_SLUG and not prior.is_symlink()
                    and prior.resolve().is_relative_to(output.resolve())):
                markup = prior.read_text(encoding="utf-8")
                if ' · CUSTOS</title>' not in markup or 'href="../../../assets/custos.svg"' not in markup:
                    continue
                prior.unlink()
                if not any(prior.parent.iterdir()):
                    prior.parent.rmdir()
        for route in ROUTES:
            dest=output/lang/route/"index.html"
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_text(Page(lang, route, offline).render(base),encoding="utf-8")
    entry = "index.html" if offline else ""
    (output/"index.html").write_text(f'<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="0;url=./ru/{entry}"><title>CUSTOS</title></head><body><a href="./ru/{entry}">Русский</a> · <a href="./en/{entry}">English</a></body></html>',encoding="utf-8")
    if base:
        urls=[base.rstrip("/")+"/"+lang+"/"+(route+"/" if route else "") for lang in LANGS for route in ROUTES]
        (output/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+"".join("<url><loc>"+esc(u)+"</loc></url>" for u in urls)+"</urlset>")
    elif (output/"sitemap.xml").exists():
        (output/"sitemap.xml").unlink()
    (output/"robots.txt").write_text("User-agent: *\nAllow: /\nSitemap: "+base.rstrip("/")+"/sitemap.xml\n" if base else "User-agent: *\nDisallow: /\n")
    (output/".nojekyll").touch()


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--site-url",default=os.getenv("SITE_URL",""),help="Public HTTPS base including the Pages repository path")
    parser.add_argument("--offline-output", type=Path, help="Build a portable copy for file:// in this directory")
    args=parser.parse_args()
    if args.offline_output and args.site_url:
        parser.error("--offline-output and --site-url select different publication formats")
    build(args.site_url, args.offline_output or OUT, bool(args.offline_output))
