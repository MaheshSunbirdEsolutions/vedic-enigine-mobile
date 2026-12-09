import { useMemo, useState } from "react";
import { View } from "react-native";
import { Chip, IconButton, Stat, StatRow } from "@/components/ui";
import { signIndex, SIGNS } from "@/domain/chart";
import {
  evaluateKaalSarpParihara, evaluateMangalDoshaParihara, evaluateMatchParihara, type DoshaStatus,
} from "@/domain/doshaCancellations";
import {
  computeMoonSignReport, type AscendantReportData, type BrihatKundliData, type CareerHoroscopeData,
  type KeyPointsData, type LoveHoroscopeData, type NatureHoroscopeData, type PlanetConsiderationItem,
} from "@/domain/standaloneReports";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles } from "@/theme";
import type { Chart } from "@/types/api";
import { Block, Bullets, Chips, Fold, H2, H3, LabelLine, Note, P, type Json } from "./parts";

const NAK_LIST = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

const doshaStatusTone = (st: DoshaStatus): "good" | "mixed" | "bad" | "neutral" =>
  st === "none" || st === "cancelled" ? "good" : st === "reduced" ? "mixed" : "bad";

// ---------- 1. Your Ascendant ----------
export function AscendantReport({ r: rawR }: { r: AscendantReportData | Json }) {
  const { t, T } = useI18n();
  const r = useMemo<AscendantReportData>(() => {
    if ("lagnaSign" in rawR && rawR.lagnaSign) return rawR as AscendantReportData;
    const lp = (rawR.lord_placement ?? {}) as Json;
    const rem = (rawR.remedy ?? {}) as Json;
    const nak = rawR.nakshatra;
    return {
      lagnaSign: String(rawR.sign ?? "—"),
      degree: String(rawR.degree ?? ""),
      lord: String(rawR.lord ?? "—"),
      nakshatra: typeof nak === "object" ? String(nak?.name ?? "—") : String(nak ?? "—"),
      pada: typeof nak === "object" ? Number(nak?.pada ?? 1) : 1,
      savBindus: Number(rawR.sav_bindus ?? 28),
      element: String(rawR.element ?? "—"),
      quality: String(rawR.quality ?? "—"),
      lifeStone: String(rem.gem ?? rawR.d9_lagna ?? "—"),
      description: String(rawR.summary ?? ""),
      varna: String(rawR.sign_sanskrit ?? "—"),
      vashya: String(rawR.d10_lagna ?? "—"),
      careerHints: Array.isArray(rawR.first_house_occupants) && rawR.first_house_occupants.length > 0
        ? `1st House: ${rawR.first_house_occupants.join(", ")}`
        : String(rawR.source ?? "—"),
      luckyColors: String(rawR.lucky_colour ?? "—"),
      luckyDay: String(rem.day ?? "—"),
      luckyNumbers: Array.isArray(rawR.lucky_numbers) ? rawR.lucky_numbers.join(", ") : String(rawR.lucky_numbers ?? "—"),
      mantra: String(rem.mantra ?? "—"),
      lordHouse: Number(lp.house ?? 1),
      lordSign: String(lp.sign ?? "—"),
      lordDignity: String(lp.dignity ?? "neutral"),
      lordPlacementText: String(lp.text ?? ""),
    };
  }, [rawR]);
  return (
    <View testID="ascendant-report">
      <StatRow>
        <Stat label={t("lagna")} value={`${T(r.lagnaSign)} ${r.degree}`} />
        <Stat label={t("lord")} value={T(r.lord)} />
        <Stat label={t("nakshatra")} value={`${T(r.nakshatra)} (${r.pada})`} />
        <Stat label={t("av_sav")} value={`${r.savBindus} bindus`} />
      </StatRow>

      <H2>{t("rep_ascendant")}</H2>
      <Block tone="accent" title={`${T(r.lagnaSign)} · ${r.element} (${r.quality})`} right={<Chip tone="good" label={r.lifeStone} />}>
        <P>{r.description}</P>
        <LabelLine label={t("calc_varna")}>{`${r.varna} · ${t("calc_vashya")}: ${r.vashya}`}</LabelLine>
        <LabelLine label={t("career_sectors")}>{r.careerHints}</LabelLine>
        <LabelLine label={t("num_lucky_colors")}>{r.luckyColors}</LabelLine>
        <LabelLine label={t("num_lucky_days")}>{`${r.luckyDay} · ${r.luckyNumbers}`}</LabelLine>
        <LabelLine label={t("num_mantra")}>{r.mantra}</LabelLine>
      </Block>

      <H3>{t("asc_lord_placement")}</H3>
      <Block tone="neutral" title={`${T(r.lord)} · ${t("house")} ${r.lordHouse} (${T(r.lordSign)})`}>
        <P>{r.lordPlacementText}</P>
      </Block>
    </View>
  );
}

