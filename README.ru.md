<!-- header:start -->
<p align="center"><img src=".github/assets/banner-ru.png" alt="Коли Є: Когда выключат и когда включат свет" width="100%"></p>

<p align="center">
<a href="https://vkardin.github.io/koly/ru/#download"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-windows-ru.svg" height="46" alt="Windows"></a>
<a href="https://vkardin.github.io/koly/ru/#download"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-android-ru.svg" height="46" alt="Android"></a>
<a href="https://vkardin.github.io/koly/ru/#map"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-map-ru.svg" height="46" alt="Карта света"></a>
<a href="https://vkardin.github.io/koly/ru/"><img src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/button-koly-site-ru.svg" height="46" alt="Сайт"></a>
</p>

<p align="center">Windows 10 и 11, Android 8 и новее · бесплатно · MIT<br>
<a href="README.md">English</a> · <b>Русский</b> · <a href="README.uk.md">Українська</a></p>
<!-- header:end -->

**Коли Є** (укр. «когда есть [свет]») показывает, когда пропадёт и когда вернётся свет для вашей области и очереди. Выберите область, выберите очередь и видите статус прямо сейчас, обратный отсчёт до следующей смены и полосу суток на сегодня и завтра. Бесплатно, без аккаунта, без слежки, работает офлайн.

> [!IMPORTANT]
> Коли Є — **неофициальное** приложение. Оно не связано с ДТЭК, YASNO, облэнерго и государственными органами. Графики берутся из открытых источников и могут запаздывать или отличаться от официальных. Официальная информация всегда на сайте вашего поставщика.

## Скачать

