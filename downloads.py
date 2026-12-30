"""Render both release channels from one validated, offline catalog."""

from html import escape

from refresh_downloads import REPO, preview_variants, validate
from setup_picker import installation_url, render_picker


def file_size(page, size):
    if size >= 1048576:
        number = f"{size / 1048576:.1f}"
        return page.t(number.replace(".", ",") + " МБ", number + " MB")
    number = str(max(1, round(size / 1024)))
    return number + page.t(" КБ", " KB")


def download_row(page, variant, preview=False):
    lang, t = page.lang, page.t
    label = escape(variant["label"][lang])
    anchor = ("preview-" if preview else "") + variant["id"]
    installation = installation_url(page, variant, preview)

    packages, hashes = [], []
    for package in variant["files"]:
        name = escape(package["name"])
        text = escape(package["label"][lang])
        packages.append(f'''<a class="package" href="{escape(package["url"])}">
          {page.icon("download")}<span>{text}<span class="dl-name">{name}</span></span>
          <small>{file_size(page, package["size"])}</small></a>''')
        hashes.append(f'<dt>{name}</dt><dd><code>{package["sha256"]}</code></dd>')

    date = variant["publishedAt"][:10]
    return f'''<article class="download-row" id="{anchor}">
      <div><h3>{label}</h3>
        <a class="release" href="{escape(variant["releaseUrl"])}">{t("Выпуск", "Release")}
          v{variant["version"]} {page.icon("arrow-up-right")}</a>
        <time datetime="{date}">{date}</time>
      </div>
      <div class="package-list">{"".join(packages)}
        <div class="package-meta">
          <a href="{escape(installation)}">{t("Установка", "Installation")}</a>
          <a href="{escape(variant["checksumsUrl"])}">SHA256SUMS.txt</a>
        </div>
        <details class="dl-hashes">
          <summary>{t("Показать SHA-256", "Show SHA-256")}</summary>
          <dl>{"".join(hashes)}</dl>
        </details>
      </div>
    </article>'''


def preview_section(page, variants, history):
    t = page.t
    if variants:
        status = t("Для тестирования на отдельной машине. Сверьте платформу и архитектуру. "
                   "Если нужного пакета в списке нет, дождитесь следующей сборки.",
                   "For testing on a separate machine. Check the platform and architecture. "
                   "If your package is missing, wait for the next build.")
    else:
        status = t("В этом каталоге нет актуального проверенного пакета Preview. "
                   "Проверьте доступные версии и список изменений в истории выпусков на GitHub.",
                   "This catalog has no current, verified Preview package. "
                   "Check GitHub Releases for available versions and release notes.")
    packages = "".join(download_row(page, row, preview=True) for row in variants)
    return f'''<section id="preview" aria-labelledby="dl-preview-title">
      <div class="dl-heading">
        <h2 id="dl-preview-title">CUSTOS 2.0 Preview</h2>
        <span>{t("Тестовая версия", "Pre-release") if variants else t("Нет пакета в каталоге", "No package in this catalog")}</span>
      </div>
      <p>{status}</p>
      <p>{t("Выпуск 2.0.0 Preview от 21 декабря 2026 года", "The 2.0.0 Preview release of 21 December 2026")}
        (<code>client-v2.0.0</code>)
        {t("ещё не содержит мастера шаблонов и квитанций восстановления. Эти возможности появились в разработке позднее.",
           "does not include the template wizard or recovery receipts. Both features were developed later.")}</p>
      {packages}
      <div class="dl-actions">
        <a href="{page.link("v2/tour")}">{page.icon("circle-play")}{t("Пример работы", "Interactive tour")}</a>
        <a href="{page.link("v2/migration")}">{t("Подготовка к переходу", "Prepare to upgrade")}</a>
        {history}
      </div>
    </section>'''


def render_downloads(page, catalog):
    validate(catalog)
    t = page.t
    preview = list(preview_variants(catalog))
    preview_link = "CUSTOS 2.0 Preview" if preview else t("Статус Preview 2.0", "Preview 2.0 status")
    history = f'''<a href="{escape(catalog["releasesUrl"])}">{page.icon("history")}
      {t("История выпусков на GitHub", "Release history on GitHub")}</a>'''
    jumps, groups = [], []
    for group in catalog["groups"]:
        label = escape(group["label"][page.lang])
        jumps.append(f'<a href="#{group["id"]}">{label}</a>')
        rows = "".join(download_row(page, row) for row in group["variants"])
        groups.append(f'<section class="group" id="{group["id"]}"><h2>{label}</h2>{rows}</section>')

    verification = t("README.ru.md#проверка-скачанного-файла", "README.md#checking-a-download")
    return f'''<div class="wrap downloads inner">
      <div class="intro">
        <h1>{t("Скачать CUSTOS", "Download CUSTOS")}</h1>
        <p>{t("Для рабочего компьютера или сервера выберите стабильный выпуск. "
              "Подбор поможет найти нужные установщики на GitHub.",
              "Choose a stable release for your computer or production server. "
              "Use the picker to find the right installers on GitHub.")}</p>
      </div>
      <nav class="dl-actions dl-channels" aria-label="{t("Разделы загрузок", "Download sections")}">
        <a class="button" href="#packages">{page.icon("download")}{t("Стабильные версии", "Stable releases")}</a>
        <a class="outline" href="#preview">{preview_link}</a>
        {history}
      </nav>
      {render_picker(page, catalog)}
      <h2 id="packages">{t("Все стабильные сборки", "All stable downloads")}</h2>
      <p class="dl-support">{t("Проверьте ОС и архитектуру процессора. Если нужного пакета нет, дождитесь сборки для своей системы.",
                               "Check your OS and processor architecture. If your package is missing, wait for a build for your system.")}</p>
      <nav class="jump" aria-label="{t("Платформы", "Platforms")}">{"".join(jumps)}</nav>
      {"".join(groups)}
      {preview_section(page, preview, history)}
      <section id="verify" aria-labelledby="dl-verify-title">
        <h2 id="dl-verify-title">{t("Проверка загрузки", "Check your download")}</h2>
        <p>{t("Если прямая ссылка не работает, откройте страницу выпуска рядом с нужной платформой. "
              "В разделе Assets выберите файл с тем же именем. Перед установкой сравните его SHA-256 "
              "со строкой в SHA256SUMS.txt из этого выпуска. Если значения отличаются, не запускайте файл.",
              "If a direct link fails, open the release next to your platform. "
              "Under Assets, select the same filename. Before installing, compare its SHA-256 with the "
              "entry in SHA256SUMS.txt for that release. If they differ, do not run the file.")}</p>
        <div class="dl-actions">
          <a href="{REPO}/blob/main/{verification}">{t("Как проверить SHA-256", "How to check SHA-256")}</a>
          <a href="{REPO}/blob/main/CODE_SIGNING.md">{t("Подпись кода", "Code signing")}</a>
        </div>
      </section>
    </div>'''