// ---------- 2. Your Moon Sign / Rasi Calculator ----------
export function MoonSignReport({ r: apiR, chart }: { r?: Json; chart?: Chart }) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const initialSignIdx = useMemo(() => {
    const signName = apiR?.sign ?? chart?.planets?.Moon?.sign ?? "Aries";
    return Math.max(0, signIndex(String(signName)));
  }, [apiR?.sign, chart?.planets?.Moon?.sign]);
  const [signIdx, setSignIdx] = useState<number>(initialSignIdx);
  const [userStepped, setUserStepped] = useState(false);

  const fallback = useMemo(
    () => (chart ? computeMoonSignReport(chart, lang, SIGNS[signIdx]) : null),
    [chart, lang, signIdx],
  );

  const r = useMemo(() => {
    if (apiR && !userStepped) {
      const avk = (apiR.avakhada ?? {}) as Json;
      const mp = (apiR.moon_placement ?? {}) as Json;
      return {
        moonSign: String(apiR.sign ?? "—"),
        lord: String(apiR.lord ?? "—"),
        nakshatra: String(avk.nakshatra ?? "—"),
        pada: Number(avk.pada ?? 1),
        tatva: String(avk.moon_element ?? apiR.element ?? "—"),
        emotionalTraits: String(apiR.summary ?? mp.text ?? ""),
        nameAlphabet: String(avk.syllable_en ?? "—"),
        gana: String(avk.gana ?? "—"),
        nadi: String(avk.nadi ?? "—"),
        yoni: String(avk.yoni ?? "—"),
        varna: String(avk.varna ?? "—"),
        vashya: String(avk.vashya ?? "—"),
        paya: String(avk.paya ?? "—"),
        careerHints: String(apiR.source ?? "—"),
        luckyColors: String(apiR.lucky_colour ?? "—"),
        luckyDay: String(apiR.remedy?.day ?? "—"),
        luckyNumbers: Array.isArray(apiR.lucky_numbers) ? apiR.lucky_numbers.join(", ") : "—",
        pearlAdvice: String(apiR.remedy?.mantra ?? ""),
      };
    }
    return fallback;
  }, [apiR, userStepped, fallback]);

  if (!r) return null;

  return (
    <View testID="moonsign-report">
      <StatRow>
        <Stat label={t("moon_sign")} value={T(r.moonSign)} />
        <Stat label={t("lord")} value={T(r.lord)} />
        <Stat label={t("nakshatra")} value={r.nakshatra !== "—" ? `${T(r.nakshatra)} (${r.pada})` : "—"} />
        <Stat label={t("calc_tatva")} value={r.tatva} />
      </StatRow>

      <H2>{t("moon_rashi_calc")}</H2>
      <Block
        tone="accent"
        title={T(r.moonSign)}
        right={
          chart ? (
            <View style={s.rowBtns}>
              <IconButton testID="moon-rashi-prev" icon="chevron-back" size={28} label="Prev Rashi" onPress={() => { setUserStepped(true); setSignIdx((i) => (i + 11) % 12); }} />
              <IconButton testID="moon-rashi-next" icon="chevron-forward" size={28} label="Next Rashi" onPress={() => { setUserStepped(true); setSignIdx((i) => (i + 1) % 12); }} />
            </View>
          ) : undefined
        }
      >
        <P>{r.emotionalTraits}</P>
        <LabelLine label={t("calc_nama_akshara")}>{r.nameAlphabet}</LabelLine>
        <LabelLine label={t("calc_gana")}>{`${r.gana} · ${t("calc_nadi")}: ${r.nadi} · ${t("calc_yoni")}: ${r.yoni}`}</LabelLine>
        <LabelLine label={t("calc_varna")}>{`${r.varna} · ${t("calc_vashya")}: ${r.vashya} · ${t("calc_paya")}: ${r.paya}`}</LabelLine>
        <LabelLine label={t("career_sectors")}>{r.careerHints}</LabelLine>
        <LabelLine label={t("num_lucky_colors")}>{r.luckyColors}</LabelLine>
        <LabelLine label={t("num_lucky_days")}>{`${r.luckyDay} · ${r.luckyNumbers}`}</LabelLine>
        <Note>{r.pearlAdvice}</Note>
      </Block>
    </View>
  );
}

