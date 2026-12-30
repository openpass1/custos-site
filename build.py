"""Generate the Russian and English static CUSTOS site. Python 3.10+ and OpenSSL."""
import argparse
import hashlib
import html
import json
import os
import shutil
import tempfile
from functools import cache
from pathlib import Path

from handbook import load_guides, render_article, render_library

from landing import render_home
from recipes import RECIPES, recipe_meta, render_recipes
from downloads import render_downloads
from refresh_downloads import parse_catalog
from search_meta import breadcrumb, metadata, navigation, plain, public_base, sitemap
from template_tour import render_tour, tour_meta
from version_pages import VERSION_ROUTES, render_version, version_meta
from check_template_changes import history
from template_catalog import load_catalog
from template_pages import render_templates, template_meta
from workspace import LEGACY, lessons, render_workspace

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "dist"
REPO = "https://github.com/openpass1/custos"
LANGS = ("ru", "en")
DOWNLOADS = parse_catalog((ROOT / "content/downloads.json").read_bytes())
TEMPLATES = load_catalog(ROOT / "content/templates")
history(ROOT / "content", TEMPLATES)
GUIDES = load_guides(ROOT / "content" / "manuals", DOWNLOADS)
GUIDE_BY_SLUG = {guide["slug"]: guide for guide in GUIDES}
PRODUCTS = ("client", "monitor")
LAB_ROUTES = (*PRODUCTS, "demo", "try", *LEGACY)
ROUTES = [
    "", *LAB_ROUTES, "downloads", *VERSION_ROUTES, "v2/tour",
    "recipes", *("recipes/" + slug for slug in RECIPES),
    "templates", *("templates/" + item["slug"] for item in TEMPLATES),
    "guides", *("guides/" + slug for slug in GUIDE_BY_SLUG),
]
esc = html.escape