- **Виджет для Windows:** [koly-widget-2.1.4-setup.exe](https://github.com/vkardin/koly/releases/download/desktop-v2.1.4/koly-widget-2.1.4-setup.exe), Windows 10 и 11. Устанавливается для текущего пользователя, без прав администратора.
- **Приложение для Android:** [koly-2.2.4.apk](https://github.com/vkardin/koly/releases/download/android-v2.2.4/koly-2.2.4.apk), Android 8.0 и новее. При первой установке Android попросит разрешить установку из браузера или файлового менеджера. Дальше приложение обновляется само, пока закрыто: Android один раз попросит разрешение.
- **Бот в Telegram:** [@ekoly_bot](https://t.me/ekoly_bot), любой телефон или компьютер, и Mac тоже. Отдельного приложения для iPhone нет, там пользуйтесь ботом. Те же графики и карта, а перед отключением бот напишет сам. Работает и в групповых чатах: один на весь дом.

Прошлые версии лежат в [Releases](https://github.com/vkardin/koly/releases).

Установщик пока не подписан. Если SmartScreen предупреждает, нажмите **Подробнее → Выполнить в любом случае**.

## Возможности

- **Очередь по адресу.** Выберите область и очередь (`1.1`, `3.2`…) или найдите свой дом на карте: очередь подставится сама.
- **До 10 мест:** дом, работа, родители, у каждого своя область и очередь.
- **Карта света до каждого дома.** Издалека область закрашена по доле очередей со светом прямо сейчас, ближе каждый город показывает долю домов со светом, ещё ближе каждый дом окрашен по своей очереди. Нажмите на дом, и увидите его очередь, что будет дальше и полоски на сегодня и завтра. Ищите по улице и номеру (можно по-русски и с опечатками) или кнопкой «Где я»; кнопка с часами покажет любой момент позже. Очередь дома неизвестна? Выберите её прямо в карточке: карта запомнит и предложит добавить для всех. Цвета: стандартные, контрастные, для людей с нарушением цветовосприятия или свои.
- **Карта без интернета.** Сохраните свой город, и карта с домами и графиками будет работать без сети.
- **Короткая инструкция** при первом запуске; потом её можно открыть в настройках («Как пользоваться»).
- **Сверка источников.** Каждый график сравнивается с другими открытыми источниками. Если они совпадают, это видно; если другой источник показывает другие часы, показаны оба варианта с источником и временем обновления.
- **Статус сразу виден:** свет есть, нет или возможно отключение, цветом *и* текстом, с крупным отсчётом до следующей смены в часах и минутах («2 ч 14 мин»).
- **Сегодня и завтра:** полоса суток с подписями реальных моментов смены, а не равномерной шкалой.
- **Шесть видов виджета:** «Полоска», «Карточка», «Часы», «Подробно», «Мини» и «Что дальше». На часах видно, сколько сейчас времени, когда выключат и когда включат. Поверх всех окон или на рабочем столе под ними.
- **Уведомления** перед отключением и перед возвращением света, когда график изменился и когда опубликован график на завтра. Тишина ночью.
- **Офлайн:** последний график сохраняется с пометкой, насколько он свежий.
- **Лёгкий:** Tauri 2 и обычный TypeScript, установщик на пару мегабайт.
- Українська, English, Русский.

## Области

Каждое облэнерго публикует графики по-своему, поэтому области добавляются по одной. Состояние каждого источника: [data/SOURCES.md](data/SOURCES.md). Вашей области нет или график неверный? [Создайте issue](https://github.com/vkardin/koly/issues/new/choose).

## Как это работает

```
сайты и API облэнерго ──► парсеры data/ (GitHub Actions, каждые 10 мин)
                              │  нормализация + проверка (схема v1)
                              ▼
                 vkardin.github.io/koly/v1/  (статические JSON на GitHub Pages)
                              │
                              ▼
                  виджет для Windows · приложение Android
```

Приложения никогда не обращаются к сайтам поставщиков, они читают только опубликованные JSON:

- [`v1/index.json`](https://vkardin.github.io/koly/v1/index.json): области, очереди, статус и время обновления
- `v1/regions/<id>.json`: интервалы отключений для каждой очереди на сегодня и завтра, по времени `Europe/Kyiv`

Сбой источника никогда не затирает правильные данные: остаётся последний рабочий график, а область помечается как `stale`. Схема описана в [`data/common/models.py`](data/common/models.py).

## Репозиторий

| Папка | Что внутри |
|---|---|
| [`data/`](data) | Парсеры на Python, превращающие открытые графики в единый JSON, с фикстурами и тестами |
| `desktop/` | Виджет для Windows (Tauri 2, TypeScript) |
| [`.github/workflows/`](.github/workflows) | `data.yml` публикует графики каждые 10 минут; `data-tests.yml` запускает тесты парсеров |

## Участие

Сообщения об ошибках, неверных графиках и новые источники приветствуются. См. [CONTRIBUTING.md](CONTRIBUTING.md); как добавить область, описано в [data/SOURCES.md](data/SOURCES.md#adding-a-provider).

## Приватность

В Коли Є нет аккаунтов, аналитики и рекламы. Приложения загружают только открытые файлы графиков, перечисленные выше. Бот в Telegram хранит ваш ID, язык, места и настройки, чтобы присылать уведомления; кнопка «Сбросить все настройки» в боте их удаляет.

## Обратная связь и поддержка

- Ошибки и идеи: [GitHub Issues](https://github.com/vkardin/koly/issues)
- Программа бесплатная. Если она вам помогает, её можно поддержать на [Ko-fi](https://ko-fi.com/vkardin) или [Donatello](https://donatello.to/vkardin). Звезда здесь тоже помогает.

## Лицензия

[MIT](LICENSE) © vkardin

<!-- project-family:start -->
## Другие программы

<p><a href="https://vkardin.github.io/video-glow/ru/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-video-glow-ru.svg" alt="Video Glow: Мягкий свет вокруг видео в цвет кадра"></a><a href="https://vkardin.github.io/leveler/ru/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-leveler-ru.svg" alt="Leveler: Диалоги слышно, взрывы не оглушают"></a><a href="https://vkardin.github.io/snapt/ru/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-snapt-ru.svg" alt="Snapt: Скриншот одной клавишей, стрелки сразу поверх"></a><a href="https://vkardin.github.io/video-drift/ru/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-video-drift-ru.svg" alt="Video Drift: Видео в окошке поверх всего остального"></a><a href="https://vkardin.github.io/porih/ru/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-porih-ru.svg" alt="Поріг: Маршрут курьера до самой двери, с кодом домофона"></a><a href="https://vkardin.github.io/blackoutmode/ru/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-blackoutmode-ru.svg" alt="BlackoutMode: Ноутбук доживает до конца отключения"></a><a href="https://vkardin.github.io/tukk/ru/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-tukk-ru.svg" alt="Tukk: Встряхнул телефон, загорелся фонарик"></a><a href="https://vkardin.github.io/klokko/ru/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-klokko-ru.svg" alt="Klokko: Спокойные часы, пока телефон заряжается"></a><a href="https://vkardin.github.io/uni-homebot/ru/"><img align="top" width="33.33%" src="https://raw.githubusercontent.com/vkardin/vkardin/main/assets/readme/tile-uni-homebot-ru.svg" alt="UNI: Домашний сервер отвечает в Telegram"></a></p>

<p align="center"><a href="https://vkardin.github.io/ru/">Все программы</a> · <a href="https://github.com/vkardin">github.com/vkardin</a></p>
<!-- project-family:end -->