// ---------- 3. Love Horoscope ----------
export function LoveHoroscopeReport({ r: rawR }: { r: LoveHoroscopeData | Json }) {
  const { t, T } = useI18n();
  const r = useMemo<LoveHoroscopeData>(() => {
    if ("venusHouse" in rawR && rawR.venusSign) return rawR as LoveHoroscopeData;
    const area = (rawR.area ?? {}) as Json;
    const ven = (rawR.venus ?? {}) as Json;
    const l7 = (rawR.lord7 ?? {}) as Json;
    const dk = (rawR.darakaraka ?? {}) as Json;
    const ul = (rawR.upapada ?? {}) as Json;
    const rem = (rawR.remedy ?? {}) as Json;
    return {
      venusHouse: Number(ven.house ?? 1),
      venusSign: String(ven.sign ?? "—"),
      d9VenusSign: String(rawR.d9_7th_sign ?? "—"),
      upapadaSign: String(ul.sign ?? "—"),
      darakaraka: String(dk.planet ?? "—"),
      fifthSign: String(ven.sign ?? "—"),
      fifthLord: String(rawR.lord5?.planet ?? "—"),
      seventhSign: String(l7.sign ?? rawR.d9_7th_sign ?? "—"),
      seventhLord: String(l7.planet ?? "—"),
      seventhLordHouse: Number(l7.house ?? 7),
      venusDignity: String(ven.dignity ?? "neutral"),
      manglikSummary: rawR.manglik?.present ? t("manglik") : "No Manglik",
      romanceSummary: String(area.summary ?? rawR.note ?? ven.text ?? ""),
      marriageSummary: String(l7.text ?? dk.placement?.text ?? ""),
      tips: Array.isArray(area.reasons) ? area.reasons : [],
      remedies: [rem.mantra, rem.practice, rem.daana].filter(Boolean).map(String),
    };
  }, [rawR, t]);
  return (
    <View testID="love-horoscope-report">
      <StatRow>
        <Stat label={t("graha")} value={`${T("Venus")} H${r.venusHouse} (${T(r.venusSign)})`} />
        <Stat label="D9 Venus" value={T(r.d9VenusSign)} />
        <Stat label={t("upapada_lagna")} value={T(r.upapadaSign)} />
        <Stat label="DK" value={T(r.darakaraka)} />
      </StatRow>

      <H2>{t("love_romance")}</H2>
      <Block tone="accent" title={`${T(r.fifthSign)} · ${T(r.venusSign)}`}>
        <P>{r.romanceSummary}</P>
      </Block>

      <H2>{t("love_marriage")}</H2>
      <Block tone="good" title={`${T(r.seventhSign)} · ${t("lord")}: ${T(r.seventhLord)}`} right={<Chip tone="neutral" label={r.manglikSummary} />}>
        <P>{r.marriageSummary}</P>
        <Bullets items={r.tips} />
      </Block>

      <H3>{t("remedies")}</H3>
      <Block tone="neutral" title={t("remedies")}>
        <Bullets items={r.remedies} />
      </Block>
    </View>
  );
}

// ---------- 4. Career Horoscope ----------
export function CareerHoroscopeReport({ r: rawR }: { r: CareerHoroscopeData | Json }) {
  const { t, T } = useI18n();
  const r = useMemo<CareerHoroscopeData>(() => {
    if ("tenthSign" in rawR && rawR.tenthLord) return rawR as CareerHoroscopeData;
    const area = (rawR.area ?? {}) as Json;
    const l10 = (rawR.lord10 ?? {}) as Json;
    const amk = (rawR.amatyakaraka ?? {}) as Json;
    return {
      tenthSign: String(rawR.tenth_sign ?? l10.sign ?? "—"),
      tenthLord: String(rawR.tenth_lord ?? l10.planet ?? "—"),
      tenthLordHouse: Number(l10.house ?? 10),
      tenthLordSign: String(l10.sign ?? "—"),
      d10Lagna: String(rawR.d10_lagna ?? "—"),
      amatyakaraka: String(amk.planet ?? "—"),
      secondLord: String(rawR.second_lord ?? "—"),
      eleventhLord: String(rawR.eleventh_lord ?? "—"),
      runningDasha: Array.isArray(area.dasha) ? area.dasha.join(" / ") : "—",
      workStyleSummary: String(area.summary ?? l10.text ?? ""),
      wealthOutlook: String(amk.placement?.text ?? ""),
      sectors: Array.isArray(rawR.sectors) ? rawR.sectors : Array.isArray(area.reasons) ? area.reasons : [],
      actionAdvice: rawR.remedy?.practice ? [String(rawR.remedy.practice)] : [],
    };
  }, [rawR]);
  return (
    <View testID="career-horoscope-report">
      <StatRow>
        <Stat label="10th Sign" value={T(r.tenthSign)} />
        <Stat label="10th Lord" value={`${T(r.tenthLord)} (H${r.tenthLordHouse})`} />
        <Stat label="D10 Lagna" value={T(r.d10Lagna)} />
        <Stat label="AmK" value={T(r.amatyakaraka)} />
      </StatRow>

      <H2>{t("career_karma")}</H2>
      <Block tone="accent" title={`${T(r.tenthLord)} → H${r.tenthLordHouse} (${T(r.tenthLordSign)})`}>
        <P>{r.workStyleSummary}</P>
      </Block>

      <H2>{t("career_wealth")}</H2>
      <Block tone="good" title={`${T(r.secondLord)} & ${T(r.eleventhLord)}`}>
        <P>{r.wealthOutlook}</P>
        <H3>{t("career_sectors")}</H3>
        <Bullets items={r.sectors} />
        <Bullets items={r.actionAdvice} />
      </Block>
    </View>
  );
}