@cache
def versioned_asset(name):
    """Keep the rendered markup paired with its scripts and styles after a Pages update."""
    digest = hashlib.sha256((ROOT / "assets" / name).read_bytes()).hexdigest()[:12]
    return f"{name}?v={digest}"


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

    def downloads(self):
        return render_downloads(self, DOWNLOADS)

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

    def meta(self):
        t = self.t
        route = self.route
        if route in LEGACY:
            key = LEGACY[route]
            _, _, title, about = lessons(t)[key]
            return title, about, "schedule" if key == "planner" else key
        if route == "v2/tour":
            return (*tour_meta(self), "tour")
        if route in VERSION_ROUTES:
            return (*version_meta(self), "panel" if route == "v2/panel" else "v2")
        if route.startswith("guides/"):
            article = GUIDE_BY_SLUG[route.split("/")[1]][self.lang]
            return article["title"], article["intro"], "guides"
        if route.startswith("templates"):
            return (*template_meta(self, TEMPLATES), "templates")
        if route.startswith("recipes"):
            image = "recipes" if route == "recipes" else route.split("/")[1]
            return (*recipe_meta(self), image)
        return {
            "": (t("Резервное копирование файлов и баз для Windows, macOS и Linux", "File and database backups for Windows, macOS and Linux"),
                 t("Бесплатные копии по расписанию на диск, сервер и в облако. Посмотрите, как в CUSTOS 2.0 работают шаблоны и проверка восстановления. Версия в разработке.",
                   "Free scheduled backups to disks, servers and cloud storage. See the template sharing and recovery features in development for CUSTOS 2.0."), "home"),
            "try": (t("Попробовать CUSTOS в браузере", "Try CUSTOS in your browser"),
                    t("Изучите клиент Windows и CUSTOS Monitor. Интерактивное обучение поможет создать задание, восстановить файлы и подключить компьютер к панели.",
                      "Explore the Windows client and CUSTOS Monitor. In-app lessons guide you through backups, restores and connecting a computer."), "try"),
            "guides": (t("Руководства","Guides"),
                       t("Как установить CUSTOS, настроить и проверить резервные копии, восстановить файлы и управлять заданиями в Monitor.",
                         "Install CUSTOS, configure and verify backups, recover files and manage tasks in Monitor."), "guides"),
            "downloads": (t("Скачать CUSTOS", "Download CUSTOS"),
                          t("Выберите стабильную сборку CUSTOS для своей системы, проверьте наличие Preview, контрольные суммы и инструкции по установке.",
                            "Find a stable CUSTOS package for your system, check preview availability and review checksums and installation steps."), "downloads"),
            "client": (t("Демо клиента для Windows", "Windows client demo"),
                       t("Создайте задание, запустите копирование и восстановите файлы в демо клиента CUSTOS для Windows.",
                         "Create a task, run a backup and restore files in the CUSTOS Windows client demo."), "client"),
            "monitor": (t("Демо CUSTOS Monitor", "CUSTOS Monitor demo"),
                        t("Посмотрите отчёты и подберите время записи на общее хранилище в учебной панели CUSTOS Monitor.",
                          "Review machine reports and reschedule backups to shared storage in CUSTOS Monitor."), "monitor"),
            "demo": (t("Демостенд клиента и Monitor", "Client and Monitor demo workspace"),
                     t("Настройте задание и проследите за его выполнением в клиенте и Monitor.",
                       "Set up a backup and follow the same task in the client and Monitor."), "try"),
        }[route]

    def header(self):
        t, icon = self.t, self.icon
        other = "en" if self.lang == "ru" else "ru"
        compact = self.route in LAB_ROUTES
        nav = []
        current = "try" if self.route in LEGACY else self.route.split("/")[0]
        for key, label in [
            ("v2", t("О версии 2.0", "Version 2.0")),
            ("try", t("Попробовать", "Try CUSTOS")),
            ("recipes", t("Примеры", "Examples")),
            ("templates", t("Шаблоны", "Templates")),
            ("guides", t("Руководства", "Guides")),
        ]:
            if compact and key != "try":
                continue
            active = ' aria-current="page"' if not compact and key == current else ""
            link = self.link(key)
            if compact:
                label = icon("arrow-left") + t("На главную", "Home")
                link = self.link()
            nav.append(f'<a href="{link}"{active}>{label}</a>')
        menu = "" if compact else f'''
          <button type="button" class="site-tool menu-trigger" aria-expanded="false" aria-controls="site-nav"
           aria-label="{t("Меню", "Menu")}">{icon("menu")}{icon("x")}</button>'''
        github = "" if compact else f'<a class="site-tool" href="{REPO}" title="GitHub" aria-label="GitHub">{icon("github")}</a>'
        return f'''<a class="skip" href="#main">{t("К содержанию","Skip to content")}</a>
        <header class="site-head{' compact' if compact else ''}"><div class="wrap site-bar">
        {self.brand()}
        <nav id="site-nav" aria-label="{t("Разделы сайта","Site navigation")}">{"".join(nav)}</nav>
        <div class="site-tools">{github}
          <button class="site-tool theme-switch" aria-label="{t("Тёмная тема","Dark theme")}" title="{t("Сменить тему","Switch theme")}" type="button" aria-pressed="false">{icon("moon")}{icon("sun")}</button>
          <a class="site-tool locale" lang="{other}" hreflang="{other}" aria-label="{t("English","Русский")}" href="{self.link(self.route, other)}">{other.upper()}</a>
          {self.button(t("Скачать","Download"), "downloads", "nav-dl", "download")}{menu}
        </div></div></header>'''

    def brand(self):
        return f'<a class="site-brand" href="{self.link()}"><img src="{self.assets}custos.svg" width="32" height="32" alt="">CUSTOS</a>'

    def footer(self):
        t = self.t
        return f'''<footer class="site-footer"><div class="wrap foot">{self.brand()}
            <div class="site-links">
              <a href="{self.link()}#features">{t("Возможности","Features")}</a>
              <a href="{self.link('v2')}">CUSTOS 2.0</a>
              <a href="{self.link('templates')}">{t("Шаблоны","Templates")}</a>
              <a href="{self.link('guides')}">{t("Руководства","Guides")}</a>
              <a href="{REPO}/blob/main/PRIVACY.md{t('#по-русски','')}">{t("Конфиденциальность","Privacy")}</a>
              <a href="{REPO}/blob/main/LICENSE">GPLv3</a>
              <a href="{REPO}/releases">{t("Выпуски","Releases")}</a>
              <a href="{REPO}/issues">{t("Обратная связь","Feedback")}</a>
              <a href="{REPO}">{self.icon("github")} GitHub</a>
            </div></div></footer>'''

    def render(self, site_url):
        t = self.t
        name, summary, image = self.meta()
        title = esc(plain(name)) + " · CUSTOS"
        desc = esc(plain(summary))
        trail = navigation(self, name) if self.route not in LAB_ROUTES else []
        meta = metadata(self, site_url, name, summary, image, LANGS, REPO, trail)

        styles, scripts = ["style"], ["site"]
        if not self.route:
            body = render_home(self)
            styles.append("landing")
            scripts += ["home", "gallery"]
        elif self.route == "downloads":
            body = self.downloads()
            styles.extend(("setup-picker", "downloads"))
            scripts.append("setup-picker")
        elif self.route == "v2/tour":
            body = render_tour(self, TEMPLATES)
            styles.append("template-tour")
            scripts.append("template-tour")
        elif self.route in VERSION_ROUTES:
            body = render_version(self, TEMPLATES)
            styles.append("version")
            if self.route == "v2/panel":
                scripts.append("gallery")
        elif self.route.startswith("recipes"):
            body = render_recipes(self)
            styles.append("recipes")
        elif self.route.startswith("templates"):
            body = render_templates(self, TEMPLATES)
            styles.append("templates")
        elif self.route in LAB_ROUTES:
            body = render_workspace(self)
            scripts += ["lab-store", f"monitor-locale-{self.lang}", "lab-client-material",
                        "lab-task-editor", "lab-client", "lab-monitor", "lab-management-release",
                        "lab-management", "lab-monitor-fields", "lab-monitor-frame"]
            scripts += ["coach-ui", "training-client", "training-monitor", "training-connect",
                        "training-storage", "demo-entry", "lab-shell"]
            styles += ["lab", "monitor-release", "lab-product-shell", "lab-client", "lab-task-editor",
                       "lab-monitor", "lab-management", "demo-entry", "coach-ui"]
            symbols = "".join(f'<template id="lab-icon-{path.stem}">{self.icon(path.stem)}</template>'
                              for path in sorted((ROOT / "assets/icons").glob("*.svg")))
            # Local files cannot load an external SVG symbol sheet consistently across browsers.
            monitor_icons = (ROOT / "assets/monitor/icons.svg").read_text(encoding="utf-8")
            symbols += monitor_icons.replace("<svg ", '<svg aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden" ', 1)
            catalog = [
                dict(id=v["id"], label=v["label"][self.lang], version=v["version"], releaseUrl=v["releaseUrl"],
                     files=[dict(name=f["name"], url=f["url"]) for f in v["files"]])
                for group in DOWNLOADS["groups"] for v in group["variants"]
            ]
            payload = json.dumps(catalog, ensure_ascii=False).replace("<", chr(92) + "u003c")
            body += symbols + f'<script id="lab-catalog" type="application/json">{payload}</script>'
        else:
            body = self.handbook_page()
            styles.append("handbook")
            scripts += ["handbook", "gallery"]
        if trail and not self.route.startswith("guides/"):
            body = breadcrumb(self, trail) + body
        if self.route.startswith(("recipes/", "templates/", "v2/")) and not self.offline:
            body += f'''<div class="wrap share-row" hidden><button type="button" class="textlink" data-share>
                {self.icon("copy")}{t("Скопировать ссылку", "Copy link")}</button>
                <span role="status"></span><input aria-label="{t("Ссылка", "Link")}" type="text" readonly hidden></div>'''
        def asset(name):
            return self.assets + (versioned_asset(name) if site_url else name)

        sheets = "".join(f'<link rel="stylesheet" href="{asset(key + ".css")}">' for key in styles)
        tags = "".join(f'<script src="{asset(key + ".js")}" defer></script>' for key in scripts)
        return f'''<!doctype html>
<html lang="{self.lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:type" content="website"><meta property="og:site_name" content="CUSTOS">
<meta property="og:locale" content="{t('ru_RU','en_US')}">{meta}
<meta name="theme-color" content="#ffffff"><link rel="icon" href="{self.assets}custos.svg">
<script src="{asset("theme.js")}"></script>{sheets}{tags}</head>
<body>{self.header()}<main id="main">{body}</main>{self.footer()}</body></html>'''


