/* CUSTOS Windows 1.7.0. Page order, controls and localized copy follow
   Custos.Desktop/EditorWindow.axaml, EditorPages.cs and the release resources. */
(() => {
  'use strict';
  const strings = /* RELEASE_STRINGS */ {
    "AccountAccessKey": ["Ключ доступа:", "Access key:"],
    "AccountAddTitle": ["Добавить учётную запись", "Add account"],
    "AccountByKey": ["По закрытому ключу", "With a private key"],
    "AccountBySecret": ["По паролю", "With a password"],
    "AccountDomain": ["Домен или компьютер:", "Domain or computer:"],
    "AccountDomainNote": ["Для доменной учётной записи укажите домен, например OFFICE. Для учётной записи NAS или другого компьютера поле можно оставить пустым; если доступа не будет, впишите имя этого NAS или компьютера, например NAS01.", "For a domain account enter the domain, for example OFFICE. For an account of a NAS or of another computer you may leave it empty; if access fails, enter the name of that NAS or computer, for example NAS01."],
    "AccountKeyNote": ["Закрытый ключ в формате OpenSSH или PEM, без пароля на ключе: текст, который начинается с «-----BEGIN». Вставьте его сюда или возьмите из файла. Служба хранит его в зашифрованном виде (Windows DPAPI) и больше не показывает.", "The private key in the OpenSSH or PEM format, without a passphrase: the text that starts with «-----BEGIN». Paste it here or take it from its file. The service keeps it encrypted (Windows DPAPI) and never shows it again."],
    "AccountKind": ["Вид:", "Kind:"],
    "AccountNone": ["Без учётной записи", "No account"],
    "AccountPassword": ["Пароль:", "Password:"],
    "AccountPasswordNote": ["Служба хранит пароль в зашифрованном виде (Windows DPAPI) и больше его не показывает.", "The service keeps the password encrypted (Windows DPAPI) and never shows it again."],
    "AccountPrivateKey": ["Закрытый ключ:", "Private key:"],
    "AccountSecretKey": ["Секретный ключ:", "Secret key:"],
    "AccountSecretNote": ["Служба хранит секретный ключ в зашифрованном виде (Windows DPAPI) и больше его не показывает.", "The service keeps the secret key encrypted (Windows DPAPI) and never shows it again."],
    "AccountService": ["Учётная запись службы (SYSTEM)", "Service account (SYSTEM)"],
    "AccountUser": ["Пользователь:", "User:"],
    "AdvancedAclArchive": ["Не действует: архивы ZIP и 7z не хранят права NTFS.", "Not used: ZIP and 7z archives do not keep NTFS permissions."],
    "AfterHeading": ["После выполнения", "When the run is over"],
    "AfterHibernate": ["Перевести в гибернацию", "Hibernate the computer"],
    "AfterNone": ["Ничего не делать", "Do nothing"],
    "AfterNote": ["Если в очереди есть другие задания, действие ждёт, пока очередь опустеет. Затем все вошедшие пользователи видят отсчёт 60 секунд с кнопкой «Отменить». После остановленного запуска ничего не происходит.", "If other tasks wait in the queue, this waits until the queue is empty. Everyone signed in then sees a 60-second countdown with «Cancel». Nothing happens after a run that was stopped."],
    "AfterRestart": ["Перезагрузить компьютер", "Restart the computer"],
    "AfterShutdown": ["Выключить компьютер", "Shut the computer down"],
    "AfterSleep": ["Перевести в сон", "Put the computer to sleep"],
    "ArchiveAuto": ["Авто", "Auto"],
    "ArchiveAutoCores": ["Авто (физ. ядер: {0})", "Auto (physical cores: {0})"],
    "ArchiveDictionary": ["Размер словаря", "Dictionary size"],
    "ArchiveEncrypt": ["Шифровать паролем (AES-256)", "Encrypt with a password (AES-256)"],
    "ArchiveEncryptNames": ["Шифровать и имена файлов (только 7z)", "Encrypt the file names too (7z only)"],
    "ArchiveEncryption": ["Шифрование", "Encryption"],
    "ArchiveFormat": ["Формат", "Format"],
    "ArchiveLevel": ["Уровень сжатия:", "Compression level:"],
    "ArchiveLevel0": ["0 — только упаковка, без сжатия", "0 — store only, no compression"],
    "ArchiveLevel1": ["1 — самое быстрое", "1 — fastest"],
    "ArchiveLevel5": ["5 — обычное (рекомендуется)", "5 — normal (recommended)"],
    "ArchiveLevel9": ["9 — ультра (медленно)", "9 — ultra (slow)"],
    "ArchiveLevelHelp": ["Чем выше уровень, тем меньше архив, но тем дольше упаковка. Уровень 5 — обычный баланс.\n7z сжимает методом LZMA2, ZIP — методом Deflate. На уровне 0 7z только складывает файлы в архив, без сжатия.", "Higher levels make smaller archives but take longer. Level 5 is the usual balance.\n7z compresses with LZMA2, ZIP with Deflate. At level 0 7z only stores the files, without compression."],
    "ArchiveMemoryEstimate": ["ОЗУ для сжатия ≈ {0}", "Compression memory ≈ {0}"],
    "ArchiveMemoryHelp": ["Оценка рассчитана по формуле 7-Zip для выбранного уровня, словаря и числа потоков. Для «Авто» берётся штатный словарь уровня а число потоков ограничено числом доступных физических ядер. Перед записью архива CUSTOS проверяет доступную память и может уменьшить число потоков или размер словаря, если для них выбрано «Авто».", "The estimate uses the 7-Zip formula for the selected level, dictionary and threads. Auto uses the standard dictionary for the level and caps the thread count at the number of available physical cores. At run time, CUSTOS also checks available memory. It can lower the thread count or the dictionary size when those settings are on Auto."],
    "ArchiveMirrorNote": ["Зеркало хранит обычные файлы: сжатие и шифрование к нему не применяются, проверка — применяется.", "A mirror keeps plain files: compression and encryption do not apply to it. Verification does."],
    "ArchiveNone": ["Без сжатия: обычные файлы", "No compression: plain files"],
    "ArchiveOpenAnywhere": ["Архивы остаются обычными файлами 7z и ZIP: их можно открыть 7-Zip и без CUSTOS.", "Archives stay ordinary 7z and ZIP files: 7-Zip opens them without CUSTOS."],
    "ArchivePasswordWarning": ["Запишите пароль и храните его отдельно от копий: без него архивы не откроет никто, в том числе CUSTOS.", "Write the password down and keep it apart from the backups: without it the archives cannot be opened by anyone, CUSTOS included."],
    "ArchiveSetPassword": ["Пароль…", "Password…"],
    "ArchiveSevenZip": ["7z (LZMA2)", "7z (LZMA2)"],
    "ArchiveSplit": ["Разбить на тома по", "Split into volumes of"],
    "ArchiveThreads": ["Потоки сжатия", "Compression threads"],
    "ArchiveVerify": ["Проверка", "Verification"],
    "ArchiveVolume700": ["700 МБ (CD)", "700 MB (CD)"],
    "ArchiveVolumeCustom": ["Свой размер:", "Own size:"],
    "ArchiveVolumeDvd": ["4,3 ГБ (DVD)", "4.3 GB (DVD)"],
    "ArchiveVolumeFat32": ["4 ГБ (лимит FAT32)", "4 GB (FAT32 limit)"],
    "ArchiveZip": ["ZIP (Deflate)", "ZIP (Deflate)"],
    "ButtonAddAccount": ["Добавить…", "Add…"],
    "ButtonCancel": ["Отмена", "Cancel"],
    "ButtonClose": ["Закрыть", "Close"],
    "ButtonConnectAccount": ["Подключить…", "Connect…"],
    "ButtonDown": ["Ниже", "Down"],
    "ButtonEdit": ["Изменить…", "Edit…"],
    "ButtonOk": ["ОК", "OK"],
    "ButtonRemove": ["Удалить", "Remove"],
    "ButtonTestAccess": ["Проверить доступ", "Check access"],
    "ButtonTestConnection": ["Проверить подключение", "Test connection"],
    "ButtonUp": ["Выше", "Up"],
    "CloudAnswer": ["Код или адрес:", "Code or address:"],
    "CloudAppFolder": ["Приложения/CUSTOS", "Apps/CUSTOS"],
    "CloudConnectButton": ["Подключить", "Connect"],
    "CloudConnectSteps": ["1. Нажмите «Открыть страницу входа». В браузере войдите в {0} и разрешите доступ приложению CUSTOS. Оно получит доступ только к папке «{1}», пароль от аккаунта CUSTOS не видит.\n2. Когда браузер вернётся, аккаунт подключится сам. Если этого не случилось (браузер на другом компьютере или сервис показал код), скопируйте код со страницы или весь адрес из адресной строки браузера, вставьте его ниже и нажмите «Подключить».", "1. Press «Open the sign-in page». Sign in to {0} in the browser and allow access for CUSTOS. It gets the folder «{1}» only; CUSTOS never sees the password.\n2. When the browser comes back, the account is connected by itself. If it does not (the browser is on another computer, or the page shows a code), copy the code from the page or the whole address from the address bar of the browser, paste it below and press «Connect»."],
    "CloudConnectTitle": ["Подключение аккаунта: {0}", "Connect an account: {0}"],
    "CloudCopyLink": ["Скопировать ссылку", "Copy the link"],
    "CloudOpenPage": ["Открыть страницу входа", "Open the sign-in page"],
    "DatabasesNote": ["Базы MySQL, MariaDB и PostgreSQL на этом компьютере (например, OSPanel) выгружаются целиком при каждом запуске программами самого сервера в папку «db» каждой копии. Папку данных сервера копировать файлами не нужно. Для MS SQL или 1С добавьте в «События» программу, которая делает дамп в папку-источник.", "Databases of MySQL, MariaDB and PostgreSQL on this computer (for example of OSPanel) are dumped whole in every run, by the server's own programs, into the folder «db» of each copy. The data folder of a server need not be copied as files. For MS SQL or 1C, add a program to «Events» that makes the dump into a source folder."],
    "DbBinDir": ["Папка программ:", "Folder of the programs:"],
    "DbEngine": ["Сервер:", "Server:"],
    "DbHost": ["Адрес:", "Address:"],
    "DbPassword": ["Пароль:", "Password:"],
    "DbPort": ["Порт:", "Port:"],
    "DbServerAddTitle": ["Добавить сервер баз данных", "Add a database server"],
    "DbUser": ["Пользователь:", "User:"],
    "DescCatchUp": [", пропущенный запуск — после включения", "; a missed run is made up when the computer is back on"],
    "DescEveryDay": ["каждый день в {0}", "every day at {0}"],
    "DescInterval": ["каждые {0} мин", "every {0} min"],
    "DescLastDay": ["в последний день", "the last day"],
    "DescManual": ["по запросу", "on request"],
    "DescMonthDay": ["{0}-го", "the {0}{1}"],
    "DescMonthly": ["каждый месяц {0} в {1}", "every month on {0} at {1}"],
    "DescMonthlyFebruary": ["(в феврале — в последний день)", "(on the last day in February)"],
    "DescOnDays": ["по {0} в {1}", "on {0} at {1}"],
    "DescOnDaysSuffix": ["по {0}", "on {0}"],
    "DescScheduleNever": ["никогда (в расписании нет времени запуска)", "never (the schedule has no times)"],
    "DescWeekdaysWeekend": ["выходным", "weekends"],
    "DescWeekdaysWork": ["будням", "weekdays"],
    "DestinationAccount": ["Учётная запись:", "Account:"],
    "DestinationAccountHelp": ["Сетевая папка открывается под этой учётной записью, а файлы этого компьютера служба читает как обычно. «Учётная запись службы» — это учётная запись самого компьютера: в домене она подходит, если компьютеру дан доступ к папке, а NAS в рабочей группе обычно требует отдельную учётную запись.", "The network folder is opened under this account; files on this computer are still read by the service. «Service account» is the account of this computer itself: it works in a domain if the computer may write to the share; a NAS in a workgroup usually needs a user account."],
    "DestinationAccountHelpCloud": ["Аккаунт сервиса подключается через браузер: нажмите «Подключить…», войдите и разрешите доступ. Пароль CUSTOS не видит: сервис выдаёт ему токен, который открывает только папку CUSTOS. Подключить аккаунт может только администратор и только на этом компьютере: сервер мониторинга может выбрать подключённый здесь аккаунт, но не добавить новый.", "The account of the service, connected in the browser: press «Connect…», sign in and allow access. CUSTOS never sees the password: the service gives it a token that reaches only the folder of CUSTOS. Only an administrator can connect an account, and only on this computer: the monitoring server can choose an account connected here but cannot add one."],
    "DestinationAccountHelpFtp": ["Пользователь и пароль сервера FTP. «Без учётной записи» — вход как anonymous.", "The user and the password of the FTP server. «No account» logs in as anonymous."],
    "DestinationAccountHelpS3": ["Ключ доступа к хранилищу (Access Key ID) и его секретный ключ. Дайте этому ключу только права из README CUSTOS: при Object Lock у него не должно быть права снимать защиту.", "The access key of the storage (Access Key ID) and its secret key. Give this key only the rights listed in the README of CUSTOS: with Object Lock it must not be able to lift the protection."],
    "DestinationAccountHelpSftp": ["Пользователь сервера SFTP, с паролем или с закрытым ключом.", "The user of the SFTP server, with a password or with a private key."],
    "DestinationAccountHelpWebDav": ["Пользователь и пароль сервера WebDAV. Многие облачные сервисы выдают для этого отдельный «пароль приложения».", "The user and the password of the WebDAV server. Many cloud services give a separate «app password» for this."],
    "DestinationAddTitle": ["Добавить назначение", "Add destination"],
    "DestinationAddress": ["Адрес:", "Address:"],
    "DestinationAddressHelp": ["Адрес WebDAV, как его даёт сервер, например https://cloud.example.org/remote.php/dav/files/user. Если не написать «https://» в начале, используется https.", "The address of WebDAV as the server gives it, for example https://cloud.example.org/remote.php/dav/files/user. Without «https://» in front, https is used."],
    "DestinationBucket": ["Бакет:", "Bucket:"],
    "DestinationBucketHelp": ["Имя бакета. CUSTOS бакеты не создаёт: сначала создайте его в хранилище (с Object Lock, если копии нужно защитить от удаления).", "The name of the bucket. CUSTOS does not create buckets: make it in the storage first (with Object Lock, if the copies are to be protected from deletion)."],
    "DestinationCloudWarning": ["Облачный диск не должен быть единственной копией: тот, кто получит права администратора на этом компьютере (например, шифровальщик), сможет удалить копии и там.", "A cloud drive must not be the only copy: whoever gets administrator rights on this computer (a ransomware, for example) can delete the copies there too."],
    "DestinationEditTitle": ["Назначение", "Destination"],
    "DestinationEndpoint": ["Адрес хранилища:", "Storage address:"],
    "DestinationEndpointHelp": ["Для хранилища, совместимого с S3 (MinIO, облачный провайдер): его адрес, например https://s3.example.org. Для Amazon S3 оставьте пустым.", "For a storage compatible with S3 (MinIO, a cloud provider): its address, for example https://s3.example.org. Leave it empty for Amazon S3."],
    "DestinationFolder": ["Папка:", "Folder:"],
    "DestinationFolderBucketHelp": ["Начало имён файлов в бакете, например office/pc01. Пусто — сам бакет. Несколько компьютеров могут писать в один бакет, если у каждого своя папка.", "The start of the names of the files in the bucket, for example office/pc01. Empty: the bucket itself. Several computers can share a bucket if each has a folder of its own."],
    "DestinationFolderCloudHelp": ["Папка внутри папки CUSTOS в аккаунте, например office/pc01. Пусто — сама папка CUSTOS. Доступ у CUSTOS только к этой папке, остальные файлы аккаунта ему недоступны.", "A folder inside the folder of CUSTOS in the account, for example office/pc01. Empty: the folder of CUSTOS itself. CUSTOS gets access to that folder only; the other files of the account stay out of its reach."],
    "DestinationFolderInBucket": ["Папка в бакете:", "Folder in the bucket:"],
    "DestinationFolderInCloud": ["Папка в «{0}»:", "Folder in «{0}»:"],
    "DestinationFolderOnDisk": ["Папка на диске:", "Folder on the disk:"],
    "DestinationFolderOnServer": ["Папка на сервере:", "Folder on the server:"],
    "DestinationFolderServerHelp": ["Путь от корня сервера (/backup/office) или, без косой черты в начале, от папки, в которую попадает учётная запись (backup/office). Пусто — сама эта папка. Если папки нет, она создаётся.", "A path from the root of the server (/backup/office) or, without a slash in front, from the folder the account starts in (backup/office). Empty: that folder itself. The folder is created if it is not there."],
    "DestinationFolderWebDavHelp": ["Папка внутри адреса, например backup/office. Пусто — сам адрес. Если папки нет, она создаётся.", "A folder below the address, for example backup/office. Empty: the address itself. The folder is created if it is not there."],
    "DestinationHost": ["Сервер:", "Server:"],
    "DestinationHostHelp": ["Имя или адрес сервера, например backup.example.org. Порт указывайте, только если он не обычный (SFTP 22, FTP и FTPS 21).", "The name or the address of the server, for example backup.example.org. Fill in the port only if it is not the usual one (SFTP 22, FTP and FTPS 21)."],
    "DestinationKind": ["Тип:", "Type:"],
    "DestinationKindHelp": ["Локальная папка — папка на диске этого компьютера.\nСетевая папка — путь вида \\\\server\\share\\folder, открывается под выбранной учётной записью.\nUSB-диск ищется по метке тома, поэтому смена буквы диска не мешает.\nSFTP, FTP, FTPS, WebDAV — папка на сервере.\nS3 — бакет Amazon S3 или совместимого хранилища; умеет защищать копии от удаления (Object Lock).\nGoogle Диск, Яндекс Диск, Dropbox — папка в облачном аккаунте, аккаунт подключается через браузер.", "Local folder: a folder on a disk of this computer.\nNetwork folder: a path like \\\\server\\share\\folder, opened under the chosen account.\nUSB disk: found by its volume label, so a new drive letter does not matter.\nSFTP, FTP, FTPS, WebDAV: a folder on a server.\nS3: a bucket of Amazon S3 or of a compatible storage; it can protect the copies from deletion (Object Lock).\nGoogle Drive, Yandex Disk, Dropbox: a folder in a cloud account, connected in the browser."],
    "DestinationLock": ["Защита от удаления:", "Protection from deletion:"],
    "DestinationLockHelp": ["Object Lock: столько дней после записи файл копии нельзя удалить или заменить, даже вирусу, который добрался до ключа доступа. Бакет должен быть создан с Object Lock. Работает с архивами и с «отдельной папкой для каждой копии», но не с зеркалом.\n\nХранение удаляет копию первым же запуском после срока, поэтому не ставьте дней больше, чем хранятся копии: хранилище переполнится.\n\nВ режиме «Compliance» удалить файлы до срока не может никто, включая поддержку хранилища. Сначала попробуйте «Governance».", "Object Lock: for this many days after it is written, a file of a copy cannot be deleted or replaced, not even by a virus that got hold of the access key. The bucket must have been created with Object Lock. It works with archives and with «a separate folder for each copy», not with a mirror.\n\nRetention deletes a copy in the first run after its time, so do not set more days than the copies are kept for: the storage fills up.\n\nIn the mode «Compliance» nobody can delete the files before the time, the support of the storage included. Try «Governance» first."],
    "DestinationLockMode": ["Режим защиты:", "Protection mode:"],
    "DestinationLockUnit": ["дней (0 — выключена)", "days (0 — off)"],
    "DestinationPartHelp": ["Архив больше этого размера пишется частями имя.zip.001, имя.zip.002 и т. д. 7-Zip открывает их как один архив, CUSTOS восстанавливает из них сам. Нужно там, где у сервиса есть предел размера файла: Яндекс Диск без подписки принимает файлы до 1 ГБ, поэтому у нового назначения на Яндекс Диске сразу стоит 900 МБ. 0 — архив одним файлом. Копию без сжатия это не касается.", "An archive larger than this is written in parts name.zip.001, name.zip.002 and so on. 7-Zip opens them as one archive, and CUSTOS restores from them by itself. It is needed where the service limits the size of a file: Yandex Disk without a subscription takes files of up to 1 GB, so a new Yandex Disk destination starts with 900 MB. 0: the archive is one file. A copy without compression is not cut."],
    "DestinationPartSize": ["Размер части:", "Part size:"],
    "DestinationPartUnit": ["МБ (0 — одним файлом)", "MB (0: one file)"],
    "DestinationPort": ["порт:", "port:"],
    "DestinationRegion": ["Регион:", "Region:"],
    "DestinationRegionHelp": ["Регион бакета, например eu-central-1. Многим совместимым хранилищам он не нужен: тогда оставьте пустым.", "The region of the bucket, for example eu-central-1. Many compatible storages need none: leave it empty then."],
    "DestinationServerKey": ["Ключ сервера:", "Server key:"],
    "DestinationServerKeyNone": ["ещё не подтверждён: нажмите «Проверить доступ»", "not confirmed yet: press «Check access»"],
    "DestinationSpeed": ["Ограничение скорости:", "Speed limit:"],
    "DestinationSpeedHelp": ["С какой скоростью копии отправляются в это назначение, чтобы канал оставался и для другой работы. 0 — без ограничения.", "How fast the copies are sent to this destination, so that the line is left for other work too. 0 means no limit."],
    "DestinationUsbHelp": ["Диск ищется по метке тома, поэтому буква диска не важна. В списке — метки дисков, подключённых сейчас. Папка — путь на этом диске без буквы, например Backup\\Office.", "The disk is found by its volume label, so its drive letter does not matter. The list offers the labels of the disks connected now. The folder is a path on that disk without the drive letter, for example Backup\\Office."],
    "DestinationUsbLabel": ["Метка диска:", "Disk label:"],
    "DestinationWorm": ["WORM на NAS:", "WORM on the NAS:"],
    "DestinationWormHelp": ["Заполните, если хранилище (NAS) защищает записанные файлы от изменения и удаления (WORM): сколько дней длится защита и через сколько часов после записи файл блокируется; минуты округляйте вверх до целых часов. Оба числа есть в настройках WORM общей папки на NAS.\n\nТогда копии пишутся сразу под своим именем, хранение удаляет старую копию только после конца её защиты, а каждый запуск проверяет, что хранилище действительно защищает файлы. Сюда можно писать только архивы или «отдельную папку для каждой копии», но не зеркало.\n\nХранилище, которое блокирует файл сразу после записи, не подходит: это покажет «Проверить доступ».", "Fill in if the storage (a NAS) protects written files from change and deletion (WORM): how many days the protection lasts, and how many hours after it is written a file is locked; round minutes up to whole hours. Take both from the WORM settings of the shared folder on the NAS.\n\nThen backups are written straight under their own names, retention deletes an old backup only once its protection is over, and every run tests that the storage really protects the files. Only archives and «a separate folder for each backup» can go there, not a mirror.\n\nStorage that locks a file at once after it is written does not fit: «Check access» tells."],
    "DestinationWormUnit": ["дн. защиты (0 — нет)", "days of protection (0 — none)"],
    "DestinationsNote": ["Куда записываются копии. Если назначений несколько, файлы читаются один раз и пишутся во все, а сбой одного не мешает остальным.", "Where the backups go. With several destinations the files are read once and written to all of them; if one fails, the others still get the backup."],
    "EditorBackupType": ["Тип копии", "Backup type"],
    "EditorComment": ["Комментарий", "Comment"],
    "EditorEnabled": ["Задание включено", "The task is on"],
    "EditorForceFull": ["Принудительная полная копия", "Forced full backup"],
    "EditorLayout": ["Размещение копий", "Layout of the backups"],
    "EditorLogAndQueue": ["Журнал и очередь", "Log and queue"],
    "EditorName": ["Название:", "Name:"],
    "EditorNewTask": ["Новое задание, ещё не сохранено", "New task, not saved yet"],
    "EditorReading": ["Чтение и копирование файлов", "Reading and copying files"],
    "EditorTitle": ["Задание — {0}", "Task — {0}"],
    "EditorTitleNew": ["Новое задание", "New task"],
    "EditorVss": ["Открытые файлы", "Open files"],
    "ErrorBadTime": ["«{0}» — не время. Пишите ЧЧ:ММ, например 21:30.", "«{0}» is not a time. Use HH:MM, for example 21:30."],
    "ErrorNameRequired": ["Введите название задания.", "Enter the task name."],
    "ErrorNoDestinations": ["Добавьте хотя бы одно назначение или отключите задание.", "Add at least one destination, or switch the task off."],
    "ErrorNoMonthDays": ["Выберите хотя бы одно число месяца.", "Choose at least one day of the month."],
    "ErrorNoSources": ["Добавьте хотя бы один источник или сервер баз данных либо отключите задание.", "Add at least one source or database server, or switch the task off."],
    "ErrorNoTimes": ["Укажите хотя бы одно время запуска.", "Enter at least one time."],
    "ErrorNoWeekdays": ["Отметьте хотя бы один день недели.", "Tick at least one day of the week."],
    "EventAddTitle": ["Добавить событие", "Add event"],
    "EventArguments": ["Аргументы:", "Arguments:"],
    "EventKindRun": ["Запустить программу или скрипт", "Run a program or script"],
    "EventKindStart": ["Запустить службу Windows", "Start a Windows service"],
    "EventKindStop": ["Остановить службу Windows", "Stop a Windows service"],
    "EventProgram": ["Программа:", "Program:"],
    "EventService": ["Служба:", "Service:"],
    "EventTimeout": ["Тайм-аут, минут:", "Time limit, minutes:"],
    "EventsAbortOnPre": ["Прервать задание, если событие «до» завершилось ошибкой", "Stop the task if an event before fails"],
    "EventsNote": ["Программы и скрипты выполняются от имени SYSTEM, без окна. Событие считается успешным, если программа завершилась с кодом 0. Что она выводит, попадает в журнал запуска.", "Programs and scripts run as SYSTEM, without a window. An event counts as done well when the program ends with code 0. What it prints goes to the run log."],
    "EventsPostHeading": ["После копирования", "After the backup"],
    "EventsPostNote": ["События «после» выполняются, даже если копирование не удалось или было остановлено, — чтобы остановленная служба снова запустилась. Ошибка события «после» даёт предупреждение.", "The events after run even when the backup failed or was stopped, so that a service stopped before starts again. A failed event after is a warning."],
    "EventsPreHeading": ["До копирования", "Before the backup"],
    "FilterExclude": ["Пропускать файлы:", "Skip files:"],
    "FilterExcludeDirs": ["Пропускать папки:", "Skip folders:"],
    "FilterExcludeDirsHelp": ["По одной папке на строке, она пропускается со всем содержимым. Имя (Temp, Cache) пропускается везде; путь от папки источника (Projects\\Old) или полный путь — только в этом месте. «Обзор…» добавляет полный путь.", "One folder per line; it is skipped with everything inside. A name (Temp, Cache) is skipped everywhere; a path from the source folder (Projects\\Old) or a full path only in that place. «Browse…» adds a full path."],
    "FilterExcludeHelp": ["Файлы по этим маскам не копируются, например *.bak; Thumbs.db.", "The files matching these masks are not copied, for example *.bak; Thumbs.db."],
    "FilterInclude": ["Только файлы:", "Only files:"],
    "FilterIncludeHelp": ["Если задано, копируются только файлы по этим маскам, например *.docx; *.xlsx. Пусто — все файлы.", "If set, only the files matching these masks are copied, for example *.docx; *.xlsx. Empty: all files."],
    "FiltersHeading": ["Фильтры", "Filters"],
    "FiltersNote": ["Действуют на все источники задания. Маски разделяются точкой с запятой: * — любые символы, ? — один символ.", "They apply to all sources of the task. Masks are separated by semicolons: * stands for any characters, ? for one character."],
    "ForceEvery": ["Каждый", "Every"],
    "ForceEveryRunsSuffix": ["-й запуск", "runs"],
    "ForceFullNote": ["Только для инкрементальных и дифференциальных заданий. Первая копия всегда полная, как и копия, для которой в назначении нет полной.", "Only for incremental and differential tasks. The first backup is always full, and so is a backup whose full one is missing in the destination."],
    "ForceMonthDay": ["В день месяца", "On the day of the month"],
    "ForceWeekday": ["В день недели", "On the weekday"],
    "GfsDaily": ["Дней:", "Days:"],
    "GfsMonthly": ["Месяцев:", "Months:"],
    "GfsWeekly": ["Недель:", "Weeks:"],
    "KeepTopDir": ["Сохранять папку верхнего уровня", "Keep the top folder"],
    "KeepTopDirHelp": ["Включено: D:\\Data копируется в <копия>\\Data\\…\nВыключено: содержимое D:\\Data ложится прямо в <копия>\\…", "On: D:\\Data is copied into <backup>\\Data\\…\nOff: the contents of D:\\Data go straight into <backup>\\…"],
    "KindDropbox": ["Dropbox", "Dropbox"],
    "KindFtp": ["Сервер FTP", "FTP server"],
    "KindFtps": ["Сервер FTP с шифрованием (FTPS)", "FTP server with TLS (FTPS)"],
    "KindGDrive": ["Google Диск", "Google Drive"],
    "KindLocal": ["Локальная папка", "Local folder"],
    "KindS3": ["Хранилище S3", "S3 storage"],
    "KindSftp": ["Сервер SFTP", "SFTP server"],
    "KindUnc": ["Сетевая папка", "Network folder"],
    "KindUsb": ["USB-диск", "USB disk"],
    "KindWebDav": ["WebDAV", "WebDAV"],
    "KindYaDisk": ["Яндекс Диск", "Yandex Disk"],
    "LastDayOfMonth": ["последний день месяца", "last day of the month"],
    "LayoutMirrorNote": ["Зеркало пишет файлы прямо в папку назначения, без отдельных папок для копий.", "A mirror writes the files straight into the destination folder, without folders per backup."],
    "LockModeCompliance": ["Compliance: до срока не может снять никто", "Compliance: nobody can lift it before the time"],
    "LockModeGovernance": ["Governance: владелец хранилища может снять", "Governance: the owner of the storage can lift it"],
    "LogLevel": ["Детальность журнала:", "Log detail:"],
    "LogLevelFiles": ["Каждый файл", "Every file"],
    "LogLevelInherit": ["Как в настройках программы", "As in the program settings"],
    "LogLevelSummary": ["Итоги и ошибки", "Totals and errors"],
    "MirrorExact": ["Точное: файлы, удалённые в источниках, удаляются и из зеркала", "Exact: files deleted in the sources are deleted from the mirror too"],
    "MirrorNote": ["Удаляются только файлы, которые положил в зеркало сам CUSTOS, остальные файлы в папке не трогаются. Если папка источника не прочиталась, в этот раз ничего не удаляется.", "Only files CUSTOS put into the mirror are ever deleted; other files in that folder stay. If a folder of the sources cannot be read, nothing is deleted that time."],
    "MirrorSafe": ["Безопасное: заменённые и удалённые файлы переносятся в папку _custos_deleted и хранятся", "Safe: replaced and deleted files are moved to the folder _custos_deleted and kept for"],
    "MirrorSafeDays": ["дней", "days"],
    "MonthDaysNote": ["Отметьте один или несколько дней. В месяце без выбранного дня (30 февраля) копия делается в его последний день, так что ни один месяц не пропускается.", "Tick one or more days. A month without the chosen day (30 February) runs on its last day, so no month is skipped."],
    "NameTemplate": ["Имя папки:", "Folder name:"],
    "NameTemplateExample": ["Например: {0}", "Example: {0}"],
    "NameTemplateHelp": ["Имя папки (или архива) каждой копии. Выберите вариант из списка или наберите свой. {task} — название задания, {yyyy}-{MM}-{dd} {HH}-{mm} — дата и время запуска, {type} — Full, Incremental или Differential, {computer} — имя компьютера.", "The name of the folder (or archive) of each backup. Pick a variant from the list or type your own. {task} is the task name, {yyyy}-{MM}-{dd} {HH}-{mm} the date and time of the run, {type} Full, Incremental or Differential, {computer} the computer name."],
    "NewTaskName": ["Новое задание", "New task"],
    "PageAdvanced": ["Дополнительно", "Advanced"],
    "PageArchive": ["Сжатие и проверка", "Compression and checks"],
    "PageBasic": ["Основное", "Basic"],
    "PageDatabases": ["Базы данных", "Databases"],
    "PageDestinations": ["Назначения", "Destinations"],
    "PageEvents": ["События", "Events"],
    "PageRetention": ["Хранение", "Retention"],
    "PageSchedule": ["Расписание", "Schedule"],
    "PageSources": ["Источники", "Sources"],
    "PathVariablesNote": ["В пути можно использовать переменные: %USERPROFILE%, %APPDATA%, %LOCALAPPDATA%, %OneDrive% (пользователя, который первым сохранил задание), другие переменные Windows, например %SystemDrive%, а также {computer}, {task}, {yyyy}, {MM}, {dd}.", "The path may hold variables: %USERPROFILE%, %APPDATA%, %LOCALAPPDATA%, %OneDrive% (of whoever saved the task first), other Windows variables like %SystemDrive%, and {computer}, {task}, {yyyy}, {MM}, {dd}."],
    "PreserveAcl": ["Сохранять права NTFS файлов и папок", "Keep NTFS permissions of files and folders"],
    "Priority": ["Приоритет в очереди:", "Priority in the queue:"],
    "PriorityHelp": ["Если в очереди несколько заданий, первым выполняется то, у которого число больше. Задания выполняются по одному.", "When several tasks wait in the queue, the one with the higher number runs first. Tasks run one at a time."],
    "ReadRetries": ["Повторов при ошибке чтения:", "Retries after a read error:"],
    "ReadRetriesHelp": ["Сколько раз ещё пробовать прочитать файл после ошибки, с паузой 2 секунды. 0 — не повторять.", "How many more times to try a file that could not be read, 2 seconds apart. 0: no retries."],
    "RemoteHost": ["Адрес:", "Address:"],
    "RemotePort": ["Порт:", "Port:"],
    "RemoteSpeedUnit": ["МБ/с (0 — без ограничения)", "MB/s (0 — no limit)"],
    "RemoteUser": ["Пользователь:", "User:"],
    "RetentionAge": ["Удалять копии старше", "Delete backups older than"],
    "RetentionAgeSuffix": ["дней", "days"],
    "RetentionCount": ["Хранить последние", "Keep the last"],
    "RetentionCountSuffix": ["полных копий вместе с их цепочками", "full backups with their chains"],
    "RetentionGfs": ["Дед-отец-сын: копия за каждый день, полная копия за каждую неделю и месяц", "Grandfather-father-son: a backup for each day, a full backup for each week and month"],
    "RetentionGfsEmpty": ["Дед-отец-сын: укажите хотя бы одну дневную, недельную или месячную копию.", "Grandfather-father-son: keep at least one daily, weekly or monthly backup."],
    "RetentionGfsHint": ["Например, 7, 4 и 12 оставляют последнюю копию каждого из последних 7 дней и последнюю полную копию каждой из последних 4 недель и 12 месяцев. Для этого инкрементальное или дифференциальное задание само делает полной первую копию каждой недели, а инкрементальные копии между полными удаляются, когда выходят из дней. Копии, на которых построена оставленная, тоже остаются. Одно такое задание заменяет пару заданий «каждый день» и «каждую неделю».", "For example 7, 4 and 12 keep the last backup of each of the last 7 days and the last full backup of each of the last 4 weeks and 12 months. For that an incremental or differential task makes its first backup of every week full by itself; the incremental backups in between go once they leave the days. A backup that a kept one builds on stays too. One such task replaces the pair of tasks \"daily\" and \"weekly\"."],
    "RetentionMirrorNote": ["Зеркало — одна копия, которая обновляется, поэтому удалять здесь нечего. Сколько безопасное зеркало хранит заменённые и удалённые файлы, задаётся на странице «Основное».", "A mirror is one copy that is kept up to date, so there is nothing to delete here. How long a safe mirror keeps replaced and deleted files is set on the «Basic» page."],
    "RetentionNone": ["Хранить все копии", "Keep all backups"],
    "RetentionRules": ["Правила, которые действуют всегда", "Rules that always apply"],
    "RetentionRulesText": ["• Последняя успешная полная копия не удаляется никогда.\n• Если запуск завершился ошибкой, ничего не удаляется.\n• Копии находятся по содержимому назначения, поэтому учитываются и сделанные до переустановки.\n• Хранение работает для архивов и для «Отдельной папки для каждой копии». Общая папка и зеркало обновляются на месте, удалять в них нечего.", "• The last successful full backup is never deleted.\n• If a run ends with an error, nothing is deleted.\n• The backups are found by looking into the destination itself, so the ones made before a reinstall count too.\n• Retention works with archives and with «A separate folder for each backup». One shared folder and a mirror are updated in place and have nothing to delete."],
    "RetentionSharedNote": ["Копии пишутся в одну общую папку и обновляются в ней: прежние версии не хранятся, поэтому удалять нечего. Чтобы хранить копии какое-то время, включите «{0}» на странице «{1}» или выберите архив на странице «{2}».", "The backups go into one shared folder and are updated there: earlier versions are not kept, so there is nothing to delete. To keep backups for a while, turn on «{0}» on the «{1}» page or choose an archive on the «{2}» page."],
    "Save": ["Сохранить", "Save"],
    "ScheduleByInterval": ["По таймеру, каждые N минут", "By timer, every N minutes"],
    "ScheduleCatchUp": ["Догонять пропущенный запуск", "Catch up a missed run"],
    "ScheduleCatchUpHelp": ["Если в момент запуска компьютер был выключен или спал, задание выполнится один раз после включения. Учитывается только последний пропущенный запуск за 7 дней.", "If the computer was off or asleep at the time of a run, the task runs once when the computer is back. Only the last missed run of the past 7 days counts."],
    "ScheduleDaily": ["Ежедневно", "Daily"],
    "ScheduleInterval": ["Каждые:", "Every:"],
    "ScheduleManual": ["Только вручную", "Only by hand"],
    "ScheduleMonthDays": ["Числа месяца:", "Days of the month:"],
    "ScheduleMonthly": ["Ежемесячно", "Monthly"],
    "SchedulePreview": ["Простыми словами", "In plain words"],
    "ScheduleTimeZoneNote": ["Время — местное время этого компьютера.", "Times are the local time of this computer."],
    "ScheduleTimes": ["Время:", "Time:"],
    "ScheduleTimesHelp": ["Одно или несколько времён через запятую, например 12:30, 21:00.", "One or more times separated by commas, for example 12:30, 21:00."],
    "ScheduleType": ["Запуск:", "Run:"],
    "ScheduleUpcoming": ["Ближайшие запуски: {0}", "Next runs: {0}"],
    "ScheduleWeekdays": ["Дни недели:", "Days:"],
    "ScheduleWeekly": ["Еженедельно", "Weekly"],
    "SeparateFolders": ["Отдельная папка для каждой копии", "A separate folder for each backup"],
    "SeparateFoldersHelp": ["Включено: каждая копия ложится в свою папку с именем по шаблону ниже, а старые копии удаляются по правилам хранения.\nВыключено: файлы пишутся прямо в папку назначения и обновляются там при каждом запуске; прежние версии не сохраняются.", "On: each backup goes into its own folder, named by the template below, and old backups are deleted by the retention rules.\nOff: the files go straight into the destination folder and are updated there at each run; earlier versions are not kept."],
    "SkipHidden": ["Пропускать скрытые файлы и папки", "Skip hidden files and folders"],
    "SkipSystem": ["Пропускать системные файлы и папки", "Skip system files and folders"],
    "SkipTemp": ["Пропускать временные файлы", "Skip temporary files"],
    "SourceAddLinux": ["Linux-сервер…", "Linux server…"],
    "SourceAddTitle": ["Добавить источник", "Add source"],
    "SourceEditTitle": ["Источник", "Source"],
    "SourceFile": ["Файл", "File"],
    "SourceFolder": ["Папка", "Folder"],
    "SourceNetwork": ["Сетевая папка", "Network folder"],
    "SourceNote": ["Файлы, открытые в других программах, читаются из теневой копии, если в задании включён VSS (страница «Дополнительно»). Сетевые папки читаются без VSS.", "Files open in other programs are read from a shadow copy when VSS is on for the task (page «Advanced»). Network folders are read without VSS."],
    "SourcePath": ["Путь:", "Path:"],
    "SourceRecursive": ["Включая подпапки", "Include subfolders"],
    "SourcesNote": ["Папки и файлы, которые нужно копировать. Сетевую папку можно читать под отдельной учётной записью.", "Folders and files to back up. A network folder can be read under its own account."],
    "TypeDifferentialHint": ["Копируются файлы, изменившиеся с последней полной копии. С каждым разом копия растёт, зато для восстановления нужны только полная и последняя дифференциальная.", "The files changed since the last full backup are copied. The backup grows each time, but a restore needs only the full and the last differential backup."],
    "TypeDifferentialTitle": ["Дифференциальная", "Differential"],
    "TypeFullHint": ["Каждый раз копируются все файлы. Надёжно и просто, но долго и занимает больше места.", "Every time all files are copied. Reliable and simple, but slow, and takes more space."],
    "TypeFullTitle": ["Полная", "Full"],
    "TypeIncrementalHint": ["Копируются только файлы, изменившиеся с прошлой копии любого типа. Быстро и экономно, но для восстановления нужна полная копия и все инкрементальные после неё.", "Only the files changed since the last backup of any type are copied. Fast and thrifty, but a restore needs the full backup and all incremental ones after it."],
    "TypeIncrementalTitle": ["Инкрементальная", "Incremental"],
    "TypeMirrorHint": ["Папка назначения поддерживается такой же, как источники: копируются только новые и изменённые файлы. Без сжатия и отдельных папок, файлы открываются как есть.", "The destination folder is kept the same as the sources: only new and changed files are copied. No compression and no separate folders, the files open as they are."],
    "TypeMirrorTitle": ["Зеркало", "Mirror"],
    "VerifyEveryRuns": ["Проверять новую копию каждый N-й запуск:", "Verify the new backup every N-th run:"],
    "VerifyEveryRunsHelp": ["0 — никогда, 1 — каждый раз. Архивы распаковываются «в никуда» с контролем сумм, копии без сжатия читаются и сверяются. На диск ничего не пишется.", "0 = never, 1 = every run. Archives are unpacked into nowhere with their checksums checked; plain copies are read back and compared. Nothing is written to disk."],
    "VerifyStoredDays": ["Проверять все хранящиеся копии раз в N дней:", "Verify all stored backups every N days:"],
    "VerifyStoredDaysHelp": ["0 — выключено. Выполняется после успешного запуска, когда подошёл срок. Повреждённая копия делает запуск ошибочным.", "0 = off. Done after a successful run when the time has come. A damaged backup makes the run an error."],
    "VssAbort": ["прервать задание", "stop the task"],
    "VssContinue": ["копировать без неё, с предупреждением", "copy without it, with a warning"],
    "VssEnabled": ["Использовать теневую копию (VSS)", "Use a shadow copy (VSS)"],
    "VssHelp": ["Windows делает снимок дисков с источниками, и файлы, открытые в других программах (почтовые и учётные базы и т. п.), копируются из него в согласованном виде. Работает только для дисков этого компьютера.", "Windows takes a snapshot of the disks with the sources, and files open in other programs (mail databases, accounting databases and the like) are copied from it in a consistent state. Works for disks of this computer only."],
    "VssOnFailure": ["Если теневая копия не удалась:", "If the shadow copy fails:"]
  };
  const pages = [
    ['basic','PageBasic','description'], ['sources','PageSources','folder','SourcesNote'],
    ['databases','PageDatabases','database','DatabasesNote'], ['destinations','PageDestinations','hard_drive','DestinationsNote'],
    ['schedule','PageSchedule','schedule','ScheduleTimeZoneNote'], ['archive','PageArchive','folder_zip','ArchiveOpenAnywhere'],
    ['retention','PageRetention','layers'], ['events','PageEvents','bolt','EventsNote'], ['advanced','PageAdvanced','tune']
  ];
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const checked = value => value ? ' checked' : '';
  const off = value => value ? ' disabled' : '';
  const destinationKinds = [
    ['local','KindLocal'],['unc','KindUnc'],['usb','KindUsb'],['sftp','KindSftp'],['ftp','KindFtp'],
    ['ftps','KindFtps'],['webdav','KindWebDav'],['s3','KindS3'],['gdrive','KindGDrive'],['yadisk','KindYaDisk'],['dropbox','KindDropbox']
  ];
  const image = (kind, fallback='') => window.CustosClientGlyph?.(kind) || (fallback ? '<span aria-hidden="true">'+fallback+'</span>' : '');
  // Palettes.g.cs from the same release, in the order of the editor's CSS colour roles.
  const roles='primary on-primary accent tint on-tint base pane input fg help line outline info'.split(' ');
  const palettes={
    "neutral": [
      "4a5c92 ffffff dbe1ff dde2f9 414659 eeeeee f9f9f9 ffffff 1b1b1b 474648 c8c6c7 787678 e8e8e8",
      "b3c5ff 192e60 314578 414659 dde2f9 1f1f1f 131313 0e0e0e e2e2e2 c8c6c7 474648 929092 2a2a2a"
    ],
    "graphite": [
      "000000 e2e2e2 3b3b3b d4d4d4 1b1b1b eeeeee f9f9f9 ffffff 1b1b1b 474747 c6c6c6 777777 e8e8e8",
      "ffffff 1b1b1b d4d4d4 474747 e2e2e2 1f1f1f 131313 0e0e0e e2e2e2 c6c6c6 474747 919191 2a2a2a"
    ],
    "blue": [
      "004f96 ffffff 0067c0 bed6ff 465c80 eeeeee f9f9f9 ffffff 1b1b1b 474648 c8c6c7 787678 e8e8e8",
      "a6c8ff 003060 0067c0 30476a 9fb6de 1f1f1f 131313 0e0e0e e2e2e2 c8c6c7 474648 929092 2a2a2a"
    ],
    "warm": [
      "4a5c92 ffffff dbe1ff dde2f9 414659 f8ece2 fff8f4 ffffff 201b15 504539 d4c4b5 827568 f2e6dc",
      "b3c5ff 192e60 314578 414659 dde2f9 241f19 18120d 120d08 ece0d7 d4c4b5 504539 9c8e81 2f2923"
    ],
    "sepia": [
      "7c5635 ffffff f4dfcb f0e0cf 4f4539 f8ecdf fff8f3 ffffff 201b13 504535 d4c4af 827563 f2e6d9",
      "efbd94 48290b 524436 4f4539 f0e0cf 241f17 17130b 120d07 ece1d4 d4c4af 504535 9c8f7b 2f2921"
    ]
  };
  // The client uses local wall-clock times. Interval schedules start from local midnight each day.
  function describeSchedule(task,lang,now=new Date(),count=1) {
    const get=(key,...args)=>strings[key][lang==='ru'?0:1].replace(/\{(\d+)\}/g,(_,n)=>args[n]);
    const unique=values=>[...new Set(values)].sort((a,b)=>a-b);
    const join=items=>new Intl.ListFormat(lang,{type:'conjunction'}).format(items);
    const allDays=[1,2,3,4,5,6,7], mode=task.schedule;
    const chosen=unique((task.weekdays ?? (mode==='weekly'?[task.weekday || 1]:allDays)).map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=7));
    const weekdays=chosen.length || mode==='weekly' ? chosen : allDays;
    const months=unique((task.monthdays ?? [task.monthday || 1]).map(Number).filter(n=>Number.isInteger(n)&&(n===-1||n>=1&&n<=31)).map(n=>n===-1?31:n));
    const suppliedTimes=task.times ?? [task.time];
    const minutes=unique(suppliedTimes.map(value=>String(value??'').trim()).filter(value=>/^([01]?\d|2[0-3]):[0-5]\d$/.test(value)).map(value=>{
      const [h,m]=value.split(':').map(Number);return h*60+m;
    }));
    const hoursText=join(minutes.map(min=>String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0')));
    const daysKey=weekdays.join(',');
    const week=lang==='ru'?['пн','вт','ср','чт','пт','сб','вс']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const daysText=daysKey==='1,2,3,4,5'?get('DescWeekdaysWork'):daysKey==='6,7'?get('DescWeekdaysWeekend'):join(weekdays.map(n=>week[n-1]));
    let slots=minutes, text=get('DescManual');
    if(mode==='interval') {
      const step=Number(task.interval);
      slots=Number.isInteger(step)&&step>0&&step<=1440 ? Array.from({length:Math.ceil(1440/step)},(_,n)=>n*step) : [];
      text=get('DescInterval',step)+(weekdays.length===7?'':' '+get('DescOnDaysSuffix',daysText));
    } else if(mode==='monthly') {
      const dayNames=months.map(n=>{
        if(n===31)return get('DescLastDay');
        const suffix=n>=11&&n<=13?'th':({1:'st',2:'nd',3:'rd'})[n%10]||'th';
        return get('DescMonthDay',n,suffix);
      });
      text=get('DescMonthly',join(dayNames),hoursText);
      if(!months.includes(31)&&months.some(n=>n>=29))text+=' '+get('DescMonthlyFebruary');
    } else if(mode==='daily'||mode==='weekly') {
      text=weekdays.length===7?get('DescEveryDay',hoursText):get('DescOnDays',daysText,hoursText);
    } else slots=[];
    if(mode!=='manual' && (!slots.length || !(mode==='monthly'?months.length:weekdays.length))) text=get('DescScheduleNever');
    if(mode!=='manual' && task.catchUp!==false && slots.length)text+=get('DescCatchUp');
    const upcoming=[];
    if(slots.length) {
      for(let offset=0;offset<=400&&upcoming.length<count;offset++) {
        const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset);
        const last=new Date(day.getFullYear(),day.getMonth()+1,0).getDate();
        if(mode==='monthly'?!months.some(n=>Math.min(n,last)===day.getDate()):!weekdays.includes(day.getDay()||7))continue;
        for(const at of slots) {
          const slot=new Date(day.getFullYear(),day.getMonth(),day.getDate(),Math.floor(at/60),at%60);
          // In a DST gap the native ScheduleCalculator advances to the first valid 30-minute step.
          if(slot.getHours()*60+slot.getMinutes()!==at){
            for(let skipped=30;skipped<=240;skipped+=30){
              const local=new Date(day.getFullYear(),day.getMonth(),day.getDate(),0,at+skipped);
              if(local.getHours()*60+local.getMinutes()===(at+skipped)%1440){slot.setTime(local.getTime());break;}
            }
          }
          if(slot>now&&(!upcoming.length||slot>upcoming[upcoming.length-1]))upcoming.push(slot);
          if(upcoming.length===count)break;
        }
      }
    }
    return {text:text.charAt(0).toLocaleUpperCase(lang)+text.slice(1),upcoming};
  }
  // Lessons can inspect fields from a different tab without submitting or modifying the form.
  const drafts = new WeakMap();
  function open({root, store, lang, t, model, isNew, compressionMemory, onSave, onClose}) {
    const get = (key,...args) => (strings[key]?.[lang==='ru'?0:1] ?? key).replace(/\{(\d+)\}/g,(token,index)=>args[index] ?? token);
    const msg = (key,...args) => esc(get(key,...args));
    const label = key => esc(get(key).replace(/:\s*$/,''));
    const week = t(['пн','вт','ср','чт','пт','сб','вс'],['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);
    const repeatOptions = [['daily','ScheduleDaily'],['weekly','ScheduleWeekly'],['monthly','ScheduleMonthly'],['interval','ScheduleByInterval'],['manual','ScheduleManual']];
    const template = '{task} {yyyy}-{MM}-{dd} {HH}-{mm} ({type})';
    const original = JSON.parse(JSON.stringify(model));
    const m = Object.assign({
      enabled:true, type:'full', format:'copy', level:5, dictMiB:0, threads:0, comment:'', filters:'',
      sources:model.source?[model.source]:[], destinations:model.destination?[model.destination]:[],
      exclude:'~$*; *.tmp; *.log',excludeDirs:'',keepTopDir:true,skipHidden:false,skipSystem:true,skipTemp:true,
      separate:true,nameTemplate:template, schedule:'daily', time:'00:00',weekdays:model.schedule==='weekly'?[model.weekday||1]:[1,2,3,4,5,6,7],monthdays:[model.monthday||1],
      interval:60,catchUp:true,verifyRuns:model.verify?1:0,verifyDays:0,retention:'count',keepFull:12,maxAge:30,
      gfsDaily:7,gfsWeekly:4,gfsMonthly:12,forceEvery:false,forceEveryRuns:7,forceWeekday:false,forceDay:7,forceMonth:false,forceMonthDay:1,
      mirrorMode:'safe',mirrorDays:30,vss:true,vssFailure:'abort',retries:1,acl:true,logLevel:'inherit',priority:0,
      after:'none',abortOnPre:true,split:false,volume:700,volumeCustom:1024
    },original);
    m.monthdays=[...new Set(m.monthdays.map(day=>Number(day)===-1?31:Number(day)))];
    // The Monitor may have moved the primary start since a visitor last edited this task.
    let timeText = [m.time||'00:00',...(m.times || []).slice(1)].join(', ');
    const originalName = store.label(m.name || '');
    let displayName = originalName;
    let active='basic',problem='',problemField='',picker=null,closed=false;
    const dialog=document.createElement('dialog');
    dialog.className='ce-editor';
    dialog.setAttribute('aria-labelledby','ce-window-title');
    drafts.set(dialog,()=>{
      const times=parsedTimes();
      return JSON.parse(JSON.stringify({
        ...m, isNew, page:active, problem, problemField, times, timeError:timeError(times), name:displayName.trim()
      }));
    });
    const opener=document.activeElement;
    const title = get(isNew?'EditorTitleNew':'EditorTitle',originalName);
    const options = (entries,value) => entries.map(([key,title])=>'<option value="'+esc(key)+'"'+(String(key)===String(value)?' selected':'')+'>'+esc(title)+'</option>').join('');
    const optKeys = entries => entries.map(([key,title])=>[key,get(title)]);
    const help = key => key ? '<button class="ce-help" type="button" aria-label="'+msg(key)+'" title="'+msg(key)+'">'+(image('help','?'))+'</button>' : '';
    const field = (key,control,hint='',tip='') => '<div class="ce-field"><label><span>'+label(key)+'</span><span class="ce-control">'+control+(hint?'<small>'+msg(hint)+'</small>':'')+'</span></label>'+help(tip)+'</div>';
    const input = (name,value,props='') => '<input name="'+name+'" value="'+esc(value)+'" '+props+'>';
    const number = (name,min,max,disabled=false) => input(name,m[name],'type="number" min="'+min+'" max="'+max+'" required'+off(disabled));
    const select = (name,entries,value,disabled=false) => '<select name="'+name+'"'+off(disabled)+'>'+options(entries,value)+'</select>';
    const switcher = (name,key,description='',disabled=false) => '<label class="ce-switch"><input type="checkbox" name="'+name+'" role="switch"'+checked(m[name])+off(disabled)+'><span class="ce-switch-knob"></span><span>'+msg(key)+(description?'<small>'+msg(description)+'</small>':'')+'</span></label>';
    const check = (name,key,disabled=false) => '<label class="ce-check"><input type="checkbox" name="'+name+'"'+checked(m[name])+off(disabled)+'><span>'+msg(key)+'</span></label>';
    const radio = (name,value,key,description='',disabled=false) => '<label class="ce-radio"><input type="radio" name="'+name+'" value="'+esc(value)+'"'+checked(String(m[name])===value)+off(disabled)+'><span>'+msg(key)+(description?'<small>'+msg(description)+'</small>':'')+'</span></label>';
    const heading = (key,tip='') => '<h3>'+msg(key)+help(tip)+'</h3>';
    const note = (key,cls='') => '<p class="ce-note '+cls+'">'+msg(key)+'</p>';
    const action = (act,key,icon='',idx=null,disabled=false) => '<button type="button" class="ce-action" data-ce-action="'+act+'"'+(idx===null?'':' data-index="'+idx+'"')+off(disabled)+'>'+image(icon)+msg(key)+'</button>';
    const iconButton = (act,key,kind,index,disabled=false) => '<button type="button" class="ce-icon" data-ce-action="'+act+'" data-index="'+index+'" title="'+msg(key)+'" aria-label="'+msg(key)+'"'+off(disabled)+'>'+image(kind,get(key))+'</button>';
    const inline = (...controls) => '<div class="ce-line">'+controls.join('')+'</div>';
    const choices = values => values.map(value=>[value,value]);
    const days = week.map((title,i)=>[i+1,title]);
    const month = Array.from({length:31},(_,i)=>[i+1,i===30?get('LastDayOfMonth'):String(i+1)]);
    const smallInfo = text => '<div class="ce-info">'+text+'</div>';
    const sampleOnly = t('Образец формы. Для подключения нужен установленный клиент.', 'Sample form. Connections require an installed client.');
    const limits = {priority:[-100,100,'advanced'],retries:[0,5,'advanced'],interval:[1,1440,'schedule'],verifyDays:[0,3650,'archive'],
      verifyRuns:[0,1000,'archive'],volumeCustom:[1,1000000,'archive'],keepFull:[1,1000,'retention'],maxAge:[1,3650,'retention'],
      gfsDaily:[0,1000,'retention'],gfsWeekly:[0,1000,'retention'],gfsMonthly:[0,1000,'retention'],forceEveryRuns:[2,1000,'basic'],mirrorDays:[1,3650,'basic']};
    function basic() {
      const forceDisabled=m.type==='full';
      return field('EditorName',input('name',displayName,'maxlength="200" required autocomplete="off"'))+
        switcher('enabled','EditorEnabled')+heading('EditorBackupType')+
        radio('type','full','TypeFullTitle','TypeFullHint')+radio('type','incremental','TypeIncrementalTitle','TypeIncrementalHint')+
        radio('type','differential','TypeDifferentialTitle','TypeDifferentialHint')+radio('type','mirror','TypeMirrorTitle','TypeMirrorHint')+
        (m.type==='mirror'?'<div class="ce-indent">'+radio('mirrorMode','exact','MirrorExact')+
          inline(radio('mirrorMode','safe','MirrorSafe'),number('mirrorDays',1,3650,m.mirrorMode!=='safe'),msg('MirrorSafeDays'))+note('MirrorNote')+'</div>':
          heading('EditorForceFull')+inline(check('forceEvery','ForceEvery',forceDisabled),number('forceEveryRuns',2,1000,forceDisabled||!m.forceEvery),msg('ForceEveryRunsSuffix'))+
          inline(check('forceWeekday','ForceWeekday',forceDisabled),select('forceDay',days,m.forceDay,forceDisabled||!m.forceWeekday))+
          inline(check('forceMonth','ForceMonthDay',forceDisabled),select('forceMonthDay',month,m.forceMonthDay,forceDisabled||!m.forceMonth))+note('ForceFullNote'))+
        heading('EditorComment')+'<textarea name="comment" rows="3" maxlength="4000" aria-label="'+msg('EditorComment')+'">'+esc(m.comment)+'</textarea>';
    }
    function cards(group) {
      const src=group==='source', items=src?m.sources:m.destinations;
      if(!items.length) return '<div class="ce-empty">'+msg(src?'ErrorNoSources':'ErrorNoDestinations')+'</div>';
      return '<div class="ce-cards">'+items.map((path,i)=>'<div class="ce-card">'+image(src?'folder':'hard_drive')+'<span><b>'+esc(path)+'</b><small>'+
        msg(path.startsWith('\\\\')?'KindUnc':src?(store.sources().includes(path)?'SourceFolder':'SourceFile'):'KindLocal')+'</small></span><div>'+
        iconButton('up-'+group,'ButtonUp','arrow_upward',i,i===0)+iconButton('down-'+group,'ButtonDown','arrow_downward',i,i===items.length-1)+
        iconButton('edit-'+group,'ButtonEdit','edit',i)+iconButton('remove-'+group,'ButtonRemove','delete',i)+'</div></div>').join('')+'</div>';
    }
    function sources() {
      return cards('source')+inline(action('add-source','SourceAddTitle','add'),action('remote','SourceAddLinux','dns'))+
        switcher('keepTopDir','KeepTopDir','KeepTopDirHelp')+heading('FiltersHeading')+note('FiltersNote')+
        field('FilterExclude',input('exclude',m.exclude),'FilterExcludeHelp')+
        field('FilterExcludeDirs','<textarea name="excludeDirs" rows="2">'+esc(m.excludeDirs)+'</textarea>','FilterExcludeDirsHelp')+
        check('skipHidden','SkipHidden')+check('skipSystem','SkipSystem')+check('skipTemp','SkipTemp')+
        field('FilterInclude',input('filters',m.filters),'FilterIncludeHelp');
    }
    function destinations() {
      const mirror=m.type==='mirror';
      return cards('destination')+action('add-destination','DestinationAddTitle','add')+heading('EditorLayout','SeparateFoldersHelp')+
        (mirror?note('LayoutMirrorNote'):switcher('separate','SeparateFolders'))+
        (mirror || (!m.separate&&m.format==='copy')?'':field('NameTemplate',input('nameTemplate',m.nameTemplate,'list="ce-patterns" maxlength="200"')+
          '<datalist id="ce-patterns">'+options(choices([template,'{task} {yyyy}-{MM}-{dd} {HH}-{mm}','{task} {yyyy}-{MM}-{dd} ({type})','{computer} '+template]),m.nameTemplate)+'</datalist><small data-ce-example>'+esc(templateExample())+'</small>','','NameTemplateHelp'));
    }
    function templateExample() {
      const now=new Date(), pad=n=>String(n).padStart(2,'0');
      const tokens={task:displayName||get('NewTaskName'),computer:'OFFICE-PC',yyyy:now.getFullYear(),
        MM:pad(now.getMonth()+1),dd:pad(now.getDate()),HH:pad(now.getHours()),mm:pad(now.getMinutes()),
        type:({full:'Full',incremental:'Incremental',differential:'Differential',mirror:'Full'})[m.type]};
      const text=m.nameTemplate.replace(/\{(\w+)\}/g,(word,key)=>tokens[key]??word);
      return m.nameTemplate?get('NameTemplateExample',text+(m.format==='copy'?'':'.'+m.format)):'';
    }
    function parsedTimes() {
      const words=timeText.trim().split(/[,;\s]+/).filter(Boolean);
      return [...new Set(words.map(value=>/^([01]?\d|2[0-3]):[0-5]\d$/.test(value) ? value.padStart(5,'0') : value))].sort();
    }
    function timeError(times) {
      if (!times.length) return get('ErrorNoTimes');
      const bad=times.find(value=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(value));
      return bad ? get('ErrorBadTime',bad) : '';
    }
    function scheduleInfo() {
      const vals=parsedTimes(),timed=['daily','weekly','monthly'].includes(m.schedule),byDay=['daily','weekly','interval'].includes(m.schedule);
      const issue=(timed && timeError(vals)) ||
        (byDay&&!m.weekdays.length?get('ErrorNoWeekdays'):m.schedule==='monthly'&&!m.monthdays.length?get('ErrorNoMonthDays'):'');
      if(issue)return esc(issue);
      const {text,upcoming}=describeSchedule({...m,times:vals},lang,new Date(),3);
      const fmt=new Intl.DateTimeFormat(lang,{dateStyle:'short',timeStyle:'short'});
      return esc(text)+(upcoming.length?'<small>'+msg('ScheduleUpcoming',upcoming.map(date=>fmt.format(date)).join(', '))+'</small>':'');
    }
    function chips(name,entries) {
      return '<div class="ce-chips">'+entries.map(([key,value])=>'<button type="button" class="ce-chip" data-ce-chip="'+name+'" value="'+key+'" aria-pressed="'+m[name].includes(key)+'">'+esc(value)+'</button>').join('')+'</div>';
    }
    function schedule() {
      return '<div class="ce-segment"><span>'+label('ScheduleType')+'</span><div role="group" aria-label="'+label('ScheduleType')+'">'+
        repeatOptions.map(([v,key])=>'<button type="button" data-ce-schedule="'+v+'" aria-pressed="'+(v===m.schedule)+'">'+esc(get(key).split(',')[0])+'</button>').join('')+'</div></div>'+
        (['daily','weekly','interval'].includes(m.schedule)?heading('ScheduleWeekdays')+chips('weekdays',days):m.schedule==='monthly'?heading('ScheduleMonthDays')+chips('monthdays',month)+note('MonthDaysNote'):'')+
        (m.schedule==='interval'?field('ScheduleInterval',number('interval',1,1440)) : m.schedule==='manual'?'':field('ScheduleTimes',input('times',timeText,'maxlength="180"'),'ScheduleTimesHelp'))+
        (m.schedule==='manual'?'':switcher('catchUp','ScheduleCatchUp','ScheduleCatchUpHelp'))+
        heading('SchedulePreview')+smallInfo(image('event_available')+'<span data-ce-summary>'+scheduleInfo()+'</span>');
    }
    function archive() {
      const locked=m.type==='mirror',packed=!locked&&m.format!=='copy',seven=packed&&m.format==='7z';
      const levels=Array.from({length:10},(_,i)=>[i,get(['ArchiveLevel0','ArchiveLevel1',2,3,4,'ArchiveLevel5',6,7,8,'ArchiveLevel9'][i].toString())]);
      const dictionaries=Array.from({length:19},(_,i)=>2**(i-8));
      const memory=n=>new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(n);
      const dictionaryText=n=>n<1 ? memory(n*1024)+' '+t('КБ','KB') : memory(n)+' '+t('МБ','MB');
      const volumes=[[700,'ArchiveVolume700'],[4095,'ArchiveVolumeFat32'],[4480,'ArchiveVolumeDvd'],[-1,'ArchiveVolumeCustom']];
      return heading('ArchiveFormat')+(locked?note('ArchiveMirrorNote'):'')+
        inline(radio('format','copy','ArchiveNone','',locked),radio('format','zip','ArchiveZip','',locked),radio('format','7z','ArchiveSevenZip','',locked))+
        field('ArchiveLevel',select('level',levels,m.level,!packed),'','ArchiveLevelHelp')+
        (seven&&Number(m.level)>0?field('ArchiveDictionary',select('dictMiB',[[0,get('ArchiveAuto')],...dictionaries.map(n=>[n,dictionaryText(n)])],m.dictMiB))+
          field('ArchiveThreads',select('threads',[[0,get('ArchiveAutoCores',4)],...choices(Array.from({length:Math.min(256,Math.max(8,Number(m.threads)||0))},(_,i)=>i+1))],m.threads))+
          smallInfo(msg('ArchiveMemoryEstimate',dictionaryText(compressionMemory(m.level,m.dictMiB,m.threads)/1048576))+help('ArchiveMemoryHelp')):'')+
        (seven?inline(check('split','ArchiveSplit'),select('volume',optKeys(volumes),m.volume,!m.split),m.split&&Number(m.volume)===-1?number('volumeCustom',1,1000000):''):'')+
        heading('ArchiveEncryption')+inline(switcher('encrypt','ArchiveEncrypt','',!packed),action('password','ArchiveSetPassword','key',null,!packed||!m.encrypt))+
        check('encryptNames','ArchiveEncryptNames',!seven||!m.encrypt)+note('ArchivePasswordWarning','ce-warning')+
        heading('ArchiveVerify')+field('VerifyEveryRuns',number('verifyRuns',0,1000),'VerifyEveryRunsHelp')+
        field('VerifyStoredDays',number('verifyDays',0,3650),'VerifyStoredDaysHelp');
    }
    function retention() {
      const blocked=m.type==='mirror' || (m.format==='copy'&&!m.separate);
      return (blocked?smallInfo(m.type==='mirror'?msg('RetentionMirrorNote'):msg('RetentionSharedNote',get('SeparateFolders'),get('PageDestinations'),get('PageArchive'))):'')+
        radio('retention','all','RetentionNone','',blocked)+inline(radio('retention','count','RetentionCount','',blocked),number('keepFull',1,1000,blocked||m.retention!=='count'),msg('RetentionCountSuffix'))+
        inline(radio('retention','age','RetentionAge','',blocked),number('maxAge',1,3650,blocked||m.retention!=='age'),msg('RetentionAgeSuffix'))+
        radio('retention','gfs','RetentionGfs','RetentionGfsHint',blocked)+inline(...[['gfsDaily','GfsDaily'],['gfsWeekly','GfsWeekly'],['gfsMonthly','GfsMonthly']].map(([n,k])=>'<label>'+label(k)+' '+number(n,0,1000,blocked||m.retention!=='gfs')+'</label>'))+
        heading('RetentionRules')+note('RetentionRulesText');
    }
    function events() {
      return heading('EventsPreHeading')+action('event','EventAddTitle','add')+check('abortOnPre','EventsAbortOnPre',true)+
        heading('EventsPostHeading')+action('event','EventAddTitle','add')+note('EventsPostNote')+heading('AfterHeading')+
        select('after',optKeys([['none','AfterNone'],['shutdown','AfterShutdown'],['restart','AfterRestart'],['sleep','AfterSleep'],['hibernate','AfterHibernate']]),m.after)+note('AfterNote')+
        smallInfo(esc(t('Действия с программами, службами и питанием доступны для ознакомления.', 'Program, service and power actions can be explored in this demo.')));
    }
    function advanced() {
      return heading('EditorVss')+switcher('vss','VssEnabled','VssHelp')+field('VssOnFailure',select('vssFailure',optKeys([['abort','VssAbort'],['continue','VssContinue']]),m.vssFailure,!m.vss))+
        heading('EditorReading')+field('ReadRetries',number('retries',0,5),'ReadRetriesHelp')+check('acl','PreserveAcl',m.format!=='copy')+
        (m.format==='copy'?'':note('AdvancedAclArchive'))+heading('EditorLogAndQueue')+
        field('LogLevel',select('logLevel',optKeys([['inherit','LogLevelInherit'],['summary','LogLevelSummary'],['files','LogLevelFiles']]),m.logLevel))+
        field('Priority',number('priority',-100,100),'PriorityHelp');
    }
    const forms={basic,sources,databases:()=>action('database','DbServerAddTitle','add'),destinations,schedule,archive,retention,events,advanced};
    function draw({focus='', keepY=false}={}) {
      const current=pages.find(([id])=>id===active);
      const scrolled=keepY ? dialog.querySelector('.ce-pane')?.scrollTop||0 : 0;
      const nav=pages.map(([id,key,kind])=>'<button type="button" data-ce-page="'+id+'"'+(active===id?' aria-current="page"':'')+'>'+image(kind)+msg(key)+'</button>').join('');
      const revision=isNew?get('EditorNewTask'):t('Ревизия ','Revision ')+(m.revision||1);
      dialog.innerHTML='<header class="ce-caption"><span class="ce-product">'+image('shield')+'CUSTOS</span><span id="ce-window-title">'+esc(title)+'</span><button type="button" data-ce-action="cancel" aria-label="'+msg('ButtonClose')+'">×</button></header>'+
        '<div class="ce-layout"><aside class="ce-sidebar"><h2>'+esc(title)+'</h2><nav aria-label="'+esc(title)+'">'+nav+'</nav><small>'+esc(revision)+'</small></aside>'+
        '<label class="ce-compact"><select aria-label="'+esc(title)+'" name="page">'+options(pages.map(([id,key])=>[id,get(key)]),active)+'</select></label>'+
        '<form class="ce-pane" id="ce-task-form" novalidate><h2 tabindex="-1">'+msg(current[1])+'</h2>'+(current[3]?note(current[3]):'')+forms[active]()+'</form>'+
        '<footer><p role="alert">'+esc(problem)+'</p>'+action('cancel','ButtonCancel')+action('save','Save','check')+'</footer></div>';
      dialog.querySelector('.ce-pane').scrollTop=scrolled;
      if(focus)dialog.querySelector(focus)?.focus({preventScroll:true});
    }
    const weekdaysOrMonths = (value,array,defaultValue) => array.includes(value)?value:array[0]??defaultValue;
    function save() {
      const times=parsedTimes();
      let error=null;
      function invalid(page,txt,name='') { if(!error)error={page,txt,name}; }
      if(!displayName.trim())invalid('basic',get('ErrorNameRequired'),'name');
      if(m.enabled&&!m.sources.length)invalid('sources',get('ErrorNoSources'));
      if(m.enabled&&!m.destinations.length)invalid('destinations',get('ErrorNoDestinations'));
      if(m.type!=='mirror' && (m.separate||m.format!=='copy')&&!m.nameTemplate.trim())invalid('destinations',t('Введите шаблон имени.','Enter a name template.'),'nameTemplate');
      const timing = timeError(times);
      if(!['manual','interval'].includes(m.schedule) && timing)invalid('schedule',timing,'times');
      if(['daily','weekly','interval'].includes(m.schedule)&&!m.weekdays.length)invalid('schedule',get('ErrorNoWeekdays'));
      if(m.schedule==='monthly'&&!m.monthdays.length)invalid('schedule',get('ErrorNoMonthDays'));
      if(m.format!=='copy'&&m.encrypt&&!m.demoPassword)invalid('archive',t('Выберите учебный пароль.','Choose the sample password.'),'encrypt');
      if(m.retention==='gfs'&&![m.gfsDaily,m.gfsWeekly,m.gfsMonthly].some(n=>n>0))invalid('retention',get('RetentionGfsEmpty'),'gfsDaily');
      for(const [name,[min,max,page]] of Object.entries(limits)){
        if(name==='maxAge'&&m.retention!=='age' || name==='keepFull'&&m.retention!=='count' || name.startsWith('gfs')&&m.retention!=='gfs' ||
          name==='interval'&&m.schedule!=='interval' || name==='volumeCustom'&&(!m.split||m.volume!==-1) ||
          name==='forceEveryRuns'&&(!m.forceEvery||m.type==='full'||m.type==='mirror') || name==='mirrorDays'&&(m.type!=='mirror'||m.mirrorMode!=='safe'))continue;
        if(!Number.isInteger(m[name])||m[name]<min||m[name]>max)invalid(page,t('Введите целое число от ','Enter a whole number from ')+min+t(' до ',' to ')+max+'.',name);
      }
      if(error){active=error.page;problem=error.txt;problemField=error.name;draw({focus:error.name?'[name="'+error.name+'"]':'.ce-pane h2'});return;}
      m.name=displayName.trim()===originalName&&model.name ? model.name : displayName.trim();
      m.source=m.sources[0]||'';m.destination=m.destinations[0]||'';
      if(!['manual','interval'].includes(m.schedule)){m.times=times;m.time=times[0];}
      m.weekday=weekdaysOrMonths(m.weekday,m.weekdays,1);m.monthday=weekdaysOrMonths(m.monthday,m.monthdays,1);
      m.verify=Number(m.verifyRuns)>0;
      if(m.type==='mirror'){m.format='copy';m.separate=false;}
      m.revision=(Number(m.revision)||0)+1;
      onSave(m);close();
    }
    function close(){
      if(closed)return;
      closed=true;closePicker();
      drafts.delete(dialog);
      if(dialog.open && dialog.close)dialog.close();
      dialog.remove();onClose?.();
      if(opener?.isConnected)opener.focus({preventScroll:true});
    }
    function toggleHelp(container,btn){
      const previous=container.querySelector('.ce-tooltip'),wasOpen=!!previous&&btn.nextElementSibling===previous;
      previous?.remove();
      if(!wasOpen){const tip=document.createElement('span');tip.className='ce-tooltip';tip.role='status';tip.textContent=btn.title;btn.after(tip);}
    }
    function closePicker(){
      if(!picker)return;
      const d=picker;picker=null;
      if(d.open&&d.close)d.close();
      d.remove();
    }
    function showModal(d){
      const client=root.querySelector('.cl-work'),dark=client?.dataset.dark==='true';
      const palette=palettes[client?.dataset.colour]||palettes.neutral;
      palette[dark?1:0].split(' ').forEach((value,i)=>d.style.setProperty('--ce-'+roles[i],'#'+value));
      d.dataset.dark=String(dark);
      document.body.appendChild(d);
      if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
    }
    function createPicker(titleKey,builder,submit){
      closePicker();
      const p=picker=document.createElement('dialog');
      p.className='ce-picker';p.setAttribute('aria-labelledby','ce-pick-title');
      let state={};
      const paint=focus=>{
        const {html,accept=true,acceptLabel='ButtonOk',title}=builder(state);
        p.innerHTML='<header><h2 id="ce-pick-title">'+esc(title??get(titleKey))+'</h2><button type="button" data-ce-action="dismiss" aria-label="'+msg('ButtonClose')+'">×</button></header>'+
          '<div class="ce-pick-body">'+html+'</div><footer><p class="ce-pick-error" role="alert"></p>'+action('dismiss',accept?'ButtonCancel':'ButtonClose')+
          (accept?action('accept',acceptLabel,'check'):'')+'</footer>';
        if(focus)p.querySelector('[name="'+focus+'"]')?.focus({preventScroll:true});
      };
      p.addEventListener('change',ev=>{
        const el=ev.target;
        if(!el.name)return;
        state[el.name]=el.type==='checkbox'?el.checked:el.value;
        if(el.dataset.repaint!==undefined||el.name==='kind'||el.name==='engine'){
          if(el.name==='kind'){delete state.path;delete state.reference;delete state.part;delete state.auth;}
          paint(el.name);
        }
      });
      p.addEventListener('cancel',ev=>{ev.preventDefault();if(state.reference){delete state.reference;paint();p.querySelector('[data-ce-action=account]')?.focus();}else closePicker();});
      p.addEventListener('click',ev=>{
        const btn=ev.target.closest('button');
        if(!btn)return;
        if(btn.dataset.ceAction==='dismiss'){
          if(state.reference){delete state.reference;paint();p.querySelector('[data-ce-action=account]')?.focus();return;}
          closePicker();return;
        }
        if(btn.dataset.ceAction==='account'){state.reference=true;paint();p.querySelector('header button')?.focus();return;}
        if(btn.classList.contains('ce-help')){toggleHelp(p,btn);return;}
        if(btn.dataset.ceAction==='accept'){
          p.querySelectorAll('input[name],select[name]').forEach(el=>{
            if(el.disabled||el.type==='radio'&&!el.checked)return;
            state[el.name]=el.type==='checkbox'?el.checked:el.value;
          });
          const err=submit?.(state);
          if(err){p.querySelector('[role=alert]').textContent=err;return;}
          closePicker();problem='';draw({keepY:true,focus:'.ce-pane h2'});
        }
      });
      paint();showModal(p);
    }
    function destinationDetails(kind,state) {
      const cloud=['gdrive','yadisk','dropbox'].includes(kind),bucket=kind==='s3',web=kind==='webdav';
      const ftp=kind==='ftp'||kind==='ftps',sftp=kind==='sftp',unc=kind==='unc';
      const nameKey=destinationKinds.find(entry=>entry[0]===kind)[1],provider=get(nameKey);
      const appFolder=kind==='gdrive'?'CUSTOS':get('CloudAppFolder');
      const sample=(name,value)=>input(name,value,'disabled');
      const demoClose={accept:false};
      if(state.reference && cloud){
        return {...demoClose,title:get('CloudConnectTitle',provider),html:'<p class="ce-note">'+msg('CloudConnectSteps',provider,appFolder)+'</p>'+
          inline(action('preview','CloudOpenPage','open_in_new',null,true),action('preview','CloudCopyLink','content_copy',null,true))+
          field('CloudAnswer',sample('answer',''))+action('preview','CloudConnectButton','check',null,true)+smallInfo(esc(sampleOnly))};
      }
      if(state.reference){
        const byKey=sftp&&state.auth==='key';
        const authWays=inline(...[['password','AccountBySecret'],['key','AccountByKey']].map(([value,key])=>
          '<label class="ce-radio"><input type="radio" name="auth" data-repaint value="'+value+'"'+checked((state.auth||'password')===value)+'>'+msg(key)+'</label>'));
        return {...demoClose,title:get('AccountAddTitle'),html:field('AccountKind',select('account-kind',[['sample',unc?'Windows':provider]],'sample',true))+
          field(bucket?'AccountAccessKey':'AccountUser',sample('sampleUser',bucket?'EXAMPLEKEY':'custos-demo'))+
          (unc?field('AccountDomain',sample('domain','EXAMPLE'))+note('AccountDomainNote'):'')+(sftp?authWays:'')+
          (byKey?field('AccountPrivateKey','<textarea rows="4" disabled></textarea>')+note('AccountKeyNote'):
            field(bucket?'AccountSecretKey':'AccountPassword',sample('samplePassword','••••••••'))+note(bucket?'AccountSecretNote':'AccountPasswordNote'))+
          smallInfo(esc(sampleOnly))};
      }
      const accountTip=cloud?'DestinationAccountHelpCloud':bucket?'DestinationAccountHelpS3':sftp?'DestinationAccountHelpSftp':
        ftp?'DestinationAccountHelpFtp':web?'DestinationAccountHelpWebDav':'DestinationAccountHelp';
      const text=unc?get('AccountService'):ftp||web?get('AccountNone'):'—';
      const account=field('DestinationAccount',inline(select('account',[[0,text]],0),action('account',cloud?'ButtonConnectAccount':'ButtonAddAccount','person_add')),'',accountTip);
      const unit=(name,value,key,min,max,unitKey,tip,repaint=false)=>field(key,inline(input(name,value,'type="number" min="'+min+'" max="'+max+'"'+(repaint?' data-repaint':'')),msg(unitKey)),'',tip);
      const speed=unit('speed',state.speed??0,'DestinationSpeed',0,1000000,'RemoteSpeedUnit','DestinationSpeedHelp');
      let address='';
      if(bucket)address=field('DestinationEndpoint',sample('endpoint','https://s3.example.test'),'','DestinationEndpointHelp')+
        field('DestinationBucket',sample('bucket','custos-demo'),'','DestinationBucketHelp')+field('DestinationRegion',sample('region','eu-central-1'),'','DestinationRegionHelp');
      if(ftp||sftp||web)address=field(web?'DestinationAddress':'DestinationHost',web?sample('host','https://storage.example.test/dav'):
        inline(sample('host','storage.example.test'),'<label>'+label('DestinationPort')+' '+sample('port',sftp?'22':'21')+'</label>'),'',web?'DestinationAddressHelp':'DestinationHostHelp');
      const folderLabel=cloud?get('DestinationFolderInCloud',appFolder):bucket?'DestinationFolderInBucket':web?'DestinationFolder':'DestinationFolderOnServer';
      const folder=field(folderLabel,sample('path',bucket||cloud?'office':'/backups/office'),'',
        cloud?'DestinationFolderCloudHelp':bucket?'DestinationFolderBucketHelp':web?'DestinationFolderWebDavHelp':'DestinationFolderServerHelp');
      const cloudPart=cloud?unit('part',state.part??(kind==='yadisk'?900:0),'DestinationPartSize',0,1000000,'DestinationPartUnit','DestinationPartHelp')+
        note('DestinationCloudWarning','ce-warning'):'';
      const protection=bucket?unit('lock',state.lock??0,'DestinationLock',0,36500,'DestinationLockUnit','DestinationLockHelp',true)+
        (Number(state.lock)>0?field('DestinationLockMode',select('lockMode',optKeys([['governance','LockModeGovernance'],['compliance','LockModeCompliance']]),state.lockMode||'governance')):''):'';
      const fingerprint=sftp?smallInfo(image('key')+'<span>'+label('DestinationServerKey')+'<small>'+msg('DestinationServerKeyNone')+'</small></span>'):'';
      return {address,folder,account,speed,cloudPart,protection,fingerprint};
    }
    function pathPicker(src,index){
      const items=src?m.sources:m.destinations, existing=items[index];
      const groups=store.sources(),destSamples={
        local:['D:\\Backups','D:\\Backups\\Office'],unc:['\\\\NAS-01\\Backup\\Office','\\\\NAS-02\\Archive'],usb:['E:\\Backups']
      };
      const initialKind=existing?.startsWith('\\\\')?'unc':src && existing&&!groups.includes(existing)?'file':!src && /^E:/i.test(existing||'')?'usb':src?'folder':'local';
      const sourceKinds=[['folder','SourceFolder'],['file','SourceFile'],['unc','SourceNetwork']];
      createPicker(src?(existing?'SourceEditTitle':'SourceAddTitle'):(existing?'DestinationEditTitle':'DestinationAddTitle'),state=>{
        const kind=state.kind??initialKind;
        const samples=src?(kind==='folder'?groups:kind==='file'?groups.flatMap(folder=>store.files(folder).map(f=>folder+'\\'+f.path.replaceAll('/','\\'))):[]):
          destSamples[kind]||[];
        if(existing && kind===initialKind && !samples.includes(existing))samples.unshift(existing);
        const selected=state.path??(kind===initialKind?existing:null)??samples.find(path=>!items.includes(path))??samples[0]??'';
        const kinds=src?inline(...sourceKinds.map(([v,key])=>'<label class="ce-radio"><input type="radio" name="kind" value="'+v+'"'+checked(v===kind)+'><span>'+msg(key)+'</span></label>')):
          field('DestinationKind',select('kind',optKeys(destinationKinds),kind),'','DestinationKindHelp');
        if(src){
          if(!samples.length)return {html:kinds+field('SourcePath',input('path','\\\\FILES-01\\Share','disabled'))+field('DestinationAccount',select('account',[[0,get('AccountService')]],0,true))+
            note('SourceNote')+note('PathVariablesNote')+smallInfo(esc(sampleOnly)),accept:false};
          return {html:kinds+field('SourcePath',select('path',choices(samples),selected))+
            '<label class="ce-check"><input type="checkbox" name="recursive"'+checked(state.recursive??m.recursion?.[existing]??true)+off(kind==='file')+'>'+msg('SourceRecursive')+'</label>'+
            note('SourceNote')+note('PathVariablesNote')};
        }
        const form=destinationDetails(kind,state);
        if(state.reference)return form;
        const test=action('preview','ButtonTestAccess','network_check',null,true);
        if(!samples.length){
          return {html:kinds+form.address+form.folder+form.account+form.speed+form.cloudPart+form.protection+form.fingerprint+
            note('PathVariablesNote')+test+smallInfo(esc(sampleOnly)),accept:false};
        }
        const usb=kind==='usb',unc=kind==='unc';
        const worm=field('DestinationWorm',inline(input('worm',0,'type="number" disabled'),msg('DestinationWormUnit')),'','DestinationWormHelp');
        return {html:kinds+field(usb?'DestinationFolderOnDisk':'DestinationFolder',select('path',choices(samples),selected))+
          (usb?field('DestinationUsbLabel',input('usb','CUSTOS-DEMO','disabled'),'','DestinationUsbHelp'):'')+
          (unc?form.account+form.speed:'')+worm+note('PathVariablesNote')+test};
      },state=>{
        if(!state.path)return;
        if(items.some((path,i)=>i!==index&&path===state.path))return t('Этот путь уже добавлен.','This path is already listed.');
        if(!src && state.speed!==undefined && (!Number.isInteger(Number(state.speed))||Number(state.speed)<0||Number(state.speed)>1000000))return t('Укажите скорость от 0 до 1000000.','Enter a speed between 0 and 1000000.');
        if(existing)items.splice(index,1,state.path);else items.push(state.path);
        const map=src?(m.recursion??={}):(m.speedLimits??={});
        if(existing && existing!==state.path)delete map[existing];
        map[state.path]=src?state.recursive!==false:Number(state.speed||0);
      });
    }
    function referencePicker(kind){
      if(kind==='password'){
        createPicker('ArchiveSetPassword',()=>({html:smallInfo(esc(t('Для этого задания можно выбрать учебный пароль. Он существует только в демостенде.', 'Choose the sample password for this task. It is local to the demo.')))+
          field('DbPassword',input('demoPassword','••••••••','disabled')),acceptLabel:'ButtonOk'}),()=>{m.demoPassword=true;});return;
      }
      const isDb=kind==='database',isRemote=kind==='remote';
      const titleKey=isDb?'DbServerAddTitle':isRemote?'SourceAddLinux':'EventAddTitle';
      createPicker(titleKey,state=>{
        const engine=state.engine||'mysql',eventKind=state.kind||'run';
        const html=isDb?field('DbEngine',select('engine',[['mysql','MySQL / MariaDB'],['postgres','PostgreSQL']],engine))+
          field('DbBinDir',input('bin',engine==='mysql'?'C:\\MariaDB\\bin':'C:\\PostgreSQL\\bin','disabled'))+
          field('DbHost',input('host','127.0.0.1','disabled'))+field('DbPort',input('port',engine==='mysql'?3306:5432,'disabled'))+
          field('DbUser',input('user','custos-demo','disabled'))+field('DbPassword',input('password','••••••••','disabled'))+
          action('preview','ButtonTestConnection','network_check',null,true):
          isRemote?field('RemoteHost',input('host','files-01.example.test','disabled'))+field('RemotePort',input('port','22','disabled'))+
            field('RemoteUser',input('user','custos-demo','disabled'))+action('preview','ButtonTestConnection','network_check',null,true):
            field('EventAddTitle',select('kind',optKeys([['run','EventKindRun'],['stop','EventKindStop'],['start','EventKindStart']]),eventKind))+
              (eventKind==='run'?field('EventProgram',input('program','C:\\Example\\prepare.cmd','disabled'))+field('EventArguments',input('args','','disabled')):
              field('EventService',input('service','CUSTOS Demo','disabled')))+field('EventTimeout',input('timeout','3600','disabled'));
        return {html:html+smallInfo(esc(isDb||isRemote?sampleOnly:t('Образец события. Выполнение команд доступно в установленном клиенте.', 'Sample event. Running commands requires an installed client.'))),accept:false};
      });
    }
    const redrawFor=new Set(['type','mirrorMode','forceEvery','forceMonth','forceWeekday','format','level','dictMiB','threads','separate','split','volume','encrypt','retention','vss','catchUp']);
    function edit(event){
      const el=event.target,name=el.name;
      if(!name||name==='page')return;
      if(name==='name')displayName=el.value;
      else if(name==='times')timeText=el.value;
      else if(el.type==='checkbox')m[name]=el.checked;
      else if(el.type==='number'||['dictMiB','threads','level','forceDay','forceMonthDay','volume'].includes(name))m[name]=el.value===''?null:Number(el.value);
      else m[name]=el.value;
      if(problem){problem='';dialog.querySelector('footer [role=alert]').textContent='';}
      if(active==='schedule')dialog.querySelector('[data-ce-summary]').innerHTML=scheduleInfo();
      if(name==='nameTemplate')dialog.querySelector('[data-ce-example]').textContent=templateExample();
    }
    dialog.addEventListener('input',edit);
    dialog.addEventListener('change',ev=>{
      const el=ev.target;
      if(el.name==='page'){active=el.value;draw({focus:'[name=page]'});return;}
      edit(ev);
      if(redrawFor.has(el.name)){
        if(m.type==='mirror')m.format='copy';
          draw({keepY:true,focus:'[name="'+el.name+'"]'+(el.type==='radio'?'[value="'+el.value+'"]':'')});
      }
    });
    dialog.addEventListener('click',ev=>{
      const btn=ev.target.closest('button');
      if(!btn)return;
      const {cePage,ceAction,ceSchedule,ceChip}=btn.dataset;
      if(btn.classList.contains('ce-help')){
        toggleHelp(dialog,btn);
        return;
      }
      if(cePage){active=cePage;draw({focus:'[data-ce-page="'+active+'"]'});return;}
      if(ceSchedule){m.schedule=ceSchedule;draw({focus:'[data-ce-schedule="'+m.schedule+'"]'});return;}
      if(ceChip){const value=Number(btn.value),arr=m[ceChip];m[ceChip]=arr.includes(value)?arr.filter(x=>x!==value):[...arr,value].sort((a,b)=>a-b);
        draw({keepY:true,focus:'[data-ce-chip="'+ceChip+'"][value="'+value+'"]'});return;}
      if(ceAction==='save'){save();return;}
      if(ceAction==='cancel'){close();return;}
      if(['database','remote','event','password'].includes(ceAction)){referencePicker(ceAction);return;}
      if(!ceAction)return;
      const [verb,kind]=ceAction.split('-'), index=Number(btn.dataset.index);
      const src=kind==='source', items=src?m.sources:m.destinations;
      if(verb==='edit'||verb==='add')pathPicker(src,index);
      else if(['remove','up','down'].includes(verb)){
        if(verb==='remove')items.splice(index,1);
        else {const target=index+(verb==='up'?-1:1);[items[target],items[index]]=[items[index],items[target]];}
        draw({keepY:true,focus:'[data-ce-action="add-'+kind+'"]'});
      }
    });
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    dialog.addEventListener('submit',event=>{event.preventDefault();save();});
    dialog.addEventListener('keydown',event=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();save();}
      if(event.key==='Escape'){event.preventDefault();close();}
    });
    draw();showModal(dialog);
    const name=dialog.querySelector('[name=name]');
    name?.focus();
    if(isNew)name?.select();
    return close;
  }
  window.CustosTaskEditor={open,describeSchedule,inspect:dialog=>drafts.get(dialog)?.()};
})();
