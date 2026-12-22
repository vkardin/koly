import { useEffect, useState } from "preact/hooks";
import type { Lang, Place, RegionIndexEntry } from "../shared/types";
import { MAX_PLACES } from "../shared/types";
import { Card, Chips, Confirm, Icon, Layer } from "./bits";
import { PowerMap, type Picked } from "./map";
import { change, movePlace, refresh, regionFile, removePlace, savePlace, t, useStore } from "./store";
import { openUrl, tick } from "./tg";

export const sortedRegions = (regions: RegionIndexEntry[], lang: Lang) =>
  [...regions].sort((a, b) => (a.name[lang] || a.name.uk).localeCompare(b.name[lang] || b.name.uk, lang));

export function PlacesScreen({ close, dark, adding = false }: { close: () => void; dark: boolean; adding?: boolean }) {
  const s = useStore(), { places, mainPlaceId } = s.prefs;
  const [edit, setEdit] = useState<Place | "new" | null>(adding ? "new" : null);
  const [gone, setGone] = useState<Place | null>(null);
  // Opened only to add a place: saving or cancelling goes straight back.
  const done = () => { if (adding) close(); else setEdit(null); };
  if (edit) return <PlaceEditor place={edit === "new" ? null : edit} close={done} dark={dark} />;
  return (
    <Layer title={t("places_title")} close={close}>
      <div class="scroll page">
        <p class="muted">{t("places_count", places.length, MAX_PLACES)}</p>
        {places.map((p, i) => {
          const r = s.index?.regions.find((x) => x.id === p.regionId);
          return (
            <Card>
              <div class="row"><div class="grow"><b class="cut">{p.label}{p.id === mainPlaceId && <span class="tag">{t("main_badge")}</span>}</b><p class="small muted">{r?.name[s.prefs.lang] ?? p.regionId} · {t("group_value", p.group)}</p></div>
                <button type="button" class="icon-btn" aria-label={`${t("move_up")}: ${p.label}`} disabled={i === 0} onClick={() => { tick(); movePlace(p.id, -1); }}><Icon name="arrow_up" /></button>
                <button type="button" class="icon-btn" aria-label={`${t("move_down")}: ${p.label}`} disabled={i === places.length - 1} onClick={() => { tick(); movePlace(p.id, 1); }}><Icon name="arrow_down" /></button></div>
              <div class="row actions">{p.id !== mainPlaceId && <button type="button" class="text-btn" onClick={() => { tick(); change({ mainPlaceId: p.id }); }}>{t("make_main")}</button>}
                <button type="button" class="text-btn" onClick={() => setEdit(p)}>{t("edit")}</button><button type="button" class="text-btn" onClick={() => setGone(p)}>{t("remove")}</button></div>
            </Card>
          );
        })}
        {places.length < MAX_PLACES ? <button type="button" class="btn wide" onClick={() => setEdit("new")}><Icon name="add" size={20} />{t("add_place")}</button> : <p class="muted">{t("limit_reached")}</p>}
      </div>
      {gone && <Confirm text={t("remove_place_confirm", gone.label)} yes={t("remove")} danger no={() => setGone(null)} act={() => { removePlace(gone.id); setGone(null); }} />}
    </Layer>
  );
}

function PlaceEditor({ place, close, dark }: { place: Place | null; close: () => void; dark: boolean }) {
  const s = useStore(), regions = s.index?.regions ?? [];
  const [label, setLabel] = useState(place?.label ?? (s.prefs.places.length ? "" : t("default_place_label")));
  const [regionId, setRegion] = useState(place?.regionId ?? null);
  const [group, setGroup] = useState(place?.group ?? null);
  const [picking, setPicking] = useState(false);
  const region = regions.find((r) => r.id === regionId);
  const ok = !!label.trim() && !!region && !!group && region.groups.includes(group);
  const save = () => { if (ok) { tick(); savePlace(place?.id ?? null, label, regionId!, group!); close(); } };
  return <>
    <Layer title={t(place ? "edit_place" : "add_place")} close={close} action={<button type="button" class="text-btn" disabled={!ok} onClick={save}>{t("save")}</button>}>
      <div class="scroll page">
        <label class="field"><span>{t("place_name")}</span><input value={label} maxLength={30} placeholder={t("place_name_hint")} onInput={(e) => setLabel(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /></label>
        <button type="button" class="btn quiet wide" onClick={() => setPicking(true)}><Icon name="map" size={20} />{t("find_by_address")}</button>
        {regions.length ? <>
          <label class="field"><span>{t("region")}</span>
            <select value={regionId ?? ""} onChange={(e) => { setRegion(e.currentTarget.value); setGroup(null); }}><option value="" disabled>{t("choose_region")}</option>{sortedRegions(regions, s.prefs.lang).map((r) => <option value={r.id}>{r.name[s.prefs.lang] || r.name.uk}</option>)}</select></label>
          <h2 class="card-title">{t("group")}</h2>
          {region ? <><Chips wrap label={t("group")} options={region.groups.map((g) => [g, g])} value={group} set={setGroup} /><HowToFindGroup region={region.id} /></> : <p class="muted">{t("choose_region")}</p>}
        </> : <NoRegions />}
        <button type="button" class="btn wide" disabled={!ok} onClick={save}>{t("save")}</button>
      </div>
    </Layer>
    {picking && <AddressPicker region={regionId} dark={dark} close={() => setPicking(false)} pick={(r, g, a) => { setRegion(r); setGroup(g); if (!label.trim()) setLabel(a.slice(0, 30)); setPicking(false); }} />}
  </>;
}

export function NoRegions() {
  const s = useStore();
  if (!s.offline) return <p class="muted">{t("loading")}</p>;
  return <div><p>{t("load_failed")}</p><button type="button" class="btn quiet" onClick={() => void refresh(true)}>{t("retry")}</button></div>;
}

export function HowToFindGroup({ region }: { region: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  useEffect(() => { let live = true; setUrl(""); void regionFile(region).then((r) => { if (live && /^https?:/.test(r?.sourceUrl ?? "")) setUrl(r!.sourceUrl); }); return () => { live = false; }; }, [region]);
  return <div class="how"><button type="button" class="text-btn" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="info" size={18} />{t("how_to_find_group")}</button>
    {open && <><p class="muted">{t("how_to_find_group_body")}</p>{url && <button type="button" class="text-btn" onClick={() => openUrl(url)}>{t("open_provider_site")}<Icon name="open" size={16} /></button>}</>}</div>;
}

/** "I don't know my group": the map, where tapping a building picks its group. */
export function AddressPicker({ region, close, pick, dark }: { region: string | null; close: () => void; pick: Picked; dark: boolean }) {
  return <Layer title={t("find_on_map_title")} close={close} class="picker"><p class="muted hint">{t("find_on_map_hint")}</p><PowerMap shown dark={dark} focus={region} pick={pick} /></Layer>;
}
