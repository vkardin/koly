// Коли Є — map of where the power is on: regions when zoomed out, buildings when zoomed in.
// Shared by the website, the Android app (WebView) and the Windows widget. Drawn by MapLibre GL
// over OpenFreeMap vector tiles; the caller passes the region shapes and the published schedules.

const TEXT = {
  uk: {
    allOn: 'Зараз відключень немає в жодній черзі області, тож світло за графіком є і тут.', allOff: 'Зараз без світла всі черги області, тож за графіком його немає і тут.', pickGroup: 'Яка черга в цього будинку?', pickHint: 'Черга є в рахунку за світло або на сайті обленерго. Оберіть її, і карта покаже графік саме для цього будинку.', pickMine: 'Чергу вибрали ви', pickChange: 'Змінити', pickShare: 'Додати для всіх', pickShared: 'Дякуємо! Перевіримо й додамо на карту.', emerg: 'Аварійні відключення: графік зараз не діє', noAddr: 'Будинок без адреси', nearLine: 'Адреси цього будинку на карті немає. Черга визначена за сусідніми будинками.', townLit: 'Світло є у {p}% будинків', townUnknown: 'черги будинків ще збираються', openTown: 'Показати будинки', houses: '{n} будинків', legendTowns: 'частка будинків зі світлом', groupGone: 'Черги {g} у графіку оператора немає: нумерація змінилася.', more: 'Ще {n}',
    collecting: 'Тут черги відомі ще не для всіх будинків ({p}%). Будинки без кольору — ті, чия черга поки невідома.',
    noMap: 'Карта не може відобразитися на цьому пристрої (немає WebGL).',
    possible: 'За тижневим графіком можливі відключення: {t}', notice: 'Повідомлення оператора',
    tomorrowOff: 'Завтра без світла: {t}', tomorrowNone: 'Завтра відключень за графіком немає',
    locate: 'Де я', locating: 'Шукаю, де ви…', locateFailed: 'Не вдалося визначити місце. Дозвольте доступ до геолокації або знайдіть адресу пошуком.', timeShow: 'Показати інший час', search: 'Вулиця і номер будинку', searchNone: 'Нічого не знайдено', searchLoading: 'Завантажую вулиці…', addPlace: 'Додати до моїх місць', placeAdded: 'Додано до ваших місць', timeNow: 'Зараз', timeToday: 'Сьогодні о {t}', timeTomorrow: 'Завтра о {t}', timeLabel: 'Час на карті', youAreHere: 'Ви тут',
    noHouses: 'Будинки для цієї місцевості ще не підключено',
    houseTitle: 'Будинок', houseNoGroup: 'Черга цього будинку поки невідома: оператор не дає її у відкритому довіднику або адресу не знайдено.', houseGroup: 'черга {g}', houseGroups: 'черги {g}',
    nowOn: 'Зараз світло є', nowOff: 'Зараз світла немає', nowMaybe: 'Зараз можливе відключення', todayOff: 'Сьогодні без світла: {t}', todayNone: 'Сьогодні відключень за графіком немає',
    legendHouses: '', legendUnknown: 'черга невідома', osm: '© учасники OpenStreetMap', zoomHouses: 'Наблизьте до міста, щоб побачити будинки.',
    agree: 'Збігається з: {s}', differs: '{s} показує інакше (оновлено {t}):', differsNoTime: '{s} показує інакше:', tomorrow: 'завтра', loadingHouses: 'Завантажую будинки…', parts: 'Частину області обслуговує {n}',
    noSource: 'Оператор не публікує графік у відкритому доступі. Дивіться сайт свого обленерго.',
    title: 'Карта світла', zoomIn: 'Наблизити', zoomOut: 'Віддалити', reset: 'Уся країна',
    legendOn: 'світло є', legendOff: 'світла немає', legendNoData: 'немає графіка', legendOccupied: 'тимчасово окупована',
    groupsOn: 'Світло є у {on} з {total} черг', groupsMaybe: 'можливе відключення: {n}',
    noOutages: 'Відключень за графіком зараз немає', noData: 'Графік для цієї області ще не підключено',
    noToday: 'На сьогодні графік ще не опубліковано', occupied: 'Тимчасово окупована територія',
    stale: 'Дані можуть бути застарілими', emergency: 'Діють аварійні відключення', before: 'Нижче останній відомий графік. Зараз він може не діяти.', yesterday: 'На сьогодні актуальних графіків ще немає. Нижче вчорашній.',
    until: 'до {t}', on: 'є', off: 'немає', maybe: 'можливе відключення', updated: 'Оновлено о {t}', asOf: 'Станом на {t} за Києвом',
    hint: 'Наблизьте до міста, щоб побачити будинки.',
    pick: 'Натисніть на область, щоб побачити її черги.', close: 'Закрити',
    inFor: 'ще {d}', inAfter: 'через {d}', hours: '{h} год', minutes: '{m} хв', hoursMinutes: '{h} год {m} хв',
    onUntil: 'Світло є до {t}', offUntil: 'Світла немає, з’явиться о {t}', maybeUntil: 'Можливе відключення до {t}',
    onAllDay: 'Світло є, відключень за графіком далі немає', offNoEnd: 'Світла немає, кінець ще не опубліковано',
    dayToday: 'Сьогодні', dayTomorrow: 'Завтра',
    offTitle: 'Карта без інтернету', offHint: 'Наблизьте карту до свого міста й збережіть його: будинки й графіки відкриватимуться без мережі.', offSave: 'Зберегти місто на екрані', offSaving: 'Зберігаю: {n} з {t}', offSaved: 'Збережено: {name}', offTooBig: 'Забагато для збереження: наблизьте карту до одного міста.', offDelete: 'Видалити', offFailed: 'Не все вдалося зберегти, спробуйте ще раз.', offNone: 'Недоступно на цьому пристрої.', offArea: 'Область на екрані',
    routeDone: 'Позначити відвіданим', routeUndo: 'Повернути в маршрут', routeDoneWord: 'відвідано',
    repStreet: 'Уся вулиця в цій черзі',
    estLine: 'Черга визначена за сусідніми будинками. Якщо вона неправильна, повідомте нам.', estLegend: 'черга за сусідами', covEst: '{c}: черга відома для {p}% будинків, ще {e}% — за сусідами',
    repOpen: 'Черга неправильна?', repTitle: 'Повідомити про неправильну чергу', repRight: 'Правильна черга', repUnknown: 'не знаю', repComment: 'Коментар (необов’язково)', repSend: 'Надіслати', repSending: 'Надсилаю…', repDone: 'Дякуємо! Заявку №{n} отримано, перевіримо.', repFail: 'Не вдалося надіслати. Спробуйте пізніше.', repNeed: 'Оберіть правильну чергу або напишіть коментар.',
    covTown: '{c}: черга відома для {p}% будинків', covRegion: 'Будинки з відомою чергою: {p}%', covTowns: 'По містах',
    soonOff: 'скоро вимкнуть', soonOn: 'скоро увімкнуть', lookTitle: 'Налаштування карти', lookPalette: 'Кольори будинків',
    palStandard: 'Стандартні', palContrast: 'Контрастні (зелений/червоний)', palColorblind: 'Для людей з порушенням кольоросприйняття', palCustom: 'Свої кольори',
    lookSoon: 'Позначати «скоро» за', lookSoonOff: 'не позначати', lookReset: 'Скинути', lookOpen: 'Налаштування карти', minShort: '{m} хв',
    fullOn: 'На весь екран', fullOff: 'Згорнути', sheetExpand: '⌃',
    routeAdd: 'Додати до маршруту', routeAdded: 'У маршруті', routeTitle: 'Маршрут', routeEmpty: 'Додавайте будинки з карти: натисніть будинок → «Додати до маршруту».',
    routeSort: 'Найкоротший порядок', routeClear: 'Очистити', routeRemove: 'Прибрати', routeUp: 'Вище',
    routeBy: 'Як їду', routeWalk: 'пішки', routeBike: 'велосипед', routeCar: 'авто', routeStop: 'хв на точці',
    routeEta: 'прибуття ~{t}', routeTotal: 'Точок: {n} · ~{km} км · завершення ~{t}', routeAt: 'на момент прибуття: {s}',
    routeWarn: 'Без світла на момент прибуття: {n}', stOn: 'світло є', stOff: 'світла немає', stMaybe: 'можливе відключення', stUnknown: 'черга невідома',
    timeAfter: 'Післязавтра о {t}',
    tickTomorrow: 'завтра',
    tickAfter: 'післязавтра',
    backToNow: 'Повернутися до зараз',
    rampMore: 'світло всюди',
    rampLess: 'ніде немає',
    introTitle: 'Як користуватися картою',
    intro1: 'Знайдіть свій будинок: введіть адресу у пошуку або натисніть кнопку «Де я».',
    intro2: 'Колір будинку показує, чи є там світло. Натисніть будинок, щоб побачити його чергу й графік.',
    intro3: 'Кнопка з годинником покаже, як буде пізніше: сьогодні ввечері чи завтра.',
    noTomorrow: 'Графік на завтра ще не опубліковано',
    introOk: 'Зрозуміло',
    addHome: 'Додати до моїх місць',
    srcTitle: 'Звідки дані',
    covTitle: 'Будинки з відомою чергою',
    noticeOpen: 'Повідомлення оператора',
    groupsTitle: 'Черги',
    houseCov: '{c}: черга відома для {p}% будинків.',
    offWhen: 'Без світла: {t}',
    offWhenNone: 'Відключень за графіком немає',
    restOnAll: 'відключень за графіком далі немає',
    restOffOpen: 'коли повернеться, ще не опубліковано',
  },
  en: {
    allOn: 'No group of this region is off right now, so by the schedule there is power here too.', allOff: 'Every group of this region is off right now, so by the schedule there is no power here either.', pickGroup: 'Which group is this building in?', pickHint: 'It is on your electricity bill or on the operator\'s site. Pick it and the map shows the schedule of this very building.', pickMine: 'Group picked by you', pickChange: 'Change', pickShare: 'Add for everyone', pickShared: 'Thank you! We will check it and add it to the map.', emerg: 'Emergency outages: the schedule does not apply now', noAddr: 'Building without an address', nearLine: 'The map has no address for this building. Its group is taken from the buildings around it.', townLit: 'Power in {p}% of buildings', townUnknown: 'groups are still being collected', openTown: 'Show the buildings', houses: '{n} buildings', legendTowns: 'share of buildings with power', groupGone: 'Group {g} is not in the operator\'s schedule: the groups were renumbered.', more: '{n} more',
    collecting: 'Groups are not known for every building here yet ({p}%). Buildings without colour are the ones whose group is still unknown.',
    noMap: 'The map cannot be shown on this device (no WebGL).',
    possible: 'Possible outages by the weekly schedule: {t}', notice: 'Operator notice',
    tomorrowOff: 'Off tomorrow: {t}', tomorrowNone: 'No scheduled outages tomorrow',
    locate: 'Where am I', locating: 'Finding where you are…', locateFailed: 'Could not find your location. Allow location access or search for your address.', timeShow: 'Show another time', search: 'Street and house number', searchNone: 'Nothing found', searchLoading: 'Loading streets…', addPlace: 'Add to my places', placeAdded: 'Added to your places', timeNow: 'Now', timeToday: 'Today at {t}', timeTomorrow: 'Tomorrow at {t}', timeLabel: 'Time on the map', youAreHere: 'You are here',
    noHouses: 'Buildings are not available here yet',
    houseTitle: 'Building', houseNoGroup: 'This building\'s group is not known yet: the operator has no open directory or the address was not found.', houseGroup: 'group {g}', houseGroups: 'groups {g}',
    nowOn: 'Power is on now', nowOff: 'No power now', nowMaybe: 'Possible outage now', todayOff: 'Off today: {t}', todayNone: 'No scheduled outages today',
    legendHouses: '', legendUnknown: 'group unknown', osm: '© OpenStreetMap contributors', zoomHouses: 'Zoom in on a town to see buildings.',
    agree: 'Matches: {s}', differs: '{s} shows something else (updated {t}):', differsNoTime: '{s} shows something else:', tomorrow: 'tomorrow', loadingHouses: 'Loading buildings…', parts: 'Part of the region is served by {n}',
    noSource: 'The operator does not publish an open schedule. Check your supplier\'s website.',
    title: 'Power map', zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Whole country',
    legendOn: 'power on', legendOff: 'no power', legendNoData: 'no schedule', legendOccupied: 'temporarily occupied',
    groupsOn: 'Power on in {on} of {total} groups', groupsMaybe: 'possible outage: {n}',
    noOutages: 'No scheduled outages right now', noData: 'This region is not connected yet',
    noToday: "Today's schedule is not published yet", occupied: 'Temporarily occupied territory',
    stale: 'Data may be out of date', emergency: 'Emergency outages are in effect', before: 'Below is the last known schedule. It may not apply now.', yesterday: 'There is no current schedule for today yet. Below is yesterday’s.',
    until: 'until {t}', on: 'on', off: 'off', maybe: 'possible outage', updated: 'Updated at {t}', asOf: 'As of {t} Kyiv time',
    hint: 'Zoom in on a town to see buildings.',
    pick: 'Tap a region to see its groups.', close: 'Close',
    inFor: '{d} left', inAfter: 'in {d}', hours: '{h} h', minutes: '{m} min', hoursMinutes: '{h} h {m} min',
    onUntil: 'Power on until {t}', offUntil: 'No power, back at {t}', maybeUntil: 'Possible outage until {t}',
    onAllDay: 'Power on, no more scheduled outages', offNoEnd: 'No power, the end is not published yet',
    dayToday: 'Today', dayTomorrow: 'Tomorrow',
    offTitle: 'Map without internet', offHint: 'Zoom the map to your town and save it: buildings and schedules will open without a connection.', offSave: 'Save the town on screen', offSaving: 'Saving: {n} of {t}', offSaved: 'Saved: {name}', offTooBig: 'Too much to save: zoom in to one town.', offDelete: 'Delete', offFailed: 'Not everything could be saved, try again.', offNone: 'Not available on this device.', offArea: 'Area on screen',
    routeDone: 'Mark as visited', routeUndo: 'Back into the route', routeDoneWord: 'visited',
    repStreet: 'The whole street is in this group',
    estLine: 'Group taken from the neighbouring buildings. If it is wrong, let us know.', estLegend: 'group from neighbours', covEst: '{c}: group known for {p}% of buildings, {e}% more from neighbours',
    repOpen: 'Wrong group?', repTitle: 'Report a wrong group', repRight: 'The right group', repUnknown: 'not sure', repComment: 'Comment (optional)', repSend: 'Send', repSending: 'Sending…', repDone: 'Thank you! Report #{n} received, we will check it.', repFail: 'Could not send. Please try later.', repNeed: 'Pick the right group or write a comment.',
    covTown: '{c}: group known for {p}% of buildings', covRegion: 'Buildings with a known group: {p}%', covTowns: 'By town',
    soonOff: 'off soon', soonOn: 'on soon', lookTitle: 'Map settings', lookPalette: 'Building colours',
    palStandard: 'Standard', palContrast: 'High contrast (green/red)', palColorblind: 'Colour-blind friendly', palCustom: 'My own colours',
    lookSoon: 'Mark “soon” this far ahead', lookSoonOff: 'do not mark', lookReset: 'Reset', lookOpen: 'Map settings', minShort: '{m} min',
    fullOn: 'Full screen', fullOff: 'Exit full screen', sheetExpand: '⌃',
    routeAdd: 'Add to route', routeAdded: 'In the route', routeTitle: 'Route', routeEmpty: 'Add buildings from the map: tap a building → “Add to route”.',
    routeSort: 'Shortest order', routeClear: 'Clear', routeRemove: 'Remove', routeUp: 'Up',
    routeBy: 'Going by', routeWalk: 'on foot', routeBike: 'bike', routeCar: 'car', routeStop: 'min per stop',
    routeEta: 'arrive ~{t}', routeTotal: 'Stops: {n} · ~{km} km · done ~{t}', routeAt: 'on arrival: {s}',
    routeWarn: 'No power on arrival: {n}', stOn: 'power on', stOff: 'no power', stMaybe: 'possible outage', stUnknown: 'group unknown',
    timeAfter: 'Day after tomorrow at {t}',
    tickTomorrow: 'tomorrow',
    tickAfter: 'day after',
    backToNow: 'Back to now',
    rampMore: 'on everywhere',
    rampLess: 'off everywhere',
    introTitle: 'How to use the map',
    intro1: 'Find your building: type the address in the search or press “Where am I”.',
    intro2: 'A building\'s colour shows whether it has power. Tap a building to see its group and schedule.',
    intro3: 'The clock button shows how it will be later: tonight or tomorrow.',
    noTomorrow: 'Tomorrow\'s schedule is not published yet',
    introOk: 'Got it',
    addHome: 'Add to my places',
    srcTitle: 'Where the data comes from',
    covTitle: 'Buildings with a known group',
    noticeOpen: 'Operator notice',
    groupsTitle: 'Groups',
    houseCov: '{c}: group known for {p}% of buildings.',
    offWhen: 'No power: {t}',
    offWhenNone: 'No scheduled outages',
    restOnAll: 'no more scheduled outages',
    restOffOpen: 'the return time is not published yet',
  },
  ru: {
    allOn: 'Сейчас отключений нет ни в одной очереди области, поэтому по графику свет есть и здесь.', allOff: 'Сейчас без света все очереди области, поэтому по графику его нет и здесь.', pickGroup: 'Какая очередь у этого дома?', pickHint: 'Очередь есть в счёте за свет или на сайте облэнерго. Выберите её, и карта покажет график именно для этого дома.', pickMine: 'Очередь выбрали вы', pickChange: 'Изменить', pickShare: 'Добавить для всех', pickShared: 'Спасибо! Проверим и добавим на карту.', emerg: 'Аварийные отключения: график сейчас не действует', noAddr: 'Дом без адреса', nearLine: 'Адреса этого дома на карте нет. Очередь определена по соседним домам.', townLit: 'Свет есть в {p}% домов', townUnknown: 'очереди домов ещё собираются', openTown: 'Показать дома', houses: '{n} домов', legendTowns: 'доля домов со светом', groupGone: 'Очереди {g} в графике оператора нет: нумерация изменилась.', more: 'Ещё {n}',
    collecting: 'Здесь очереди известны ещё не для всех домов ({p}%). Дома без цвета — те, чья очередь пока неизвестна.',
    noMap: 'Карта не может отобразиться на этом устройстве (нет WebGL).',
    possible: 'По недельному графику возможны отключения: {t}', notice: 'Сообщение оператора',
    tomorrowOff: 'Завтра без света: {t}', tomorrowNone: 'Завтра отключений по графику нет',
    locate: 'Где я', locating: 'Ищу, где вы…', locateFailed: 'Не удалось определить место. Разрешите доступ к геолокации или найдите адрес поиском.', timeShow: 'Показать другое время', search: 'Улица и номер дома', searchNone: 'Ничего не найдено', searchLoading: 'Загружаю улицы…', addPlace: 'Добавить в мои места', placeAdded: 'Добавлено в ваши места', timeNow: 'Сейчас', timeToday: 'Сегодня в {t}', timeTomorrow: 'Завтра в {t}', timeLabel: 'Время на карте', youAreHere: 'Вы здесь',
    noHouses: 'Дома для этой местности ещё не подключены',
    houseTitle: 'Дом', houseNoGroup: 'Очередь этого дома пока неизвестна: оператор не даёт её в открытом справочнике или адрес не найден.', houseGroup: 'очередь {g}', houseGroups: 'очереди {g}',
    nowOn: 'Сейчас свет есть', nowOff: 'Сейчас света нет', nowMaybe: 'Сейчас возможно отключение', todayOff: 'Сегодня без света: {t}', todayNone: 'Сегодня отключений по графику нет',
    legendHouses: '', legendUnknown: 'очередь неизвестна', osm: '© участники OpenStreetMap', zoomHouses: 'Приблизьте к городу, чтобы увидеть дома.',
    agree: 'Совпадает с: {s}', differs: '{s} показывает иначе (обновлено {t}):', differsNoTime: '{s} показывает иначе:', tomorrow: 'завтра', loadingHouses: 'Загружаю дома…', parts: 'Часть области обслуживает {n}',
    noSource: 'Оператор не публикует график в открытом доступе. Смотрите сайт своего облэнерго.',
    title: 'Карта света', zoomIn: 'Приблизить', zoomOut: 'Отдалить', reset: 'Вся страна',
    legendOn: 'свет есть', legendOff: 'света нет', legendNoData: 'нет графика', legendOccupied: 'временно оккупирована',
    groupsOn: 'Свет есть в {on} из {total} очередей', groupsMaybe: 'возможно отключение: {n}',
    noOutages: 'Отключений по графику сейчас нет', noData: 'График для этой области ещё не подключён',
    noToday: 'На сегодня график ещё не опубликован', occupied: 'Временно оккупированная территория',
    stale: 'Данные могут быть устаревшими', emergency: 'Действуют аварийные отключения', before: 'Ниже последний известный график. Сейчас он может не действовать.', yesterday: 'На сегодня актуальных графиков ещё нет. Ниже вчерашний.',
    until: 'до {t}', on: 'есть', off: 'нет', maybe: 'возможно отключение', updated: 'Обновлено в {t}', asOf: 'По состоянию на {t} по Киеву',
    hint: 'Приблизьте к городу, чтобы увидеть дома.',
    pick: 'Нажмите на область, чтобы увидеть её очереди.', close: 'Закрыть',
    inFor: 'ещё {d}', inAfter: 'через {d}', hours: '{h} ч', minutes: '{m} мин', hoursMinutes: '{h} ч {m} мин',
    onUntil: 'Свет есть до {t}', offUntil: 'Света нет, появится в {t}', maybeUntil: 'Возможно отключение до {t}',
    onAllDay: 'Свет есть, отключений по графику дальше нет', offNoEnd: 'Света нет, конец ещё не опубликован',
    dayToday: 'Сегодня', dayTomorrow: 'Завтра',
    offTitle: 'Карта без интернета', offHint: 'Приблизьте карту к своему городу и сохраните его: дома и графики будут открываться без сети.', offSave: 'Сохранить город на экране', offSaving: 'Сохраняю: {n} из {t}', offSaved: 'Сохранено: {name}', offTooBig: 'Слишком много для сохранения: приблизьте карту к одному городу.', offDelete: 'Удалить', offFailed: 'Не всё удалось сохранить, попробуйте ещё раз.', offNone: 'Недоступно на этом устройстве.', offArea: 'Область на экране',
    routeDone: 'Отметить посещённым', routeUndo: 'Вернуть в маршрут', routeDoneWord: 'посещено',
    repStreet: 'Вся улица в этой очереди',
    estLine: 'Очередь определена по соседним домам. Если она неверная, сообщите нам.', estLegend: 'очередь по соседям', covEst: '{c}: очередь известна для {p}% домов, ещё {e}% — по соседям',
    repOpen: 'Очередь неверная?', repTitle: 'Сообщить о неверной очереди', repRight: 'Правильная очередь', repUnknown: 'не знаю', repComment: 'Комментарий (необязательно)', repSend: 'Отправить', repSending: 'Отправляю…', repDone: 'Спасибо! Заявка №{n} получена, проверим.', repFail: 'Не удалось отправить. Попробуйте позже.', repNeed: 'Выберите правильную очередь или напишите комментарий.',
    covTown: '{c}: очередь известна для {p}% домов', covRegion: 'Дома с известной очередью: {p}%', covTowns: 'По городам',
    soonOff: 'скоро выключат', soonOn: 'скоро включат', lookTitle: 'Настройки карты', lookPalette: 'Цвета домов',
    palStandard: 'Стандартные', palContrast: 'Контрастные (зелёный/красный)', palColorblind: 'Для людей с нарушением цветовосприятия', palCustom: 'Свои цвета',
    lookSoon: 'Отмечать «скоро» за', lookSoonOff: 'не отмечать', lookReset: 'Сбросить', lookOpen: 'Настройки карты', minShort: '{m} мин',
    fullOn: 'На весь экран', fullOff: 'Свернуть', sheetExpand: '⌃',
    routeAdd: 'Добавить в маршрут', routeAdded: 'В маршруте', routeTitle: 'Маршрут', routeEmpty: 'Добавляйте дома с карты: нажмите дом → «Добавить в маршрут».',
    routeSort: 'Кратчайший порядок', routeClear: 'Очистить', routeRemove: 'Убрать', routeUp: 'Выше',
    routeBy: 'Как еду', routeWalk: 'пешком', routeBike: 'велосипед', routeCar: 'авто', routeStop: 'мин на точке',
    routeEta: 'прибытие ~{t}', routeTotal: 'Точек: {n} · ~{km} км · окончание ~{t}', routeAt: 'на момент прибытия: {s}',
    routeWarn: 'Без света на момент прибытия: {n}', stOn: 'свет есть', stOff: 'света нет', stMaybe: 'возможно отключение', stUnknown: 'очередь неизвестна',
    timeAfter: 'Послезавтра в {t}',
    tickTomorrow: 'завтра',
    tickAfter: 'послезавтра',
    backToNow: 'Вернуться к сейчас',
    rampMore: 'свет везде',
    rampLess: 'нигде нет',
    introTitle: 'Как пользоваться картой',
    intro1: 'Найдите свой дом: введите адрес в поиске или нажмите «Где я».',
    intro2: 'Цвет дома показывает, есть ли там свет. Нажмите на дом, чтобы увидеть его очередь и график.',
    intro3: 'Кнопка с часами покажет, как будет позже: сегодня вечером или завтра.',
    noTomorrow: 'График на завтра ещё не опубликован',
    introOk: 'Понятно',
    addHome: 'Добавить в мои места',
    srcTitle: 'Откуда данные',
    covTitle: 'Дома с известной очередью',
    noticeOpen: 'Сообщение оператора',
    groupsTitle: 'Очереди',
    houseCov: '{c}: очередь известна для {p}% домов.',
    offWhen: 'Без света: {t}',
    offWhenNone: 'Отключений по графику нет',
    restOnAll: 'отключений по графику дальше нет',
    restOffOpen: 'когда вернётся, ещё не опубликовано',
  },
};