// ---------- 5. Nature Horoscope ----------
export function NatureHoroscopeReport({ r: rawR }: { r: NatureHoroscopeData | Json }) {
  const { t, T } = useI18n();
  const r = useMemo<NatureHoroscopeData>(() => {
    if ("lagnaSign" in rawR && rawR.elements) return rawR as NatureHoroscopeData;
    const elems = (rawR.elements ?? {}) as Json;
    const mods = (rawR.modalities ?? {}) as Json;
    const dom = String(rawR.ruling_element ?? rawR.dominant_element ?? "Fire");
    const dominantElement = (dom === "Earth" || dom === "Air" || dom === "Water" ? dom : "Fire") as "Fire" | "Earth" | "Air" | "Water";
    return {
      lagnaSign: String(rawR.lagna ?? rawR.lagna_sign ?? "—"),
      sunSign: String(rawR.sun_sign ?? "—"),
      moonSign: String(rawR.moon_sign ?? "—"),
      gana: String(rawR.gana ?? "—"),
      dominantElement,
      elements: {
        Fire: Number(elems.Fire ?? 0),
        Earth: Number(elems.Earth ?? 0),
        Air: Number(elems.Air ?? 0),
        Water: Number(elems.Water ?? 0),
      },
      modalities: {
        Movable: Number(mods.Movable ?? mods.Cardinal ?? 0),
        Fixed: Number(mods.Fixed ?? 0),
        Dual: Number(mods.Dual ?? mods.Mutable ?? 0),
      },
      summary: String(rawR.summary ?? rawR.note ?? ""),
      coreTraits: Array.isArray(rawR.traits) ? rawR.traits : [],
      innerGrowth: Array.isArray(rawR.growth) ? rawR.growth : [],
    };
  }, [rawR]);
  return (
    <View testID="nature-horoscope-report">
      <StatRow>
        <Stat label={t("lagna")} value={T(r.lagnaSign)} />
        <Stat label={T("Sun")} value={T(r.sunSign)} />
        <Stat label={T("Moon")} value={T(r.moonSign)} />
        <Stat label={t("calc_gana")} value={r.gana} />
      </StatRow>

      <H2>{t("nature_elements")}</H2>
      <Block tone="accent" title={`${r.dominantElement} Dominant`}>
        <Chips>
          <Chip tone="accent" label={`Fire: ${r.elements.Fire}`} />
          <Chip tone="good" label={`Earth: ${r.elements.Earth}`} />
          <Chip tone="neutral" label={`Air: ${r.elements.Air}`} />
          <Chip tone="mixed" label={`Water: ${r.elements.Water}`} />
        </Chips>
        <Chips>
          <Chip tone="neutral" label={`Movable: ${r.modalities.Movable}`} />
          <Chip tone="neutral" label={`Fixed: ${r.modalities.Fixed}`} />
          <Chip tone="neutral" label={`Dual: ${r.modalities.Dual}`} />
        </Chips>
        <P>{r.summary}</P>
      </Block>

      <H2>{t("nature_traits")}</H2>
      <Block tone="neutral" title={t("nature_traits")}>
        <Bullets items={r.coreTraits} />
        <H3>{t("nature_growth")}</H3>
        <Bullets items={r.innerGrowth} />
      </Block>
    </View>
  );
}

