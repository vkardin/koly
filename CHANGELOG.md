# Changelog

## desktop 2.2.0 — 2026-12-31

- The settings window has rounded corners and a title bar of its own instead of the one Windows draws.
- It remembers its size and place, and the pages rearrange themselves to fit it: two columns in a wide window, the menu on top in a narrow one.
- The map fills the window and grows with it.

## android 2.2.4 — 2026-12-31

- After midnight, while suppliers have no hours for the new day yet, yesterday's stay in sight, paler, with a note that today's are not there yet.

## desktop 2.1.4 — 2026-12-31

- After midnight, while suppliers have no hours for the new day yet, yesterday's stay in sight, paler, with a note that today's are not there yet.

## telegram 1.2.5 — 2026-12-31

- After midnight, while suppliers have no hours for the new day yet, yesterday's stay in sight, paler, with a note that today's are not there yet.

## schedules — 2026-12-30

- Hours that operators change during emergency outages are collected again.
- Today's schedule no longer disappears in the evening when the operator puts tomorrow's in its place.
- When a source fails, an earlier version of the schedule no longer replaces a later one.
- One missed reading no longer marks a region as outdated or ends the emergency.
- Kyiv region shows the emergency mark too.

## android 2.2.3 — 2026-12-30

- The start of emergency outages no longer sends "the schedule has changed" or "no outages tomorrow".
- Paler hours are called the last known schedule: the operator may have changed them during the emergency.
- A day of emergency outages is no longer counted in the statistics as a day with power.

## desktop 2.1.3 — 2026-12-30

- The start of emergency outages no longer sends "the schedule has changed" or "no outages tomorrow".
- Paler hours are called the last known schedule: the operator may have changed them during the emergency.
- Schedules that have not been updated for three hours are marked as outdated.

## telegram 1.2.4 — 2026-12-30

- The start of emergency outages no longer sends "the schedule has changed" or "no outages tomorrow".
- Paler hours are called the last known schedule: the operator may have changed them during the emergency.

## android 2.2.2 — 2026-12-30

- During emergency outages the usual strips, clock and lists stay in their places with the schedule from before the emergency, only paler.
- The home screen widgets keep the schedule too instead of turning empty.

## desktop 2.1.2 — 2026-12-30

- During emergency outages the usual strips, clock and lists stay in their places with the schedule from before the emergency, only paler.

## telegram 1.2.3 — 2026-12-30

- During emergency outages the usual strips, clock and lists stay in their places with the schedule from before the emergency, only paler.

## android 2.2.1 — 2026-12-30

- Emergency outages no longer leave an empty screen: the schedule from before them stays in sight, marked as one to go by, because it may not be in effect.

## desktop 2.1.1 — 2026-12-30

- Emergency outages no longer leave an empty screen: the schedule from before them stays in sight, marked as one to go by, because it may not be in effect.

## telegram 1.2.2 — 2026-12-30

- Emergency outages no longer leave an empty screen: the schedule from before them stays in sight, marked as one to go by, because it may not be in effect.

## android 2.2.0 — 2026-12-25

- Fixed: on some phones with Android 11 and older the app closed right after opening, because they do not know the new name of the Kyiv time zone.
- Updates work the same way in all the apps now. A new version installs itself while the app is closed, on any network. Android asks once to allow it.
- Where the phone wants a confirmation (Xiaomi, Redmi and POCO with MIUI or HyperOS, Android 11 and older), a notification tells about the new version and leads to it.

## android 2.1.1 — 2026-12-25

- Settings: the buttons with minutes before an outage wrap to the next line instead of running off the edge of the screen.

## telegram 1.2.1 — 2026-12-22

- Fixed: in Telegram for computers the home screen views and the places did not fit and could not be scrolled with a mouse. Now they wrap and are all visible.

## android 2.1.0 — 2026-12-22