// Region names, so regions without published data are still labelled. The published index wins.
const NAMES = {
  'kyiv-city': { uk: 'м. Київ', en: 'Kyiv city', ru: 'г. Киев' },
  'vinnytsia': { uk: 'Вінницька', en: 'Vinnytsia', ru: 'Винницкая' },
  'volyn': { uk: 'Волинська', en: 'Volyn', ru: 'Волынская' },
  'dnipropetrovsk': { uk: 'Дніпропетровська', en: 'Dnipropetrovsk', ru: 'Днепропетровская' },
  'donetsk': { uk: 'Донецька', en: 'Donetsk', ru: 'Донецкая' },
  'zhytomyr': { uk: 'Житомирська', en: 'Zhytomyr', ru: 'Житомирская' },
  'zakarpattia': { uk: 'Закарпатська', en: 'Zakarpattia', ru: 'Закарпатская' },
  'zaporizhzhia': { uk: 'Запорізька', en: 'Zaporizhzhia', ru: 'Запорожская' },
  'ivano-frankivsk': { uk: 'Івано-Франківська', en: 'Ivano-Frankivsk', ru: 'Ивано-Франковская' },
  'kyiv': { uk: 'Київська', en: 'Kyiv region', ru: 'Киевская' },
  'kirovohrad': { uk: 'Кіровоградська', en: 'Kirovohrad', ru: 'Кировоградская' },
  'lviv': { uk: 'Львівська', en: 'Lviv', ru: 'Львовская' },
  'mykolaiv': { uk: 'Миколаївська', en: 'Mykolaiv', ru: 'Николаевская' },
  'odesa': { uk: 'Одеська', en: 'Odesa', ru: 'Одесская' },
  'poltava': { uk: 'Полтавська', en: 'Poltava', ru: 'Полтавская' },
  'rivne': { uk: 'Рівненська', en: 'Rivne', ru: 'Ровенская' },
  'sumy': { uk: 'Сумська', en: 'Sumy', ru: 'Сумская' },
  'ternopil': { uk: 'Тернопільська', en: 'Ternopil', ru: 'Тернопольская' },
  'kharkiv': { uk: 'Харківська', en: 'Kharkiv', ru: 'Харьковская' },
  'kherson': { uk: 'Херсонська', en: 'Kherson', ru: 'Херсонская' },
  'khmelnytskyi': { uk: 'Хмельницька', en: 'Khmelnytskyi', ru: 'Хмельницкая' },
  'cherkasy': { uk: 'Черкаська', en: 'Cherkasy', ru: 'Черкасская' },
  'chernivtsi': { uk: 'Чернівецька', en: 'Chernivtsi', ru: 'Черновицкая' },
  'chernihiv': { uk: 'Чернігівська', en: 'Chernihiv', ru: 'Черниговская' },
};

// Regions whose operator publishes no schedule anyone can read (checked 2026-11-16, see data/SOURCES.md).
const NO_SOURCE = new Set(['donetsk', 'kherson']);

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const pad = (n) => String(n).padStart(2, '0');
const hm = (m) => pad(Math.floor(m / 60) % 24) + ':' + pad(Math.floor(m % 60));
const toMin = (s) => { const [h, m] = s.split(':').map(Number); return Math.min(1440, h * 60 + (m || 0)); };

/** Current date and minute in Kyiv, whatever the viewer's time zone. */
export function kyivNow(at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Kiev', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) };
}

function stateAt(intervals, minute) {
  let state = 'on';
  for (const i of intervals || []) {
    if (minute >= toMin(i.from) && minute < toMin(i.to) && (i.type === 'off' || state === 'on')) state = i.type === 'off' ? 'off' : 'maybe';
  }
  return state;
}