// ---------- 6. Key Points ----------
export function KeyPointsReport({ r: rawR }: { r: KeyPointsData | Json }) {
  const { t } = useI18n();
  const r = useMemo<KeyPointsData>(() => {
    if ("lagna" in rawR && typeof rawR.lagna === "string") return rawR as KeyPointsData;
    const avk = (rawR.avakhada ?? {}) as Json;
    const lag = (rawR.lagna ?? {}) as Json;
    return {
      name: String(rawR.name ?? avk.rashi ?? "—"),
      datetime: String(rawR.datetime ?? ""),
      place: String(rawR.place ?? ""),
      ayanamsa: String(rawR.ayanamsa ?? "Lahiri"),
      lagna: lag.sign ? `${lag.sign} ${lag.degree ?? ""}`.trim() : "—",
      moonSign: String(avk.rashi ?? "—"),
      sunSign: String(rawR.sun_sign ?? "—"),
      nakshatra: avk.nakshatra ? `${avk.nakshatra} (${avk.pada ?? 1})` : "—",
      atmakaraka: String(rawR.atmakaraka ?? "—"),
      amatyakaraka: String(rawR.amatyakaraka ?? "—"),
      strongestPlanet: String(rawR.strongest_planet ?? "—"),
      weakestPlanet: String(rawR.weakest_planet ?? "—"),
      highestSavHouse: String(rawR.strongest_house ?? "—"),
      lowestSavHouse: "—",
      manglikStatus: String(rawR.manglik_status ?? "—"),
      kaalSarpStatus: String(rawR.kaal_sarp_status ?? "—"),
      runningDasha: Array.isArray(rawR.dasha_current) ? rawR.dasha_current.join(" / ") : "—",
      sadeSatiStatus: String(rawR.sade_sati?.phase ?? (rawR.sade_sati?.sade_sati ? "Active" : "Clear")),
    };
  }, [rawR]);
  return (
    <View testID="key-points-report">
      <H2>{t("rep_key_points")}</H2>
      <Block tone="accent" title={`${r.name} · ${r.datetime}`}>
        <LabelLine label={t("place")}>{r.place}</LabelLine>
        <LabelLine label={t("ayanamsa")}>{r.ayanamsa}</LabelLine>
        <LabelLine label={t("lagna")}>{r.lagna}</LabelLine>
        <LabelLine label={t("moon_sign")}>{r.moonSign}</LabelLine>
        <LabelLine label="Sun Sign">{r.sunSign}</LabelLine>
        <LabelLine label={t("nakshatra")}>{r.nakshatra}</LabelLine>
        <LabelLine label={t("atmakaraka")}>{r.atmakaraka}</LabelLine>
        <LabelLine label="Amatyakaraka">{r.amatyakaraka}</LabelLine>
        <LabelLine label="Strongest Planet">{r.strongestPlanet}</LabelLine>
        <LabelLine label="Weakest Planet">{r.weakestPlanet}</LabelLine>
        <LabelLine label="Highest SAV House">{r.highestSavHouse}</LabelLine>
        <LabelLine label="Lowest SAV House">{r.lowestSavHouse}</LabelLine>
        <LabelLine label={t("manglik")}>{r.manglikStatus}</LabelLine>
        <LabelLine label={t("kaal_sarp")}>{r.kaalSarpStatus}</LabelLine>
        <LabelLine label={t("running_now")}>{r.runningDasha}</LabelLine>
        <LabelLine label={t("tab_sade")}>{r.sadeSatiStatus}</LabelLine>
      </Block>
    </View>
  );
}

// ---------- 7. Planets Consideration ----------
export function PlanetsConsiderationReport({ rows: directRows, r: apiR }: { rows?: PlanetConsiderationItem[]; r?: Json }) {
  const { t, T } = useI18n();
  const rows = useMemo<PlanetConsiderationItem[]>(() => {
    if (directRows) return directRows;
    const list = (apiR?.planets ?? []) as Json[];
    return list.map((p) => ({
      planet: String(p.planet ?? ""),
      house: Number(p.house ?? 1),
      sign: String(p.sign ?? ""),
      degree: String(p.degree_in_sign ?? p.degree ?? ""),
      retrograde: Boolean(p.retrograde),
      dignity: String(p.dignity ?? "n/a"),
      tone: (p.dignity === "exalted" || p.dignity === "own" ? "good" : p.dignity === "debilitated" || p.dignity === "enemy" ? "bad" : "mixed") as "good" | "bad" | "mixed",
      nakshatra: String(p.nakshatra?.name ?? p.nakshatra ?? "—"),
      pada: Number(p.nakshatra?.pada ?? p.pada ?? 1),
      owns: Array.isArray(p.owns) ? p.owns : [],
      d9Sign: String(p.d9_sign ?? "—"),
      d10Sign: String(p.d10_sign ?? "—"),
      shadBalaRupas: p.shadbala_rupas != null ? String(p.shadbala_rupas) : "—",
      role: String(p.role ?? ""),
      conjuncts: Array.isArray(p.conjuncts) ? p.conjuncts : [],
      consideration: String(p.consideration ?? p.text ?? ""),
    }));
  }, [directRows, apiR]);
  return (
    <View testID="planets-consideration-report">
      <H2>{t("rep_planets_consideration")}</H2>
      {rows.map((pItem) => (
        <Block
          key={pItem.planet}
          tone={pItem.tone}
          title={`${T(pItem.planet)} · ${t("house")} ${pItem.house} · ${T(pItem.sign)} ${pItem.degree}`}
          right={<Chip tone={pItem.tone} label={pItem.dignity === "n/a" ? "—" : T(pItem.dignity)} />}
        >
          <Chips>
            <Chip tone="neutral" label={`${t("nakshatra")}: ${T(pItem.nakshatra)} (${pItem.pada})`} />
            <Chip tone="accent" label={`D9: ${T(pItem.d9Sign)} · D10: ${T(pItem.d10Sign)}`} />
            {pItem.shadBalaRupas !== "—" ? <Chip tone="neutral" label={`ShadBala: ${pItem.shadBalaRupas}`} /> : null}
          </Chips>
          <P>{pItem.consideration}</P>
        </Block>
      ))}
    </View>
  );
}

