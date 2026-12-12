"""Build the download picker from the same releases as the full catalogue."""
from html import escape


def render_picker(page, downloads):
    t, icon = page.t, page.icon
    systems = {
        "windows": "Windows",
        "macos": "macOS",
        "desktop": "Linux Desktop",
        "headless": t("Linux без интерфейса", "Headless Linux"),
        "legacy": "Windows Legacy",
    }
    monitors = {
        "none": t("Без Monitor", "No Monitor"),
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
        ("desktop", "linux-desktop", t("DEB для Ubuntu, Debian и Mint. RPM для Fedora и Rocky Linux.",
                                    "DEB for Ubuntu, Debian and Mint. RPM for Fedora and Rocky Linux.")),
        ("headless", "linux-headless", t("В Monitor сохраните пакет Linux в «Обновлениях» и выполните на сервере команду из раздела «Подключение». Архивы ниже нужны для ручной установки.",
                                         "In Monitor, save the Linux package under Updates and run the command from Connect on your server. The archives below are for manual setup.")),
        ("legacy", "windows-legacy", ""),
    ]

    def options(group, labels):
        kind = "radio" if group == "monitor" else "checkbox"
        return "".join(
            f'<label><input type="{kind}" name="{group}" value="{value}">{label}</label>'
            for value, label in labels.items()
        )

    def guide(slug, label):
        path, sep, anchor = slug.partition("#")
        return f'<a href="{page.link("guides/" + path)}{sep}{anchor}">{label}</a>'

    rows = []
    variants = [v for group in downloads["groups"] for v in group["variants"]]
    for key, edition, note in components:
        for variant in variants:
            if variant["id"].removesuffix("-" + variant["version"]) != edition:
                continue
            name = escape(variant["label"][page.lang])
            packages = "".join(
                f'<a href="{escape(f["url"])}" title="{escape(f["name"])}" '
                f'aria-label="{name} · {escape(f["label"][page.lang])}">'
                f'{icon("download")}{escape(f["label"][page.lang])}</a>'
                for f in variant["files"]
            )
            # Use the same per-edition guide as the main catalogue.
            rows.append(f'''<div class="sp-package" data-sp-show="{key}">
              <h4>{name} <small>v{escape(variant["version"])}</small></h4>
              {f'<p>{note}</p>' if note else ''}
              <div class="sp-files">{packages}</div>
              <div class="sp-meta">
                {guide(EDITION_GUIDES[edition], t("Как установить", "Installation guide"))}
                <a href="{escape(variant["checksumsUrl"])}">SHA256SUMS</a>
              </div></div>''')

    return f'''<section id="setup" aria-labelledby="sp-title" hidden>
      <div class="sp-heading">
        <h2 id="sp-title">{t("Подобрать установку", "Plan your installation")}</h2>
        <a href="#packages">{t("Все сборки", "All downloads")}</a>
      </div>
      <div class="sp-grid">
        <div class="sp-options" id="sp-options">
          <fieldset>
            <legend>{t("Для каких систем нужен клиент?", "Which systems will you back up?")}</legend>
            <div class="sp-choices">{options("os", systems)}</div>
            <p>{t("Можно выбрать несколько систем. Для Windows 7 SP1 и 8.1 выберите Legacy.",
                  "You can select multiple systems. Use Legacy for Windows 7 SP1 and 8.1.")}</p>
          </fieldset>
          <fieldset>
            <legend>{t("Где будет работать CUSTOS Monitor?", "Where will CUSTOS Monitor run?")}</legend>
            <div class="sp-choices">{options("monitor", monitors)}</div>
            <p data-sp-show="optional">{t("Monitor объединяет задания в одной панели. На компьютере с графическим интерфейсом достаточно клиента.",
                                           "Monitor brings tasks together in one dashboard. On desktop systems the client also works on its own.")}</p>
            <p data-sp-show="headless">{t("Для настройки заданий Linux без интерфейса нужен Monitor. Его можно установить на отдельной машине.",
                                           "Headless Linux needs Monitor to set up tasks. You can host it on a separate machine.")}</p>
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
          <p data-sp-show="noPackages">{t("Выберите системы, и здесь появятся ссылки на нужные файлы. Если нужен только Monitor, укажите, где он будет работать.",
                                          "Choose your systems to see matching downloads. If you only need Monitor, select where it will run.")}</p>
          <div class="sp-packages" aria-live="polite">{''.join(rows)}</div>
          <div class="sp-examples" data-sp-show="examples">
            <h4>{t("Готовые варианты", "Example setups")}</h4>
            <a href="?os=windows&amp;storage=disk#setup">{icon("laptop")}{t("Компьютер с Windows и USB-диск", "Windows PC and a USB drive")}</a>
            <a href="?os=macos,windows,headless&amp;monitor=linux&amp;storage=smb#setup">{icon("network")}{t("Офис с общей сетевой папкой и Monitor", "Office with a network share and Monitor")}</a>
          </div>
          <div class="sp-first" data-sp-show="tips">
            <h4>{t("С чего начать", "Getting started")}</h4>
            <p data-sp-show="connect">{guide("connect-machines", t("Подключите машины к Monitor", "Connect your machines to Monitor"))}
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