/** State of one group at a minute of the day, and when it next changes (minute of the day, or null). */
/** "2026-12-13" plus n days. */
export function addDays(date, n) {
  const d = new Date(date + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function groupState(intervals, minute) {
  const state = stateAt(intervals, minute);
  const edges = [...new Set((intervals || []).flatMap((i) => [toMin(i.from), toMin(i.to)]))].filter((m) => m > minute).sort((x, y) => x - y);
  for (const e of edges) if (stateAt(intervals, e) !== state) return { state, next: e };
  return { state, next: null };
}

/**
 * State of some groups by a region's file: 'on' | 'off' | 'maybe', 'nosched' when there is no schedule
 * for that day, 'gone' when the schedule has none of these groups (the operator renumbered them), 'emerg'
 * when emergency outages replaced the schedule. A group that is not listed is never "power on".
 */
export function scheduleState(file, groups, now) {
  if (!file) return 'nosched';
  if (file.status === 'no_schedules') return file.emergency && file.emergency.active ? 'emerg' : 'on';
  const day = (file.days || []).find((d) => d.date === now.date);
  if (!day) return 'nosched';
  const known = groups.filter((g) => Array.isArray(day.groups[g]));
  if (!known.length) return 'gone';
  let worst = 'on';
  for (const g of known) {
    const v = stateAt(day.groups[g], now.minute);
    if (v === 'off') return 'off';
    if (v === 'maybe') worst = 'maybe';
  }
  return worst;
}

/** The one state every group of these region files has now ('on' or 'off'), or null when they differ. */
export function commonState(files, now) {
  let all = null;
  for (const f of files) {
    if (!f || f.status === 'stale') return null;
    const day = (f.days || []).find((d) => d.date === now.date);
    if (!day) return null;
    for (const g of Object.keys(day.groups)) {
      const v = scheduleState(f, [g], now);
      if (v !== 'on' && v !== 'off') return null;
      if (all && v !== all) return null;
      all = v;
    }
  }
  return all;
}

// ---- search: Ukrainian or Russian spelling, a typo or two ----
const FOLD = { і: 'и', ї: 'и', ы: 'и', й: 'и', є: 'е', э: 'е', ё: 'е', ґ: 'г', ъ: '', ь: '', "'": '', '’': '', ʼ: '', '`': '' };
export const foldWord = (w) => w.toLowerCase().replace(/[іїыйєэёґъь'’ʼ`]/g, (c) => FOLD[c]).replace(/(.)\1/g, '$1');
const ALIAS = { рог: 'риг', 'николаев': 'миколаив', 'киев': 'киив', 'львов': 'лвив', 'харьков': 'харкив', 'чернигов': 'чернигив', 'винница': 'виниця', 'ровно': 'ривне', 'каменское': 'камянске', 'никополь': 'никопол', 'днепр': 'днипро', 'запорожье': 'запорижя', 'черкассы': 'черкаси', 'черновцы': 'черновци', 'ужгород': 'ужгород' };
const ALIASES = new Map(Object.entries(ALIAS).map(([k, v]) => [foldWord(k), foldWord(v)]));
/** Are the two words within one edit (two for long words)? */
export function near(a, b) {
  if (a === b || (a.length >= 3 && b.startsWith(a))) return true;
  const max = a.length >= 8 ? 2 : a.length >= 5 ? 1 : 0;
  if (!max || Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      low = Math.min(low, row[j]);
    }
    if (low > max) return false;
    prev = row;
  }
  return prev[b.length] <= max;
}
export const queryWord = (w) => { const f = foldWord(w); return ALIASES.get(f) || f; };

/**
 * Summary of one region right now.
 * kind: 'occupied' | 'nodata' | 'notoday' | 'live'
 */
export function regionSummary(entry, file, now) {
  if (!entry || !file) return { kind: 'nodata' };
  const day = (file.days || []).find((d) => d.date === now.date);
  const groups = entry.groups && entry.groups.length ? entry.groups : Object.keys(day ? day.groups : {});
  const base = { status: file.status || entry.status, emergency: !!(file.emergency && file.emergency.active), updatedAt: file.updatedAt || entry.updatedAt, sourceUrl: file.sourceUrl };
  if (base.emergency && file.status === 'no_schedules') return { ...base, kind: 'emergency' };
  if (file.status === 'no_schedules' || entry.status === 'no_schedules') {
    return { ...base, kind: 'live', share: 1, on: groups.length, off: 0, maybe: 0, total: groups.length, groups: groups.map((g) => ({ id: g, state: 'on', next: null })) };
  }
  if (!day) return { ...base, kind: 'notoday' };
  const after = (file.days || []).find((d) => d.date === addDays(now.date, 1));
  // Only the groups this day has: one that is missing is not "power on".
  const list = groups.filter((g) => !Object.keys(day.groups).length || g in day.groups).map((g) => {
    const s = groupState(day.groups[g], now.minute);
    if (s.next != null && s.next < 1440) return { id: g, ...s };
    // The state lasts to midnight: look on into tomorrow, and promise nothing that is not published.
    if (!after) return { id: g, state: s.state, next: null };
    const first = groupState(after.groups[g], 0);
    if (!(g in after.groups)) return { id: g, state: s.state, next: null };
    if (first.state !== s.state) return { id: g, state: s.state, next: 1440 };
    return { id: g, state: s.state, next: first.next == null || first.next >= 1440 ? null : 1440 + first.next };
  });
  const on = list.filter((g) => g.state === 'on').length;
  const maybe = list.filter((g) => g.state === 'maybe').length;
  const total = list.length || 1;
  return { ...base, kind: 'live', share: (on + maybe * 0.5) / total, on, off: total - on - maybe, maybe, total: list.length, groups: list };
}

// Colour ramp from "no power" slate to "power on" amber, in five steps.
const RAMP = ['#2a3350', '#4f4a4a', '#86683c', '#c48f3a', '#ffc24a'];
function shareColor(share) { return RAMP[Math.max(0, Math.min(4, Math.round(share * 4)))]; }

function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// Basemaps: OpenFreeMap (free, no key, no cookies), vector tiles drawn by MapLibre.
const STYLES = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  light: 'https://tiles.openfreemap.org/styles/positron',
};
// Buildings: yellow with power, grey without, orange when an outage is possible, dark when unknown.
// Unknown buildings keep a light outline so they read as buildings, not as part of the basemap.
const HOUSE_COLORS = {
  dark: { on: '#ffc94d', maybe: '#ff8a3d', off: '#a9b0bf', unknown: '#2c3347', unknownEdge: '#6f7896', nodata: '#323a52', line: '#0f1422', label: '#e6e9f2', halo: '#0f1422', edge: '#0b0f19',
    road: '#3b4255', roadMajor: '#566079', roadLabel: '#c9cede', number: '#10131c', numberDark: '#e6e9f2' },
  light: { on: '#f2ad1d', maybe: '#e0701a', off: '#8d95a5', unknown: '#e4e7ee', unknownEdge: '#8a91a1', nodata: '#c3c9d8', line: '#ffffff', label: '#141a2b', halo: '#ffffff', edge: '#5b6272',
    road: '#ffffff', roadMajor: '#f3d9a4', roadLabel: '#3a4152', number: '#141a2b', numberDark: '#141a2b' },
};
// Building colour sets. "soonOff"/"soonOn": the state changes within the chosen minutes.
const PALETTES = {
  standard: { dark: { on: '#ffc94d', soonOff: '#ff7a59', off: '#a9b0bf', soonOn: '#7fb0ff', maybe: '#ff8a3d', unknown: '#2c3347' },
              light: { on: '#f2ad1d', soonOff: '#e2573a', off: '#8d95a5', soonOn: '#4a86e8', maybe: '#e0701a', unknown: '#e4e7ee' } },
  contrast: { dark: { on: '#2ecc71', soonOff: '#f1c40f', off: '#e74c3c', soonOn: '#3aa0ff', maybe: '#e67e22', unknown: '#2c3347' },
              light: { on: '#1e9e55', soonOff: '#d4a800', off: '#d63a2b', soonOn: '#1f78d1', maybe: '#d0661a', unknown: '#e4e7ee' } },
  // Okabe–Ito colours: told apart with the common kinds of colour blindness.
  colorblind: { dark: { on: '#f0e442', soonOff: '#e69f00', off: '#0072b2', soonOn: '#56b4e9', maybe: '#cc79a7', unknown: '#2c3347' },
                light: { on: '#d9c900', soonOff: '#e69f00', off: '#0072b2', soonOn: '#56b4e9', maybe: '#cc79a7', unknown: '#e4e7ee' } },
};
const STATES = ['on', 'soonOff', 'off', 'soonOn', 'maybe', 'unknown'];
const LOOK_KEY = 'koly-map-look';
const VIEW_KEY = 'koly-map-view';
// "Wrong group" reports go here and become issues in the repository (tools/reports-worker).
const REPORT_URL = 'https://koly-reports.skirchak-vlad.workers.dev/report';
const SHAPES_FROM = 14; // zoom from which buildings are filled as their outlines
const UA_BOUNDS = [[22.0, 44.3], [40.3, 52.4]];
const HOUSES_FROM = 11.5; // zoom from which buildings are drawn
const TILE_CACHE = 80;
// Projection of the house tiles (data/houses/tiles.py).
const LON0 = 22.0, LAT0 = 52.5, K = 82.0, COS = Math.cos(48.4 * Math.PI / 180);
const toLonLat = (x, y) => [x / (COS * K) + LON0, LAT0 - y / K];
const toUnits = (lon, lat) => ({ x: (lon - LON0) * COS * K, y: (LAT0 - lat) * K });

// ---- offline: saved towns live in the browser's Cache Storage ----
const OFFLINE_CACHE = 'koly-offline-v1';
const OFFLINE_KEY = 'koly-offline';
const hasCaches = () => typeof caches !== 'undefined' && typeof caches.open === 'function';
const hasSavedTowns = () => { try { return (localStorage.getItem(OFFLINE_KEY) || '[]') !== '[]'; } catch { return false; } };
/**
 * fetch() that keeps saved files fresh and falls back to them without a connection.
 * Only files of a saved town are kept: a file is refreshed in the cache when it is already there.
 */
export async function offlineFetch(url, init) {
  try {
    const r = await fetch(url, init);
    // Copy before handing the answer over: once the caller has read it, it cannot be copied any more.
    if (r.ok && hasCaches() && hasSavedTowns()) {
      const copy = r.clone();
      caches.open(OFFLINE_CACHE).then(async (c) => { if (await c.match(url)) await c.put(url, copy); }).catch(() => {});
    }
    return r;
  } catch (e) {
    if (hasCaches()) {
      const hit = await caches.match(url).catch(() => null);
      if (hit) return hit;
    }
    throw e;
  }
}
// Basemap requests go through this protocol, so saved tiles show without a connection.
const BASEMAP_HOST = 'https://tiles.openfreemap.org/';
let protocolAdded = false;
function addOfflineProtocol(ml) {
  if (protocolAdded || !ml || !ml.addProtocol) return;
  protocolAdded = true;
  ml.addProtocol('kcache', async (params, abort) => {
    const r = await offlineFetch(params.url.slice('kcache://'.length), { signal: abort && abort.signal });
    if (r.status === 204) return { data: new ArrayBuffer(0) };
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return { data: params.type === 'json' ? await r.json() : await r.arrayBuffer() };
  });
}
const toTile = (lon, lat, z) => {
  const n = 2 ** z, r = lat * Math.PI / 180;
  return [Math.floor((lon + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)];
};

/**
 * Creates the map. Returns { root, update(index, regions), select(id), destroy() }.
 * opts: { regions: ua-regions.json, lang, housesBase?, theme?: 'dark'|'light', maplibregl?,
 *         home?: region id, onAddPlace?(place), onSelect?(id), names? }
 */
export function createPowerMap(opts) {
  const ml = opts.maplibregl || (typeof window !== 'undefined' && window.maplibregl);
  const housesBase = opts.housesBase || null;
  // The courier route stays in the code for a separate courier app; the map shows it only when asked.
  const courier = opts.courier === true;
  const theme = opts.theme === 'light' ? 'light' : 'dark';
  const C = HOUSE_COLORS[theme];
  let look = { palette: 'standard', soon: 30, custom: {} };
  try { const saved = JSON.parse(localStorage.getItem(LOOK_KEY) || 'null'); if (saved) look = { ...look, ...saved }; } catch { /* no storage here */ }
  const saveLook = () => { try { localStorage.setItem(LOOK_KEY, JSON.stringify(look)); } catch { /* no storage here */ } };
  const colors = () => {
    const base = (PALETTES[look.palette] || PALETTES.standard)[theme];
    return look.palette === 'custom' ? { ...PALETTES.standard[theme], ...look.custom } : base;
  };
  const houseColorExpr = (P) => ['match', ['get', 's'], 'on', P.on, 'soonOff', P.soonOff, 'off', P.off, 'soonOn', P.soonOn, 'maybe', P.maybe, P.unknown];
  let at = null;
  const viewNow = () => kyivNow(at || new Date());
  const lang = TEXT[opts.lang] ? opts.lang : 'uk';
  const T = TEXT[lang];
  const names = { ...NAMES, ...(opts.names || {}) };
  const nameOf = (id) => (names[id] && names[id][lang]) || id;
  const regionsGeo = opts.regions;
  const occupied = new Set(regionsGeo.shapes.features.filter((f) => f.properties.occupied).map((f) => f.properties.id));
  for (const id of ['luhansk', 'crimea', 'sevastopol']) if (!names[id]) names[id] = { uk: id, en: id, ru: id };
  names.luhansk = names.luhansk.uk === 'luhansk' ? { uk: 'Луганська', en: 'Luhansk', ru: 'Луганская' } : names.luhansk;
  names.crimea = names.crimea.uk === 'crimea' ? { uk: 'АР Крим', en: 'Crimea', ru: 'АР Крым' } : names.crimea;

  let selected = null, house = null;
  let index = null, files = {};
  let summaries = {};

  const root = h('div', 'pm pm-' + theme);
  const stage = h('div', 'pm-stage');
  const mapEl = h('div', 'pm-map');
  const note = h('div', 'pm-note');
  note.hidden = true;
  const cov = h('div', 'pm-cov');
  cov.hidden = true;
  const tip = h('div', 'pm-tip');
  tip.hidden = true;
  stage.append(mapEl, note, cov, tip);

  const legend = h('div', 'pm-legend');
  const lgRegions = h('span', 'pm-lg-regions');
  const ramp = h('span', 'pm-ramp');
  for (const c of [...RAMP].reverse()) { const s = h('i'); s.style.background = c; ramp.append(s); }
  lgRegions.append(h('span', 'pm-lg', T.rampMore), ramp, h('span', 'pm-lg', T.rampLess), h('span', 'pm-lg pm-lg-nodata', T.legendNoData), h('span', 'pm-lg pm-lg-occ', T.legendOccupied));
  const lgHouses = h('span', 'pm-lg-houses');
  lgHouses.hidden = true;
  // Only the states that are on screen right now: a legend of seven colours nobody can see is noise.
  let seenStates = new Set(['on', 'off']);
  function paintLegend() {
    const P = colors();
    lgHouses.replaceChildren();
    const items = [['on', T.legendOn], ['soonOff', T.soonOff], ['off', T.legendOff], ['soonOn', T.soonOn], ['maybe', T.maybe], ['est', T.estLegend], ['nosched', T.legendNoData], ['unknown', T.legendUnknown]]
      .filter(([k]) => seenStates.has(k));
    for (const [k, text] of items) {
      const it = h('span', 'pm-hl pm-hl-x', text);
      it.style.setProperty('--sw', k === 'est' ? P.on : k === 'nosched' ? P.unknown : P[k]);
      if (k === 'unknown' || k === 'nosched') it.classList.add('pm-hl-unknown');
      if (k === 'est') it.classList.add('pm-hl-est');
      lgHouses.append(it);
    }
  }
  paintLegend();
  legend.append(lgRegions, lgHouses);
  const panel = h('div', 'pm-panel');
  panel.setAttribute('aria-live', 'polite');
  const foot = h('p', 'pm-foot');

  const search = h('div', 'pm-search');
  const input = h('input');
  input.type = 'search';
  input.placeholder = T.search;
  input.setAttribute('aria-label', T.search);
  input.autocomplete = 'off';
  const results = h('ul', 'pm-results');
  results.hidden = true;
  results.setAttribute('role', 'listbox');
  search.append(input, results);
  search.hidden = !housesBase;

  // Time on the map: what you see is "now" until the slider moves; then the map shows that moment.
  const timebar = h('div', 'pm-time');
  const timeTop = h('div', 'pm-time-top');
  const timeText = h('span', 'pm-time-text', T.timeNow);
  const nowBtn = h('button', 'pm-now-btn', T.backToNow);
  nowBtn.type = 'button';
  nowBtn.hidden = true;
  const CROSS = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const CLOCK = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v4l2.5 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const timeClose = h('button', 'pm-x pm-time-close');
  timeClose.type = 'button';
  timeClose.setAttribute('aria-label', T.close);
  timeClose.title = T.close;
  timeClose.innerHTML = CROSS;
  const timeEnd = h('span', 'pm-time-end');
  timeEnd.append(nowBtn, timeClose);
  timeTop.append(timeText, timeEnd);
  // The time card is closed until the clock button opens it. Closing it always brings the map back to
  // now, so the map never shows another moment without saying so.
  const timeBtn = h('button', 'pm-time-btn');
  timeBtn.type = 'button';
  timeBtn.title = T.timeShow;
  timeBtn.setAttribute('aria-label', T.timeShow);
  timeBtn.innerHTML = CLOCK;
  let timeOpen = false;
  timebar.hidden = true;
  function setTimeOpen(open) {
    timeOpen = open;
    timebar.hidden = !open;
    timeBtn.setAttribute('aria-expanded', String(open));
    timeBtn.classList.toggle('is-on', open);
    if (!open) { if (at) setOffset(0); return; }
    sizeRange();
    // In the app layout the card shares its place with the sheet: make room for it.
    if (full && sheet.classList.contains('is-open')) { endIntro(); lookOpen = false; routeOpen = false; renderLook(); select(null); }
  }
  timeBtn.setAttribute('aria-expanded', 'false');
  timeBtn.addEventListener('click', () => {
    // Behind an open sheet the card cannot be seen: the button then brings it forward instead of closing it.
    const covered = timeOpen && full && sheet.classList.contains('is-open');
    setTimeOpen(covered || !timeOpen);
  });
  timeClose.addEventListener('click', (e) => { setTimeOpen(false); if (e.detail === 0) timeBtn.focus(); });
  const range = h('input');
  range.type = 'range'; range.min = '0'; range.step = '1'; range.value = '0';
  range.setAttribute('aria-label', T.timeLabel);
  const ticks = h('div', 'pm-ticks');
  ticks.setAttribute('aria-hidden', 'true');
  // The slider runs in half-hour steps to the end of the last published day, today or tomorrow.
  function sizeRange() {
    const now = kyivNow();
    const toMidnight = Math.ceil((1440 - (now.minute - (now.minute % 30))) / 30);
    const next = addDays(now.date, 1);
    const hasTomorrow = Object.values(files).some((f) => (f.days || []).some((d) => d.date === next));
    const max = hasTomorrow ? toMidnight + 47 : toMidnight - 1;
    range.max = String(max);
    range.disabled = max < 1;
    ticks.classList.toggle('is-note', !hasTomorrow);
    const mark = h('span', hasTomorrow ? 'is-mark' : null, hasTomorrow ? T.tickTomorrow : T.noTomorrow);
    if (hasTomorrow) mark.style.left = (toMidnight / max * 100) + '%';
    ticks.replaceChildren(mark);
    return max;
  }
  timebar.append(timeTop, range, ticks);
  const routeBox = h('div', 'pm-route');
  let lookOpen = false;
  const lookBox = h('div', 'pm-look');
  lookBox.hidden = true;
  routeBox.hidden = true;
  // Full-window layout: the map fills its host, search and time float over it, and what you tap
  // opens in a sheet from the bottom. Otherwise the parts stack under the map as before.
  let full = opts.layout === 'full';
  let routeOpen = false;
  const sheet = h('div', 'pm-sheet');
  const handle = h('button', 'pm-handle');
  handle.type = 'button';
  handle.setAttribute('aria-label', T.sheetExpand);
  handle.addEventListener('click', () => sheet.classList.toggle('is-tall'));
  const routeFab = h('button', 'pm-route-fab');
  routeFab.type = 'button';
  routeFab.hidden = true;
  routeFab.addEventListener('click', () => { routeOpen = !routeOpen; renderRoute(); syncSheet(); });
  const bottom = h('div', 'pm-bottom'); // the time card and the legend, over the map in the full layout
  function layout() {
    root.classList.toggle('pm-full', full);
    if (full) {
      sheet.append(handle, lookBox, panel, routeBox);
      bottom.append(timebar, legend);
      stage.append(search, bottom, routeFab, sheet);
      root.replaceChildren(stage);
    } else {
      root.replaceChildren(search, stage, timebar, legend, lookBox, panel, routeBox, foot);
      stage.replaceChildren(mapEl, note, cov, tip);
    }
    syncSheet();
    setTimeout(() => { if (map) map.resize(); }, 0); // after the map exists on the first call
  }
  function syncSheet() {
    if (!full) { routeBox.classList.remove('is-off'); panel.hidden = false; return; }
    routeBox.classList.toggle('is-off', !routeOpen);
    // Strictly boolean: toggle(name, undefined) flips the class instead of removing it.
    const open = !!(house || selected || (routeOpen && !routeBox.hidden) || lookOpen || panel.firstChild?.classList?.contains('pm-intro'));
    sheet.classList.toggle('is-open', open);
    if (!open) sheet.classList.remove('is-tall');
    panel.hidden = !panel.firstChild;
  }
  layout();

  let noteTimer = 0;
  function flash(text, ms = 4000) {
    note.textContent = text;
    note.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note.hidden = true; }, ms);
  }

  if (!ml || !(ml.supported ? ml.supported() : true)) {
    mapEl.append(h('p', 'pm-nomap', T.noMap));
  }

  // ---- the map ----
  if (ml && hasCaches()) addOfflineProtocol(ml);
  const map = ml ? new ml.Map({
    container: mapEl,
    style: opts.style || STYLES[theme],
    bounds: UA_BOUNDS,
    fitBoundsOptions: { padding: 8 },
    minZoom: 3.4,
    maxZoom: 18.5,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    attributionControl: { compact: true },
    maxBounds: [[14, 41], [48, 56]],
    // Basemap through the offline protocol (map images stay direct: they are only icons).
    transformRequest: (url, type) => (url.startsWith(BASEMAP_HOST) && type !== 'SpriteImage' && type !== 'Image' && protocolAdded
      ? { url: 'kcache://' + url } : { url }),
  }) : null;
  let ready = false, moved = false;
  if (map) {
    map.touchZoomRotate.disableRotation();
    map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
    const zoomCtl = mapEl.querySelector('.maplibregl-ctrl-zoom-in');
    if (zoomCtl) zoomCtl.parentElement.classList.add('pm-zoom');
    if (housesBase) {
      // "Where am I": our own button, so the fallback to the home region works everywhere.
      const ctl = {
        onAdd() {
          const div = h('div', 'maplibregl-ctrl maplibregl-ctrl-group');
          const b = h('button', 'pm-locate');
          b.type = 'button'; b.title = T.locate; b.setAttribute('aria-label', T.locate);
          b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
          b.addEventListener('click', () => locate(false));
          div.append(b);
          return div;
        },
        onRemove() {},
      };
      map.addControl(ctl, 'top-right');
      map.addControl({
        onAdd() {
          const div = h('div', 'maplibregl-ctrl maplibregl-ctrl-group');
          const b = h('button', 'pm-look-btn');
          b.type = 'button'; b.title = T.lookOpen; b.setAttribute('aria-label', T.lookOpen);
          b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15" cy="7" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="17" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
          b.addEventListener('click', () => { lookOpen = !lookOpen; renderLook(); });
          div.append(b);
          return div;
        },
        onRemove() {},
      }, 'top-right');
    }
    map.addControl({
      onAdd() {
        const div = h('div', 'maplibregl-ctrl maplibregl-ctrl-group');
        div.append(timeBtn);
        return div;
      },
      onRemove() {},
    }, 'top-right');
    if (opts.fullscreenButton) {
      map.addControl({
        onAdd() {
          const div = h('div', 'maplibregl-ctrl maplibregl-ctrl-group');
          const b = h('button', 'pm-fs');
          b.type = 'button';
          const paintBtn = () => {
            b.title = full ? T.fullOff : T.fullOn; b.setAttribute('aria-label', b.title);
            b.innerHTML = full
              ? '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
              : '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
          };
          const flip = () => {
            full = !full;
            root.classList.toggle('pm-fixed', full);
            document.documentElement.classList.toggle('pm-noscroll', full);
            layout(); paintBtn(); renderPanel();
          };
          b.addEventListener('click', flip);
          root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && full && !e.defaultPrevented) flip(); });
          paintBtn();
          div.append(b);
          return div;
        },
        onRemove() {},
      }, 'top-right');
    }
    // Until someone moves the map, keep the whole country in view whatever size the map gets.
    map.on('movestart', (e) => { if (e.originalEvent) moved = true; });
    map.on('resize', () => { if (!moved) map.fitBounds(UA_BOUNDS, { padding: 8, duration: 0 }); });
    map.on('load', () => {
      // The credit starts as its small button in the app layout; opened over the legend it hid both.
      if (full) { const credit = mapEl.querySelector('.maplibregl-ctrl-attrib'); if (credit) { credit.classList.remove('maplibregl-compact-show'); credit.removeAttribute('open'); } }
      setupLayers(); ready = true; paint(); refreshHouses();
      if (housesBase) loadIndex().then(paintTowns);
      // Open where the map was left last time; the first time, where the user is (apps only).
      let last = null;
      try { last = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null'); } catch { /* no storage */ }
      if (last && Array.isArray(last.c) && last.z) { moved = true; map.jumpTo({ center: last.c, zoom: last.z }); }
      else if (opts.locateOnStart && housesBase) locate(true);
    });
    let viewTimer = 0;
    map.on('moveend', () => {
      if (!moved) return;
      clearTimeout(viewTimer);
      viewTimer = setTimeout(() => {
        const c = map.getCenter();
        try { localStorage.setItem(VIEW_KEY, JSON.stringify({ c: [+c.lng.toFixed(5), +c.lat.toFixed(5)], z: +map.getZoom().toFixed(2) })); } catch { /* no storage */ }
      }, 600);
    });
    map.on('moveend', () => { refreshHouses(); updateLegend(); if (!houses.active()) cov.hidden = true; });
    map.on('zoom', updateLegend);
    map.on('idle', () => { const v = blockView(); if (v !== blockSig) { blockSig = v; findBlocks(); } });
    map.on('click', onClick);
    map.on('mousemove', onHover);
    map.on('mouseout', () => { tip.hidden = true; });
  }

  function hatch() {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const g = c.getContext('2d');
    g.fillStyle = theme === 'dark' ? '#262b38' : '#d5d9e3'; g.fillRect(0, 0, 8, 8);
    g.strokeStyle = theme === 'dark' ? '#3d4459' : '#b4bbcb'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 8); g.lineTo(8, 0); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(6, 10); g.lineTo(10, 6); g.stroke();
    return g.getImageData(0, 0, 8, 8);
  }

  // A filled circle as a distance field, so one image takes any colour and size.
  function disc() {
    const n = 64, data = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = 24 - Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5);
      data[(y * n + x) * 4 + 3] = Math.max(0, Math.min(255, 192 + d * 24));
    }
    return { width: n, height: n, data };
  }

  // The stock dark basemap keeps streets and their names very faint; at street level that leaves
  // nothing to find your way by. Brighten roads and street names, and quiet the basemap's own
  // buildings, which ours are drawn over.
  function tuneBasemap() {
    for (const l of map.getStyle().layers || []) {
      const sl = l['source-layer'];
      try {
        if (l.type === 'line' && sl === 'transportation' && !/rail|ferry|aerialway|pier/.test(l.id)) {
          const major = /motorway|trunk|primary|secondary/.test(l.id);
          if (!/casing/.test(l.id)) map.setPaintProperty(l.id, 'line-color', major ? C.roadMajor : C.road);
        } else if (l.type === 'symbol' && sl === 'transportation_name') {
          map.setPaintProperty(l.id, 'text-color', C.roadLabel);
          map.setPaintProperty(l.id, 'text-halo-color', C.halo);
        }
        // Our own region names are on the map, and the basemap's town names are too faint over the regions.
        if (l.type === 'symbol' && sl === 'place') {
          if (/state|province|region/.test(l.id)) map.setLayoutProperty(l.id, 'visibility', 'none');
          else { map.setPaintProperty(l.id, 'text-color', C.label); map.setPaintProperty(l.id, 'text-halo-color', C.halo); map.setPaintProperty(l.id, 'text-halo-width', 1.4); }
        }
        // One name per label: the basemap prints the Latin and the local name together.
        if (l.type === 'symbol' && (sl === 'transportation_name' || sl === 'place' || sl === 'water_name' || sl === 'poi')) {
          map.setLayoutProperty(l.id, 'text-field', lang === 'en'
            ? ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']]
            : ['coalesce', ['get', 'name:uk'], ['get', 'name']]);
        } else if (l.type === 'fill' && sl === 'building') {
          map.setPaintProperty(l.id, 'fill-opacity', 0.35);
        }
      } catch { /* a layer the style draws differently: leave it as it is */ }
    }
  }

  function setupLayers() {
    // Our layers go under the basemap's labels, so street and place names stay readable.
    const firstLabel = (map.getStyle().layers || []).find((l) => l.type === 'symbol');
    const before = firstLabel ? firstLabel.id : undefined;
    // Some basemaps name a few things first and draw their own buildings and roads after that. Ours must
    // come after those, or they lie over them like a dark film.
    const styled = map.getStyle().layers || [];
    const lastBase = styled.reduce((n, l, i) => (l.type === 'symbol' ? n : i), -1);
    const overBase = (styled.slice(lastBase + 1).find((l) => l.type === 'symbol') || {}).id;
    map.addImage('pm-hatch', hatch(), { pixelRatio: 1 });
    map.addImage('pm-town', disc(), { sdf: true });
    tuneBasemap();
    // The basemap style names a few icons its sprite does not have; an empty one keeps the console quiet.
    map.on('styleimagemissing', (e) => {
      if (!map.hasImage(e.id)) map.addImage(e.id, { width: 1, height: 1, data: new Uint8Array(4) });
    });
    map.addSource('regions', { type: 'geojson', data: regionsGeo.shapes, promoteId: 'id' });
    map.addLayer({
      id: 'regions-fill', type: 'fill', source: 'regions', filter: ['!', ['get', 'occupied']],
      paint: {
        'fill-color': ['coalesce', ['feature-state', 'color'], C.nodata],
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0.78, 8, 0.5, 10.5, 0.18, HOUSES_FROM, 0.06],
      },
    }, before);
    map.addLayer({
      id: 'regions-occ', type: 'fill', source: 'regions', filter: ['get', 'occupied'],
      paint: { 'fill-pattern': 'pm-hatch', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0.85, 10, 0.4] },
    }, before);
    map.addLayer({
      id: 'regions-line', type: 'line', source: 'regions',
      paint: {
        'line-color': ['case', ['boolean', ['feature-state', 'selected'], false], C.label, C.line],
        'line-width': ['case', ['boolean', ['feature-state', 'selected'], false], 2.5, 1],
        'line-opacity': 0.9,
      },
    }, before);
    const houseColor = houseColorExpr(colors());
    map.addSource('blocks', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: 'blocks', type: 'fill', source: 'blocks', minzoom: SHAPES_FROM,
      paint: { 'fill-color': houseColor, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], SHAPES_FROM, 0.3, 16, 0.5] },
    }, overBase);
    map.addSource('houses', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: 'houses-fill', type: 'fill', source: 'houses', minzoom: SHAPES_FROM - 0.5,
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: { 'fill-color': houseColor, 'fill-opacity': 0.92 },
    }, overBase);
    // Inferred from the neighbours: the same colour, striped, so it never passes for a known group.
    map.addLayer({
      id: 'houses-est', type: 'fill', source: 'houses', minzoom: SHAPES_FROM - 0.5,
      filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', 'e'], 1]],
      paint: { 'fill-pattern': 'pm-hatch', 'fill-opacity': 0.55 },
    }, overBase);
    map.addLayer({
      id: 'houses-edge', type: 'line', source: 'houses', minzoom: SHAPES_FROM - 0.5,
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: {
        'line-color': ['match', ['get', 's'], ['unknown', 'nosched'], C.unknownEdge, C.edge],
        'line-width': ['interpolate', ['linear'], ['zoom'], 14, 0.4, 18, 1.4],
        'line-opacity': ['match', ['get', 's'], ['unknown', 'nosched'], 0.9, 0.7],
      },
    }, overBase);
    map.addLayer({
      id: 'houses', type: 'circle', source: 'houses', minzoom: HOUSES_FROM - 0.5,
      filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-color': houseColor,
        'circle-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 11, 1.6, 14, 3.2, 16, 5.5, 18, 10],
        'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 13, 0, 15, 1],
        'circle-stroke-color': C.edge,
      },
    }, overBase);
    // House numbers on the buildings themselves once there is room for them.
    map.addLayer({
      id: 'house-numbers', type: 'symbol', source: 'houses', minzoom: 16,
      filter: ['==', ['geometry-type'], 'Polygon'],
      layout: {
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 16, 9.5, 18.5, 13],
        'text-allow-overlap': false, 'text-padding': 1,
      },
      paint: {
        'text-color': ['match', ['get', 's'], ['unknown', 'nosched'], C.numberDark, C.number],
        'text-halo-color': ['match', ['get', 's'], ['unknown', 'nosched'], C.halo, 'rgba(255,255,255,0.35)'],
        'text-halo-width': 0.8,
      },
    });
    map.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: 'route-line', type: 'line', source: 'route', filter: ['==', ['geometry-type'], 'LineString'],
      paint: { 'line-color': C.label, 'line-width': 2, 'line-opacity': 0.75, 'line-dasharray': [2, 1.5] },
    });
    map.addLayer({
      id: 'route-stops', type: 'circle', source: 'route', filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-radius': 11, 'circle-stroke-width': 2, 'circle-stroke-color': C.halo,
        'circle-color': houseColorExpr({ ...colors(), unknown: C.unknownEdge }),
      },
    });
    map.addLayer({
      id: 'route-num', type: 'symbol', source: 'route', filter: ['==', ['geometry-type'], 'Point'],
      layout: { 'text-field': ['to-string', ['get', 'n']], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-allow-overlap': true, 'text-ignore-placement': true },
      paint: { 'text-color': '#141a2b' },
    });
    map.addSource('me', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({ id: 'me-accuracy', type: 'fill', source: 'me', paint: { 'fill-color': '#4a90ff', 'fill-opacity': 0.12 } });
    map.addLayer({ id: 'me-accuracy-edge', type: 'line', source: 'me', paint: { 'line-color': '#4a90ff', 'line-opacity': 0.5, 'line-width': 1 } });
    map.addSource('pick', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    map.addLayer({
      id: 'pick', type: 'circle', source: 'pick',
      paint: {
        'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': C.label, 'circle-stroke-width': 2.5,
        'circle-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 11, 6, 16, 10, 18, 16],
      },
    });
    map.addSource('towns', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    const size = (k) => ['interpolate', ['linear'], ['sqrt', ['get', 'n']], 10, 14 * k, 60, 17 * k, 160, 23 * k];
    map.addLayer({
      id: 'towns', type: 'symbol', source: 'towns', minzoom: 6.6, maxzoom: HOUSES_FROM - 0.5,
      layout: {
        'icon-image': 'pm-town', 'icon-size': ['interpolate', ['linear'], ['zoom'], 6.6, size(0.034), 10, size(0.048)],
        'icon-allow-overlap': false, 'icon-padding': 3, 'symbol-sort-key': ['get', 'rank'],
        'text-field': ['get', 'text'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 6.6, 9.5, 10, 12], 'text-optional': true, 'text-allow-overlap': false,
      },
      paint: {
        'icon-color': ['get', 'color'], 'icon-halo-color': C.halo, 'icon-halo-width': 1.5,
        'text-color': ['case', ['==', ['get', 'dark'], 1], '#1d1400', '#f4f6fb'],
      },
    });
    map.addSource('labels', { type: 'geojson', data: regionsGeo.labels });
    map.addLayer({
      id: 'region-labels', type: 'symbol', source: 'labels', maxzoom: 9,
      filter: ['!', ['get', 'small']],
      layout: {
        'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 4.5, 10, 7, 14],
        'text-allow-overlap': false,
      },
      paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 1.6 },
    });
    setLabelNames();
  }

  function setLabelNames() {
    if (!ready && !map?.getSource('labels')) return;
    const src = map.getSource('labels');
    if (!src) return;
    src.setData({ type: 'FeatureCollection', features: regionsGeo.labels.features.map((f) => ({ ...f, properties: { ...f.properties, name: nameOf(f.properties.id) } })) });
  }

  function updateLegend() {
    const on = !!housesBase && map && map.getZoom() >= HOUSES_FROM - 0.5;
    lgHouses.hidden = !on;
    lgRegions.hidden = on;
  }

  // ---- buildings ----
  const tiles = new Map(); // key -> tile | Promise
  let hIndex = null, hIndexLoading = null;
  function loadIndex() {
    if (!hIndexLoading) {
      hIndexLoading = offlineFetch(housesBase + 'index.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((j) => { hIndex = j; })
        .catch(() => { hIndexLoading = null; });
    }
    return hIndexLoading;
  }
  function unpack(t) {
    const size = hIndex.tileSize, q = hIndex.q;
    const ox = t.tile[0] * size, oy = t.tile[1] * size;
    const n = t.x.length;
    const xs = new Float64Array(n), ys = new Float64Array(n);
    let x = 0, y = 0;
    for (let i = 0; i < n; i++) { x += t.x[i]; y += t.y[i]; xs[i] = ox + x / q; ys[i] = oy + y / q; }
    const u = { ...t, xs, ys, est: new Set(t.e || []), key: t.tile[0] + '_' + t.tile[1], used: Date.now(), mine: new Map() };
    applyMine(u);
    return u;
  }
  const homeRegion = (t, i) => (t.in && t.in.length ? t.in[t.ri ? t.ri[i] : 0] : null);

  // ---- groups people picked themselves for buildings the directories do not know ----
  const MINE_KEY = 'koly-map-groups';
  let mine = {};
  try { mine = JSON.parse(localStorage.getItem(MINE_KEY) || '{}') || {}; } catch { /* no storage here */ }
  const spot = (lon, lat) => lon.toFixed(5) + ',' + lat.toFixed(5);
  function applyMine(t) {
    t.mine = new Map();
    const want = Object.keys(mine);
    if (!want.length) return;
    const size = hIndex.tileSize;
    for (const k of want) {
      const [lon, lat] = k.split(',').map(Number), p = toUnits(lon, lat);
      if (Math.floor(p.x / size) !== t.tile[0] || Math.floor(p.y / size) !== t.tile[1]) continue;
      for (let i = 0; i < t.xs.length; i++) if (Math.abs(t.xs[i] - p.x) < 0.002 && Math.abs(t.ys[i] - p.y) < 0.002) { t.mine.set(i, mine[k]); break; }
    }
  }
  function setMine(hs, region, group) {
    const k = spot(hs.lon, hs.lat);
    if (group) mine[k] = [region, group]; else delete mine[k];
    try { localStorage.setItem(MINE_KEY, JSON.stringify(mine)); } catch { /* kept until the page closes */ }
    for (const t of tiles.values()) if (!(t instanceof Promise)) applyMine(t);
    drawnSig = '';
    recolorHouses();
  }
  async function loadTile(key) {
    let t = tiles.get(key);
    if (!t) {
      t = offlineFetch(housesBase + key + '.json')
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((j) => { const u = unpack(j); tiles.set(key, u); return u; })
        .catch((e) => { tiles.delete(key); throw e; });
      tiles.set(key, t);
    }
    const out = await t;
    out.used = Date.now();
    return out;
  }
  function prune() {
    const done = [...tiles.entries()].filter(([, t]) => !(t instanceof Promise));
    if (done.length <= TILE_CACHE) return;
    done.sort((a, b) => a[1].used - b[1].used);
    for (const [k] of done.slice(0, done.length - TILE_CACHE)) tiles.delete(k);
  }
  function keysInView() {
    const b = map.getBounds();
    const a = toUnits(b.getWest(), b.getNorth()), z = toUnits(b.getEast(), b.getSouth());
    const size = hIndex.tileSize, out = [];
    for (let tx = Math.floor(a.x / size); tx <= Math.floor(z.x / size); tx++) {
      for (let ty = Math.floor(a.y / size); ty <= Math.floor(z.y / size); ty++) {
        const k = tx + '_' + ty;
        if (hIndex.tiles[k]) out.push(k);
      }
    }
    return out;
  }
  function houseAt(t, i) {
    const gi = t.g[i];
    const set = gi >= 0 ? t.groups[gi] : null;
    const [lon, lat] = toLonLat(t.xs[i], t.ys[i]);
    const own = t.mine && t.mine.get(i);
    if (own) return { x: t.xs[i], y: t.ys[i], lon, lat, city: t.cities[t.c[i]], street: t.streets[t.s[i]], number: t.n[i],
      region: own[0], groups: [own[1]], est: false, mine: true, home: homeRegion(t, i) };
    return { x: t.xs[i], y: t.ys[i], lon, lat, city: t.cities[t.c[i]], street: t.streets[t.s[i]], number: t.n[i],
      region: set ? t.regions[set[0]] : null, groups: set ? set.slice(1) : [], est: !!(t.est && t.est.has(i)), home: homeRegion(t, i) };
  }
  // State of each group at the moment on the map.
  const combined = (day, groups, minute) => scheduleState({ days: [day] }, groups, { date: day.date, minute });
  // What every group of a region has in common at this moment ("nobody is off"), by region.
  let common = new Map();
  function commonOf(region, now) {
    if (!region) return null;
    if (!common.has(region)) {
      const parts = ((index && index.regions) || []).filter((e) => e.area === region).map((e) => files[e.id]);
      common.set(region, files[region] ? commonState([files[region], ...parts], now) : null);
    }
    return common.get(region);
  }
  function groupsState(region, groups, now) {
    // The group is known, its schedule for this day is not: "no schedule", never "group unknown".
    const f = files[region];
    const st = scheduleState(f, groups, now);
    if (st === 'gone' || st === 'emerg') return 'nosched';
    if (f && f.status === 'no_schedules') return st;
    if (!look.soon || (st !== 'on' && st !== 'off')) return st;
    const days = f.days || [];
    const day = days.find((d) => d.date === now.date);
    // "Soon": the state flips within the chosen minutes (into tomorrow when it is near midnight).
    const until = now.minute + look.soon;
    const edges = groups.flatMap((g) => (day.groups[g] || []).flatMap((i) => [toMin(i.from), toMin(i.to)])).filter((m) => m > now.minute && m <= until);
    for (const m of edges) {
      const next = m >= 1440 ? null : combined(day, groups, m);
      if (st === 'on' && next === 'off') return 'soonOff';
      if (st === 'off' && next === 'on') return 'soonOn';
    }
    if (until > 1440) {
      const tomorrow = days[days.indexOf(day) + 1];
      if (tomorrow) {
        const first = combined(tomorrow, groups, 0);
        const later = combined(tomorrow, groups, Math.min(1439, until - 1440));
        if (st === 'on' && (first === 'off' || later === 'off')) return 'soonOff';
        if (st === 'off' && (first === 'on' && later === 'on')) return 'soonOn';
      }
    }
    return st;
  }
  function stateOf(t, gi, now, i) {
    const own = t.mine.get(i);
    if (own) return groupsState(own[0], [own[1]], now);
    if (gi < 0) return commonOf(homeRegion(t, i), now) || 'unknown';
    const [ri, ...groups] = t.groups[gi];
    return groupsState(t.regions[ri], groups, now);
  }
  let shown = [];
  function buildFeatures() {
    const now = viewNow();
    const shapes = map.getZoom() >= SHAPES_FROM - 0.5;
    const q = hIndex ? hIndex.q : 1024;
    const feats = [];
    const seen = new Set();
    for (const t of shown) {
      const cache = new Map();
      for (let i = 0; i < t.xs.length; i++) {
        const gi = t.g[i];
        const own = t.mine.has(i), ck = own ? 'm' + i : gi < 0 && t.ri ? 'r' + t.ri[i] : gi;
        let s = cache.get(ck);
        if (s === undefined) { s = stateOf(t, gi, now, i); cache.set(ck, s); }
        // Zoomed out, a dot for every unknown building is only noise: those wait for street level.
        if (!shapes && s === 'unknown') continue;
        const p = shapes && t.p ? t.p[i] : 0;
        let geometry;
        if (p && p.length >= 6) {
          const ring = [];
          for (let j = 0; j < p.length; j += 2) ring.push(toLonLat(t.xs[i] + p[j] / q, t.ys[i] + p[j + 1] / q));
          ring.push(ring[0]);
          geometry = { type: 'Polygon', coordinates: [ring] };
        } else geometry = { type: 'Point', coordinates: toLonLat(t.xs[i], t.ys[i]) };
        const e = t.est && t.est.has(i) ? 1 : 0;
        seen.add(s);
        if (e && s !== 'unknown' && s !== 'nosched') seen.add('est');
        feats.push({ type: 'Feature', geometry, properties: { k: t.key, i, s, n: t.n[i], e } });
      }
    }
    if (!seen.size) seen.add('on').add('off');
    if ([...seen].join() !== [...seenStates].join()) { seenStates = seen; paintLegend(); }
    return { type: 'FeatureCollection', features: feats };
  }
  // Redrawing a town is the map's most expensive step: skip it while no group on screen changed.
  let drawnSig = '';
  function recolorHouses() {
    if (!ready || !map.getSource('houses')) return;
    common = new Map();
    const now = viewNow();
    const sig = shown.map((t) => t.key + ':' + t.groups.map(([ri, ...gs]) => groupsState(t.regions[ri], gs, now)).join()
      + (t.in || []).map((x) => commonOf(x, now) || '-').join('') + [...t.mine].map(([i, m]) => i + m.join() + groupsState(m[0], [m[1]], now)).join()).join('|')
      + (map.getZoom() >= SHAPES_FROM - 0.5 ? 's' : 'p');
    if (sig === drawnSig) return;
    drawnSig = sig;
    map.getSource('houses').setData(buildFeatures());
    fillBlocks();
  }

  let blockSig = '';
  const blockView = () => { const c = map.getCenter(); return [c.lng.toFixed(4), c.lat.toFixed(4), map.getZoom().toFixed(1), shown.map((t) => t.key).join()].join(); };
  // ---- buildings without an address: the basemap has their shapes, their neighbours have the group ----
  // Done on the device from what is already loaded, so it costs no data. Only when every known building
  // around agrees: the same rule, with the same accuracy, as for addresses missing from the directories.
  const NEAR = 130 / 1357, NEAR_MIN = 3;
  let blocks = [];
  function findBlocks() {
    if (!ready || !map.getSource('blocks')) return;
    if (map.getZoom() < SHAPES_FROM + 0.3 || !shown.length) { if (blocks.length) { blocks = []; fillBlocks(); } return; }
    const src = Object.entries(map.getStyle().sources || {}).find(([, v]) => v.type === 'vector');
    if (!src) return;
    const grid = new Map(), cell = (x, y) => Math.floor(x / NEAR) + ',' + Math.floor(y / NEAR);
    for (const t of shown) for (let i = 0; i < t.xs.length; i++) {
      const k = cell(t.xs[i], t.ys[i]);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push([t.xs[i], t.ys[i], t, t.g[i], i]);
    }
    const out = [], seen = new Set();
    for (const f of map.querySourceFeatures(src[0], { sourceLayer: 'building' })) {
      const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
      for (const poly of polys) {
        const ring = poly[0];
        const id = ring[0][0].toFixed(5) + ring[0][1].toFixed(5) + ring.length;
        if (seen.has(id)) continue;
        seen.add(id);
        let w = 180, so = 90, e = -180, n = -90;
        for (const [x, y] of ring) { w = Math.min(w, x); e = Math.max(e, x); so = Math.min(so, y); n = Math.max(n, y); }
        const c = toUnits((w + e) / 2, (so + n) / 2), a = toUnits(w, n), z = toUnits(e, so);
        const votes = new Map();
        let count = 0, taken = false, home = null;
        const gx = Math.floor(c.x / NEAR), gy = Math.floor(c.y / NEAR);
        for (let dx = -1; dx <= 1 && !taken; dx++) for (let dy = -1; dy <= 1 && !taken; dy++) for (const p of grid.get((gx + dx) + ',' + (gy + dy)) || []) {
          if (p[0] >= a.x && p[0] <= z.x && p[1] >= a.y && p[1] <= z.y) { taken = true; break; } // an addressed building stands here
          if (Math.hypot(p[0] - c.x, p[1] - c.y) > NEAR) continue;
          home = home || homeRegion(p[2], p[4]);
          if (p[3] < 0) continue;
          count++;
          const [ri, ...gs] = p[2].groups[p[3]];
          votes.set(p[2].regions[ri] + '|' + gs.join('|'), true);
        }
        if (taken) continue;
        const [region, ...groups] = count >= NEAR_MIN && votes.size === 1 ? [...votes.keys()][0].split('|') : [null];
        if (!region && !home) continue;
        out.push({ poly, region, groups, home, lon: (w + e) / 2, lat: (so + n) / 2, x: c.x, y: c.y });
        if (out.length >= 6000) break;
      }
    }
    blocks = out;
    fillBlocks();
  }
  function fillBlocks() {
    if (!ready || !map.getSource('blocks')) return;
    const now = viewNow();
    map.getSource('blocks').setData({ type: 'FeatureCollection', features: blocks.map((b, i) => ({
      type: 'Feature', geometry: { type: 'Polygon', coordinates: b.poly },
      properties: { b: i, s: b.region ? groupsState(b.region, b.groups, now) : commonOf(b.home, now) || 'unknown' } })).filter((f) => f.properties.s !== 'unknown') });
  }

  // ---- towns, for the zooms between regions and buildings ----
  let townList = [];
  function paintTowns() {
    if (!ready || !map.getSource('towns')) return;
    const now = viewNow();
    townList = ((hIndex && hIndex.towns) || []).map(([name, region, lon, lat, n, by]) => {
      let on = 0, all = 0;
      for (const [r, groups] of Object.entries(by)) for (const [g, k] of Object.entries(groups)) {
        const st = scheduleState(files[r], [g], now);
        if (st === 'on' || st === 'off' || st === 'maybe') { all += k; on += st === 'on' ? k : st === 'maybe' ? k / 2 : 0; }
      }
      const same = commonOf(region, now);
      // A share counted on a handful of buildings says nothing about the town.
      const share = same ? (same === 'on' ? 1 : 0) : all >= Math.max(20, n * 0.15) ? on / all : null;
      return { name, region, lon, lat, n, share };
    });
    map.getSource('towns').setData({ type: 'FeatureCollection', features: townList.map((t, i) => (t.share == null ? null : {
      type: 'Feature', geometry: { type: 'Point', coordinates: [t.lon, t.lat] },
      properties: { i, n: t.n, rank: i, color: shareColor(t.share), dark: t.share >= 0.6 ? 1 : 0,
        text: Math.round(t.share * 100) + '%' } })).filter(Boolean) });
  }

  let refreshSeq = 0;
  async function refreshHouses() {
    if (!ready || !housesBase) return;
    const seq = ++refreshSeq;
    if (map.getZoom() < HOUSES_FROM - 0.5) {
      if (shown.length) { shown = []; recolorHouses(); }
      note.hidden = true;
      return;
    }
    await loadIndex();
    if (!hIndex || seq !== refreshSeq) return;
    const keys = keysInView().slice(0, 24);
    if (!keys.length) { flash(T.noHouses, 3000); shown = []; recolorHouses(); return; }
    const pending = keys.some((k) => !tiles.get(k) || tiles.get(k) instanceof Promise);
    if (pending) { note.textContent = T.loadingHouses; note.hidden = false; }
    const loaded = (await Promise.allSettled(keys.map(loadTile))).filter((r) => r.status === 'fulfilled').map((r) => r.value);
    if (seq !== refreshSeq) return;
    if (pending) note.hidden = true;
    prune();
    shown = loaded;
    recolorHouses();
    showCoverage();
  }
  // How much of the town in the middle of the view has a known group (from the published index).
  function showCoverage() {
    if (!houses.active() || !shown.length) { cov.hidden = true; cov.textContent = ''; return; }
    const c = map.getCenter(), u = toUnits(c.lng, c.lat);
    let best = null, bestD = Infinity;
    for (const t of shown) {
      for (let i = 0; i < t.xs.length; i += 7) {
        const d = (t.xs[i] - u.x) ** 2 + (t.ys[i] - u.y) ** 2;
        if (d < bestD) { bestD = d; best = [t, i]; }
      }
    }
    if (!best) { cov.hidden = true; cov.textContent = ''; return; }
    const [t, i] = best;
    const city = t.cities[t.c[i]] || '';
    const gi = t.g[i];
    let region = gi >= 0 ? t.regions[t.groups[gi][0]] : null;
    const all = (hIndex && hIndex.cities) || {};
    if (!region || !(all[region] && all[region][city])) region = Object.keys(all).find((r) => all[r][city]) || region;
    let v = region && all[region] && all[region][city];
    if (!v) {
      // An older index without towns: count what is loaded in view.
      v = [0, 0];
      for (const tt of shown) for (let j = 0; j < tt.xs.length; j++) if ((tt.cities[tt.c[j]] || '') === city) { v[0]++; if (tt.g[j] >= 0) v[1]++; }
      if (v[0] < 50) { cov.hidden = true; cov.textContent = ''; return; }
    }
    if (!v[0]) { cov.hidden = true; cov.textContent = ''; return; }
    const name = city ? city.charAt(0).toUpperCase() + city.slice(1) : nameOf(region);
    cov.textContent = v[2]
      ? fill(T.covEst, { c: name, p: Math.round(v[1] / v[0] * 100), e: Math.round(v[2] / v[0] * 100) })
      : fill(T.covTown, { c: name, p: Math.round(v[1] / v[0] * 100) });
    cov.hidden = false;
  }
  function pick(hit) {
    if (!ready) return;
    map.getSource('pick').setData({ type: 'FeatureCollection', features: hit ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: [hit.lon, hit.lat] }, properties: {} }] : [] });
  }
  const houses = {
    active: () => !!housesBase && !!map && map.getZoom() >= HOUSES_FROM - 0.5,
    pick,
    houseAt,
    async loadTiles(keys) {
      await loadIndex();
      if (!hIndex) return [];
      const r = await Promise.allSettled(keys.filter((k) => hIndex.tiles[k]).slice(0, 8).map(loadTile));
      return r.filter((x) => x.status === 'fulfilled').map((x) => x.value);
    },
  };

  // ---- clicks and hover ----
  function regionAt(point) {
    const f = map.queryRenderedFeatures(point, { layers: ['regions-fill', 'regions-occ'] })[0];
    return f ? f.properties.id : null;
  }
  function onClick(e) {
    results.hidden = true;
    if (houses.active()) {
      const r = 10;
      const inside = map.queryRenderedFeatures(e.point, { layers: ['houses-fill'] })[0];
      const fs = inside ? [inside] : map.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: ['houses', 'houses-fill'] });
      let best = null, bestD = Infinity;
      for (const f of fs) {
        if (f === inside) { best = f; break; }
        const c = f.geometry.type === 'Point' ? f.geometry.coordinates : f.geometry.coordinates[0][0];
        const p = map.project(c);
        const d = (p.x - e.point.x) ** 2 + (p.y - e.point.y) ** 2;
        if (d < bestD) { bestD = d; best = f; }
      }
      if (best) {
        const t = tiles.get(best.properties.k);
        if (t && !(t instanceof Promise)) { selectHouse(houseAt(t, best.properties.i)); return; }
      }
    }
    if (houses.active()) {
      const f = map.queryRenderedFeatures(e.point, { layers: ['blocks'] })[0], b = f && blocks[f.properties.b];
      if (b) { selectHouse({ x: b.x, y: b.y, lon: b.lon, lat: b.lat, city: '', street: '', number: '', region: b.region, groups: b.region ? b.groups : [], est: false, plain: true, home: b.home }); return; }
    } else {
      const f = map.queryRenderedFeatures(e.point, { layers: ['towns'] })[0], t = f && townList[f.properties.i];
      if (t) { openTown(t); return; }
    }
    const id = regionAt(e.point);
    if (id) select(id, !houses.active() && map.getZoom() < 7);
  }
  function openTown(t) {
    if (house || selected) select(null);
    moved = true;
    map.flyTo({ center: [t.lon, t.lat], zoom: t.n > 5000 ? 13 : 14, duration: reduceMotion() ? 0 : 900 });
  }
  function onHover(e) {
    if (map.getZoom() >= HOUSES_FROM - 0.5 || (e.originalEvent && e.originalEvent.pointerType && e.originalEvent.pointerType !== 'mouse')) { tip.hidden = true; return; }
    const tf = map.queryRenderedFeatures(e.point, { layers: ['towns'] })[0], town = tf && townList[tf.properties.i];
    const id = town ? town.region : regionAt(e.point);
    if (!id) { tip.hidden = true; map.getCanvas().style.cursor = ''; return; }
    map.getCanvas().style.cursor = 'pointer';
    tip.replaceChildren(h('strong', null, town ? town.name : nameOf(id)), h('span', null, town ? (town.share == null ? T.townUnknown : fill(T.townLit, { p: Math.round(town.share * 100) })) : statusLine(id)));
    tip.hidden = false;
    tip.style.left = Math.max(12, Math.min(stage.clientWidth - 12, e.point.x)) + 'px';
    tip.style.top = e.point.y + 'px';
    tip.classList.toggle('below', e.point.y < 70);
  }

  // ---- moving the map ----
  function regionBounds(id) {
    const f = regionsGeo.shapes.features.find((x) => x.properties.id === id);
    if (!f) return null;
    let w = 180, s = 90, e = -180, n = -90;
    const walk = (c) => { if (typeof c[0] === 'number') { w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]); } else c.forEach(walk); };
    walk(f.geometry.coordinates);
    return [[w, s], [e, n]];
  }
  function focusRegion(id) {
    moved = true;
    const b = regionBounds(id);
    if (b && map) map.fitBounds(b, { padding: 30, maxZoom: 9, duration: reduceMotion() ? 0 : 600 });
  }
  const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Search works in house-tile units: center on (x, y) showing about w units across.
  function centerOn(x, y, w) {
    if (!map) return;
    moved = true;
    const [lon, lat] = toLonLat(x, y);
    const dlon = w / (COS * K) / 2, dlat = (w * 0.68) / K / 2;
    map.fitBounds([[lon - dlon, lat - dlat], [lon + dlon, lat + dlat]], { maxZoom: 17.5, duration: reduceMotion() ? 0 : 700 });
  }

  // ---- where am I ----
  let meMarker = null;
  // "Where am I": the first fix moves the map, then a few seconds of better fixes refine the dot.
  // The pale circle is how sure the device is (its reported accuracy).
  let watchId = null, watchStop = 0;
  function showMe(pos, fly) {
    const ll = [pos.coords.longitude, pos.coords.latitude];
    if (!meMarker) {
      const dot = h('div', 'pm-me');
      dot.title = T.youAreHere;
      meMarker = new ml.Marker({ element: dot }).setLngLat(ll).addTo(map);
    } else meMarker.setLngLat(ll);
    const src = map.getSource('me');
    if (src) {
      const r = Math.min(3000, pos.coords.accuracy || 0), ring = [];
      const kx = 1 / (111320 * Math.cos(ll[1] * Math.PI / 180)), ky = 1 / 110540;
      for (let i = 0; i <= 48; i++) { const a = i / 48 * 2 * Math.PI; ring.push([ll[0] + Math.cos(a) * r * kx, ll[1] + Math.sin(a) * r * ky]); }
      src.setData({ type: 'FeatureCollection', features: r > 15 ? [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: {} }] : [] });
    }
    if (fly) { moved = true; map.flyTo({ center: ll, zoom: Math.max(map.getZoom(), 16), duration: reduceMotion() ? 0 : 900 }); }
  }
  function locate(quiet) {
    const fallback = () => { if (quiet) { if (opts.home) focusRegion(opts.home); return; } flash(T.locateFailed, 6000); if (opts.home) focusRegion(opts.home); };
    if (typeof navigator === 'undefined' || !navigator.geolocation) { fallback(); return; }
    if (!quiet) flash(T.locating, 15000);
    if (watchId != null) navigator.geolocation.clearWatch(watchId);
    let first = true, best = Infinity;
    watchStop = Date.now() + 30000;
    watchId = navigator.geolocation.watchPosition((pos) => {
      note.hidden = true;
      const acc = pos.coords.accuracy || 9999;
      if (first || acc < best) { showMe(pos, first || acc < best / 2); best = Math.min(best, acc); first = false; }
      // Good enough, or time is up: stop asking (it costs battery).
      if (acc <= 20 || Date.now() > watchStop) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    }, () => { if (first) fallback(); if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; } },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  }

  // ---- address search ----
  let streetIndex = null, streetLoading = null;
  const KIND = /^(вулиця|вул|провулок|пров|проспект|просп|пр-т|бульвар|бул|площа|пл|узвіз|шосе|тупик|проїзд|набережна|улица|ул|переулок|пер|м|с|смт|місто|село)\.?$/;
  const words = (text) => text.toLowerCase().replace(/[’ʼ`]/g, "'").split(/[\s,.()"«»]+/).filter((w) => w && !KIND.test(w));
  const compactNum = (n) => n.toLowerCase().replace(/[\s\-.]/g, '');
  function loadStreets() {
    if (!streetLoading) {
      streetLoading = offlineFetch(housesBase + 'streets.json')
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((j) => {
          streetIndex = j.items.map(([ri, city, street, keys]) => ({
            region: j.regions[ri], city, street, keys, sw: words(street).map(foldWord), cw: words(city).map(foldWord),
          }));
        })
        .catch(() => { streetLoading = null; });
    }
    return streetLoading;
  }
  function parseQuery(q) {
    const m = q.trim().match(/^(.*?)[\s,]+(\d+[\p{L}\d/\-]*)$/u);
    return m ? { name: m[1], number: m[2] } : { name: q.trim(), number: '' };
  }
  // Every word must be in the street or its town. Exact words beat typos, streets near the middle of
  // the map beat the rest, then bigger streets (the index is sorted by size).
  function findStreets(ws) {
    const middle = map ? (() => { const c = map.getCenter(), u = toUnits(c.lng, c.lat); return [Math.floor(u.x / 8), Math.floor(u.y / 8)]; })() : null;
    const close = (s) => middle && map.getZoom() > 8 && s.keys.some((k) => { const [x, y] = k.split('_').map(Number); return Math.abs(x - middle[0]) <= 2 && Math.abs(y - middle[1]) <= 2; });
    const scored = [];
    for (const typo of [false, true]) {
      const fits = typo ? near : (w, x) => x.startsWith(w) || (w.length >= 4 && x.includes(w));
      for (const s of streetIndex || []) {
        let inStreet = 0;
        const ok = ws.every((w) => { if (s.sw.some((x) => fits(w, x))) { inStreet++; return true; } return s.cw.some((x) => fits(w, x)); });
        if (!ok || !inStreet) continue;
        scored.push([(close(s) ? 4 : 0) + (ws.every((w) => s.sw.includes(w) || s.cw.includes(w)) ? 2 : 0) + (s.sw.length === inStreet ? 1 : 0), s]);
      }
      if (scored.length) break;
    }
    return scored.sort((a, b) => b[0] - a[0]).slice(0, 8).map((x) => x[1]);
  }
  let searchSeq = 0;
  async function runSearch() {
    const seq = ++searchSeq;
    const q = parseQuery(input.value);
    const ws = words(q.name);
    if (!ws.length || ws.join('').length < 3) { results.hidden = true; return; }
    loadIndex();
    if (!streetIndex) {
      results.replaceChildren(h('li', 'pm-res-note', T.searchLoading));
      results.hidden = false;
      await loadStreets();
      if (seq !== searchSeq) return;
    }
    const found = findStreets(ws.map(queryWord));
    const towns = q.number ? [] : ((hIndex && hIndex.towns) || []).filter((t) => { const tw = words(t[0]).map(foldWord); return ws.length <= tw.length && ws.map(queryWord).every((w) => tw.some((x) => near(w, x))); }).slice(0, 3);
    results.replaceChildren();
    for (const t of towns) {
      const li = h('li', 'pm-res pm-res-town');
      li.setAttribute('role', 'option');
      li.tabIndex = 0;
      li.append(h('b', null, t[0]), h('span', null, nameOf(t[1]) + ' · ' + fill(T.houses, { n: t[4].toLocaleString(lang) })));
      const go = () => { results.hidden = true; input.blur(); openTown({ lon: t[2], lat: t[3], n: t[4] }); };
      li.addEventListener('click', go);
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      results.append(li);
    }
    if (!found.length && !towns.length) results.append(h('li', 'pm-res-note', T.searchNone));
    for (const s of found) {
      const li = h('li', 'pm-res');
      li.setAttribute('role', 'option');
      li.tabIndex = 0;
      li.append(h('b', null, s.street + (q.number ? ', ' + q.number : '')), h('span', null, s.city || nameOf(s.region)));
      const go = () => openStreet(s, q.number);
      li.addEventListener('click', go);
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      results.append(li);
    }
    results.hidden = false;
  }
  async function openStreet(s, number) {
    results.hidden = true;
    input.blur();
    const loaded = await houses.loadTiles(s.keys);
    const mine = [];
    for (const t of loaded) {
      for (let i = 0; i < t.xs.length; i++) {
        if (t.streets[t.s[i]] === s.street && t.cities[t.c[i]] === s.city) mine.push([t, i]);
      }
    }
    if (!mine.length) { flash(T.searchNone); return; }
    const exact = number ? mine.find(([t, i]) => compactNum(t.n[i]) === compactNum(number)) : null;
    if (exact) {
      const hit = houses.houseAt(...exact);
      centerOn(hit.x, hit.y, 0.35);
      selectHouse(hit);
      return;
    }
    // The whole street: fit it in view.
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [t, i] of mine) { x0 = Math.min(x0, t.xs[i]); x1 = Math.max(x1, t.xs[i]); y0 = Math.min(y0, t.ys[i]); y1 = Math.max(y1, t.ys[i]); }
    centerOn((x0 + x1) / 2, (y0 + y1) / 2, Math.max(0.5, (x1 - x0) * 1.3, (y1 - y0) * 1.9));
    if (number) flash(T.searchNone);
  }
  let searchTimer = 0;
  input.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 180); });
  input.addEventListener('focus', () => { loadStreets(); if (input.value) runSearch(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!results.hidden) e.preventDefault(); results.hidden = true; }
    else if (e.key === 'ArrowDown') { const f = results.querySelector('.pm-res'); if (f) { e.preventDefault(); f.focus(); } }
    else if (e.key === 'Enter') { const f = results.querySelector('.pm-res'); if (f) { e.preventDefault(); f.click(); } }
  });
  results.addEventListener('keydown', (e) => {
    const items = [...results.querySelectorAll('.pm-res')];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && i < items.length - 1) { e.preventDefault(); items[i + 1].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? items[i - 1] : input).focus(); }
  });
  document.addEventListener('pointerdown', (e) => { if (!search.contains(e.target)) results.hidden = true; });

  // ---- time on the map ----
  function setOffset(steps) {
    const now = kyivNow();
    const base = now.minute - (now.minute % 30);
    at = steps ? new Date(Date.now() + (base + steps * 30 - now.minute) * 60000) : null;
    showTime(steps);
    paintSoon();
  }
  const whenText = () => {
    if (!at) return T.timeNow;
    const today = kyivNow().date, v = viewNow();
    const tpl = v.date === today ? T.timeToday : v.date === addDays(today, 1) ? T.timeTomorrow : T.timeAfter;
    return fill(tpl, { t: hm(v.minute) });
  };
  function showTime(steps) {
    range.value = String(steps);
    nowBtn.hidden = !steps;
    root.classList.toggle('is-future', !!steps);
    timeText.textContent = whenText();
    range.setAttribute('aria-valuetext', timeText.textContent);
  }
  // Dragging fires far more often than a town of buildings can be recoloured: draw a few times a second.
  let paintTimer = 0;
  function paintSoon() {
    if (!paintTimer) paintTimer = setTimeout(() => { paintTimer = 0; paint(true); }, 80);
  }
  // The chosen moment stays the same while the clock moves on: shift the slider under it, and go back
  // to now once that moment has come.
  function keepTime() {
    const max = sizeRange();
    if (!at) { range.value = '0'; return; }
    const steps = Math.round(((at.getTime() - Date.now()) / 60000 + (kyivNow().minute % 30)) / 30);
    if (at.getTime() <= Date.now() || steps < 1) { at = null; showTime(0); }
    else if (steps > max) setOffset(Math.max(0, max));
    else showTime(steps);
  }
  range.addEventListener('input', () => setOffset(Number(range.value)));
  nowBtn.addEventListener('click', () => setOffset(0));

  const noDay = () => (viewNow().date === kyivNow().date ? T.noToday : T.noTomorrow);
  function statusLine(id) {
    if (occupied.has(id)) return T.occupied;
    const s = summaries[id];
    if (!s || s.kind === 'nodata') return NO_SOURCE.has(id) ? T.noSource : T.noData;
    if (s.kind === 'emergency') return T.emerg;
    if (s.kind === 'notoday') return noDay();
    if (!s.off && !s.maybe) return at ? T.offWhenNone : T.noOutages;
    return fill(T.groupsOn, { on: s.on, total: s.total }) + (s.maybe ? ' · ' + fill(T.groupsMaybe, { n: s.maybe }) : '');
  }

  function kyivClock(iso) {
    try { return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { timeZone: 'Europe/Kiev', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)); } catch { return ''; }
  }

  const spans = (list) => list.map((i) => `${i.from}–${i.to}${i.type === 'maybe' ? '?' : ''}`).join(', ');

  // What other sources say about these groups today and tomorrow, when they disagree.
  function checksFor(file, groups) {
    const out = [];
    const checks = (file && file.checks) || [];
    const same = checks.filter((c) => c.result === 'same').map((c) => c.name);
    if (same.length) out.push(h('p', 'pm-src', fill(T.agree, { s: [...new Set(same)].join(', ') })));
    const now = viewNow();
    for (const c of checks) {
      if (c.result !== 'different' || !c.days || !c.days.length) continue;
      const lines = [];
      for (const d of c.days) {
        if (d.date < now.date) continue;
        for (const g of groups || Object.keys(d.groups)) {
          if (!(g in d.groups)) continue;
          const mine = ((file.days || []).find((x) => x.date === d.date) || { groups: {} }).groups[g];
          const theirs = d.groups[g];
          if (mine && spans(mine) === spans(theirs)) continue;
          lines.push(`${d.date === now.date ? '' : T.tomorrow + ' · '}${g}: ${theirs.length ? spans(theirs) : T.noOutages.toLowerCase()}`);
        }
      }
      if (!lines.length) continue;
      const box = h('div', 'pm-alt');
      const a = h('a', null, c.name);
      a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
      const head = h('p');
      const label = c.updatedAt ? fill(T.differs, { s: '\u0000', t: kyivClock(c.updatedAt) }) : fill(T.differsNoTime, { s: '\u0000' });
      const [before, after] = label.split('\u0000');
      head.append(before, a, after);
      const ul = h('ul');
      for (const l of lines.slice(0, 12)) ul.append(h('li', null, l));
      box.append(head, ul);
      out.push(box);
    }
    return out;
  }

  // The operator's notice, as written, and its weekly "possible outages" for a group.
  function noticeOf(file) {
    if (!file || !file.notice) return [];
    const box = h('div', 'pm-notice');
    box.append(h('b', null, T.notice));
    for (const line of file.notice.split('\n')) box.append(h('p', null, line));
    return [box];
  }
  function possibleOf(file, group, date) {
    const day = file && (file.possible || []).find((d) => d.date === date);
    const list = day && day.groups[group];
    return list && list.length ? [h('p', 'pm-sum', fill(T.possible, { t: spans(list) }))] : [];
  }

  // ---- a house's schedule over time (today and tomorrow, as published) ----
  const DAY_MS = 86400000;
  function houseStateAt(hs, when) {
    if (!hs.groups || !hs.groups.length) return 'unknown';
    const st = scheduleState(files[hs.region], hs.groups, kyivNow(when));
    return st === 'on' || st === 'off' || st === 'maybe' ? st : 'unknown';
  }
  /** When the state of the house next changes after `from` (a Date), or null if not within the published days. */
  function nextChange(hs, from) {
    const f = files[hs.region];
    const s0 = houseStateAt(hs, from);
    if (!f || s0 === 'unknown') return null;
    const k = kyivNow(from);
    const midnight = from.getTime() - k.minute * 60000 - (from.getSeconds() * 1000 + from.getMilliseconds());
    const edges = [];
    for (const d of f.days || []) {
      const off = Math.round((Date.parse(d.date) - Date.parse(k.date)) / DAY_MS);
      if (off < 0 || off > 2) continue;
      edges.push(midnight + (off + 1) * DAY_MS);
      for (const g of hs.groups) for (const i of d.groups[g] || []) edges.push(midnight + off * DAY_MS + toMin(i.from) * 60000, midnight + off * DAY_MS + toMin(i.to) * 60000);
    }
    for (const t of [...new Set(edges)].filter((t) => t > from.getTime()).sort((a, b) => a - b)) {
      const s = houseStateAt(hs, new Date(t + 1000));
      // The published days end here: when it changes is not known, so say nothing instead of "midnight".
      if (s !== s0) return s === 'unknown' ? null : new Date(t);
    }
    return null;
  }
  function duration(ms) {
    const m = Math.max(1, Math.round(ms / 60000));
    const hh = Math.floor(m / 60), mm = m % 60;
    return hh ? (mm ? fill(T.hoursMinutes, { h: hh, m: mm }) : fill(T.hours, { h: hh })) : fill(T.minutes, { m: mm });
  }
  const clock = (d) => hm(kyivNow(d).minute);
  /** "Power on until 14:00 · 2 h 10 min left" for the house at `when`. */
  function forecastLine(hs, when) {
    const s = houseStateAt(hs, when);
    if (s === 'unknown') return null;
    const next = nextChange(hs, when);
    if (!next) return s === 'on' ? T.onAllDay : s === 'off' ? T.offNoEnd : T.nowMaybe;
    const t = (kyivNow(next).date !== kyivNow(when).date ? T.tomorrow + ' ' : '') + clock(next);
    const head = fill(s === 'on' ? T.onUntil : s === 'off' ? T.offUntil : T.maybeUntil, { t });
    return head + ' · ' + fill(s === 'off' ? T.inAfter : T.inFor, { d: duration(next - when) });
  }
  /** Today and tomorrow as two 24-hour bars, outages marked, "now" on today. */
  function dayBars(hs) {
    const f = files[hs.region];
    const wrap = h('div', 'pm-bars');
    if (!f) return wrap;
    const now = kyivNow();
    // In an emergency without hours: the schedule from before it, paler.
    const dimmed = f.status === 'no_schedules' && !!(f.emergency && f.emergency.active);
    if (dimmed) wrap.classList.add('pm-dimmed');
    for (const d of ((dimmed ? f.before : f.days) || []).filter((x) => x.date >= now.date).slice(0, 2)) {
      const row = h('div', 'pm-bar-row');
      row.append(h('span', 'pm-bar-day', d.date === now.date ? T.dayToday : T.dayTomorrow));
      const bar = h('div', 'pm-bar');
      for (const g of hs.groups) {
        for (const i of d.groups[g] || []) {
          const seg = h('i', 'pm-seg pm-seg-' + (i.type === 'off' ? 'off' : 'maybe'));
          seg.style.left = (toMin(i.from) / 14.4) + '%';
          seg.style.width = ((toMin(i.to) - toMin(i.from)) / 14.4) + '%';
          seg.title = `${i.from}–${i.to}`;
          bar.append(seg);
        }
      }
      if (d.date === now.date) { const mk = h('b', 'pm-bar-now'); mk.style.left = (now.minute / 14.4) + '%'; bar.append(mk); }
      for (const hr of [6, 12, 18]) { const tk = h('em', 'pm-bar-tick'); tk.style.left = (hr / 0.24) + '%'; tk.textContent = String(hr); bar.append(tk); }
      row.append(bar);
      wrap.append(row);
    }
    return wrap;
  }

  // ---- a courier's route: stops in order, each with its state on arrival ----
  const ROUTE_KEY = 'koly-route';
  const SPEEDS = { walk: 5, bike: 14, car: 25 }; // km/h along streets
  let route = { stops: [], by: 'bike', stopMin: 3 };
  try { const saved = JSON.parse(localStorage.getItem(ROUTE_KEY) || 'null'); if (saved && Array.isArray(saved.stops)) route = { ...route, ...saved }; } catch { /* no storage here */ }
  const saveRoute = () => {
    try { localStorage.setItem(ROUTE_KEY, JSON.stringify(route)); } catch { /* no storage here */ }
    // The app keeps its own copy for route warnings and the route widget: stops still ahead,
    // each with the minutes from now to getting there.
    if (courier && opts.onRouteChange) {
      const now = Date.now();
      const stops = plan().filter((p) => !p.stop.done).map((p) => ({
        label: [p.stop.street, p.stop.number].filter(Boolean).join(', '), region: p.stop.region || '', groups: p.stop.groups || [],
        offset: Math.max(0, Math.round((p.eta.getTime() - now) / 60000)),
      }));
      try { opts.onRouteChange({ savedAt: now, stops }); } catch { /* the app is not listening */ }
    }
  };
  const stopKey = (s) => [s.city, s.street, s.number].join('|');
  const inRoute = (hs) => route.stops.some((s) => stopKey(s) === stopKey(hs));
  function km(a, b) {
    const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(x)) * 1.3; // streets are rarely straight
  }
  // Distance of one leg in km; replaced by the street router when it can find a way.
  let legKm = (a, b) => km(a, b);
  let routeLine = null; // the street router draws the way along the streets when it has it
  function plan() {
    let t = (at || new Date()).getTime(), dist = 0, prev = null;
    return route.stops.map((s) => {
      if (s.done) return { stop: s, eta: null, km: dist, state: 'done' };
      if (prev) { const d = legKm(prev, s); dist += d; t += d / SPEEDS[route.by] * 3600000; }
      prev = s;
      const eta = new Date(t);
      const out = { stop: s, eta, km: dist, state: houseStateAt(s, eta) };
      t += route.stopMin * 60000;
      return out;
    });
  }
  // ---- along the streets: a small router over the streets that come with the house tiles ----
  const graph = { nodes: new Map(), tiles: new Set() };
  const legs = new Map(); // "lon,lat>lon,lat" -> { km, coords } | 'pending' | 'none'
  const QRD = () => (hIndex && hIndex.qRoads) || 256;
  function meters(a, b) {
    const lat = LAT0 - (a.y + b.y) / 2 / K;
    const mx = 111320 * Math.cos(lat * Math.PI / 180) / (COS * K), my = 111320 / K;
    return Math.hypot((a.x - b.x) * mx, (a.y - b.y) * my);
  }
  let lineSeq = 0;
  const segs = []; // [a, b, line] of every street piece, for joining streets that cross
  function addRoads(t) {
    if (graph.tiles.has(t.key) || !t.roads) return;
    graph.tiles.add(t.key);
    const q = QRD(), ox = t.tile[0] * hIndex.tileSize * q, oy = t.tile[1] * hIndex.tileSize * q;
    const node = (qx, qy) => {
      const k = (ox + qx) + ',' + (oy + qy);
      let n = graph.nodes.get(k);
      if (!n) { n = { k, x: (ox + qx) / q, y: (oy + qy) / q, adj: [] }; graph.nodes.set(k, n); }
      return n;
    };
    const seen = graph.lines || (graph.lines = new Set());
    for (const r of t.roads) {
      // The same street comes with every tile it crosses: add it once.
      const sig = (ox + r[1]) + ',' + (oy + r[2]) + ':' + r.length;
      if (seen.has(sig)) continue;
      seen.add(sig);
      const line = ++lineSeq;
      let qx = r[1], qy = r[2], prev = node(qx, qy);
      for (let i = 3; i + 1 < r.length; i += 2) {
        qx += r[i]; qy += r[i + 1];
        const n = node(qx, qy);
        if (n !== prev && !prev.adj.some((e) => e.n === n)) {
          const d = meters(prev, n);
          prev.adj.push({ n, d }); n.adj.push({ n: prev, d });
          segs.push([prev, n, line]);
        }
        prev = n;
      }
    }
  }
  const link = (a, b) => { if (a !== b && !a.adj.some((e) => e.n === b)) { const d = meters(a, b); a.adj.push({ n: b, d }); b.adj.push({ n: a, d }); } };
  // Streets are stored one by one and simplified, so a crossing is often not a shared point:
  // find where pieces of different streets cross or nearly touch and join them there.
  function joinStreets() {
    const cell = 40 / 1357, grid = new Map();
    segs.forEach((sg, i) => {
      const [a, b] = sg;
      for (let cx = Math.floor(Math.min(a.x, b.x) / cell); cx <= Math.floor(Math.max(a.x, b.x) / cell); cx++) {
        for (let cy = Math.floor(Math.min(a.y, b.y) / cell); cy <= Math.floor(Math.max(a.y, b.y) / cell); cy++) {
          const k = cx + ',' + cy; (grid.get(k) || grid.set(k, []).get(k)).push(i);
        }
      }
    });
    const tol = 12 / 1357; // ~12 m in map units
    const close = (p, a, b) => { // nearest point of segment ab to p, and the distance
      const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
      const u = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
      const x = a.x + u * dx, y = a.y + u * dy;
      return { x, y, d: Math.hypot(p.x - x, p.y - y) };
    };
    const done = new Set();
    for (const list of grid.values()) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const s1 = segs[list[i]], s2 = segs[list[j]];
          if (s1[2] === s2[2]) continue;
          const key = list[i] < list[j] ? list[i] + ':' + list[j] : list[j] + ':' + list[i];
          if (done.has(key)) continue;
          done.add(key);
          const [a, b] = s1, [c, d] = s2;
          // Proper crossing: a junction point joined to all four ends.
          const den = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
          if (den) {
            const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / den;
            const u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / den;
            if (t > 0 && t < 1 && u > 0 && u < 1) {
              const jn = { k: 'j' + key, x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), adj: [] };
              graph.nodes.set(jn.k, jn);
              for (const e of [a, b, c, d]) link(jn, e);
              continue;
            }
          }
          // An end that stops just short of (or on) the other street: join it there.
          for (const [p, x, y] of [[a, c, d], [b, c, d], [c, a, b], [d, a, b]]) {
            const cp = close(p, x, y);
            if (cp.d < tol) {
              if (Math.hypot(cp.x - x.x, cp.y - x.y) < tol / 2) link(p, x);
              else if (Math.hypot(cp.x - y.x, cp.y - y.y) < tol / 2) link(p, y);
              else { link(p, x); link(p, y); }
            }
          }
        }
      }
    }
  }
  function nearest(p) {
    let best = null, bd = 250;
    for (const n of graph.nodes.values()) {
      if (Math.abs(n.x - p.x) > 0.2 || Math.abs(n.y - p.y) > 0.2) continue;
      const d = meters(n, p);
      if (d < bd) { bd = d; best = n; }
    }
    return best ? { n: best, d: bd } : null;
  }
  function astar(a, b) {
    const open = [[0, a]], g = new Map([[a, 0]]), from = new Map(), done = new Set();
    let steps = 0;
    while (open.length && steps++ < 400000) {
      // Small binary heap on [f, node].
      const top = open[0], last = open.pop();
      if (open.length) {
        open[0] = last;
        for (let i = 0; ;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < open.length && open[l][0] < open[m][0]) m = l;
          if (r < open.length && open[r][0] < open[m][0]) m = r;
          if (m === i) break;
          [open[i], open[m]] = [open[m], open[i]]; i = m;
        }
      }
      const cur = top[1];
      if (cur === b) break;
      if (done.has(cur)) continue;
      done.add(cur);
      const gc = g.get(cur);
      for (const e of cur.adj) {
        const ng = gc + e.d;
        if (ng < (g.get(e.n) ?? Infinity)) {
          g.set(e.n, ng); from.set(e.n, cur);
          open.push([ng + meters(e.n, b), e.n]);
          for (let i = open.length - 1; i > 0;) { const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p; }
        }
      }
    }
    if (!g.has(b) || (a !== b && !from.has(b))) return null;
    const path = [b];
    for (let n = b; from.has(n); ) { n = from.get(n); path.push(n); }
    return { m: g.get(b), path: path.reverse() };
  }
  const legKey = (a, b) => `${a.lon.toFixed(5)},${a.lat.toFixed(5)}>${b.lon.toFixed(5)},${b.lat.toFixed(5)}`;
  async function routeLeg(a, b) {
    const k = legKey(a, b);
    legs.set(k, 'pending');
    try {
      await loadIndex();
      if (!hIndex) throw new Error('no index');
      const size = hIndex.tileSize, m = 0.08;
      const keys = [];
      for (let tx = Math.floor((Math.min(a.x, b.x) - m) / size); tx <= Math.floor((Math.max(a.x, b.x) + m) / size); tx++) {
        for (let ty = Math.floor((Math.min(a.y, b.y) - m) / size); ty <= Math.floor((Math.max(a.y, b.y) + m) / size); ty++) if (hIndex.tiles[tx + '_' + ty]) keys.push(tx + '_' + ty);
      }
      if (!keys.length || keys.length > 9) throw new Error('out of range');
      const fresh = keys.filter((key) => !graph.tiles.has(key));
      for (const t of await Promise.all(keys.map(loadTile))) addRoads(t);
      if (fresh.length) joinStreets();
      const na = nearest(a), nb = nearest(b);
      if (!na || !nb) throw new Error('no street nearby');
      const r = astar(na.n, nb.n);
      if (!r) throw new Error('no way');
      legs.set(k, { km: (r.m + na.d + nb.d) / 1000, coords: [[a.lon, a.lat], ...r.path.map((n) => toLonLat(n.x, n.y)), [b.lon, b.lat]] });
    } catch {
      legs.set(k, 'none');
    }
    renderRoute();
  }
  legKm = (a, b) => {
    const v = legs.get(legKey(a, b));
    if (v && typeof v === 'object') return v.km;
    if (v === undefined && housesBase && a.x != null && b.x != null) routeLeg(a, b);
    return km(a, b);
  };
  routeLine = (ahead) => {
    const out = [];
    for (let i = 0; i < ahead.length; i++) {
      const a = ahead[i].stop, b = ahead[i + 1] && ahead[i + 1].stop;
      if (!b) { out.push([a.lon, a.lat]); break; }
      const v = legs.get(legKey(a, b));
      if (v && typeof v === 'object') out.push(...v.coords.slice(0, -1)); else out.push([a.lon, a.lat]);
    }
    return out;
  };

  function addStop(hs) {
    if (inRoute(hs)) return;
    route.stops.push({ lon: hs.lon, lat: hs.lat, x: hs.x, y: hs.y, city: hs.city, street: hs.street, number: hs.number, region: hs.region, groups: hs.groups });
    saveRoute(); renderRoute();
  }
  function sortRoute() {
    if (route.stops.length < 3) return;
    const rest = route.stops.slice(1), out = [route.stops[0]];
    while (rest.length) {
      const last = out[out.length - 1];
      let bi = 0;
      for (let i = 1; i < rest.length; i++) if (km(last, rest[i]) < km(last, rest[bi])) bi = i;
      out.push(rest.splice(bi, 1)[0]);
    }
    route.stops = out; saveRoute(); renderRoute();
  }
  function drawRoute(steps) {
    if (!ready || !map.getSource('route')) return;
    if (!courier) { map.getSource('route').setData({ type: 'FeatureCollection', features: [] }); return; }
    const feats = steps.map((p, i) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.stop.lon, p.stop.lat] }, properties: { n: i + 1, s: p.state } }));
    const ahead = steps.filter((p) => p.eta);
    if (ahead.length > 1) feats.unshift({ type: 'Feature', geometry: { type: 'LineString', coordinates: routeLine ? routeLine(ahead) : ahead.map((p) => [p.stop.lon, p.stop.lat]) }, properties: {} });
    map.getSource('route').setData({ type: 'FeatureCollection', features: feats });
  }
  const stateWord = (s) => ({ on: T.stOn, off: T.stOff, maybe: T.stMaybe, soonOff: T.soonOff, soonOn: T.soonOn })[s] || T.stUnknown;
  function renderRoute() {
    const steps = plan();
    drawRoute(steps);
    routeBox.replaceChildren();
    routeBox.hidden = !courier || !housesBase || (!steps.length && !route.shown);
    routeFab.hidden = !courier || !full || !steps.length;
    routeFab.textContent = T.routeTitle + ' · ' + steps.length;
    routeFab.classList.toggle('is-on', routeOpen);
    if (routeBox.hidden) { syncSheet(); return; }
    if (full) {
      const x = h('button', 'pm-x', '×');
      x.type = 'button'; x.setAttribute('aria-label', T.close);
      x.addEventListener('click', () => { routeOpen = false; renderRoute(); syncSheet(); });
      routeBox.append(x);
    }
    const head = h('div', 'pm-head');
    head.append(h('h3', null, T.routeTitle + (steps.length ? ' · ' + steps.length : '')));
    routeBox.append(head);
    if (!steps.length) { routeBox.append(h('p', 'pm-sum', T.routeEmpty)); return; }
    const ahead = steps.filter((p) => p.eta);
    const last = ahead[ahead.length - 1];
    if (last) routeBox.append(h('p', 'pm-sum', fill(T.routeTotal, { n: ahead.length, km: last.km.toFixed(1), t: clock(new Date(last.eta.getTime() + route.stopMin * 60000)) })));
    const dark = steps.filter((p) => p.state === 'off').length;
    if (dark) routeBox.append(h('p', 'pm-warn', fill(T.routeWarn, { n: dark })));
    const opts2 = h('div', 'pm-field');
    const by = h('select');
    by.setAttribute('aria-label', T.routeBy);
    for (const [v, label] of [['walk', T.routeWalk], ['bike', T.routeBike], ['car', T.routeCar]]) { const o = h('option', null, label); o.value = v; o.selected = route.by === v; by.append(o); }
    by.addEventListener('change', () => { route.by = by.value; saveRoute(); renderRoute(); });
    const stopIn = h('input');
    stopIn.type = 'number'; stopIn.min = '0'; stopIn.max = '60'; stopIn.value = String(route.stopMin);
    stopIn.setAttribute('aria-label', T.routeStop);
    stopIn.addEventListener('change', () => { route.stopMin = Math.max(0, Math.min(60, Number(stopIn.value) || 0)); saveRoute(); renderRoute(); });
    const stopLabel = h('label', 'pm-route-stop');
    stopLabel.append(stopIn, h('span', null, T.routeStop));
    opts2.append(h('span', null, T.routeBy + ':'), by, stopLabel);
    routeBox.append(opts2);
    const ol = h('ol', 'pm-stops');
    steps.forEach((p, i) => {
      const li = h('li', 'pm-stop');
      li.dataset.state = p.state;
      const main = h('button', 'pm-stop-main');
      main.type = 'button';
      main.append(h('b', null, [p.stop.street, p.stop.number].filter(Boolean).join(', ')),
        h('span', null, p.eta ? fill(T.routeEta, { t: clock(p.eta) }) + ' · ' + fill(T.routeAt, { s: stateWord(p.state) }) : T.routeDoneWord));
      const fc = p.eta ? forecastLine(p.stop, p.eta) : null;
      if (fc) main.append(h('span', 'pm-stop-fc', fc));
      main.addEventListener('click', () => { centerOn(p.stop.x, p.stop.y, 0.35); selectHouse({ ...p.stop }); });
      const tools = h('span', 'pm-stop-tools');
      const dn = h('button', 'pm-x', p.stop.done ? '↺' : '✓'); dn.type = 'button';
      dn.title = p.stop.done ? T.routeUndo : T.routeDone; dn.setAttribute('aria-label', dn.title);
      dn.addEventListener('click', () => { route.stops[i].done = !route.stops[i].done; saveRoute(); renderRoute(); });
      tools.append(dn);
      if (i) {
        const up = h('button', 'pm-x', '↑'); up.type = 'button'; up.title = T.routeUp; up.setAttribute('aria-label', T.routeUp);
        up.addEventListener('click', () => { const a = route.stops; [a[i - 1], a[i]] = [a[i], a[i - 1]]; saveRoute(); renderRoute(); });
        tools.append(up);
      }
      const rm = h('button', 'pm-x', '×'); rm.type = 'button'; rm.title = T.routeRemove; rm.setAttribute('aria-label', T.routeRemove);
      rm.addEventListener('click', () => { route.stops.splice(i, 1); saveRoute(); renderRoute(); if (house) renderPanel(); });
      tools.append(rm);
      li.append(h('span', 'pm-stop-n', String(i + 1)), main, tools);
      ol.append(li);
    });
    routeBox.append(ol);
    const actions = h('div', 'pm-route-actions');
    if (steps.length > 2) { const so = h('button', 'pm-now-btn', T.routeSort); so.type = 'button'; so.addEventListener('click', sortRoute); actions.append(so); }
    const cl = h('button', 'pm-now-btn', T.routeClear); cl.type = 'button';
    cl.addEventListener('click', () => { route.stops = []; saveRoute(); renderRoute(); if (house) renderPanel(); });
    actions.append(cl);
    routeBox.append(actions);
    syncSheet();
  }

  // ---- map look: colour set, own colours, how far ahead "soon" is marked ----
  function applyLook() {
    saveLook();
    const P = colors();
    if (ready) {
      for (const id of ['houses-fill', 'houses', 'blocks']) {
        if (map.getLayer(id)) map.setPaintProperty(id, id === 'houses' ? 'circle-color' : 'fill-color', houseColorExpr(P));
      }
      if (map.getLayer('route-stops')) map.setPaintProperty('route-stops', 'circle-color', houseColorExpr({ ...P, unknown: C.unknownEdge }));
    }
    root.style.setProperty('--pm-h-on', P.on); root.style.setProperty('--pm-h-off', P.off); root.style.setProperty('--pm-h-maybe', P.maybe);
    paintLegend();
    drawnSig = '';
    recolorHouses();
  }
  // ---- saving the town on screen for offline use ----
  let offlineState = null; // { n, t } while saving
  const savedAreas = () => { try { return JSON.parse(localStorage.getItem(OFFLINE_KEY) || '[]'); } catch { return []; } };
  const setAreas = (list) => { try { localStorage.setItem(OFFLINE_KEY, JSON.stringify(list)); } catch { /* no storage */ } };
  async function saveArea() {
    if (!hasCaches() || !map || offlineState) return;
    const b = map.getBounds();
    const w = b.getWest(), e = b.getEast(), so = b.getSouth(), no = b.getNorth();
    if ((e - w) * 75 > 70 || (no - so) * 111 > 60) { flash(T.offTooBig, 5000); return; }
    const urls = new Set();
    const dataBase = housesBase.replace(/houses\/$/, '');
    urls.add(housesBase + 'index.json'); urls.add(housesBase + 'streets.json'); urls.add(dataBase + 'index.json');
    for (const r of (index && index.regions) || []) urls.add(dataBase + `regions/${r.id}.json`);
    await loadIndex();
    if (hIndex) {
      const size = hIndex.tileSize, a = toUnits(w, no), z = toUnits(e, so);
      for (let tx = Math.floor(a.x / size); tx <= Math.floor(z.x / size); tx++) {
        for (let ty = Math.floor(a.y / size); ty <= Math.floor(z.y / size); ty++) if (hIndex.tiles[tx + '_' + ty]) urls.add(housesBase + tx + '_' + ty + '.json');
      }
    }
    // Basemap: the style, its tile description, the fonts and the tiles of this area up to street level.
    try {
      const styleUrl = STYLES[theme];
      urls.add(styleUrl);
      const style = await (await fetch(styleUrl)).json();
      for (const src of Object.values(style.sources || {})) {
        if (!src.url) continue;
        urls.add(src.url);
        const tj = await (await fetch(src.url)).json();
        const tpl = (tj.tiles || [])[0];
        if (!tpl) continue;
        for (let zz = 5; zz <= Math.min(15, tj.maxzoom || 14); zz++) {
          const [x0, y0] = toTile(w, no, zz), [x1, y1] = toTile(e, so, zz);
          for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) urls.add(tpl.replace('{z}', zz).replace('{x}', x).replace('{y}', y));
        }
      }
      if (style.glyphs) {
        for (const font of ['Noto Sans Regular', 'Noto Sans Bold', 'Noto Sans Italic']) {
          for (const range of ['0-255', '256-511', '1024-1279', '8192-8447']) urls.add(style.glyphs.replace('{fontstack}', encodeURIComponent(font)).replace('{range}', range));
        }
      }
    } catch { /* without the basemap the buildings and schedules still work */ }
    const list = [...urls];
    offlineState = { n: 0, t: list.length };
    renderLook();
    const cache = await caches.open(OFFLINE_CACHE);
    let failed = 0, i = 0;
    const worker = async () => {
      while (i < list.length) {
        const u = list[i++];
        try { const r = await fetch(u); if (r.ok || r.status === 204) await cache.put(u, r); else failed++; } catch { failed++; }
        offlineState.n++;
        if (offlineState.n % 25 === 0) renderLook();
      }
    };
    await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
    offlineState = null;
    const c = map.getCenter();
    const name = (cov.textContent.split(':')[0]) || T.offArea;
    setAreas([...savedAreas().filter((x) => x.name !== name), { name, at: Date.now(), count: list.length, center: [c.lng, c.lat] }]);
    flash(failed > list.length * 0.05 ? T.offFailed : fill(T.offSaved, { name }), 5000);
    renderLook();
  }
  async function deleteArea(name) {
    const rest = savedAreas().filter((x) => x.name !== name);
    setAreas(rest);
    // One cache for all towns: emptied with the last one (files are shared between towns).
    if (!rest.length && hasCaches()) await caches.delete(OFFLINE_CACHE).catch(() => {});
    renderLook();
  }
  function offlineSection() {
    const box = h('div', 'pm-offline');
    box.append(h('p', 'pm-hg', T.offTitle));
    if (!hasCaches() || !housesBase) { box.append(h('p', 'pm-sum', T.offNone)); return box; }
    box.append(h('p', 'pm-sum', T.offHint));
    const btn = h('button', 'pm-btn', offlineState ? fill(T.offSaving, offlineState) : T.offSave);
    btn.type = 'button'; btn.disabled = !!offlineState;
    btn.addEventListener('click', saveArea);
    box.append(btn);
    for (const a of savedAreas()) {
      const row = h('div', 'pm-off-row');
      const go = h('button', 'pm-link', a.name); go.type = 'button';
      go.addEventListener('click', () => { if (map && a.center) { moved = true; map.flyTo({ center: a.center, zoom: 14 }); } });
      const del = h('button', 'pm-now-btn', T.offDelete); del.type = 'button';
      del.addEventListener('click', () => deleteArea(a.name));
      row.append(go, del);
      box.append(row);
    }
    return box;
  }

  function renderLook() {
    lookBox.replaceChildren();
    lookBox.hidden = !lookOpen;
    if (!lookOpen) { syncSheet(); return; }
    const head = h('div', 'pm-head');
    head.append(h('h3', null, T.lookTitle));
    head.append(closeButton(() => { lookOpen = false; renderLook(); }));
    lookBox.append(head, h('p', 'pm-sum', T.lookPalette));
    const pals = h('div', 'pm-pals');
    for (const [id, label] of [['standard', T.palStandard], ['contrast', T.palContrast], ['colorblind', T.palColorblind], ['custom', T.palCustom]]) {
      const b = h('button', 'pm-pal');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(look.palette === id));
      const P = id === 'custom' ? { ...PALETTES.standard[theme], ...look.custom } : PALETTES[id][theme];
      const sw = h('span', 'pm-pal-sw');
      for (const k of ['on', 'soonOff', 'off', 'soonOn']) { const i = h('i'); i.style.background = P[k]; sw.append(i); }
      b.append(sw, h('span', null, label));
      b.addEventListener('click', () => { look.palette = id; applyLook(); renderLook(); });
      pals.append(b);
    }
    lookBox.append(pals);
    if (look.palette === 'custom') {
      const grid = h('div', 'pm-custom');
      const P = colors();
      for (const [k, label] of [['on', T.legendOn], ['soonOff', T.soonOff], ['off', T.legendOff], ['soonOn', T.soonOn], ['maybe', T.maybe], ['unknown', T.legendUnknown]]) {
        const row = h('label', 'pm-custom-row');
        const inp = h('input'); inp.type = 'color'; inp.value = P[k];
        inp.addEventListener('input', () => { look.custom = { ...look.custom, [k]: inp.value }; applyLook(); });
        row.append(inp, h('span', null, label));
        grid.append(row);
      }
      const reset = h('button', 'pm-now-btn', T.lookReset); reset.type = 'button';
      reset.addEventListener('click', () => { look.custom = {}; applyLook(); renderLook(); });
      lookBox.append(grid, reset);
    }
    const soonRow = h('label', 'pm-field');
    const sel = h('select');
    for (const m of [0, 15, 30, 60]) { const o = h('option', null, m ? fill(T.minShort, { m }) : T.lookSoonOff); o.value = String(m); o.selected = look.soon === m; sel.append(o); }
    sel.addEventListener('change', () => { look.soon = Number(sel.value); applyLook(); });
    soonRow.append(h('span', null, T.lookSoon), sel);
    lookBox.append(soonRow, offlineSection());
    syncSheet();
  }

  // Region of a point, from the region shapes (for buildings whose group, and so region, is unknown).
  function regionOfPoint(lon, lat) {
    const inRing = (ring) => {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    };
    for (const f of regionsGeo.shapes.features) {
      const g = f.geometry;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      if (polys.some((p) => inRing(p[0]) && !p.slice(1).some(inRing))) return f.properties.id;
    }
    return null;
  }

  async function sendReport(hs, region, group, comment) {
    const r = await fetch(opts.reportUrl || REPORT_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        address: [hs.street, hs.number, hs.city].filter(Boolean).join(', '), region: region || 'unknown',
        shown: hs.mine ? '' : hs.groups.join(', '), actual: group, comment, lon: hs.lon, lat: hs.lat,
        app: opts.appName || (typeof location !== 'undefined' ? location.host : 'map'),
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(String(r.status));
    return j.number;
  }
  /** Groups a building can be in: those of its region and of other operators in the same area. */
  function groupChoices(hs) {
    const base = hs.home || (hs.region && (((index && index.regions) || []).find((e) => e.id === hs.region) || {}).area) || hs.region || regionOfPoint(hs.lon, hs.lat);
    const ids = [base, ...((index && index.regions) || []).filter((e) => e.area && e.area === base).map((e) => e.id)].filter(Boolean);
    return ids.map((id) => {
      const f = files[id], day = f && (f.days || [])[0];
      return [id, day ? Object.keys(day.groups).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : []];
    }).filter(([, g]) => g.length);
  }
  /** "Which group is this building in?": pick it once, and this device remembers. */
  function groupPicker(hs) {
    const lists = groupChoices(hs);
    if (!lists.length) return null;
    const box = h('div', 'pm-choose');
    box.append(h('p', 'pm-hg', T.pickGroup), h('p', 'pm-sum', T.pickHint));
    for (const [id, groups] of lists) {
      if (lists.length > 1) box.append(h('p', 'pm-choose-op', nameOf(id)));
      const row = h('div', 'pm-chips');
      for (const g of groups) {
        const b = h('button', 'pm-chip', g);
        b.type = 'button';
        b.dataset.state = scheduleState(files[id], [g], viewNow());
        b.addEventListener('click', () => {
          setMine(hs, id, g);
          house = { ...hs, region: id, groups: [g], est: false, plain: false, mine: true, was: hs.was || hs };
          renderPanel();
          sheet.scrollTop = 0;
        });
        row.append(b);
      }
      box.append(row);
    }
    return box;
  }
  function mineNote(hs) {
    const row = h('div', 'pm-mine');
    row.append(h('span', null, T.pickMine));
    const change = h('button', 'pm-link', T.pickChange); change.type = 'button';
    change.addEventListener('click', () => {
      setMine(hs, null, null);
      house = { ...(hs.was || hs), ...(hs.was ? {} : { region: null, groups: [] }), mine: false };
      renderPanel();
    });
    row.append(change);
    if (hs.street) {
      const share = h('button', 'pm-link', T.pickShare); share.type = 'button';
      share.addEventListener('click', async () => {
        share.disabled = true; share.textContent = T.repSending;
        try { await sendReport(hs, hs.region, hs.groups[0], ''); share.replaceWith(h('span', null, T.pickShared)); }
        catch { share.disabled = false; share.textContent = T.pickShare; flash(T.repFail); }
      });
      row.append(share);
    }
    return row;
  }

  // ---- "wrong group" report from a building's card ----
  function reportForm(hs) {
    const box = h('div', 'pm-report');
    const open = h('button', 'pm-link', T.repOpen);
    open.type = 'button';
    box.append(open);
    open.addEventListener('click', () => {
      box.replaceChildren(h('p', 'pm-hg', T.repTitle));
      const base = hs.region || hs.home || regionOfPoint(hs.lon, hs.lat);
      const sel = h('select');
      const none = h('option', null, T.repUnknown); none.value = ''; sel.append(none);
      for (const [id, groups] of groupChoices(hs)) {
        const og = h('optgroup'); og.label = nameOf(id);
        for (const g of groups) { const o = h('option', null, g); o.value = id + '|' + g; og.append(o); }
        sel.append(og);
      }
      const selRow = h('label', 'pm-field'); selRow.append(h('span', null, T.repRight), sel);
      const whole = h('input'); whole.type = 'checkbox';
      const wholeRow = h('label', 'pm-field'); wholeRow.append(whole, h('span', null, T.repStreet));
      const ta = h('textarea'); ta.rows = 2; ta.maxLength = 500; ta.placeholder = T.repComment; ta.setAttribute('aria-label', T.repComment);
      const send = h('button', 'pm-btn', T.repSend); send.type = 'button';
      const msg = h('p', 'pm-sum');
      send.addEventListener('click', async () => {
        const [rid, grp] = sel.value ? sel.value.split('|') : [base, ''];
        if (!grp && !ta.value.trim()) { msg.textContent = T.repNeed; return; }
        send.disabled = true; send.textContent = T.repSending; msg.textContent = '';
        try {
          const number = await sendReport(hs, rid || base, grp, ((whole.checked ? '[whole street] ' : '') + ta.value.trim()).trim());
          box.replaceChildren(h('p', 'pm-sum', fill(T.repDone, { n: number })));
        } catch {
          send.disabled = false; send.textContent = T.repSend; msg.textContent = T.repFail;
        }
      });
      box.append(selRow, wholeRow, ta, send, msg);
    });
    return box;
  }

  // ---- the sheet: a building, a region, or the short guide on first visit ----
  const INTRO_KEY = 'koly-map-intro';
  let introSeen = false;
  try { introSeen = localStorage.getItem(INTRO_KEY) === '1'; } catch { /* no storage here */ }
  const cap = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  const stateWordOf = (st) => cap(st === 'on' || st === 'soonOff' ? T.legendOn : st === 'off' || st === 'soonOn' ? T.legendOff : st === 'maybe' ? T.maybe : T.legendUnknown);
  const ICONS = {
    search: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    time: CLOCK,
  };
  const endIntro = () => { introSeen = true; try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* no storage */ } };
  function introCard() {
    const box = h('div', 'pm-intro');
    box.append(h('h3', null, T.introTitle));
    const ul = h('ul');
    const row = (icon, text) => { const li = h('li'); li.append(icon, h('span', null, text)); ul.append(li); };
    const ic = (svg) => { const i = h('i', 'pm-intro-ic'); i.innerHTML = svg; return i; };
    const sw = h('i', 'pm-intro-ic pm-intro-sw');
    for (const k of ['on', 'off']) { const b = h('b'); b.style.background = colors()[k]; sw.append(b); }
    row(ic(ICONS.search), T.intro1);
    row(sw, T.intro2);
    row(ic(ICONS.time), T.intro3);
    const ok = h('button', 'pm-btn pm-btn-quiet', T.introOk);
    ok.type = 'button';
    ok.addEventListener('click', () => { endIntro(); renderPanel(); });
    box.append(ul, ok);
    return box;
  }
  function closeButton(onClose) {
    const x = h('button', 'pm-x');
    x.type = 'button';
    x.setAttribute('aria-label', T.close);
    x.innerHTML = CROSS;
    x.addEventListener('click', onClose);
    return x;
  }
  /** A fold for what most people never need: where the data comes from, coverage. */
  function more(title, children) {
    const d = h('details', 'pm-more');
    d.append(h('summary', null, title), ...children);
    return d;
  }
  function noticeBox(file) {
    const box = noticeOf(file)[0];
    if (!box) return [];
    box.tabIndex = 0;
    box.setAttribute('role', 'button');
    box.setAttribute('aria-expanded', 'false');
    const flip = () => { const open = box.classList.toggle('is-open'); box.setAttribute('aria-expanded', String(open)); };
    box.addEventListener('click', flip);
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    return [box];
  }
  function sources(file) {
    const kids = [...checksFor(file, house ? house.groups : null)];
    if (file && file.updatedAt) kids.push(h('p', 'pm-upd', fill(T.updated, { t: kyivClock(file.updatedAt) })));
    return kids.length ? [more(T.srcTitle, kids)] : [];
  }
  function plainStatus(st, text) {
    const box = h('div', 'pm-status');
    box.dataset.state = st;
    const w = h('div');
    w.append(h('b', null, stateWordOf(st)), h('span', null, text));
    box.append(h('i', 'pm-dot'), w);
    return box;
  }
  /** Big status line: a dot, the state in words, and until when. */
  function statusBlock(hs, when) {
    const st = houseStateAt(hs, when);
    if (st === 'unknown') return null;
    const next = nextChange(hs, when);
    const box = h('div', 'pm-status');
    box.dataset.state = st;
    const words = h('div');
    words.append(h('b', null, stateWordOf(st)));
    let rest;
    if (next) {
      const t = (kyivNow(next).date !== kyivNow(when).date ? T.tomorrow + ' ' : '') + clock(next);
      // "2 h left" only makes sense counted from now, not from a moment picked on the slider.
      rest = fill(T.until, { t }) + (at ? '' : ', ' + fill(T.inFor, { d: duration(next - when) }));
    } else rest = st === 'on' ? T.restOnAll : st === 'off' ? T.restOffOpen : '';
    if (rest) words.append(h('span', null, rest));
    box.append(h('i', 'pm-dot'), words);
    return box;
  }
  function barsWithAxis(hs) {
    const wrap = dayBars(hs);
    if (!wrap.children.length) return wrap;
    const axis = h('div', 'pm-axis');
    axis.append(h('span'));
    const scale = h('div');
    for (const t of ['00', '06', '12', '18', '24']) scale.append(h('span', null, t));
    axis.append(scale);
    wrap.append(axis);
    return wrap;
  }

  const added = new Set(); // buildings added to the places on this visit
  function renderHouse() {
    const head = h('div', 'pm-head');
    const addr = [house.street, house.number].filter(Boolean).join(', ');
    head.append(h('h3', null, addr || (house.plain ? T.noAddr : T.houseTitle)), closeButton(() => { house = null; pick(null); renderPanel(); }));
    panel.append(head);
    const g = house.groups.join(', ');
    const sub = [house.city || (house.region || house.home ? nameOf(house.region || house.home) : ''), house.groups.length ? fill(house.groups.length > 1 ? T.houseGroups : T.houseGroup, { g }) : '']
      .filter(Boolean).join(', ');
    if (sub) panel.append(h('p', 'pm-sub', sub));
    panel.append(...whenRow());
    if (!house.groups.length) {
      // While nobody in the region is off (or everybody is), the state is known without the group.
      const all = commonOf(house.home || regionOfPoint(house.lon, house.lat), viewNow());
      if (all) panel.append(plainStatus(all, all === 'on' ? T.allOn : T.allOff));
      const picker = groupPicker(house);
      panel.append(picker || h('p', 'pm-sum', T.houseNoGroup));
      if (courier && !inRoute(house)) {
        const toRoute = h('button', 'pm-btn pm-btn-quiet', T.routeAdd);
        toRoute.type = 'button';
        toRoute.addEventListener('click', () => { addStop(house); toRoute.disabled = true; toRoute.textContent = T.routeAdded; });
        panel.append(toRoute);
      }
      return;
    }
    const file = files[house.region];
    const now = viewNow();
    const day = file && (file.days || []).find((d) => d.date === now.date);
    const when = at || new Date();
    const st = scheduleState(file, house.groups, now);
    if (st === 'emerg') {
      panel.append(h('p', 'pm-warn', T.emerg));
      const bars = barsWithAxis(house);
      if (bars.children.length) panel.append(h('p', 'pm-sum', file && file.beforeFrom && addDays(file.beforeFrom, 1) === now.date ? T.yesterday : T.before), bars);
    }
    else if (file && file.status === 'no_schedules') panel.append(plainStatus('on', T.noOutages));
    else if (st === 'gone') {
      panel.append(h('p', 'pm-warn', fill(T.groupGone, { g })));
      const picker = groupPicker(house);
      if (picker) panel.append(picker);
      return;
    } else if (!day) {
      panel.append(h('p', 'pm-sum', noDay()));
    } else {
      const sb = statusBlock(house, when);
      if (sb) panel.append(sb);
      panel.append(barsWithAxis(house));
      for (const grp of house.groups) {
        const off = day.groups[grp] || [];
        const prefix = house.groups.length > 1 ? grp + ': ' : '';
        const later = now.date !== kyivNow().date;
        const text = off.length ? fill(later ? T.tomorrowOff : T.offWhen, { t: spans(off) }) : (later ? T.tomorrowNone : T.offWhenNone);
        panel.append(h('p', 'pm-offlist', prefix + text));
        // The weekly "possible" hours matter only when the schedule in force lists none.
        if (!off.length) panel.append(...possibleOf(file, grp, now.date));
      }
    }
    if (house.mine) panel.append(mineNote(house));
    else if (house.est || house.plain) panel.append(h('p', 'pm-est', house.plain ? T.nearLine : T.estLine));
    if (file && file.status === 'stale') panel.append(h('p', 'pm-warn', T.stale));
    if (st !== 'emerg' && file && file.emergency && file.emergency.active) panel.append(h('p', 'pm-warn', T.emergency));
    panel.append(...noticeBox(file));
    const actions = h('div', 'pm-actions');
    if (opts.onAddPlace) {
      const add = h('button', 'pm-btn', opts.addLabel || T.addHome);
      add.type = 'button';
      const key = stopKey(house);
      const done = () => { add.disabled = true; add.textContent = T.placeAdded; };
      if (added.has(key)) done();
      add.addEventListener('click', () => {
        const label = [house.street, house.number].filter(Boolean).join(', ') || house.city || nameOf(house.region);
        Promise.resolve(opts.onAddPlace({ regionId: house.region, group: house.groups[0], label })).then((ok) => {
          if (ok !== false) { added.add(key); done(); }
        });
      });
      actions.append(add);
    }
    if (courier) {
      const toRoute = h('button', 'pm-btn pm-btn-quiet', inRoute(house) ? T.routeAdded : T.routeAdd);
      toRoute.type = 'button';
      toRoute.disabled = inRoute(house);
      toRoute.addEventListener('click', () => { addStop(house); toRoute.disabled = true; toRoute.textContent = T.routeAdded; });
      actions.append(toRoute);
    }
    if (actions.children.length) panel.append(actions);
    const foot = h('div', 'pm-sheet-foot');
    if (!house.mine && !house.plain) foot.append(reportForm(house));
    foot.append(...sources(file));
    panel.append(foot);
  }

  function groupList(groups) {
    const ul = h('ul', 'pm-glist');
    for (const g of groups) {
      const li = h('li');
      li.dataset.state = g.state;
      const word = g.state === 'on' ? T.legendOn : g.state === 'off' ? T.legendOff : T.maybe;
      li.append(h('i', 'pm-dot'), h('b', null, g.id), h('span', null, cap(word) + (g.next != null ? ' ' + fill(T.until, { t: g.next > 1440 ? T.tomorrow + ' ' + hm(g.next) : g.next === 1440 ? '24:00' : hm(g.next) }) : '')));
      ul.append(li);
    }
    return ul;
  }

  // With another moment on the map, the card says which one and offers the way back.
  function whenRow() {
    if (!at) return [];
    const row = h('div', 'pm-when');
    const back = h('button', 'pm-now-btn', T.backToNow);
    back.type = 'button';
    back.addEventListener('click', () => setOffset(0));
    row.append(h('b', null, whenText()), back);
    return [row];
  }
  // The minute tick and fresh data redraw the card, but must not wipe a report being typed
  // or fold what was just opened.
  function refreshPanel(force) {
    if (!force && panel.querySelector('.pm-report textarea')) return;
    const folds = [...panel.querySelectorAll('details')].map((d) => d.open);
    const notice = !!panel.querySelector('.pm-notice.is-open');
    const top = sheet.scrollTop;
    renderPanel();
    panel.querySelectorAll('details').forEach((d, i) => { d.open = !!folds[i]; });
    if (notice) panel.querySelector('.pm-notice')?.click();
    sheet.scrollTop = top;
  }
  function renderPanel() {
    panel.replaceChildren();
    if (house) { renderHouse(); syncSheet(); return; }
    if (!selected) {
      if (housesBase && !introSeen) panel.append(introCard());
      else if (!full) panel.append(h('p', 'pm-pick', housesBase ? T.pick + ' ' + T.zoomHouses : T.pick));
      syncSheet();
      return;
    }
    const head = h('div', 'pm-head');
    head.append(h('h3', null, nameOf(selected)), closeButton(() => select(null)));
    panel.append(head);
    panel.append(...whenRow(), h('p', 'pm-sub', statusLine(selected)));
    const s = summaries[selected];
    if (s && s.kind === 'live') {
      if (s.emergency) panel.append(h('p', 'pm-warn', T.emergency));
      if (s.status === 'stale') panel.append(h('p', 'pm-warn', T.stale));
      panel.append(...noticeBox(files[selected]));
      panel.append(groupList(s.groups));
    }
    // Parts of the region served by another operator (CEK in Dnipropetrovsk), with their own groups.
    for (const part of ((index && index.regions) || []).filter((e) => e.area === selected)) {
      const ps = regionSummary(part, files[part.id], viewNow());
      panel.append(h('h4', 'pm-part', nameOf(part.id)));
      if (ps.kind !== 'live') { panel.append(h('p', 'pm-sum', ps.kind === 'emergency' ? T.emerg : ps.kind === 'notoday' ? noDay() : T.noData)); continue; }
      panel.append(groupList(ps.groups));
    }
    const foot = h('div', 'pm-sheet-foot');
    if (s && s.kind === 'live') foot.append(...sources(files[selected]));
    const rc = hIndex && hIndex.coverage && hIndex.coverage[selected];
    if (rc && rc.houses) {
      const kids = [h('p', 'pm-sum', fill(T.covRegion, { p: Math.round(rc.withGroup / rc.houses * 100) }))];
      const towns = Object.entries((hIndex.cities && hIndex.cities[selected]) || {}).filter(([c]) => c).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6);
      if (towns.length) {
        const ul = h('ul', 'pm-cov-list');
        for (const [c, v] of towns) {
          const li = h('li');
          const bar = h('i'); bar.style.width = Math.round(v[1] / v[0] * 100) + '%';
          const track = h('span', 'pm-cov-bar'); track.append(bar);
          li.append(h('span', null, cap(c)), track, h('b', null, Math.round(v[1] / v[0] * 100) + '%'));
          ul.append(li);
        }
        kids.push(ul);
      }
      foot.append(more(T.covTitle, kids));
    }
    if (foot.children.length) panel.append(foot);
    syncSheet();
  }

  function selectHouse(hit) {
    house = hit;
    pick(hit);
    renderPanel();
    // The card must not cover the building it is about.
    if (full && map) setTimeout(() => {
      if (house !== hit || map.isMoving()) return;
      const y = map.project([hit.lon, hit.lat]).y, room = stage.clientHeight - sheet.offsetHeight;
      if (room > 120 && y > room - 30) { moved = true; map.panBy([0, y - (room + 70) / 2], { duration: reduceMotion() ? 0 : 300 }); }
    }, 60);
  }

  function select(id, focus) {
    if (id && housesBase && !hIndex) loadIndex().then(() => { if (selected === id) renderPanel(); });
    house = null;
    pick(null);
    if (ready && selected) map.setFeatureState({ source: 'regions', id: selected }, { selected: false });
    selected = id;
    if (ready && id) map.setFeatureState({ source: 'regions', id }, { selected: true });
    renderPanel();
    if (id && focus) focusRegion(id);
    if (opts.onSelect) opts.onSelect(id);
  }

  function paint(force) {
    const now = viewNow();
    const byId = {};
    for (const e of (index && index.regions) || []) { byId[e.id] = e; if (e.name) names[e.id] = e.name; }
    summaries = {};
    for (const f of regionsGeo.shapes.features) {
      const id = f.properties.id;
      if (occupied.has(id)) continue;
      const s = regionSummary(byId[id], files[id], now);
      summaries[id] = s;
      if (ready) map.setFeatureState({ source: 'regions', id }, { color: s.kind === 'live' ? shareColor(s.share) : null });
    }
    if (ready) setLabelNames();
    foot.textContent = fill(T.asOf, { t: hm(now.minute) }) + ' · ' + T.hint;
    recolorHouses();
    paintTowns();
    refreshPanel(force);
    renderRoute();
  }

  applyLook();
  const timer = setInterval(() => { keepTime(); paint(); }, 60_000);
  paint();

  return {
    root,
    update(nextIndex, nextFiles) { index = nextIndex; files = nextFiles || {}; keepTime(); paint(); },
    select: (id) => select(id, true),
    resize() { if (map) map.resize(); },
    jumpTo(lon, lat, zoom) { if (map) { moved = true; map.jumpTo({ center: [lon, lat], zoom }); } },
    destroy() { clearInterval(timer); clearTimeout(paintTimer); if (map) map.remove(); root.remove(); },
  };
}

/** Loads the index and every region file from a base URL ending in "/". */
export async function loadAll(base, fetchImpl = offlineFetch) {
  const get = async (p) => { const r = await fetchImpl(base + p, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  const index = await get('index.json');
  const files = {};
  await Promise.all(index.regions.map(async (e) => { try { files[e.id] = await get(`regions/${e.id}.json`); } catch { /* region stays grey */ } }));
  return { index, files };
}