// ---------- 8. Dosha Cancellations (Parihara) ----------
export function DoshaPariharaReport({ r: apiR, chart: directChart }: { r?: Json; chart?: Chart }) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const chart = directChart ?? (apiR?.chart as Chart | undefined);
  const apiManglik = chart?.doshas?.manglik;
  const apiKs = chart?.doshas?.kaal_sarp;

  const mangal = useMemo(() => (chart ? evaluateMangalDoshaParihara(chart, lang) : null), [chart, lang]);
  const ks = useMemo(() => (chart ? evaluateKaalSarpParihara(chart, lang) : null), [chart, lang]);

  const [partnerSignIdx, setPartnerSignIdx] = useState<number>(() => ((chart?.planets?.Moon?.sign_index ?? 1) % 12));
  const [partnerNakIdx, setPartnerNakIdx] = useState<number>(0);

  const matchParihara = useMemo(
    () =>
      chart
        ? evaluateMatchParihara(
            chart.planets.Moon.sign,
            chart.planets.Moon.nakshatra.name,
            chart.planets.Moon.nakshatra.pada,
            SIGNS[partnerSignIdx],
            NAK_LIST[partnerNakIdx],
            1,
            lang,
          )
        : null,
    [chart, partnerSignIdx, partnerNakIdx, lang],
  );

  if (!mangal || !ks || !matchParihara) return null;

  const mangalReasons = apiManglik?.cancellations?.length ? apiManglik.cancellations : mangal.reasons;
  const ksReasons = apiKs?.cancellations?.length ? apiKs.cancellations : ks.reasons;

  return (
    <View testID="dosha-parihara-report">
      <H2>{t("parihara_mangal")}</H2>
      <Block
        tone={apiManglik?.cancelled ? "good" : doshaStatusTone(mangal.status)}
        title={apiManglik?.cancelled ? `${mangal.summary} (${t("cancelled") || "Cancelled"})` : mangal.summary}
        right={<Chip tone={apiManglik?.cancelled ? "good" : doshaStatusTone(mangal.status)} label={(apiManglik?.cancelled ? "cancelled" : mangal.status).toUpperCase()} />}
      >
        <LabelLine label="Mars Position">{`${T(mangal.marsSign)} · H${mangal.fromLagnaHouse} (Lagna) · H${mangal.fromMoonHouse} (Moon) · H${mangal.fromVenusHouse} (Venus)`}</LabelLine>
        <Bullets items={mangalReasons} />
      </Block>

      <H2>{t("parihara_kaalsarp")}</H2>
      <Block
        tone={apiKs?.cancelled ? "good" : doshaStatusTone(ks.status)}
        title={apiKs?.type ? `${apiKs.type}${apiKs.direction ? ` · ${apiKs.direction}` : ""}` : ks.summary}
        right={<Chip tone={apiKs?.cancelled ? "good" : doshaStatusTone(ks.status)} label={(apiKs?.cancelled ? "cancelled" : ks.status).toUpperCase()} />}
      >
        <LabelLine label="Rahu / Ketu Axis">{`H${ks.rahuHouse} / H${ks.ketuHouse}`}</LabelLine>
        <Bullets items={ksReasons} />
      </Block>

      <H2>{t("parihara_match")}</H2>
      <Block
        tone={doshaStatusTone(matchParihara.bhakootStatus === "active" || matchParihara.nadiStatus === "active" ? "active" : "cancelled")}
        title={`${T(matchParihara.signA)} (${T(matchParihara.nakA)}) ↔ ${T(matchParihara.signB)} (${T(matchParihara.nakB)})`}
        right={
          <View style={s.rowBtns}>
            <IconButton testID="parihara-partner-sign-prev" icon="chevron-back" size={26} label="Prev Sign" onPress={() => setPartnerSignIdx((i) => (i + 11) % 12)} />
            <IconButton testID="parihara-partner-sign-next" icon="chevron-forward" size={26} label="Next Sign" onPress={() => setPartnerSignIdx((i) => (i + 1) % 12)} />
            <IconButton testID="parihara-partner-nak-next" icon="sync-outline" size={26} label="Next Nakshatra" onPress={() => setPartnerNakIdx((i) => (i + 1) % 27)} />
          </View>
        }
      >
        <LabelLine label={`${t("bhakoot_dosha")} (${matchParihara.bhakootSpacing})`}>{matchParihara.bhakootReason}</LabelLine>
        <LabelLine label={`${t("nadi_dosha")} (${matchParihara.nadiA} / ${matchParihara.nadiB})`}>{matchParihara.nadiReason}</LabelLine>
        <LabelLine label={t("parihara_yoni")}>{`${matchParihara.yoni.yoniA} ↔ ${matchParihara.yoni.yoniB}: ${matchParihara.yoni.score}/${matchParihara.yoni.max}`}</LabelLine>
        <LabelLine label={t("parihara_vashya")}>{`${matchParihara.vashya.groupA} ↔ ${matchParihara.vashya.groupB}: ${matchParihara.vashya.score}/${matchParihara.vashya.max}`}</LabelLine>
      </Block>
    </View>
  );
}