- A new look. The status card is a lamp: the letter Є glows while there is power, dims towards the outage, and its cold filament warms up to the moment the power is back.
- A clock instead of the day ring: ordinary hands and the next twelve hours around the face, with the times when the power goes off and on and for how long.
- The day strip also says how many hours the power stays on.
- Home screen widgets in the same style; the clock widget has live hands.
- Places are buttons in every view.
- Fixed: on Xiaomi, Redmi and POCO phones the update ended with "INSTALL_FAILED_ABORTED: Permission denied". They do not let an app update itself silently, so there the installer's own window opens. From 2.0.0 and older the file has to be downloaded once from the site.

## desktop 2.1.0 — 2026-12-22

- The same new look in all six views: the glowing letter, a clock instead of the ring, hours of power on the strip.
- The widget is amber while there is power and dark while there is none.
- A calmer settings window.

## telegram 1.2.0 — 2026-12-22

- The new look in the mini app: the glowing letter, the clock, hours of power on the strip.

## telegram 1.1.0 — 2026-12-22

- The bot works in group chats: add it to your building's or family's chat, an admin picks the outage group with buttons, and it writes there before an outage and before power returns.
- In a chat: /now, /tomorrow, /setup, /stop. Every kind of message can be turned off, and the warning time changed.

## telegram 1.0.0 — 2026-12-22

- Коли Є as a Telegram mini app: the five home views, today and tomorrow, up to 10 places, the map down to every building, search by address, reports of wrong groups. Ukrainian, English, Russian; light and dark, or Telegram's own colours.
- The bot writes before an outage and before power returns, when the schedule changes and when tomorrow's is published. Quiet hours at night, 5 to 60 minutes ahead, for the main place or all of them.
- Settings follow the person between devices.
- Commands: /now, /tomorrow, /stop.

## android 2.0.0 — 2026-12-21

- Map: buildings of every region with a published schedule, 800 thousand of them instead of 410. New sources of groups: the DTEK sites (Kyiv, Kyiv region, Dnipropetrovsk with Kryvyi Rih, Odesa), Zakarpattia and Ivano-Frankivsk. They are read slowly, so the map keeps filling up for some weeks after the release.
- Map: buildings without an address take the group of the buildings around them when all of those agree.
- Map: where a group is not known, the state often still is: while no group of the region is off, there is power everywhere, and the map says so.
- Map: tap a building whose group nobody knows and pick it yourself. The phone remembers it, and one tap offers it for everyone.
- Map: towns show the share of buildings with power before you zoom in to single buildings.
- Map: search understands Russian spelling and typos, finds towns, and puts streets near the middle of the map first.
- Fixed: a building whose group is not in the operator's schedule (after a renumbering) was shown as "power on".
- Fixed: with emergency outages in place of the schedule, the map and the status card said "power on". The widgets also said so for a group that no longer exists.
- Fixed: building 41 could get the group of building 4/1. Streets named after people are now matched by surname and initials, which the directories use.
- The status card lights up while there is power, so the answer is seen before it is read.
- The operator's "we are working on our site" notice no longer takes a third of the card, and the weekly "possible" hours show only when the schedule in force lists none.
- Fewer false "sources disagree": "schedules not in effect" and a day without outages are the same thing.
- Schedules: Poltava no longer shows power for half an hour in the middle of an outage; Khmelnytskyi shows tomorrow again (the operator changed how it writes dates); Mykolaiv is read from the operator again.
- The map redraws only when a group on screen changes, which saves battery.

## desktop 2.0.0 — 2026-12-21

- The same new map: buildings of every region, towns, groups you pick yourself, search in Russian and with typos.
- Fixed: a group missing from the operator's schedule and emergency outages were shown as "power on" on the map; the widget says "Emergency outages" instead of "schedules not in effect".
- Fewer false "sources disagree".

## android 1.9.2 — 2026-12-18

