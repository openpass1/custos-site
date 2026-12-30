"""Short backup examples, with links to the full guides and in-app training."""

import json
from html import escape
from pathlib import Path

from handbook import inline


RECIPES = json.loads((Path(__file__).parent / "content/recipes.json").read_text(encoding="utf-8"))
GUIDE_LINKS = {
    "windows-smb-nas#share": ("Доступ к NAS по SMB", "NAS access over SMB"),
    "restore-files": ("Восстановление файлов", "Restoring files"),
    "cloud-drives#desktop": ("Подключение облачного диска", "Connecting a cloud drive"),
    "cloud-drives#restore": ("Восстановление из облака", "Restoring from the cloud"),
    "compression-verification#password": ("Пароль архива", "Archive passwords"),
    "windows-install": ("Установка клиента Windows", "Windows client installation"),
    "backup-schedule": ("Расписание и хранение", "Scheduling and retention"),
    "monitor-operations#notifications": ("Проверка уведомлений", "Testing notifications"),
    "connect-machines#approve": ("Подтверждение машины", "Approving a machine"),
    "monitor-windows": ("Monitor на Windows", "Monitor on Windows"),
    "monitor-linux": ("Monitor на Linux", "Monitor on Linux"),
    "connect-machines": ("Подключение машин", "Connecting machines"),
    "monitor-optimization#arrange": ("Подбор времени запуска", "Scheduling shared storage"),
    "database-backups": ("Выгрузка и проверка базы", "Testing database backups"),
    "linux-ssh-source": ("Копирование по SSH", "Backups over SSH"),
    "restore-files#destination": ("Папка для восстановления", "Choosing a restore folder"),
}
V2_BY_EXAMPLE = {
    "usb-nas": ("v2/home", "Проверка двух копий дома", "Testing both backups at home"),
    "cloud-backup": ("v2/tour", "Пробное восстановление на вымышленных данных", "Practice recovery with fictional data"),
    "cobian-backup": ("v2/migration", "План перехода с CUSTOS 1.x", "Planning the move from CUSTOS 1.x"),
    "telegram-alerts": ("v2/admin", "Проверка копии на новом компьютере", "Checking a backup on a new computer"),
    "self-hosted-monitor": ("v2/author", "Обмен правилами между пользователями", "Sharing rules with another user"),
    "database-dumps": ("v2/business", "Файлы и база одного приложения", "An application’s files and database"),
}


def recipe_meta(page):
    if page.route == "recipes":
        return (
            page.t("Примеры резервного копирования", "Backup examples"),
            page.t("В CUSTOS 1.x сохраните файлы на диске и в облаке, перенесите задания из Cobian Backup или настройте уведомления в Monitor.",
                   "Use CUSTOS 1.x to back up to a local drive and the cloud, move tasks from Cobian Backup or set up alerts in Monitor."),
        )
    text = RECIPES[page.route.removeprefix("recipes/")][page.lang]
    return text["title"], text["intro"]


def _index(page):
    title, description = recipe_meta(page)
    entries = []
    for slug, recipe in RECIPES.items():
        text = recipe[page.lang]
        entries.append(f'''<li>
            <a class="rc-example" href="{page.link('recipes/' + slug)}">
              <span class="rc-symbol">{page.icon(recipe["icon"])}</span>
              <div><h2>{escape(text["title"])}</h2><p>{escape(text["intro"])}</p></div>
              {page.icon("chevron-right")}
            </a>
        </li>''')
    return f'''<div class="wrap rc-page">
        <div class="rc-intro"><h1>{escape(title)}</h1><p>{escape(description)}</p>
          <p>{page.t("CUSTOS 2.0 в разработке.", "CUSTOS 2.0 is in development.")}
            <a href="{page.link('v2/tour')}">{page.t("Попробуйте шаблон и восстановление на вымышленных данных.",
              "Try a template and practice recovery with fictional data.")}</a></p>
        </div>
        <ul class="rc-list">{"".join(entries)}</ul>
        <div class="rc-more">
          {page.button(page.t("Все руководства", "All guides"), "guides", "textlink", "book-open")}
          {page.button(page.t("Попробовать в браузере", "Try in your browser"), "try", "textlink", "circle-play")}
        </div>
    </div>'''


def _guide(page, key):
    slug, _, section = key.partition("#")
    href = page.link("guides/" + slug) + ("#" + section if section else "")
    return f'<li><a href="{escape(href)}">{escape(page.t(*GUIDE_LINKS[key]))}</a></li>'


def render_recipes(page):
    if page.route == "recipes":
        return _index(page)
    t = page.t
    slug = page.route.removeprefix("recipes/")
    recipe = RECIPES[slug]
    upcoming, ru, en = V2_BY_EXAMPLE[slug]
    text = recipe[page.lang]
    steps = "".join(
        f'<li><h2>{escape(heading)}</h2><p>{inline(body)}</p></li>'
        for heading, body in text["steps"]
    )
    guides = "".join(_guide(page, key) for key in recipe["guides"])
    related = recipe["related"]
    return f'''<article class="wrap rc-page rc-article">
        <a class="textlink rc-back" href="{page.link('recipes')}">
          {page.icon("chevron-right")}{t("Все примеры для CUSTOS 1.x", "All CUSTOS 1.x examples")}
        </a>
        <div class="rc-intro">
          <h1>{escape(text["title"])}</h1>
          <p>{escape(text["intro"])}</p>
        </div>
        <div class="rc-layout">
          <div class="rc-instructions">
            <ol class="rc-steps">{steps}</ol>
            <section class="rc-check">
              <h2>{page.icon("check")}{t("Как проверить результат", "How to check the result")}</h2>
              <p>{inline(text["check"])}</p>
            </section>
          </div>
          <aside class="rc-tools" aria-label="{t("Демо и руководства", "Demo and guides")}">
            <section class="rc-demo">
              <h2>{t("Урок на вымышленных данных", "Practice with fictional data")}</h2>
              <p>{escape(text["practice"])}</p>
              <a class="button" href="{page.link('try')}?lesson={recipe['lesson']}">
                {page.icon("circle-play")}{t("Начать урок", "Start lesson")}</a>
            </section>
            <section class="rc-guides">
              <h2>{t("В руководствах", "In the guides")}</h2>
              <ul>{guides}</ul>
              <a class="textlink" href="{page.link('downloads')}#setup">
                {page.icon("download")}{t("Подобрать установщик", "Choose an installer")}
              </a>
            </section>
            <section class="rc-guides">
              <h2>{t("CUSTOS 2.0 · В разработке", "CUSTOS 2.0 · In development")}</h2>
              <p><a href="{page.link(upcoming)}">{t(ru, en)}</a></p>
            </section>
          </aside>
        </div>
        <div class="rc-more">
          <span>{t("Другой пример", "Related example")}</span>
          <a class="textlink" href="{page.link('recipes/' + related)}">
            {escape(RECIPES[related][page.lang]["title"])}{page.icon("chevron-right")}
          </a>
        </div>
    </article>'''