// ---------- 9. Brihat Kundli ----------
export function BrihatKundliReport({ r: rawR }: { r: BrihatKundliData | Json }) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const hi = lang === "hi";
  const isClientShape = "details" in rawR && !!rawR.details;
  const r = rawR as BrihatKundliData;
  const d = isClientShape ? r.details : undefined;
  const [mdIdx, setMdIdx] = useState(0);
  const [adIdx, setAdIdx] = useState(0);
  const [yrIdx, setYrIdx] = useState(() => {
    if (!d) return 0;
    const birthYr = Number(r.keyPoints.datetime.slice(0, 4)) || 1990;
    const curAgeIdx = new Date().getFullYear() - birthYr;
    return Math.max(0, Math.min(d.annualVarshphals.length - 1, curAgeIdx));
  });

  if (!d) {
    const api = rawR as Json;
    const lag = api.chart?.lagna?.sign ?? "—";
    const placements = (api.placements ?? []) as Json[];
    const bhavas = (api.bhavas ?? []) as Json[];
    const interp = (api.interpretation ?? []) as Json[];
    return (
      <View testID="brihat-kundli-report">
        <StatRow>
          <Stat label={t("lagna")} value={T(lag)} />
          <Stat label={t("brihat_chapters")} value={String(bhavas.length || placements.length || 9)} />
          {api.sade_sati?.moon_sign ? <Stat label={t("moon_sign")} value={T(api.sade_sati.moon_sign)} /> : null}
          {api.dasha?.current?.length ? <Stat label={t("running_now")} value={api.dasha.current.map(T).join(" / ")} /> : null}
        </StatRow>
        <Note>{t("brihat_pdf_hint")}</Note>
        {placements.length > 0 && (
          <Fold summary={t("rep_planets_consideration")} open>
            {placements.map((p) => (
              <Block key={p.planet} tone="neutral" title={`${T(p.planet)} · ${T(p.sign)} (H${p.house})`}>
                {p.text ? <P>{p.text}</P> : null}
              </Block>
            ))}
          </Fold>
        )}
        {bhavas.length > 0 && (
          <Fold summary={t("houses_title")}>
            {bhavas.map((b) => (
              <Block key={b.house} tone="neutral" title={`${t("house")} ${b.house} · ${T(b.sign)}`}>
                {b.summary || b.text ? <P>{b.summary ?? b.text}</P> : null}
              </Block>
            ))}
          </Fold>
        )}
        {interp.length > 0 && (
          <Fold summary={t("tab_interp")}>
            {interp.map((f, idx) => (
              <Block key={`${f.id ?? idx}`} tone={f.nature === "benefic" ? "good" : f.nature === "challenging" ? "bad" : "neutral"} title={f.name}>
                <P>{f.text}</P>
              </Block>
            ))}
          </Fold>
        )}
      </View>
    );
  }

  const md = d.vimshottariDetails[mdIdx % Math.max(1, d.vimshottariDetails.length)];
  const ad = md?.ads[adIdx % Math.max(1, md?.ads.length ?? 1)];
  const yr = d.annualVarshphals[yrIdx % Math.max(1, d.annualVarshphals.length)];

  return (
    <View testID="brihat-kundli-report">
      <StatRow>
        <Stat label={t("brihat_pages_est")} value={`${r.estimatedPages}+ pp`} />
        <Stat label={t("brihat_chapters")} value={String(r.chapters.length)} />
        <Stat label={t("health_vitality_score")} value={`${r.healthIndex.score}/100`} />
        <Stat label={t("num_mulank")} value={`${r.numerology.keyDetails.mulank} · ${r.numerology.keyDetails.bhagyank}`} />
      </StatRow>
      <Note>{t("brihat_pdf_hint")}</Note>

      <H2>{t("brihat_compendium")}</H2>
      {r.chapters.map((ch) => (
        <Fold key={ch.id} summary={ch.title} open={ch.number <= 2}>
          <Block tone="neutral" title={ch.title}>
            <Bullets items={ch.highlights} />
            <Bullets items={ch.details} />
          </Block>
        </Fold>
      ))}

      <H2>{t("brihat_toc")}</H2>
      <Fold summary={`${t("brihat_toc")} (${r.estimatedPages} pp)`} open>
        <Block tone="accent" title={`${r.keyPoints.name} · ${T(r.chart.lagna.sign)} · ${r.estimatedPages} pp`}>
          <Bullets items={d.toc.map((sec) => `pp. ${sec.startPage}–${sec.startPage + sec.pageCount - 1} (${sec.pageCount} pp) · ${sec.title}`)} />
        </Block>
      </Fold>

      <H2>{t("brihat_bhava_phala")}</H2>
      <Fold summary={`${t("brihat_bhava_phala")} (H1–H12)`}>
        {d.bhavaPhalas.map((bh) => (
          <Block key={bh.house} tone={bh.savBindus >= 28 ? "good" : "neutral"} title={bh.title}
            right={<Chip tone={bh.savBindus >= 28 ? "good" : "mixed"} label={`SAV ${bh.savBindus}`} />}>
            <LabelLine label={t("lord")}>{`${T(bh.lord)} → H${bh.lordHouse} (${T(bh.lordSign)}) · BhavBala: ${bh.bhavRupas}`}</LabelLine>
            <P>{bh.reading}</P>
          </Block>
        ))}
      </Fold>

      <H2>{t("brihat_vimshottari_pd")}</H2>
      <Fold summary={`${t("brihat_vimshottari_pd")} (${d.vimshottariDetails.length} MDs)`} open>
        {md ? (
          <Block tone="accent" title={`${T(md.mdLord)} ${t("mahadasha")} (${md.start} – ${md.end})`}>
            <View style={s.rowBtns}>
              <IconButton icon="chevron-back" size={32} label="Previous Mahadasha" testID="brihat-md-prev"
                onPress={() => { setMdIdx((i) => (i + d.vimshottariDetails.length - 1) % d.vimshottariDetails.length); setAdIdx(0); }} />
              <Chip tone="accent" label={`${mdIdx + 1}/${d.vimshottariDetails.length}: ${T(md.mdLord)}`} />
              <IconButton icon="chevron-forward" size={32} label="Next Mahadasha" testID="brihat-md-next"
                onPress={() => { setMdIdx((i) => (i + 1) % d.vimshottariDetails.length); setAdIdx(0); }} />
            </View>
            <P>{md.overview}</P>
            <LabelLine label={t("remedies")}>{md.remedy}</LabelLine>
            {ad ? (
              <Block tone="neutral" title={`${T(ad.mdLord)} / ${T(ad.adLord)} (${ad.start} – ${ad.end})`}>
                <View style={s.rowBtns}>
                  <IconButton icon="chevron-back" size={30} label="Previous Antardasha" testID="brihat-ad-prev"
                    onPress={() => setAdIdx((j) => (j + md.ads.length - 1) % md.ads.length)} />
                  <Chip tone="good" label={`AD ${adIdx + 1}/${md.ads.length}: ${T(ad.adLord)}`} />
                  <IconButton icon="chevron-forward" size={30} label="Next Antardasha" testID="brihat-ad-next"
                    onPress={() => setAdIdx((j) => (j + 1) % md.ads.length)} />
                </View>
                <LabelLine label={hi ? "संबंध" : "Relation"}>{`${ad.relationship} · ${ad.activatedHouses}`}</LabelLine>
                <P>{ad.overview}</P>
                <P>{ad.careerFinance}</P>
                <P>{ad.healthRelations}</P>
                <LabelLine label={t("remedies")}>{ad.remedy}</LabelLine>
                <Bullets items={ad.pds.map((pd) => `${T(pd.pdLord)} PD: ${pd.start} – ${pd.end} (${pd.duration})`)} />
              </Block>
            ) : null}
          </Block>
        ) : null}
      </Fold>

      <H2>{t("brihat_varshphal_90")}</H2>
      <Fold summary={`${t("brihat_varshphal_90")} (Ages 1–${d.annualVarshphals.length})`} open>
        {yr ? (
          <Block tone="neutral" title={`${hi ? "आयु" : "Age"} ${yr.age} · ${yr.year}–${yr.year + 1}`}>
            <View style={s.rowBtns}>
              <IconButton icon="chevron-back" size={32} label="Previous Year" testID="brihat-yr-prev"
                onPress={() => setYrIdx((k) => (k + d.annualVarshphals.length - 1) % d.annualVarshphals.length)} />
              <Chip tone="accent" label={`${hi ? "आयु" : "Age"} ${yr.age} (${yr.year})`} />
              <IconButton icon="chevron-forward" size={32} label="Next Year" testID="brihat-yr-next"
                onPress={() => setYrIdx((k) => (k + 1) % d.annualVarshphals.length)} />
            </View>
            <LabelLine label={hi ? "मुंथा / वर्ष लग्न" : "Muntha / Varsha Lagna"}>
              {`${T(yr.munthaSign)} (H${yr.munthaHouse}) · ${T(yr.varshaLagnaSign)} · PY ${yr.personalYear}`}
            </LabelLine>
            <LabelLine label={t("running_now")}>{`${T(yr.activeMd)} / ${T(yr.activeAd)}`}</LabelLine>
            <P>{yr.summary}</P>
            <P>{yr.careerFinance}</P>
            <P>{yr.healthFamily}</P>
            <LabelLine label={t("remedies")}>{yr.remedy}</LabelLine>
            <Bullets items={yr.muddaDashas.map((m) => `${T(m.lord)}: ${m.start} – ${m.end} (${m.days}d)`)} />
          </Block>
        ) : null}
      </Fold>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  rowBtns: { flexDirection: "row", alignItems: "center" },
}));