- Automatic updates (Android 12 and newer): over Wi-Fi, while the app is closed. They start working after one update made from inside the app, and can be turned off in settings.
- Android closes an app while updating it. After an update started by hand, a notification now leads back into the app.
- Map: the time slider is hidden and opens with the clock button; closing it always brings the map back to now. The legend stays on screen by itself.
- Map: the slider ends where the published schedules end. Before, with tomorrow not published yet, it went on and showed every building as "group unknown"; a known group without a schedule is now called "no schedule".
- Map: an open card says which moment the map shows, and the chosen time no longer drifts as the clock moves on.
- Map: a "wrong group" report being typed is no longer wiped every minute, opened folds stay open, and a building already added to the places keeps saying so.
- Map: no more "power back at 00:00" when the end of an outage is simply not published, and outages running over midnight show their real end.
- Map, dark theme: buildings keep their full colour; the basemap's own buildings lay over them like a dark film.
- Map: the legend was missing at the start, and an empty edge of the bottom sheet showed. Saved towns really are refreshed when there is a connection.
- Light theme: the hours without power inside the day strip were written in the strip's own colour and could not be seen. The "now" marker, the Є in the name and the widgets' warnings are readable on light too.
- The "now" marker no longer covers the hours written on an outage.
- The phone's status bar icons can be seen whatever theme the app has; the name of the open tab is readable in both themes.
- The widgets «Next change» and «Today and tomorrow» did not update every minute when no older widget was on the home screen.
- The map opens once instead of loading twice, and adding a place from it no longer reloads it.
- A change after midnight says so: "at 05:00 tomorrow". In the list of places, one without a schedule no longer has the "power on" dot.

## desktop 1.9.2 — 2026-12-18

- Automatic updates: the widget installs a new version and restarts by itself. Can be turned off in settings.
- Map: the time slider is hidden and opens with the clock button; closing it always brings the map back to now. The legend stays on screen by itself.
- Map: the slider ends where the published schedules end. Before, with tomorrow not published yet, it went on and showed every building as "group unknown"; a known group without a schedule is now called "no schedule".
- Map: an open card says which moment the map shows, and the chosen time no longer drifts as the clock moves on.
- Map: a "wrong group" report being typed is no longer wiped every minute, opened folds stay open, and a building already added to the places keeps saying so.
- Map: no more "power back at 00:00" when the end of an outage is simply not published, and outages running over midnight show their real end.
- Map, dark theme: buildings keep their full colour; the basemap's own buildings lay over them like a dark film.
- Map: the legend was missing at the start, and an empty edge of the bottom sheet showed. Saved towns really are refreshed when there is a connection.
- The countdown no longer runs into the caption in the strip view and into the hour marks in the ring.
- The "now" marker no longer covers the hours written on an outage; whole hours read "2 h", not "2 h 0 min".
- Light theme: the Є in the name and the "now" and "next" marks are readable.
- A change after midnight says so: "at 05:00 tomorrow".

## android 1.9.0 — 2026-12-12

