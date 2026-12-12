"""Static, bilingual guide library and reading layouts."""

import json
import re
from html import escape
from urllib.parse import urlsplit


GROUPS = {
    "client": ("Клиент Windows", "Windows client", "laptop"),
    "platforms": ("macOS и Linux", "macOS and Linux", "panels-top-left"),
    "storage": ("Хранилища и базы данных", "Storage and databases", "database"),
    "monitor": ("CUSTOS Monitor", "CUSTOS Monitor", "server"),
}
MARKUP = re.compile(r"`([^`\n]+)`|\*\*([^*\n]+)\*\*")
RELEASE_REFERENCE = re.compile(r"\{\{([^{}]+)\}\}")
FIGURES = {
    ("compression-verification", "memory"): (
        "compression",
        "Оценка памяти для 7z находится под настройками словаря и потоков сжатия.",
        "The 7z memory estimate appears below the dictionary and thread settings.",
    ),
    ("restore-files", "destination"): (
        "restore",
        "В окне восстановления выберите дату копии, папку для восстановления и действие для существующих файлов.",
        "Choose a backup date, a restore destination and what to do with existing files.",
    ),
}
LESSON_LINKS = {
    ("windows-install", "first-check"): ("backup", "Создать первое задание", "Create your first task"),
    ("connect-machines", "desktop"): ("connect", "Подключить OFFICE-PC к Monitor", "Connect OFFICE-PC to Monitor"),
    ("monitor-updates", "deploy"): ("updates", "Обновить клиент OFFICE-PC", "Update the OFFICE-PC client"),
    ("restore-files", "destination"): ("restore", "Восстановить копию и проверить Notes.txt", "Restore a backup and check Notes.txt"),
    ("storage-destinations", "choose"): ("storage", "Сделать копию в двух местах", "Back up to two places"),
    ("monitor-optimization", "arrange"): ("planner", "Распределить задания на одном NAS", "Space out backups to one NAS"),
    ("monitor-operations", "missed"): ("missed", "Проверить пропущенный запуск", "Review a missed backup"),
    ("monitor-operations", "volume"): ("volume", "Сравнить объёмы копий", "Compare backup sizes"),
    ("monitor-operations", "space"): ("space", "Проверить свободное место на диске", "Check free disk space"),
}
SEE_ALSO = {
    ("windows-install", "first-check"): ("move-tasks", "Перенести задания с прежнего компьютера", "Bring tasks over from the old computer"),
    ("windows-smb-nas", "share"): ("path-checks", "Проверить длину путей на NAS", "Check path lengths on the NAS"),
    ("backup-schedule", "times"): ("monitor-optimization", "Разнести задания в календаре Monitor", "Space out tasks in Monitor’s calendar"),
    ("restore-files", "find"): ("cloud-drives", "Найти копии на облачном диске", "Find backups on a cloud drive"),
    ("storage-destinations", "cloud"): ("cloud-drives", "Подключить Google Диск, Яндекс Диск или Dropbox", "Connect Google Drive, Yandex Disk or Dropbox"),
    ("linux-server", "restore"): ("linux-restore", "Запустить восстановление из Monitor", "Start a restore from Monitor"),
    ("connect-machines", "approve"): ("monitor-wall", "Вывести сводку на настенный экран", "Set up a wall screen"),
}
INSTALLERS = {
    ("windows-install", "edition"): ("windows-x64", "Скачать клиент для Windows", "Download the Windows client"),
    ("windows-install", "legacy"): ("windows-legacy", "Скачать клиент Legacy", "Download the Legacy client"),
    ("macos-install", "installer"): ("macos-universal", "Скачать установщик для macOS", "Download the macOS installer"),
    ("linux-desktop", "package"): ("linux-desktop", "Скачать пакеты Linux Desktop", "Download Linux Desktop packages"),
    ("linux-server", "prepare"): ("linux-headless", "Скачать Linux-агент", "Download the Linux agent"),
    ("monitor-windows", "installer"): ("monitor-windows", "Скачать Monitor для Windows", "Download Monitor for Windows"),
    ("monitor-linux", "platform"): ("monitor-linux", "Скачать Monitor для Linux", "Download Monitor for Linux"),
}


def load_guides(directory, downloads):
    """Resolve {{name:file-id}} and {{version:file-id}} against the file's own release."""
    references = {}
    for group in downloads["groups"]:
        for variant in group["variants"]:
            for asset in variant["files"]:
                references["name:" + asset["id"]] = asset["name"]
                references["version:" + asset["id"]] = variant["version"]

    def resolve(value):
        if isinstance(value, str):
            return RELEASE_REFERENCE.sub(lambda match: references[match[1]], value)
        if isinstance(value, list):
            return [resolve(item) for item in value]
        if isinstance(value, dict):
            return {key: resolve(item) for key, item in value.items()}
        return value

    guides = []
    for book in ("desktop", "platforms", "monitor", "operations", "remote"):
        path = directory / f"{book}.json"
        try:
            guides.extend(resolve(json.loads(path.read_text(encoding="utf-8"))))
        except KeyError as error:
            raise ValueError(f"{path}: unknown download reference {error}") from error
    return guides


