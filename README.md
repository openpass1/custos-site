# CUSTOS website

Статический двуязычный сайт [CUSTOS](https://github.com/openpass1/custos). Страницы `/ru/client/` и `/ru/monitor/` открывают учебные интерфейсы Windows-клиента 1.7.0 и Monitor 1.5.2. Английская версия находится под `/en/`. Старые ссылки на `/demo/?app=client` и `/demo/?app=monitor` продолжают работать внутри каждого языка.

В клиенте можно создать задание, выбрать время копирования, прочитать журнал и восстановить копию в учебную папку. В начале каждого полного курса OFFICE-PC работает автономно. Подключение по учебной строке снова делает его задания и запуски видимыми в Monitor. Обучение Monitor ведёт от подключения машины и загрузки учебного пакета обновления до подбора времени запуска и проверки расписания в клиенте. Данные хранятся в localStorage сайта. Для копирования и восстановления используются встроенные образцы. Кнопка «Сбросить демо» возвращает исходный набор данных.

## Локальный просмотр

Требуется Python 3.10 или новее. Из корня проекта выполните:

```sh
python3 build.py
python3 check_site.py
node --test test_lab_store.cjs
python3 -m http.server 8080 --directory dist
```

Откройте http://localhost:8080/ru/ или http://localhost:8080/en/. Каталог из репозитория позволяет собрать сайт без подключения к сети. Чтобы обновить ссылки, выполните `python3 refresh_downloads.py`, затем пересоберите страницы. Сборка без `SITE_URL` закрыта от индексации.

## Публичный сайт

Адрес сайта на GitHub Pages — https://openpass1.github.io/custos-site/. Соберите сайт с этим адресом, чтобы канонические ссылки, `robots.txt` и `sitemap.xml` совпадали с опубликованными страницами.

```bash
python3 build.py --site-url https://openpass1.github.io/custos-site
python3 check_site.py
```

## GitHub Pages

Поместите исходники в отдельный репозиторий сайта. В Settings → Pages выберите GitHub Actions. Публикация запускается при изменении main, вручную и ежедневно для проверки новых выпусков. Workflow получает адрес сайта у GitHub Pages, формирует sitemap.xml, robots.txt и языковые ссылки. Для размещения на другом сервере передайте публичный URL через `python3 build.py --site-url https://example.org` и разместите содержимое dist. При подключении домена настройте его в Pages, пересоберите сайт, свяжите его с основным репозиторием и отправьте sitemap.xml в Google Search Console.

## Содержимое

- `build.py` — шаблоны, маршруты и двуязычное описание продукта.
- `content/manuals/` — главы пользовательского руководства на русском и английском.
- `handbook.py` — каталог, статьи и оглавления. Поиск по разделам в `assets/handbook.js` работает локально, в том числе в офлайн-сборке.
- `refresh_downloads.py` — проверка стабильных релизов, имён файлов и SHA256SUMS.
- `assets/demos.js` — короткие сценарии на страницах продуктов.
- `assets/lab-*.js` — общий учебный набор данных, интерфейсы клиента, Monitor и оболочка демостенда.
- `assets/monitor-release.css`, `assets/monitor/` и `assets/monitor-locale-*.js` — стили, шрифты, значки и строки из [Monitor 1.5.2](https://github.com/openpass1/custos/tree/server-v1.5.2/server). Стили ограничены контейнером Monitor. Формы редактора можно повторно получить из PHP-шаблонов через `tools/export-monitor-forms.php`.
- `assets/lab-client-material.js`, `assets/lab-client.css` и `assets/lab-task-editor.*` воспроизводят окно и редактор [клиента 1.7.0](https://github.com/openpass1/custos/tree/client-v1.7.0/client/src/Custos.Desktop).
- `assets/gallery.js` — просмотр скриншотов с увеличением и управлением с клавиатуры.
- `assets/` — фирменный знак и скриншоты CUSTOS, иллюстрация для сайта, локальные шрифты Inter и иконки Lucide. Условия распространения шрифта и набора иконок находятся рядом с ними.
