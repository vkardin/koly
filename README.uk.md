<!-- header:start -->
<p align="center"><img src=".github/assets/banner-uk.png" alt="Коли Є: Коли вимкнуть і коли ввімкнуть світло" width="100%"></p>

<p align="center">
<a href="https://vkardin.github.io/koly/uk/#download"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-windows-uk.svg" height="46" alt="Windows"></a>
<a href="https://vkardin.github.io/koly/uk/#download"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-android-uk.svg" height="46" alt="Android"></a>
<a href="https://vkardin.github.io/koly/uk/#map"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-map-uk.svg" height="46" alt="Карта світла"></a>
<a href="https://vkardin.github.io/koly/uk/"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-site-uk.svg" height="46" alt="Сайт"></a>
</p>

<p align="center">Windows 10 і 11, Android 8 і новіші · безкоштовно · MIT<br>
<a href="README.md">English</a> · <a href="README.ru.md">Русский</a> · <b>Українська</b></p>
<!-- header:end -->

**Коли Є** показує, коли зникне і коли повернеться світло для вашої області та черги. Оберіть область, оберіть чергу і бачите статус просто зараз, зворотний відлік до наступної зміни та смугу доби на сьогодні й завтра. Безкоштовно, без акаунта, без стеження, працює офлайн.

> [!IMPORTANT]
> Коли Є — **неофіційний** застосунок. Він не пов'язаний із ДТЕК, YASNO, обленерго чи державними органами. Графіки беруться з відкритих джерел і можуть запізнюватися або відрізнятися від офіційних. Офіційна інформація завжди на сайті вашого постачальника.

## Завантажити