def check_public_files(root, *, output=False):
    """Treat the entire publication tree as public, including leftovers from an incremental build."""
    if root.is_symlink():
        raise ValueError("Unexpected symbolic link in public files.")
    for path in root.rglob("*"):
        if path.is_symlink():
            raise ValueError("Unexpected symbolic link in public files.")
        name = path.name.casefold()
        if name.endswith((".custos-key", ".custos-receipt")):
            raise ValueError("Signing keys and receipts must never be published.")
        if name.endswith(".custos-template") and not (output and path.parent == root / "templates"):
            raise ValueError("Unexpected template outside the verified catalog.")


def write_templates(output):
    """Prepare a complete, verified snapshot before replacing an older generated catalog."""
    directory = output / "templates"
    if directory.is_symlink() or directory.resolve() == (ROOT / "content/templates").resolve():
        raise ValueError("Invalid template output directory")
    if directory.exists() and any(directory.iterdir()):
        # A stopped build can finish rendering the pages for a completed snapshot.
        if load_catalog(directory) == TEMPLATES:
            return
        index = output / "ru/templates/index.html"
        if not index.is_file() or 'href="../../assets/custos.svg"' not in index.read_text(encoding="utf-8"):
            raise ValueError("Refusing to replace an unrelated template directory.")

    # A terminated build cannot leave a half-updated public catalog. On a subsequent invocation,
    # an absent destination can be recreated directly from the reviewed input.
    with tempfile.TemporaryDirectory(prefix=".custos-build-", dir=output.parent) as temp:
        staged = Path(temp) / "next"
        staged.mkdir()
        public = []
        for item in TEMPLATES:
            (staged / (item["slug"] + ".custos-template")).write_bytes(item["data"])
            public.append({k: v for k, v in item.items() if k not in ("data", "definition")})
        index = json.dumps({"schema": 1, "items": public}, ensure_ascii=False, separators=(",", ":"))
        (staged / "catalog.json").write_text(index, encoding="utf-8")
        if load_catalog(staged) != TEMPLATES:
            raise ValueError("Generated template catalog mismatch.")
        previous = Path(temp) / "previous"
        if directory.exists():
            directory.rename(previous)
        try:
            staged.rename(directory)
        finally:
            if not directory.exists() and previous.exists():
                previous.rename(directory)


def build(base, output=OUT, offline=False):
    base = public_base(base)
    output.mkdir(exist_ok=True)
    check_public_files(ROOT / "assets")
    check_public_files(output, output=True)
    write_templates(output)
    shutil.copytree(ROOT/"assets", output/"assets", dirs_exist_ok=True)
    for lang in LANGS:
        # An incremental build can outlive a published chapter. Retire only pages
        # written by this generator, leaving other files in a custom output alone.
        for section in ("guides", "templates"):
            for prior in (output / lang / section).glob("*/index.html"):
                if section + "/" + prior.parent.name not in ROUTES and prior.resolve().is_relative_to(output.resolve()):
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
        (output / "sitemap.xml").write_bytes(sitemap(base, LANGS, ROUTES))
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