- Buildings without a group in the operators' directories get one from their neighbours when all of them agree (striped on the map, "likely" in the card). On the published data this is right 99.5% of the time; Kryvyi Rih goes from 73% to about 93%, Dnipro from 70% to 85%, Kyiv from 44% to 55%.
- Clearer interface. The countdown says its units ("2 h 14 min" instead of "2:14"), the day strip has a legend, and which other sources agree moved into a small "Where the data comes from" fold.
- Setup is four steps: language, region, group, notifications. Don't know your group? "Find it by address" opens the map: tap your building and its group is picked. The same button is in "Add place".
- A short guide (four screens) after setup, shown once to everyone updating too; "How it works" at the top of settings opens it again.
- Map: a three-line guide on the first visit, a legend of only the colours on screen, a labelled time slider ("now", "tomorrow"), and a calmer building card: status, the day strip with hours, the outages, then "Add to my places". Coverage numbers moved into a fold of the region card.
- The courier route is gone from this app, with its warnings and its widget: it becomes a separate app for couriers.
- New home screen view «Coming up»: every change still ahead today and tomorrow as a timeline, with how long each lasts.
- New widgets: «Next change» (what happens next, when and for how long) and «Today and tomorrow» (status, countdown and both days' strips with an hour scale).

## desktop 1.9.0 — 2026-12-12

- The same group-from-neighbours buildings on the widget's map.
- The countdown says its units ("2 h 14 min" instead of "2:14"); labels under the day strip no longer run into each other.
- First launch: a welcome with "Find my building on the map", and a new "How it works" page at the bottom of the settings list.
- The same clearer map as on Android and the website.
- Two new widget views: «Mini», just a dot and the countdown, and «Coming up», a timeline of today and tomorrow.

## desktop 1.8.12 — 2026-12-10

- "Wrong group?" reports can be sent from the widget's map (the widget blocked the connection).

## android 1.8.11 — 2026-12-10

- "Wrong group?": tick "the whole street is in this group" and one report fixes the whole street.

## desktop 1.8.11 — 2026-12-10

- "Wrong group?": one report can fix a whole street.

## android 1.8.10 — 2026-12-10

- Map opens where you left it; the very first time, at your location.
- "Wrong group?" works for buildings whose group is not known yet: the groups of the area to pick from now show there too.

## desktop 1.8.10 — 2026-12-10

- Map opens where you left it; the first time, at your location.
- "Wrong group?" offers the area's groups for buildings whose group is not known yet.

## android 1.8.9 — 2026-12-10

- Route along the streets: the way between stops follows the town's streets on the map, and distances and arrival times are counted along it (straight lines only where no streets are known). Works offline in saved towns too.

## desktop 1.8.9 — 2026-12-10

- Route along the streets in the widget's map, with distances and arrival times along it.

## android 1.8.8 — 2026-12-10

- Offline towns: in Map look (palette button), save the town on screen. The map, its buildings with their groups and the schedules then work without internet, and saved files are kept fresh whenever there is a connection.

## desktop 1.8.8 — 2026-12-10

- Offline towns in the widget's map: save the town on screen and its map, buildings and schedules work without internet.

## android 1.8.7 — 2026-12-10

- New home screen widget «Route»: the next stop of your courier route, when you get there and whether it will have power then, and the stops after it.

## android 1.8.6 — 2026-12-10

- Route warnings: if a stop of your route will have no power by the time you get there, the app tells you right away ("You get there ~16:10, but the power goes off at 16:00"), so you can go there first or skip it.
- Route: mark a stop as visited (✓); arrival times count only the stops still ahead.

## desktop 1.8.6 — 2026-12-10

- Route: mark a stop as visited; arrival times count only the stops still ahead.

## android 1.8.5 — 2026-12-10

- Notification "tomorrow's schedule is out" now says how long and when: "No power for 6.5 h: 06:00–10:30, 13:00–16:30". It is on by default (Settings → Notifications).

## desktop 1.8.5 — 2026-12-10

- The same "tomorrow's schedule is out" notification with the hours, on by default.

## android 1.8.4 — 2026-12-10

- Map: "Wrong group?" in a building's card. Pick the right group (or say you are not sure and leave a comment) and send: the report reaches us with the address and the spot on the map, and the building gets fixed.

## desktop 1.8.4 — 2026-12-10

- The same "Wrong group?" report in the widget's map.

## android 1.8.3 — 2026-12-10

- Map: a label shows how many buildings of the town in view already have a known group ("Kryvyi Rih: group known for 52% of buildings"), and a region's card lists it for its largest towns.

## desktop 1.8.3 — 2026-12-10

- The same coverage label and list in the widget's map.

## android 1.8.2 — 2026-12-10

- Map: buildings that lose power soon and buildings that get it back soon have their own colours, so you see at a glance where it is about to go off or come back. How far ahead counts as "soon" (15, 30 or 60 minutes, or not at all) is up to you.
- Map look (the palette button on the map): standard colours, high-contrast green/red, colour-blind friendly, or your own colour for every state.
- Settings: the notification lead time now says plainly what it is: how many minutes before an outage and before power returns to notify.

## desktop 1.8.2 — 2026-12-10

- The same "off soon / on soon" colours and map look options in the widget's map.

## android 1.8.1 — 2026-12-10

- Map fills the whole screen: search and time float over it, zoom and "where am I" buttons are bigger, and a tapped building, region or the route opens in a sheet from the bottom (tap the handle to make it taller).
- "Where am I" uses the precise location and keeps refining it for a few seconds; a pale circle shows how accurate it is. The app now asks for precise location (with only the approximate one Android shifts the point by up to a couple of kilometres).

## desktop 1.8.1 — 2026-12-10

- Map: "where am I" uses the precise location, with an accuracy circle.

## android 1.8.0 — 2026-12-10

- Map: buildings and streets are readable at street level: buildings whose group is not known yet have a light outline, roads are brighter, street names show one name, house numbers appear on the buildings.
- Map, building card: "power on until 14:00 · 2 h left" / "no power, back at 16:30", and today and tomorrow as two 24-hour bars.
- Map, route: add buildings to a route and see, for each stop in order, when you get there and whether it will have power then (on foot, by bike or by car, minutes per stop). Reorder, shortest order, follows the time slider, kept between visits.
- Many more buildings in Kryvyi Rih, Dnipro and Kyiv get their group (collected over the coming days).

## desktop 1.8.0 — 2026-12-10

- The same map changes in the widget's map: readable buildings and streets, house numbers, the building forecast and bars, the route.

## android 1.7.1 — 2026-11-28

- When the operator renumbers its groups (DTEK in Dnipropetrovsk region and Kyiv switched to new queues on 26.11), a place whose group no longer exists says so instead of showing "power all day". Pick the group again in Places.

## desktop 1.7.1 — 2026-11-28

- Same for the widget: a group the operator no longer has is reported instead of "power all day".

## android 1.7.0 — 2026-11-28

- New "Detailed" home layout: every outage of today and tomorrow with its length and whether it is over, going on or next; totals for the day; the longest stretch with power; the operator's notice; and where the schedule comes from and how the other sources compare. Pick it in Settings.

## desktop 1.7.0 — 2026-11-28

- New "Detailed" view of the widget (also in the tray menu and the right-click menu): outages with length and over/now/next, day totals, sources and how they compare.
- Map: lighter colour for buildings whose group is not known yet.

## Data and website — 2026-11-28

- One more independent source for most regions (Svitlobot timetables), and Vinnytsia is back, read from it.
- Khmelnytskyi: "additional hours" posts are added to the day's schedule instead of failing the region.
- A mirror's update time that lies in the future is replaced by the time the mirror was last refreshed.
- Website: "Detailed" view of the live card; map without console warnings.

## android 1.6.0 — 2026-11-26

- New map: a real map with streets and place names under the regions and buildings, smooth pinch-zoom and dragging on the graphics chip (MapLibre with OpenFreeMap tiles). Light and dark to match the app.
- Buildings are filled by their own outline: yellow with power, grey without, orange when an outage is possible, dark while the group is unknown. From town level they show as dots; tap one to see its group and hours, or add it to your places.
- Where the groups of buildings are still being collected, the map says so and how much is known.

## desktop 1.6.0 — 2026-11-26

- New map with streets and place names, smooth zoom and dragging; follows the light or dark theme.

## android 1.5.1 — 2026-11-26

- The operator's notice, word for word, on the home card and the map (for example, that emergency outages replace the schedule in part of the region).
- DTEK regions (Kyiv, Kyiv region, Dnipropetrovsk with CEK, Odesa): the weekly schedule of possible outages for your group, next to the schedule in force.

## desktop 1.5.1 — 2026-11-26

- Map: the operator's notice and the weekly schedule of possible outages in DTEK regions.

## android 1.5.0 — 2026-11-26

- Map: "Where am I" button. Asks for your approximate location once and zooms to your street; without it, goes to the region of your main place.
- Map: search by street and house number, with suggestions; picks the building and shows its group.
- Map: "Add to my places" on a building. The place gets its region and group from the building, so you no longer need to know your group.
- Map: time slider. See where the power will be on later today and tomorrow, in half-hour steps.
- The Statistics tab is gone.

## desktop 1.5.0 — 2026-11-26

- Map: "Where am I", search by street and house number, "Add to my places" on a building, and a time slider for later today and tomorrow.

## android 1.2.0 — 2026-11-26

- Buildings on the map: zoom in on a town and every addressed building is drawn, coloured by its group's schedule right now (power on, possible outage, no power, group unknown). Tap a building for its address, group, today's hours and when the power changes next. Zoomed out, the map shows regions as before.
- Schedules are checked against other sources: where they agree the app says so; where another source shows other hours, both are shown with the source and its update time.
- Dnipropetrovsk: the part served by CEK, with its own groups.
- Built-in updates: the app checks its GitHub releases, downloads a new version, checks it and hands it to the system installer.

## desktop 1.2.0 — 2026-11-26

- Buildings on the map: zoom in on a town to see every addressed building coloured by its group's schedule; click one for its address, group and today's hours.
- Schedules are checked against other sources; differences are shown with the source.
- Dnipropetrovsk: the part served by CEK, with its own groups.

## android 1.1.0 — 2026-11-16

- Power map: a new Map tab with every region coloured by the share of groups with power right now. Pinch to zoom, drag to move, tap a region for its groups.
- Eleven more regions: Kyiv region, Chernivtsi, Volyn, Zakarpattia, Ivano-Frankivsk, Kirovohrad, Poltava, Sumy, Ternopil, Kharkiv and Chernihiv.

## desktop 1.1.0 — 2026-11-16

- Power map: a new section in settings, also in the right-click menu and the tray. Every region is coloured by the share of groups with power right now; zoom with the wheel or buttons, drag to move, click a region for its groups and the next change.
- Eleven more regions: Kyiv region, Chernivtsi, Volyn, Zakarpattia, Ivano-Frankivsk, Kirovohrad, Poltava, Sumy, Ternopil, Kharkiv and Chernihiv.
- Ring and strip no longer show "power on" when there is no schedule for today.
- Strip and ring show emergency, offline, outdated and demo warnings; ring gets refresh and settings buttons on hover, strip gets a settings button.
- Countdowns show the time of the next change.
- Settings: keyboard focus survives every change, arrow keys work in option groups, places can be reordered with Alt+Up/Down, removing a place can be undone.
- Screen reader announcements for reordering, removal and update checks; reduced motion support.
- Right-click on the widget opens a menu: refresh, view, window mode, lock position, settings, hide.
- Tooltips and screen readers read countdowns as a full sentence ("2 год 14 хв"), not as a clock time.
- Countdowns update exactly on the minute. Auto-refresh catches up after sleep, retries every 2 minutes while offline and refreshes as soon as the network is back.
- First launch opens settings on Places.
- Settings: test notification reports when Windows blocks notifications; "Refresh now" shows progress; lead time is disabled while both warnings are off.
- Better contrast for "possible outage" text, danger buttons and focus outlines in the light theme.

## android 1.0.0 — 2026-11-08

First release of the Android app.

- Onboarding: language, region, group, home screen view, notifications with exact timing, disclaimer.
- Home screen in three views: card and bar, day ring, all places as a list.
- Up to 10 places, statistics for 7 days, settings, uk/en/ru.
- Offline cache with conditional requests and periodic sync.
- Notifications before outages and before power returns, on schedule changes and when tomorrow is published.
- Home screen widgets: Cards (one place, several places) and Minimal (ring, pill, text). One layout scaled to any size, outage list with durations and total, countdown refreshed every minute, a mark when data is out of date, dark, light or system theme.

## desktop 1.0.0 — 2026-11-07

First stable release of the Windows widget.

- Three views: Strip, Card and Ring.
- Tray menu, always-on-top or on-desktop modes, remembered position.
- Settings window: appearance, up to 10 places, notifications, language (uk/en/ru), autostart.
- Reads the published schedules, keeps a disk cache and works offline.
- Notifications before outages, before power returns, on schedule changes and when tomorrow is published.
- Built-in auto-update.

## desktop 0.1.0 — 2026-11-07

- Preview build of the Windows widget.