- **Віджет для Windows:** [koly-widget-2.1.3-setup.exe](https://github.com/vkardin/koly/releases/download/desktop-v2.1.3/koly-widget-2.1.3-setup.exe), Windows 10 і 11. Встановлюється для поточного користувача, без прав адміністратора.
- **Застосунок для Android:** [koly-2.2.3.apk](https://github.com/vkardin/koly/releases/download/android-v2.2.3/koly-2.2.3.apk), Android 8.0 і новіші. Під час першого встановлення Android попросить дозволити встановлення з браузера чи файлового менеджера. Далі застосунок оновлюється сам, коли закритий: Android один раз попросить дозвіл.
- **Бот у Telegram:** [@ekoly_bot](https://t.me/ekoly_bot), будь-який телефон чи комп’ютер, і Mac теж. Окремого застосунку для iPhone немає, там користуйтеся ботом. Ті самі графіки й карта, а перед відключенням бот напише сам. Працює і в групових чатах: один на весь будинок.

Попередні версії лежать у [Releases](https://github.com/vkardin/koly/releases).

Інсталятор поки не підписаний. Якщо SmartScreen попереджає, натисніть **Докладніше → Усе одно запустити**.

## Можливості

- **Черга за адресою.** Оберіть область і чергу (`1.1`, `3.2`…) або знайдіть свій будинок на карті: черга підставиться сама.
- **До 10 місць:** дім, робота, батьки, кожне зі своєю областю і чергою.
- **Карта світла до кожного будинку.** Здалеку область зафарбована за часткою черг зі світлом просто зараз, ближче кожне місто показує частку будинків зі світлом, ще ближче кожен будинок має колір своєї черги. Натисніть на будинок і побачите його чергу, що буде далі та смуги на сьогодні й завтра. Шукайте за вулицею й номером (одруки не завадять) або кнопкою «Де я»; кнопка з годинником покаже будь-який момент пізніше. Черга будинку невідома? Виберіть її просто в картці: карта запам’ятає і запропонує додати для всіх. Кольори: стандартні, контрастні, для людей з порушенням кольоросприйняття або власні.
- **Карта без інтернету.** Збережіть своє місто, і карта з будинками та графіками працюватиме без мережі.
- **Коротка інструкція** при першому запуску; потім її можна відкрити в налаштуваннях («Як користуватися»).
- **Звірка джерел.** Кожен графік порівнюється з іншими відкритими джерелами. Якщо вони збігаються, це видно; якщо інше джерело показує інші години, показано обидва варіанти з джерелом і часом оновлення.
- **Статус одразу видно:** світло є, немає чи можливе відключення, кольором *і* текстом, з великим відліком до наступної зміни в годинах і хвилинах («2 год 14 хв»).
- **Сьогодні й завтра:** смуга доби з підписами реальних моментів зміни, а не рівномірною шкалою.
- **Шість виглядів віджета:** «Смужка», «Картка», «Годинник», «Докладно», «Мінімал» і «Що далі». На годиннику видно, котра година, коли вимкнуть і коли ввімкнуть. Поверх усіх вікон або на робочому столі під ними.
- **Сповіщення** перед відключенням і перед поверненням світла, коли графік змінився і коли опубліковано графік на завтра. Тиша вночі.
- **Офлайн:** останній графік зберігається з позначкою, наскільки він свіжий.
- **Легкий:** Tauri 2 і звичайний TypeScript, інсталятор на кілька мегабайтів.
- Українська, English, Русский.

## Області

Кожне обленерго публікує графіки по-своєму, тому області додаються по одній. Стан кожного джерела: [data/SOURCES.md](data/SOURCES.md). Вашої області немає або графік неправильний? [Створіть issue](https://github.com/vkardin/koly/issues/new/choose).

## Як це працює

```
сайти та API обленерго ──► парсери data/ (GitHub Actions, кожні 10 хв)
                              │  нормалізація + перевірка (схема v1)
                              ▼
                 vkardin.github.io/koly/v1/  (статичні JSON на GitHub Pages)
                              │
                              ▼
                  віджет для Windows · застосунок Android
```

Застосунки ніколи не звертаються до сайтів постачальників, вони читають лише опубліковані JSON:

- [`v1/index.json`](https://vkardin.github.io/koly/v1/index.json): області, черги, статус і час оновлення
- `v1/regions/<id>.json`: інтервали відключень для кожної черги на сьогодні й завтра, за часом `Europe/Kyiv`

Збій джерела ніколи не затирає правильні дані: залишається останній робочий графік, а область позначається як `stale`. Схема описана в [`data/common/models.py`](data/common/models.py).

## Репозиторій

| Тека | Що всередині |
|---|---|
| [`data/`](data) | Парсери на Python, що перетворюють відкриті графіки на єдиний JSON, з фікстурами та тестами |
| `desktop/` | Віджет для Windows (Tauri 2, TypeScript) |
| [`.github/workflows/`](.github/workflows) | `data.yml` публікує графіки кожні 10 хвилин; `data-tests.yml` запускає тести парсерів |

## Долучитися

Повідомлення про помилки, неправильні графіки та нові джерела — вітаються. Див. [CONTRIBUTING.md](CONTRIBUTING.md); як додати область, описано в [data/SOURCES.md](data/SOURCES.md#adding-a-provider).

## Приватність

У Коли Є немає акаунтів, аналітики та реклами. Застосунки завантажують лише відкриті файли графіків, наведені вище. Бот у Telegram зберігає ваш ID, мову, місця й налаштування, щоб надсилати сповіщення; кнопка «Скинути всі налаштування» в боті їх видаляє.

## Зворотний зв’язок і підтримка

- Помилки та ідеї: [GitHub Issues](https://github.com/vkardin/koly/issues)
- Програма безкоштовна. Якщо вона вам допомагає, її можна підтримати на [Ko-fi](https://ko-fi.com/vkardin) або [Donatello](https://donatello.to/vkardin). Зірка тут теж допомагає.

## Ліцензія

[MIT](LICENSE) © vkardin

<!-- project-family:start -->
## Інші програми

<p><a href="https://vkardin.github.io/video-glow/uk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-video-glow-uk.svg" alt="Video Glow: М’яке світло навколо відео в колір кадру"></a><a href="https://vkardin.github.io/leveler/uk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-leveler-uk.svg" alt="Leveler: Діалоги чути, вибухи не глушать"></a><a href="https://vkardin.github.io/snapt/uk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-snapt-uk.svg" alt="Snapt: Скриншот однією клавішею, стрілки одразу поверх"></a><a href="https://vkardin.github.io/video-drift/uk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-video-drift-uk.svg" alt="Video Drift: Відео у віконці поверх усього іншого"></a><a href="https://vkardin.github.io/porih/uk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-porih-uk.svg" alt="Поріг: Маршрут кур’єра до самих дверей, з кодом домофона"></a><a href="https://vkardin.github.io/blackoutmode/uk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-blackoutmode-uk.svg" alt="BlackoutMode: Ноутбук доживає до кінця відключення"></a><a href="https://vkardin.github.io/tukk/uk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-tukk-uk.svg" alt="Tukk: Струснув телефон, засвітився ліхтарик"></a><a href="https://vkardin.github.io/klokko/uk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-klokko-uk.svg" alt="Klokko: Спокійний годинник, поки телефон заряджається"></a><a href="https://vkardin.github.io/uni-homebot/uk/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-uni-homebot-uk.svg" alt="UNI: Домашній сервер відповідає в Telegram"></a></p>

<p align="center"><a href="https://vkardin.github.io/uk/">Усі програми</a> · <a href="https://github.com/vkardin">github.com/vkardin</a></p>
<!-- project-family:end -->
