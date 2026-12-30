# Сайт и демостенд CUSTOS

[Русский сайт](https://custos.frdm.uk/ru/) · [English](https://custos.frdm.uk/en/) · [Исходный код программы](https://github.com/openpass1/custos)

Сайт собирается в статические HTML-страницы. Все примеры работают в браузере с вымышленными компьютерами и файлами. Стенд не подключается к агентам и хранилищам. Файл `Notes.txt`, который можно скачать после восстановления, создаётся из выбранной версии учебных заметок о парке.

## Версия 2.0 в разработке / CUSTOS 2.0 in development

Маршруты `/ru/v2/` и `/en/v2/` ведут к сравнению платформ и сценариям для дома, бизнеса, администратора и автора шаблонов. Страница `v2/migration/` описывает переход с 1.x. На `v2/tour/` можно выбрать учебные документы или заказ с вложением, подставить вымышленную папку, проверить условия возврата и сравнить результат с двух носителей. При отключённом JavaScript остаётся пошаговое описание. Выбор в этом упражнении хранится до обновления страницы.

Доступность функций определяется составом конкретной сборки. В Preview от 21 декабря 2026 года ещё нет мастеров шаблонов и квитанций. Страница `v2/panel/` показывает, как отличить новую локальную запись от более ранней проверенной копии в сетевой папке. Здесь же разобрана проверка рассылки внутреннего шаблона на четыре машины. Три пары снимков `assets/panel-2-*.webp` сняты на вымышленных данных в тестовой Панели 2.0.2. [Сводка и назначения](https://github.com/openpass1/custos/tree/7a62d0963172d619a9720335c618da7a94a701cc/server) и [проверка рассылки](https://github.com/openpass1/custos/tree/50f02e1d80115230d00bec2857ecd1ae32e10368/server) соответствуют разным этапам разработки. Стенд Monitor и его исходные снимки относятся к 1.x. Перед стабильным выпуском 2.0 проверьте тексты, таблицу платформ и снимки по итоговой сборке клиента и Панели.

Both languages include a platform comparison, home and business examples, administrator and template author guides, migration steps and a fictional restore exercise. The 21 December 2026 preview predates the template and receipt wizards. The new `v2/panel/` page uses fictional data from the 2.0.2 development build to explain why the date of the last verified network copy can differ from the most recent local write. The page also shows how to review a template before sending it to the selected machines. The original interactive lab and Monitor screenshots cover 1.x. Recheck all release claims and screenshots against the finished client and Control Panel before launch.

## Как устроен стенд

У каждого маршрута есть русская и английская версии с префиксом `/ru/` или `/en/`.

- На главной отметьте источник и одно или несколько мест хранения. Адрес страницы сохранит этот выбор, например [базы данных на диске и в облаке](https://custos.frdm.uk/ru/?from=db&to=disk,cloud). «Как настроить» покажет инструкции для выбранной комбинации и перенесёт хранилища в [подбор установки](https://custos.frdm.uk/ru/downloads/#setup).
- [Попробовать](https://custos.frdm.uk/ru/try/) открывает интерфейс Windows-клиента. В верхней панели можно переключиться на Monitor или [показать одно задание в обоих приложениях](https://custos.frdm.uk/ru/try/?app=client&pair=1). Страницы `/client/`, `/monitor/`, а также ссылки на `/demo/?app=client` и `/demo/?app=monitor` по-прежнему работают.
- [Интерактивное обучение](https://custos.frdm.uk/ru/try/?learn=1) открывает список уроков. Подсказка указывает на нужную кнопку, поле или строку журнала. После выполнения действия мастер проверяет состояние приложения и переходит к следующему шагу. Нажмите `Alt+J`, чтобы перейти от подсказки к цели и обратно.
- [Примеры настройки](https://custos.frdm.uk/ru/recipes/) связывают реальные задачи с [руководствами](https://custos.frdm.uk/ru/guides/) и обучением. Поиск по главам и разделам работает локально.

В [уроке о первой копии](https://custos.frdm.uk/ru/try/?lesson=backup) введите любое непустое название задания. Мастер дождётся первого ввода и через три секунды после последней правки подсветит «Источники». Так же можно задать своё время запуска. Если вы уже знаете следующий шаг, нужный раздел можно открыть сразу.

Для прямой ссылки на урок укажите параметр `lesson`, например [`/ru/try/?lesson=connect`](https://custos.frdm.uk/ru/try/?lesson=connect). Ключи уроков и прежние адреса сценариев перечислены в `workspace.py`. По старым адресам теперь запускается обучение в приложении.

При свободной работе клиент и Monitor используют общий набор заданий и отчётов. Браузер сохраняет его для обоих языков в `localStorage`. «Сбросить демо» возвращает исходные задания и историю. Каждый урок работает с отдельной копией учебных данных в памяти. Повтор урока и выход из него сохраняют изменения в свободном демо. При перезагрузке урок начинается заново. Из результатов обучения браузер запоминает только отметки о пройденных уроках. Если хранилище браузера заблокировано, изменения доступны до перезагрузки страницы.

<a id="template-catalog"></a>

## Каталог шаблонов 2.0 / Template catalog

Русский и английский каталоги собираются в `/ru/templates/` и `/en/templates/`. Работает статический
GitHub Pages. Для передачи готового файла другому человеку сайт не нужен. Личные шаблоны
можно передать напрямую, а полный отпечаток ключа издателя сообщить независимо, например лично.
Поддержка в разработке для стандартного клиента Windows x64 и Linux Desktop.

**Для автора.** В мастере клиента создайте шаблон, проверьте весь открытый текст и подпишите.
Убедитесь, что названия, метки и маски не раскрывают имена заказчиков, пути или внутренние данные.
До загрузки попробуйте применить правила к вымышленным данным и проверьте результат восстановления.
Содержимое PR станет публичным сразу после отправки, даже если его не примут.

1. Добавьте в `content/templates/` только `<slug>.custos-template`. Для адреса используйте до 64
   строчных латинских букв, цифр и одиночных дефисов. Начните с буквы. Не используйте имена устройств.
   **Никогда не прикладывайте `.custos-key`, `.custos-receipt`, экспорт заданий, копии данных или пароли.**
2. По образцу в [catalog.json](content/templates/catalog.json) добавьте поля `slug`, `revision`,
   `publisher`, `sha256`, `title` и `description`. Для двух последних нужны `ru` и `en`, до 120 и 512
   символов соответственно. Пишите обычным текстом без HTML, путей и ссылок.
   В `publisher` укажите полный отпечаток публичного ключа из мастера. Для `sha256` вычислите SHA-256
   всего распространяемого файла. Укажите оба значения в верхнем регистре, по 64 знака.
   Хеш подписанного описания в клиенте покрывает только правила. При изменении байтов файла
   нужна новая подписанная редакция с прежними ID, адресом и издателем.
3. Проверьте проект командами из раздела локальной сборки и откройте PR. Сообщите,
   какую задачу решает шаблон, как проверили контрольный возврат и как независимо сверить издателя.
   Для первой версии каталога поддерживается `minimumClient` 2.0.0, до 256 записей,
   1 МиБ на индекс, 96 КиБ на пакет, 64 КиБ на описание.
4. Модератор открывает пакет в клиенте без установки, независимо сверяет ключ и проверяет каждое
   поле на личные данные. Сравнивает правила с описанием на обоих языках. Отдельно проверяет
   требования к приостановке записи и восстановлению. Одобрение PR не подтверждает личность автора.

Проверки отказывают при неизвестных полях, дубликатах, неверных зависимостях, подмене файла,
подписи, издателя и возврате старой редакции. Из пакета ничего не исполняется. Проверка PR запускает
код сравнения из базовой ветки, если он уже доступен, до запуска тестов изменённой версии.
Для обязательной модерации владелец репозитория должен настроить правила защиты ветки `main`
с проверкой сборки и независимым просмотром. Изменения проверяющих скриптов и workflow
следует рассматривать отдельно от предложенных шаблонов.

**Снятие с публикации.** Удалите пакет и запись из каталога, перенесите в массив
[retired-templates.json](content/retired-templates.json) поля `slug`, `publisher`, `sha256`,
`revision` и `id` последней редакции. ID виден на карточке. Возобновление публикации возможно
с теми же ID, адресом и издателем. Верните запись в активный каталог и уберите из списка снятых.
Снятие не отключает установленные задания и не удаляет файлы из истории Git.

**Учебные примеры.** В репозитории есть два подписанных примера для документов и для SQLite
с вложениями. Их закрытый ключ создавался только в памяти и не сохранён. Для собственной
редакции создайте новый шаблон и свой ключ. Если невозможно подтвердить отпечаток независимо,
ограничьтесь просмотром. Эти файлы не подтверждают личность автора, поддержку будущих версий
или доступность функции в текущей стабильной сборке.

### Contributing a template

Create and sign a template in a compatible development build. Review all visible fields for private
information and test recovery using synthetic data. Submit only the signed `<slug>.custos-template`
file and its bilingual entry in [catalog.json](content/templates/catalog.json). Never include a private
key, receipt, task export, credentials or customer data. A pull request is public before approval.

Use a short lowercase slug, the signed revision number, the full publisher key fingerprint and the
SHA-256 of the entire package, both in uppercase. Provide plain Russian and English titles and summaries.
For updates keep the URL, template ID and signing key, and increase the revision. Describe how to verify
the publisher independently, how you tested recovery and which applications must pause writes.

Reviewers check the signature, version, compatibility, public fields, recovery steps and privacy before
merging. The catalog does not authenticate a publisher's identity. If you cannot independently verify
the fingerprint, limit your use to offline inspection. The two samples use a disposable demonstration
key. Create your own template with a new ID and a private key of your own to adapt the rules.

## Локальный просмотр

Для сборки нужны Python 3.10 или новее и команда `openssl` версии 3 для проверки подписей. Сторонние модули Python не нужны. Для тестов модели нужен Node.js 20 или новее. Запускайте команды из корня проекта.

```sh
python3 -m unittest discover -p 'test_*.py'
python3 build.py
python3 check_site.py
node --test test_lab_store.cjs
python3 -m http.server 4318 --bind 127.0.0.1 --directory dist
```

Откройте http://127.0.0.1:4318/ru/ или http://127.0.0.1:4318/en/. Для сборки без сети используется сохранённый каталог `content/downloads.json`. Чтобы обновить версии и ссылки, выполните `python3 refresh_downloads.py` и пересоберите страницы. Команда получает [каталог выпусков CUSTOS](https://github.com/openpass1/custos/blob/main/docs/download-catalog.json). Для проверки каталога из локальной копии основного репозитория используйте `python3 refresh_downloads.py --source-file ../custos/docs/download-catalog.json`. Сборка без `SITE_URL` закрыта от индексации.

Дополнительные браузерные проверки требуют Playwright и Chromium. Команда `node tools/test-templates.cjs` поднимает локальный сервер, проверяет фильтры, языки, скачивание шаблонов и контрольные суммы. Для проверки через `file://` можно добавить аргумент с путём к автономной сборке, если это разрешено политикой браузера. При запущенном локальном сервере выполните `node tools/smoke.cjs`. Скрипт проверяет выбор хранилищ, свободную работу с общим расписанием, все девять уроков, изоляцию учебных данных, сброс, поиск и подбор на русском и английском языках. Путь к системному Chromium можно передать в `CHROMIUM_PATH`.

Для переносимой копии с явными ссылками на `index.html` используйте отдельное выходное расположение. Откройте `portable/index.html` в браузере. В режиме `file://` браузер может разделять хранилище страниц.

```sh
python3 build.py --offline-output portable
python3 check_site.py --directory portable
```

Для проверки новых страниц запустите `node tools/test-version.cjs` после сборки. Нужны Playwright и Chromium. Проверяются клавиатура, две темы, оба языка, узкие экраны, статические инструкции, отказ при неверной квитанции и непустой папке, подбор ARM64 и перенос выбора языка. Тест использует локальный HTTP-сервер с префиксом проекта и блокирует внешние запросы.

## Поиск и ответы по источникам / SEO and GEO

Публичная сборка формирует взаимные языковые ссылки и карту сайта с адресами RU, EN и `x-default`. Данные Schema.org в JSON-LD повторяют название, описание, адрес и навигацию видимой страницы. На главной к ним добавлены условия получения бесплатного приложения. Таблица совместимости, прямые ответы, дата проверки и ссылки на конкретную редакцию документации помогают проверить сведения независимо от поисковой системы. Разметка не гарантирует показ в выдаче или цитирование системами ИИ. Сборка без публичного адреса исключается из индексации.

The public build emits canonical URLs, language pairs, a multilingual sitemap, social cards and JSON-LD based on visible content. The guides cite their sources, date the compatibility details and distinguish released features from work in progress. Run `python3 check_site.py` after the build to verify the generated pages. Offline output has no public canonical URLs.

## Публичный сайт

Адрес сайта на GitHub Pages — https://custos.frdm.uk/. Соберите сайт с этим адресом, чтобы канонические ссылки, `robots.txt` и `sitemap.xml` совпадали с опубликованными страницами.

```bash
python3 build.py --site-url https://custos.frdm.uk
python3 check_site.py
```

## GitHub Pages

В Settings → Pages выберите GitHub Actions. При изменении `main` и при ручном запуске для этой ветки workflow получает публичный каталог из основного репозитория, собирает обе языковые версии и публикует их после проверок. Каждый час на 47-й минуте UTC workflow повторяет проверку. Если опубликованы тот же коммит сайта и та же версия каталога, повторная публикация пропускается. При недоступном или некорректном каталоге последняя успешная сборка остаётся доступной. Для pull request выполняется проверочная сборка с сохранённым в репозитории каталогом.

Workflow получает адрес у GitHub Pages для `sitemap.xml`, `robots.txt` и языковых ссылок. Для размещения на другом сервере передайте публичный URL через `python3 build.py --site-url https://example.org` и разместите содержимое `dist`. Публикация сохраняет файлы подтверждения Google и Яндекса. После развёртывания workflow проверяет их контрольные суммы, обе главные страницы, карту сайта и опубликованную ревизию.

Стабильные пакеты поступают из `groups` в публичном `docs/download-catalog.json` продукта. Необязательное поле `preview` описывает отдельный предварительный выпуск клиента. Генератор продукта должен опубликовать его с контрольными суммами. Если поля нет, на сайте остаётся ссылка на выпуски. Каталог для автономной сборки обновляется вручную из проверенного снимка командой `python3 refresh_downloads.py --source-file /path/to/download-catalog.json`.

The stable picker uses only published stable groups. The optional preview group comes from one published client prerelease and does not replace stable downloads. A PR checks the stored snapshot and generates both public and offline output without deploying.

## Содержимое

- `build.py` — шаблоны, маршруты и двуязычное описание продукта.
- `version_pages.py`, `template_tour.py` и `assets/template-tour.js` — обзор 2.0, примеры и упражнение по восстановлению.
- `search_meta.py` — языковые пары, навигация, карта сайта, социальные карточки и структурированные данные.
- `content/manuals/` — главы пользовательского руководства на русском и английском.
- `handbook.py` — каталог, статьи и оглавления. Поиск по разделам в `assets/handbook.js` работает локально, в том числе в офлайн-сборке.
- `refresh_downloads.py` — загрузка каталога выпусков, проверка версии формата, ссылок, размеров и формата SHA-256 перед заменой локальной копии.
- `landing.py`, `assets/home.js` и `assets/landing.css` — главная страница с выбором источников и мест хранения.
- `assets/training-*.js` — последовательности действий для уроков. `assets/coach-ui.*` отвечает за подсветку и расположение подсказок в окнах приложений.
- `workspace.py` и `assets/demo-entry.*` — переключение между приложениями и выбор уроков.
- `content/recipes.json` и `recipes.py` — примеры настройки на двух языках.
- `setup_picker.py` и `assets/setup-picker.*` — подбор установщиков и инструкций.
- `assets/social/` — готовые обложки Open Graph. Для их обновления при изменении дизайна запустите `node tools/social-cards.cjs` с Playwright и Chromium. Можно передать отдельные темы, например `home restore`. Обложки не генерируются при обычной сборке.
- `assets/lab-*.js` — общий учебный набор данных, интерфейсы клиента, Monitor и оболочка демостенда.
- `assets/monitor-release.css`, `assets/monitor/` и `assets/monitor-locale-*.js` — стили, шрифты, значки и строки из [Monitor 1.5.2](https://github.com/openpass1/custos/tree/server-v1.5.2/server). Стили ограничены контейнером Monitor. Формы редактора можно повторно получить из PHP-шаблонов через `tools/export-monitor-forms.php`.
- `assets/lab-client-material.js`, `assets/lab-client.css` и `assets/lab-task-editor.*` воспроизводят окно и редактор [клиента 1.7.0](https://github.com/openpass1/custos/tree/client-v1.7.0/client/src/Custos.Desktop).
- `assets/gallery.js` — просмотр скриншотов с увеличением и управлением с клавиатуры.
- `assets/` — фирменный знак и скриншоты CUSTOS, локальные шрифты Inter и иконки Lucide. Условия распространения шрифта и набора иконок находятся рядом с ними.
