import { useEffect, useState } from "preact/hooks";
import { LEADS, MAX_PLACES } from "../shared/types";
import { langOf, type Key } from "../shared/i18n";
import { Card, Chips, Confirm, Icon, Layer, Logo, Switch } from "./bits";
import { ago } from "./home";
import { LANGS, ViewPicker } from "./start";
import { askToWrite, change, changeNotify, refresh, resetAll, sendTest, state, t, toast, useStore } from "./store";
import { atLeast, openUrl, tg } from "./tg";
import { APP_VERSION } from "./version";

const SITE = "https://vkardin.github.io/koly/";
const REPORT = "https://github.com/vkardin/koly/issues/new?template=schedule.yml";

export function Settings({ openPlaces, openGuide }: { openPlaces: () => void; openGuide: () => void }) {
  const s = useStore(), n = s.prefs.notify;
  const [ask, setAsk] = useState(false), [privacy, setPrivacy] = useState(false), [testing, setTesting] = useState(false);
  const [canPin, setCanPin] = useState(false);
  useEffect(() => { if (atLeast("8.0")) tg!.checkHomeScreenStatus?.((st) => setCanPin(st === "missed" || st === "unknown")); }, []);
  const sources = [...new Set(s.prefs.places.map((p) => s.regions[p.regionId]?.sourceUrl).filter((u): u is string => /^https?:/.test(u ?? "")))];
  const share = () => {
    const site = s.bot ? `https://t.me/${s.bot}` : `${SITE}${s.prefs.lang === "en" ? "" : `${s.prefs.lang}/`}`;
    tg!.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(site)}&text=${encodeURIComponent(t("share_text"))}`);
  };
  return (
    <main class="page settings">
      <h1 class="big">{t("settings_title")}</h1>
      <Card><Row icon="info" text={t("guide_title")} act={openGuide} /><Row icon="pin" text={t("places_title")} note={t("places_count", s.prefs.places.length, MAX_PLACES)} act={openPlaces} />
        {s.bot && <Row icon="home" text={t("g_add")} act={() => tg!.openTelegramLink(`https://t.me/${s.bot}?startgroup=add`)} />}
        {canPin && <Row icon="add" text={t("home_screen")} act={() => tg!.addToHomeScreen?.()} />}</Card>

      <h2 class="sec">{t("sec_notifications")}</h2>
      <Card>
        {!tg ? <p class="warn">{t("notify_outside")}</p> : !s.canWrite ? <div class="ask"><p>{t("notify_ask")}</p><button type="button" class="btn" onClick={() => void askToWrite()}>{t("onb_notify_allow")}</button></div>
          : !s.synced && <p class="small warn">{t("notify_unsynced")}</p>}
        <Switch label={t("before_off")} on={n.beforeOff} set={(beforeOff) => changeNotify({ beforeOff })} />
        <Switch label={t("before_on")} on={n.beforeOn} set={(beforeOn) => changeNotify({ beforeOn })} />
        <Switch label={t("schedule_changed")} on={n.scheduleChanged} set={(scheduleChanged) => changeNotify({ scheduleChanged })} />
        <Switch label={t("tomorrow_published")} on={n.tomorrowPublished} set={(tomorrowPublished) => changeNotify({ tomorrowPublished })} />
        <Switch label={t("quiet_night")} on={n.quietNight} set={(quietNight) => changeNotify({ quietNight })} />
        <Label k="lead_time" /><Chips wrap label={t("lead_time")} options={LEADS.map((m) => [m, t("minutes_short", m)])} value={n.leadMinutes} set={(leadMinutes) => changeNotify({ leadMinutes })} />
        <Label k="for_places" /><Chips label={t("for_places")} options={[["main", t("for_main")], ["all", t("for_all")]]} value={n.scope} set={(scope) => changeNotify({ scope })} />
        {tg && s.canWrite && <button type="button" class="btn quiet" disabled={testing} onClick={() => { setTesting(true); void sendTest().finally(() => setTesting(false)); }}>{t("test_notification")}</button>}
      </Card>

      <h2 class="sec">{t("sec_appearance")}</h2>
      <Card>
        <Label k="home_view" /><ViewPicker value={s.prefs.homeView} set={(homeView) => change({ homeView })} />
        <Label k="theme" /><Chips label={t("theme")} options={[["system", t("theme_system")], ["light", t("theme_light")], ["dark", t("theme_dark")]]} value={s.prefs.theme} set={(theme) => change({ theme })} />
        {tg && s.prefs.theme === "system" && <Switch label={t("tg_colors")} hint={t("tg_colors_hint")} on={s.prefs.tgColors} set={(tgColors) => change({ tgColors })} />}
      </Card>

      <h2 class="sec">{t("sec_general")}</h2>
      <Card>
        <Label k="language" /><Chips label={t("language")} options={LANGS} value={s.prefs.lang} set={(lang) => change({ lang: langOf(lang) })} />
        <p class="muted">{s.checkedAt == null ? t("never_updated") : t("data_updated", ago(s.checkedAt))}</p>
        <div class="row"><button type="button" class="btn quiet" disabled={s.refreshing} onClick={() => void refresh(true).then(() => { if (!state.offline) toast(t("updated_ago", t("just_now"))); })}>{t("refresh_now")}</button></div>
        <button type="button" class="text-btn danger" onClick={() => setAsk(true)}>{t("reset_all")}</button>
      </Card>

      <h2 class="sec">{t("sec_about")}</h2>
      <Card>
        <div class="row about"><Logo size={40} /><div><b>{t("app_name")}</b><p class="small muted">{t("version", APP_VERSION)}<br />{t("author")}</p></div></div>
        <p class="small"><b>{t("disclaimer_title")}</b><br /><span class="muted">{t("disclaimer_text")}</span></p>
        {tg && <Row icon="star_outline" text={t("share")} act={share} />}
        <Row icon="open" text={t("other_apps")} act={() => openUrl(`${SITE}#download`)} />
        {sources.map((u) => <Row icon="open" text={`${t("data_source")} · ${new URL(u).hostname.replace(/^www\./, "")}`} act={() => openUrl(u)} />)}
        <Row icon="warning" text={t("report_error")} act={() => openUrl(REPORT)} />
        <Row icon="info" text={t("privacy")} act={() => setPrivacy(true)} />
      </Card>
      {ask && <Confirm text={t("reset_confirm")} yes={t("reset")} danger no={() => setAsk(false)} act={() => { setAsk(false); void resetAll(); }} />}
      {privacy && <Layer title={t("privacy")} close={() => setPrivacy(false)}><div class="scroll page">{t("privacy_text").split("\n\n").map((p) => <p>{p}</p>)}</div></Layer>}
    </main>
  );
}

const Label = ({ k }: { k: Key }) => <h3 class="label">{t(k)}</h3>;
const Row = ({ icon, text, note, act }: { icon: Parameters<typeof Icon>[0]["name"]; text: string; note?: string; act: () => void }) =>
  <button type="button" class="nav-row" onClick={act}><Icon name={icon} size={22} /><span class="grow">{text}</span>{note && <span class="muted">{note}</span>}</button>;