def inline(text):
    """Render the two inline styles used in the reviewed manual text."""
    parts = []
    end = 0
    for match in MARKUP.finditer(text):
        parts.append(escape(text[end:match.start()]))
        if match[1] is not None:
            parts.append(f"<code>{escape(match[1])}</code>")
        else:
            parts.append(f"<strong>{escape(match[2])}</strong>")
        end = match.end()
    parts.append(escape(text[end:]))
    return "".join(parts)


def group_name(page, group):
    ru, en, _ = GROUPS[group]
    return page.t(ru, en)


def guide_link(page, guide):
    return escape(page.link("guides/" + guide["slug"]))


def render_library(page, guides):
    t = page.t
    shortcuts = []
    collections = []

    for group, (_, _, icon) in GROUPS.items():
        chapters = [guide[page.lang] | {"slug": guide["slug"]}
                    for guide in guides if guide["group"] == group]
        if not chapters:
            continue
        name = escape(group_name(page, group))
        shortcuts.append(
            f'<li><a href="#group-{group}" data-guide-group-link="{group}" data-tone="{group}">'
            f'{page.icon(icon)}<span>{name}</span><small data-guide-count>{len(chapters)}</small></a></li>'
        )
        entries = []
        for chapter in chapters:
            entries.append(
                f'<li data-guide-item="{escape(chapter["slug"])}">'
                f'<a class="hb-entry" data-guide-link href="{guide_link(page, chapter)}"><div>'
                f'<h3>{inline(chapter["title"])}</h3><p>{inline(chapter.get("summary", chapter["intro"]))}</p>'
                f'<span class="hb-match" data-guide-match hidden></span></div>{page.icon("chevron-right")}</a></li>'
            )
        collections.append(
            f'<section class="hb-collection" data-guide-group="{group}" data-tone="{group}" '
            f'aria-labelledby="group-{group}"><h2 id="group-{group}">'
            f'<span class="hb-symbol">{page.icon(icon)}</span>{name}</h2>'
            f'<ul class="hb-entries">{"".join(entries)}</ul></section>'
        )

    query_label = t("Поиск по руководствам", "Search guides")
    return f'''<div class="hb hb-library">
        <div class="hb-band"><div class="wrap hb-library-head">
            <div><h1>{t("Руководства","Guides")}</h1>
            <p>{t("От первой копии на внешний диск до восстановления файлов и настройки CUSTOS Monitor.",
            "Make your first backup to an external drive, restore files and set up CUSTOS Monitor.")}</p></div>
            <form class="hb-search" role="search" data-guide-search hidden>
                <label for="guide-query">{query_label}</label>
                <div class="hb-search-field"><span class="hb-glass" aria-hidden="true"></span>
                <input id="guide-query" name="q" type="search" placeholder="{t("Например, облачный диск","Try “cloud drive”")}" autocomplete="off">
                <button type="button" class="hb-clear" data-guide-clear hidden aria-label="{t("Очистить поиск","Clear search")}">×</button></div>
                <p class="hb-result" data-guide-results role="status" aria-live="polite"></p>
            </form>
        </div></div>
        <div class="wrap hb-library-body">
            <aside class="hb-sidebar">
                <nav class="hb-group-nav" aria-label="{t("Разделы руководства","Guide categories")}">
                    <h2>{t("Разделы","Categories")}</h2><ul>{"".join(shortcuts)}</ul>
                </nav>
                <nav class="hb-tools" aria-label="{t("С чего начать","Getting started")}">
                    <a href="{page.link('downloads')}#setup">{page.icon("download")}{t("Подобрать установщик","Choose an installer")}</a>
                    <a href="{page.link('recipes')}">{page.icon("book-open")}{t("Примеры настройки","Setup examples")}</a>
                    <a href="{page.link('try')}">{page.icon("circle-play")}{t("Попробовать в браузере","Try in your browser")}</a>
                </nav>
            </aside>
            <div class="hb-catalog">{"".join(collections)}</div>
        </div></div>'''


def section_body(page, section):
    content = [f"<p>{inline(text)}</p>" for text in section.get("paragraphs", [])]
    for key, tag in (("steps", "ol"), ("bullets", "ul")):
        if items := section.get(key):
            rows = "".join(f"<li>{inline(item)}</li>" for item in items)
            content.append(f'<{tag} class="hb-{key}">{rows}</{tag}>')
    if command := section.get("code"):
        content.append(
            f'<div class="hb-snippet"><pre class="hb-command" tabindex="0"><code>{escape(command)}</code></pre>'
            f'<button type="button" data-guide-copy hidden>{page.icon("copy")}'
            f'<span aria-live="polite">{page.t("Скопировать", "Copy")}</span></button></div>'
        )
    if table := section.get("table"):
        head = "".join(f'<th scope="col">{inline(item)}</th>' for item in table["headers"])
        rows = []
        for row in table["rows"]:
            cells = []
            for label, cell in zip(table["headers"], row, strict=True):
                compact = f'<span class="hb-cell-label" aria-hidden="true">{inline(label)}</span>'
                cells.append(f"<td>{compact}{inline(cell)}</td>")
            rows.append(f'<tr>{"".join(cells)}</tr>')
        content.append(
            f'<div class="hb-table" role="region" aria-labelledby="{escape(section["id"])}" tabindex="0">'
            f'<table><thead><tr>{head}</tr></thead><tbody>{"".join(rows)}</tbody></table></div>'
        )
    if note := section.get("note"):
        content.append(f'<aside class="hb-note"><p>{inline(note)}</p></aside>')
    return "".join(content)


