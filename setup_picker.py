"""Build the download picker from the same releases as the full catalogue."""
from html import escape


def installation_url(page, variant, preview=False):
    """Local instructions cover 1.x only, even when another architecture already ships 2.x."""
    if preview or not variant["version"].startswith("1."):
        return variant["guides"][page.lang]
    edition = variant["id"].removesuffix("-" + variant["version"])
    slug, separator, fragment = EDITION_GUIDES[edition].partition("#")
    return page.link("guides/" + slug) + separator + fragment


def render_picker(page, downloads):
    t, icon = page.t, page.icon
    panel = next((escape(group["label"][page.lang]) for group in downloads["groups"]
                  if group["id"] == "monitor"), t("панель управления", "the control panel"))
    systems = {
        "windows": "Windows",
        "macos": "macOS",
        "desktop": "Linux Desktop",
        "headless": t("Linux без интерфейса", "Headless Linux"),
        "legacy": "Windows Legacy",
    }
    monitors = {
        "none": t("Без панели", "No panel"),
        "windows": t("На Windows", "On Windows"),
        "linux": t("На Linux", "On Linux"),
        "existing": t("Уже есть", "Already installed"),
    }
    storage = {
        "disk": t("Папка или USB", "Folder or USB"),
        "smb": "NAS / SMB",
        "sftp": "SFTP",
        "ftp": "FTP / FTPS",
        "webdav": "WebDAV",
        "s3": "S3 / MinIO",
        "cloud": t("Облачный диск", "Cloud drive"),
    }
    # Keep package rows in installation order, including architecture-specific releases.
    components = [
        ("monitor-windows", "monitor-windows", t("Windows 10 или 11, x64", "Windows 10 or 11, x64")),
        ("monitor-linux", "monitor-linux", t("Скрипт для Debian и Ubuntu или архив для ручной установки.",
                                           "Use the script on Debian or Ubuntu, or the archive for manual setup.")),
        ("windows", "windows-x64", "Windows 10 / 11 · Server 2019 / 2022 / 2025"),
        ("macos", "macos-universal", ""),
        ("desktop", "linux-desktop", t("DEB для Debian 12+ и Ubuntu 22.04+, RPM для Fedora 44 и 45. "
                                       "Mint 22 (DEB) и Rocky Linux 9 (RPM) поддерживаются только на x64. "
                                       "Для сборок x64 нужен процессор x86-64-v2.",
                                       "DEB for Debian 12+ and Ubuntu 22.04+, RPM for Fedora 44 and 45. "
                                       "Mint 22 (DEB) and Rocky Linux 9 (RPM) support x64 only. "
                                       "The x64 builds require an x86-64-v2 processor.")),
        ("headless", "linux-headless", t("В панели сохраните пакет Linux в «Обновлениях» и выполните на сервере команду из раздела «Подключение». Архивы ниже нужны для ручной установки.",
                                         "In the panel, save the Linux package under Updates and run the command from Connect on your server. The archives below are for manual setup.")),
        ("legacy", "windows-legacy", ""),
    ]

    def options(group, labels):
        kind = "radio" if group in ("monitor", "arch") else "checkbox"
        return "".join(
            f'<label><input type="{kind}" name="{group}" value="{value}">{label}</label>'
            for value, label in labels.items()
        )

    def guide(slug, label):
        path, sep, anchor = slug.partition("#")
        return f'<a href="{page.link("guides/" + path)}{sep}{anchor}">{label}</a>'

    def package_link(file, name):
        arch = file["id"].rsplit("-", 1)[1] if file["id"].startswith("linux-") else ""
        label = escape(file["label"][page.lang])
        return (f'<a href="{escape(file["url"])}" title="{escape(file["name"])}" '
                f'data-sp-arch="{arch}" aria-label="{name} · {label}">{icon("download")}{label}</a>')

    rows = []
    variants = [v for group in downloads["groups"] for v in group["variants"]]
    for key, edition, note in components:
        for variant in variants:
            if variant["id"].removesuffix("-" + variant["version"]) != edition:
                continue
            name = escape(variant["label"][page.lang])
            packages = "".join(package_link(file, name) for file in variant["files"])
            install = t("Как установить", "Installation guide")
            instruction = f'<a href="{escape(installation_url(page, variant))}">{install}</a>'
            rows.append(f'''<div class="sp-package" data-sp-show="{key}">
              <h4>{name} <small>v{escape(variant["version"])}</small></h4>
              {f'<p>{note}</p>' if note else ''}
              <div class="sp-files">{packages}</div>
              <div class="sp-meta">
                {instruction}
                <a href="#{escape(variant["id"])}">{t("Файлы и версия", "Files and version")}</a>
                <a href="{escape(variant["checksumsUrl"])}">SHA256SUMS</a>
              </div></div>''')
        description = systems.get(key, panel + " · " + ("Windows" if key == "monitor-windows" else "Linux"))
        rows.append(f'''<p class="sp-unavailable" data-sp-missing="{key}" hidden>
          <strong>{description}</strong> · {t("Для выбранной системы нет подходящего пакета.",
                                             "No package matches your selection.")}
          <a href="{escape(downloads["releasesUrl"])}">{t("История выпусков", "Release history")}</a></p>''')

    return f'''<section id="setup" aria-labelledby="sp-title">
      <div class="sp-heading">
        <h2 id="sp-title">{t("Подобрать стабильную версию", "Find a stable release")}</h2>
        <a href="#packages">{t("Все сборки", "All downloads")}</a>
      </div>
      <p class="sp-fallback">{t("Выберите платформу в списке ниже. Для загрузки JavaScript не нужен.",
                                 "Choose a platform below. Downloads work without JavaScript.")}</p>
      <div class="sp-grid" hidden>
        <div class="sp-options" id="sp-options">
          <fieldset>
            <legend>{t("Для каких систем нужен клиент?", "Which systems will you back up?")}</legend>
            <div class="sp-choices">{options("os", systems)}</div>
            <p>{t("Можно выбрать несколько систем. Для Windows 7 SP1 и 8.1 выберите Legacy.",
                  "You can select multiple systems. Use Legacy for Windows 7 SP1 and 8.1.")}</p>
          </fieldset>
          <fieldset data-sp-show="linuxArch">
            <legend>{t("Архитектура клиента Linux", "Linux client architecture")}</legend>
            <div class="sp-choices">{options("arch", {"all": t("Обе", "Both"), "x64": "x64", "arm64": "ARM64"})}</div>
            <p>{t("Выполните", "Run")} <code>uname -m</code>.
              x86_64 — x64, aarch64 — ARM64.</p>
          </fieldset>
          <fieldset>
            <legend>{t(f"Где будет работать {panel}?", f"Where will {panel} run?")}</legend>
            <div class="sp-choices">{options("monitor", monitors)}</div>
            <p data-sp-show="optional">{t("Панель объединяет задания с разных машин. На компьютере с графическим интерфейсом достаточно клиента.",
                                           "The panel brings tasks from multiple machines together. On desktop systems the client also works on its own.")}</p>
            <p data-sp-show="headless">{t("Для управления сервером из браузера выберите панель. Она может работать на отдельной машине.",
                                           "Choose a panel to manage the server from your browser. You can host it on a separate machine.")}</p>
          </fieldset>
          <details class="sp-storage" open>
            <summary id="sp-dest">{t("Куда сохранять копии?", "Where will you store backups?")}</summary>
            <div class="sp-choices" role="group" aria-labelledby="sp-dest">{options("storage", storage)}</div>
            <p>{t("За один запуск можно сохранить копии в нескольких местах. Из облачных дисков доступны Google Диск, Яндекс Диск и Dropbox.",
                  "One task can write to multiple destinations in a single run. Supported cloud drives include Google Drive, Yandex Disk and Dropbox.")}</p>
          </details>
          <a class="sp-return" href="#sp-result">{t("Перейти к подбору", "View selection")}</a>
        </div>
        <section class="sp-result" id="sp-result" aria-labelledby="sp-result-title">
          <div class="sp-title-row">
            <h3 id="sp-result-title">{t("Что установить", "What to install")}</h3>
            <a href="#sp-options">{t("Изменить выбор", "Edit selection")}</a>
          </div>
          <p data-sp-show="noPackages">{t("Выберите системы, и здесь появятся ссылки на нужные файлы. Если нужна только панель управления, укажите, где она будет работать.",
                                          "Choose your systems to see matching downloads. If you only need the control panel, select where it will run.")}</p>
          <div class="sp-packages" aria-live="polite">{''.join(rows)}</div>
          <div class="sp-examples" data-sp-show="examples">
            <h4>{t("Готовые варианты", "Example setups")}</h4>
            <a href="?os=windows&amp;storage=disk#setup">{icon("laptop")}{t("Компьютер с Windows и USB-диск", "Windows PC and a USB drive")}</a>
            <a href="?os=macos,windows,headless&amp;monitor=linux&amp;storage=smb#setup">{icon("network")}{t("Офис с общей сетевой папкой и панелью управления", "Office with a network share and a control panel")}</a>
          </div>
          <div class="sp-first" data-sp-show="tips">
            <h4>{t("С чего начать", "Getting started")}</h4>
            <p data-sp-show="connect">{guide("connect-machines", t("Подключите машины к панели", "Connect your machines to the panel"))}
              {t("и подтвердите их в разделе «Машины».", "and approve them under Machines.")}</p>
            <p data-sp-show="agents">{t("Сделайте пробную копию небольшой папки. Восстановите её в пустой каталог и сравните файлы с исходными.",
                                        "Back up a small folder, restore it to an empty directory and compare the files with the originals.")}</p>
            <p data-sp-show="disk">{t("Для локального диска или USB выберите папку с правом записи.",
                                    "For local or USB storage, choose a writable folder.")}</p>
            <p data-sp-show="smb">{guide("storage-destinations#test", t("Проверьте доступ к сетевой папке", "Test access to the share"))}
              {t("от имени службы копирования.", "using the backup service account.")}</p>
            <p data-sp-show="sftp">{t("При первом подключении по SFTP сверьте отпечаток ключа сервера.",
                                     "Check the server key fingerprint on the first SFTP connection.")}</p>
            <p data-sp-show="ftp">{t("Если сервер поддерживает FTPS, выберите этот вариант для шифрования соединения.",
                                    "If the server supports FTPS, choose it to encrypt the connection.")}</p>
            <p data-sp-show="webdav">{t("Укажите полный адрес WebDAV для своей учётной записи.",
                                       "Enter your account’s full WebDAV address.")}</p>
            <p data-sp-show="s3">{t("Подготовьте бакет S3 и ключи доступа.", "Prepare your S3 bucket and access keys.")}
              {guide("storage-destinations#webdav-s3", t("Параметры S3", "S3 settings"))}</p>
            <p data-sp-show="legacyCloud">{t("В Windows Legacy нет облачных дисков. Для этой версии подойдут, например, WebDAV и S3.",
                                             "Windows Legacy does not support cloud drives. WebDAV and S3 are available instead.")}</p>
            <p data-sp-show="cloudAccount">{guide("cloud-drives", t("Подключите облачный диск", "Link your cloud drive"))}
              {t("на компьютере, с которого будете делать копию.", "on the computer you want to back up.")}</p>
            <p data-sp-show="archive">{t("Для выбранных хранилищ подойдёт ZIP или копирование без сжатия.",
                                        "Use ZIP or an uncompressed backup for these destinations.")}</p>
            <p data-sp-show="storage">{guide("storage-destinations", t("Настройка хранилища и проверка копии", "Set up storage and test a backup"))}</p>
          </div>
          <div class="sp-share" hidden>
            <button type="button" class="outline" id="sp-copy">{icon("copy")}{t("Скопировать ссылку на подбор", "Copy link to this selection")}</button>
            <p role="status" id="sp-status"></p>
            <input id="sp-link" type="text" readonly hidden aria-label="{t("Ссылка на подбор", "Link to your selection")}">
          </div>
        </section>
      </div>
    </section>'''


EDITION_GUIDES = {
    "windows-x64": "windows-install",
    "windows-legacy": "windows-install#legacy",
    "macos-universal": "macos-install",
    "linux-desktop": "linux-desktop",
    "linux-headless": "linux-server",
    "monitor-windows": "monitor-windows",
    "monitor-linux": "monitor-linux",
}