def render_article(page, guide, guides):
    t = page.t
    content = guide[page.lang]
    group = guide["group"]
    name = escape(group_name(page, group))
    index_url = escape(page.link("guides"))
    toc = []
    sections = []
    for section in content["sections"]:
        anchor = escape(section["id"])
        title = inline(section["title"])
        key = (guide["slug"], section["id"])
        figure = ""
        if illustration := FIGURES.get(key):
            image, ru, en = illustration
            caption = t(ru, en)
            viewer = page.shot(image, caption, file=f"handbook/{image}-{page.lang}.webp")
            figure = f'<figure class="hb-figure">{viewer}<figcaption>{escape(caption)}</figcaption></figure>'
        installer = ""
        if package := INSTALLERS.get(key):
            variant, ru, en = package
            url = escape(page.link("downloads")) + "#" + variant
            installer = f'<p><a class="hb-package" href="{url}">{page.icon("download")}{t(ru, en)}</a></p>'
        practice = ""
        if lesson := LESSON_LINKS.get(key):
            course, ru, en = lesson
            practice = (
                f'<div class="hb-exercise"><a href="{escape(page.link("try"))}?lesson={course}">{page.icon("circle-play")}'
                f'<span><small>{t("Интерактивное обучение", "Interactive training")}</small>'
                f'<strong>{t(ru, en)}</strong></span>{page.icon("chevron-right")}</a></div>'
            )
        related = ""
        if reference := SEE_ALSO.get(key):
            slug, ru, en = reference
            url = escape(page.link("guides/" + slug))
            related = f'<p><a class="hb-package" href="{url}">{page.icon("book-open")}{t(ru, en)}</a></p>'
        toc.append(f'<li><a href="#{anchor}">{title}</a></li>')
        sections.append(
            f'<section class="hb-section" data-handbook-section="{anchor}" aria-labelledby="{anchor}">'
            f'<h2 id="{anchor}"><a href="#{anchor}">{title}</a></h2>'
            f'{section_body(page, section)}{figure}{installer}{related}{practice}</section>'
        )
    toc_list = f'<ul>{"".join(toc)}</ul>'
    toc_label = t("На этой странице", "On this page")
    chapter_nav = f'''<nav class="hb-toc hb-toc-wide" data-guide-toc aria-label="{toc_label}">
            <h2>{toc_label}</h2>{toc_list}</nav>
        <details class="hb-toc hb-toc-compact">
            <summary>{page.icon("list-checks")}{toc_label}{page.icon("chevron-right")}</summary>
            <nav data-guide-toc aria-label="{toc_label}">{toc_list}</nav></details>'''
    siblings = [entry for entry in guides if entry["group"] == group]
    position = next(i for i, entry in enumerate(siblings) if entry["slug"] == guide["slug"])
    neighbors = []
    for index, label in ((position - 1, t("Предыдущая глава", "Previous chapter")),
                         (position + 1, t("Следующая глава", "Next chapter"))):
        if 0 <= index < len(siblings):
            neighbor = siblings[index]
            neighbors.append(
                f'<a href="{guide_link(page, neighbor)}"><span>{label}</span>'
                f'<strong>{inline(neighbor[page.lang]["title"])}</strong></a>'
            )

    source = content["source"]
    parsed = urlsplit(source)
    if parsed.scheme != "https" or parsed.netloc != "github.com":
        raise ValueError(f'Unsupported source URL for {guide["slug"]}')
    source_label = t("Исходное руководство на GitHub", "Source manual on GitHub")
    return f'''<div class="hb hb-reader" data-tone="{group}"><div class="wrap">
        <nav class="hb-crumb" aria-label="{t("Навигация по руководству","Breadcrumb")}">
            <a href="{index_url}">{t("Руководства","Guides")}</a>{page.icon("chevron-right")}
            <a href="{index_url}#group-{group}">{name}</a>
        </nav>
        <div class="hb-read-layout">
            <div class="hb-article-head">
                <h1>{inline(content["title"])}</h1><p>{inline(content["intro"])}</p>
            </div>
            <aside class="hb-outline">{chapter_nav}</aside>
            <article class="hb-content" aria-label="{escape(content["title"])}">
                {"".join(sections)}
                <div class="hb-source"><a href="{escape(source)}">{page.icon("github")}{source_label}</a></div>
                <nav class="hb-related" aria-label="{t("Соседние главы","Adjacent chapters")}">{"".join(neighbors)}</nav>
            </article>
        </div></div></div>'''
