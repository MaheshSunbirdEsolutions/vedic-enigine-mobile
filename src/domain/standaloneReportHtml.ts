/**
 * Printable/PDF HTML formatters for the 9 standalone reports/calculators and Dosha Cancellations:
 * ascendant, moonsign, love, career, nature, keypoints, planets, parihara, brihat.
 */
import type { Translator } from "@/i18n/translate";
import type { ChartStyle } from "@/state/preferences";
import { buildBrihatBodyHtml } from "./brihatReportHtml";
import {
  evaluateKaalSarpParihara, evaluateMangalDoshaParihara, evaluateMatchParihara,
} from "./doshaCancellations";
import type {
  AscendantReportData, BrihatKundliData, CareerHoroscopeData, KeyPointsData, LoveHoroscopeData,
  MoonSignReportData, NatureHoroscopeData, PlanetConsiderationItem,
} from "./standaloneReports";
import type { Chart } from "@/types/api";

type Json = any;

export type ReportHtmlKit = {
  esc: (v: unknown) => string;
  tag: (label: string, tone?: "good" | "bad" | "mixed" | "accent" | "neutral") => string;
  h2: (s: string) => string;
  h3: (s: string) => string;
  p: (s: string, cls?: string) => string;
  note: (s: string) => string;
  labelLine: (label: string, val: string) => string;
  bullets: (items: string[], ordered?: boolean) => string;
  table: (headers: string[], rows: string[][]) => string;
  statsGrid: (items: { label: string; value: string }[]) => string;
  northChartSvg: (caption: string, lagna: number, planets: Record<string, number>, tr: Translator) => string;
  chartSvg?: (caption: string, lagna: number, planets: Record<string, number>, tr: Translator, style?: ChartStyle) => string;
  renderSection?: (key: "numerology" | "babynames" | "ishtdevata" | "healthindex", data: Json, tr: Translator) => string;
};

export function createStandaloneFormatters(k: ReportHtmlKit) {
  const { esc, tag, h2, h3, p, labelLine, bullets, table, statsGrid } = k;

  function ascendantBody(data: Json, tr: Translator): string {
    const r: AscendantReportData = "lagnaSign" in data && data.lagnaSign
      ? data
      : {
          lagnaSign: String(data.sign ?? "—"),
          degree: String(data.degree ?? ""),
          lord: String(data.lord ?? "—"),
          nakshatra: typeof data.nakshatra === "object" ? String(data.nakshatra?.name ?? "—") : String(data.nakshatra ?? "—"),
          pada: typeof data.nakshatra === "object" ? Number(data.nakshatra?.pada ?? 1) : 1,
          savBindus: Number(data.sav_bindus ?? 28),
          element: String(data.element ?? "—"),
          quality: String(data.quality ?? "—"),
          lifeStone: String(data.remedy?.gem ?? data.d9_lagna ?? "—"),
          description: String(data.summary ?? ""),
          varna: String(data.sign_sanskrit ?? "—"),
          vashya: String(data.d10_lagna ?? "—"),
          careerHints: String(data.source ?? "—"),
          luckyColors: String(data.lucky_colour ?? "—"),
          luckyDay: String(data.remedy?.day ?? "—"),
          luckyNumbers: Array.isArray(data.lucky_numbers) ? data.lucky_numbers.join(", ") : String(data.lucky_numbers ?? "—"),
          mantra: String(data.remedy?.mantra ?? "—"),
          lordHouse: Number(data.lord_placement?.house ?? 1),
          lordSign: String(data.lord_placement?.sign ?? "—"),
          lordDignity: String(data.lord_placement?.dignity ?? "neutral"),
          lordPlacementText: String(data.lord_placement?.text ?? ""),
        };
    return `${statsGrid([
      { label: tr.t("lagna"), value: `${tr.T(r.lagnaSign)} ${r.degree}` },
      { label: tr.t("lord"), value: tr.T(r.lord) },
      { label: tr.t("nakshatra"), value: `${tr.T(r.nakshatra)} (${r.pada})` },
      { label: tr.t("av_sav"), value: `${r.savBindus}` },
    ])}
    ${h2(tr.t("rep_ascendant"))}
    <div class="card"><div class="card-head"><strong>${esc(tr.T(r.lagnaSign))} · ${esc(r.element)} (${esc(r.quality)})</strong>${tag(r.lifeStone, "good")}</div>
      ${p(r.description)}
      ${labelLine(tr.t("calc_varna"), `${r.varna} · ${tr.t("calc_vashya")}: ${r.vashya}`)}
      ${labelLine(tr.t("career_sectors"), r.careerHints)}
      ${labelLine(tr.t("num_lucky_colors"), r.luckyColors)}
      ${labelLine(tr.t("num_lucky_days"), `${r.luckyDay} · ${r.luckyNumbers}`)}
      ${labelLine(tr.t("num_mantra"), r.mantra)}
    </div>
    ${h3(tr.t("asc_lord_placement"))}<div class="card">${p(r.lordPlacementText)}</div>`;
  }

  function moonSignBody(data: Json, tr: Translator): string {
    const avk = (data.avakhada ?? {}) as Json;
    const r: MoonSignReportData = "moonSign" in data && data.moonSign
      ? data
      : {
          moonSign: String(data.sign ?? "—"),
          lord: String(data.lord ?? "—"),
          nakshatra: String(avk.nakshatra ?? "—"),
          pada: Number(avk.pada ?? 1),
          tatva: String(avk.moon_element ?? data.element ?? "—"),
          emotionalTraits: String(data.summary ?? data.moon_placement?.text ?? ""),
          nameAlphabet: String(avk.syllable_en ?? "—"),
          gana: String(avk.gana ?? "—"),
          nadi: String(avk.nadi ?? "—"),
          yoni: String(avk.yoni ?? "—"),
          varna: String(avk.varna ?? "—"),
          vashya: String(avk.vashya ?? "—"),
          paya: String(avk.paya ?? "—"),
          careerHints: String(data.source ?? "—"),
          luckyColors: String(data.lucky_colour ?? "—"),
          luckyDay: String(data.remedy?.day ?? "—"),
          luckyNumbers: Array.isArray(data.lucky_numbers) ? data.lucky_numbers.join(", ") : "—",
          pearlAdvice: String(data.remedy?.mantra ?? ""),
        } as MoonSignReportData;
    return `${statsGrid([
      { label: tr.t("moon_sign"), value: tr.T(r.moonSign) },
      { label: tr.t("lord"), value: tr.T(r.lord) },
      { label: tr.t("nakshatra"), value: r.nakshatra !== "—" ? `${tr.T(r.nakshatra)} (${r.pada})` : "—" },
      { label: tr.t("calc_tatva"), value: r.tatva },
    ])}
    ${h2(tr.t("rep_moon_sign"))}<div class="card">
      ${p(r.emotionalTraits)}
      ${labelLine(tr.t("calc_nama_akshara"), r.nameAlphabet)}
      ${labelLine(tr.t("calc_gana"), `${r.gana} · ${tr.t("calc_nadi")}: ${r.nadi} · ${tr.t("calc_yoni")}: ${r.yoni}`)}
      ${labelLine(tr.t("calc_varna"), `${r.varna} · ${tr.t("calc_paya")}: ${r.paya}`)}
      ${labelLine(tr.t("career_sectors"), r.careerHints)}
      ${labelLine(tr.t("num_lucky_colors"), r.luckyColors)}
      ${p(r.pearlAdvice)}
    </div>`;
  }

  function loveBody(data: Json, tr: Translator): string {
    const r: LoveHoroscopeData = "venusHouse" in data && data.venusSign
      ? data
      : {
          venusHouse: Number(data.venus?.house ?? 1),
          venusSign: String(data.venus?.sign ?? "—"),
          d9VenusSign: String(data.d9_7th_sign ?? "—"),
          upapadaSign: String(data.upapada?.sign ?? "—"),
          darakaraka: String(data.darakaraka?.planet ?? "—"),
          fifthSign: String(data.venus?.sign ?? "—"),
          fifthLord: String(data.lord5?.planet ?? "—"),
          seventhSign: String(data.lord7?.sign ?? data.d9_7th_sign ?? "—"),
          seventhLord: String(data.lord7?.planet ?? "—"),
          seventhLordHouse: Number(data.lord7?.house ?? 7),
          venusDignity: String(data.venus?.dignity ?? "neutral"),
          manglikSummary: data.manglik?.present ? tr.t("manglik") : "No Manglik",
          romanceSummary: String(data.area?.summary ?? data.note ?? data.venus?.text ?? ""),
          marriageSummary: String(data.lord7?.text ?? data.darakaraka?.placement?.text ?? ""),
          tips: Array.isArray(data.area?.reasons) ? data.area.reasons : [],
          remedies: [data.remedy?.mantra, data.remedy?.practice, data.remedy?.daana].filter(Boolean).map(String),
        };
    return `${statsGrid([
      { label: tr.T("Venus"), value: `H${r.venusHouse} (${tr.T(r.venusSign)})` },
      { label: "D9 Venus", value: tr.T(r.d9VenusSign) },
      { label: tr.t("upapada_lagna"), value: tr.T(r.upapadaSign) },
      { label: "DK", value: tr.T(r.darakaraka) },
    ])}
    ${h2(tr.t("love_romance"))}<div class="card">${p(r.romanceSummary)}</div>
    ${h2(tr.t("love_marriage"))}<div class="card">${p(r.marriageSummary)}${bullets(r.tips)}</div>
    ${h3(tr.t("remedies"))}${bullets(r.remedies)}`;
  }

  function careerBody(data: Json, tr: Translator): string {
    const r: CareerHoroscopeData = "tenthSign" in data && data.tenthLord
      ? data
      : {
          tenthSign: String(data.tenth_sign ?? data.lord10?.sign ?? "—"),
          tenthLord: String(data.tenth_lord ?? data.lord10?.planet ?? "—"),
          tenthLordHouse: Number(data.lord10?.house ?? 10),
          tenthLordSign: String(data.lord10?.sign ?? "—"),
          d10Lagna: String(data.d10_lagna ?? "—"),
          amatyakaraka: String(data.amatyakaraka?.planet ?? "—"),
          secondLord: String(data.second_lord ?? "—"),
          eleventhLord: String(data.eleventh_lord ?? "—"),
          runningDasha: Array.isArray(data.area?.dasha) ? data.area.dasha.join(" / ") : "—",
          workStyleSummary: String(data.area?.summary ?? data.lord10?.text ?? ""),
          wealthOutlook: String(data.amatyakaraka?.placement?.text ?? ""),
          sectors: Array.isArray(data.sectors) ? data.sectors : Array.isArray(data.area?.reasons) ? data.area.reasons : [],
          actionAdvice: data.remedy?.practice ? [String(data.remedy.practice)] : [],
        };
    return `${statsGrid([
      { label: "10th Sign", value: tr.T(r.tenthSign) },
      { label: "10th Lord", value: `${tr.T(r.tenthLord)} (H${r.tenthLordHouse})` },
      { label: "D10 Lagna", value: tr.T(r.d10Lagna) },
      { label: "AmK", value: tr.T(r.amatyakaraka) },
    ])}
    ${h2(tr.t("career_karma"))}<div class="card">${p(r.workStyleSummary)}</div>
    ${h2(tr.t("career_wealth"))}<div class="card">${p(r.wealthOutlook)}${h3(tr.t("career_sectors"))}${bullets(r.sectors)}${bullets(r.actionAdvice)}</div>`;
  }

  function natureBody(data: Json, tr: Translator): string {
    const r: NatureHoroscopeData = "lagnaSign" in data && data.elements
      ? data
      : {
          lagnaSign: String(data.lagna ?? data.lagna_sign ?? "—"),
          sunSign: String(data.sun_sign ?? "—"),
          moonSign: String(data.moon_sign ?? "—"),
          gana: String(data.gana ?? "—"),
          dominantElement: ((data.ruling_element === "Earth" || data.ruling_element === "Air" || data.ruling_element === "Water" ? data.ruling_element : "Fire") as "Fire" | "Earth" | "Air" | "Water"),
          elements: {
            Fire: Number(data.elements?.Fire ?? 0),
            Earth: Number(data.elements?.Earth ?? 0),
            Air: Number(data.elements?.Air ?? 0),
            Water: Number(data.elements?.Water ?? 0),
          },
          modalities: {
            Movable: Number(data.modalities?.Movable ?? data.modalities?.Cardinal ?? 0),
            Fixed: Number(data.modalities?.Fixed ?? 0),
            Dual: Number(data.modalities?.Dual ?? data.modalities?.Mutable ?? 0),
          },
          summary: String(data.summary ?? data.note ?? ""),
          coreTraits: Array.isArray(data.traits) ? data.traits : [],
          innerGrowth: Array.isArray(data.growth) ? data.growth : [],
        };
    return `${statsGrid([
      { label: tr.t("lagna"), value: tr.T(r.lagnaSign) },
      { label: tr.T("Sun"), value: tr.T(r.sunSign) },
      { label: tr.T("Moon"), value: tr.T(r.moonSign) },
      { label: tr.t("calc_gana"), value: r.gana },
    ])}
    ${h2(tr.t("nature_elements"))}<div class="card">
      ${labelLine("Elements", `Fire ${r.elements.Fire} · Earth ${r.elements.Earth} · Air ${r.elements.Air} · Water ${r.elements.Water}`)}
      ${p(r.summary)}
    </div>
    ${h2(tr.t("nature_traits"))}${bullets(r.coreTraits)}
    ${h3(tr.t("nature_growth"))}${bullets(r.innerGrowth)}`;
  }

  function keyPointsBody(data: Json, tr: Translator): string {
    const avk = (data.avakhada ?? {}) as Json;
    const lag = (data.lagna ?? {}) as Json;
    const r: KeyPointsData = "lagna" in data && typeof data.lagna === "string"
      ? data
      : {
          name: String(data.name ?? avk.rashi ?? "—"),
          datetime: String(data.datetime ?? ""),
          place: String(data.place ?? ""),
          ayanamsa: String(data.ayanamsa ?? "Lahiri"),
          lagna: lag.sign ? `${lag.sign} ${lag.degree ?? ""}`.trim() : "—",
          moonSign: String(avk.rashi ?? "—"),
          sunSign: String(data.sun_sign ?? "—"),
          nakshatra: avk.nakshatra ? `${avk.nakshatra} (${avk.pada ?? 1})` : "—",
          atmakaraka: String(data.atmakaraka ?? "—"),
          amatyakaraka: String(data.amatyakaraka ?? "—"),
          strongestPlanet: String(data.strongest_planet ?? "—"),
          weakestPlanet: String(data.weakest_planet ?? "—"),
          highestSavHouse: String(data.strongest_house ?? "—"),
          lowestSavHouse: "—",
          manglikStatus: String(data.manglik_status ?? "—"),
          kaalSarpStatus: String(data.kaal_sarp_status ?? "—"),
          runningDasha: Array.isArray(data.dasha_current) ? data.dasha_current.join(" / ") : "—",
          sadeSatiStatus: String(data.sade_sati?.phase ?? "Clear"),
        };
    return `${h2(tr.t("rep_key_points"))}${table(
      [tr.t("point"), "Detail"],
      [
        [tr.t("name"), r.name],
        [tr.t("dob"), r.datetime],
        [tr.t("place"), r.place],
        [tr.t("ayanamsa"), r.ayanamsa],
        [tr.t("lagna"), r.lagna],
        [tr.t("moon_sign"), r.moonSign],
        ["Sun Sign", r.sunSign],
        [tr.t("nakshatra"), r.nakshatra],
        [tr.t("atmakaraka"), r.atmakaraka],
        ["Amatyakaraka", r.amatyakaraka],
        ["Strongest Planet", r.strongestPlanet],
        ["Weakest Planet", r.weakestPlanet],
        ["Highest SAV", r.highestSavHouse],
        ["Lowest SAV", r.lowestSavHouse],
        [tr.t("manglik"), r.manglikStatus],
        [tr.t("kaal_sarp"), r.kaalSarpStatus],
        [tr.t("running_now"), r.runningDasha],
        [tr.t("tab_sade"), r.sadeSatiStatus],
      ],
    )}`;
  }

  function planetsConsiderationBody(data: Json, tr: Translator): string {
    const rawList = Array.isArray(data) ? data : (data?.planets ?? []);
    const rows: PlanetConsiderationItem[] = (rawList as Json[]).map((pRow) =>
      "consideration" in pRow
        ? (pRow as PlanetConsiderationItem)
        : {
            planet: String(pRow.planet ?? ""),
            house: Number(pRow.house ?? 1),
            sign: String(pRow.sign ?? ""),
            degree: String(pRow.degree_in_sign ?? pRow.degree ?? ""),
            retrograde: Boolean(pRow.retrograde),
            dignity: String(pRow.dignity ?? "n/a"),
            tone: (pRow.dignity === "exalted" || pRow.dignity === "own" ? "good" : pRow.dignity === "debilitated" || pRow.dignity === "enemy" ? "bad" : "mixed") as "good" | "bad" | "mixed",
            nakshatra: String(pRow.nakshatra?.name ?? pRow.nakshatra ?? "—"),
            pada: Number(pRow.nakshatra?.pada ?? pRow.pada ?? 1),
            owns: Array.isArray(pRow.owns) ? pRow.owns : [],
            d9Sign: String(pRow.d9_sign ?? "—"),
            d10Sign: String(pRow.d10_sign ?? "—"),
            shadBalaRupas: pRow.shadbala_rupas != null ? String(pRow.shadbala_rupas) : "—",
            role: String(pRow.role ?? ""),
            conjuncts: Array.isArray(pRow.conjuncts) ? pRow.conjuncts : [],
            consideration: String(pRow.consideration ?? pRow.text ?? ""),
          },
    );
    return `${h2(tr.t("rep_planets_consideration"))}
    ${rows
      .map(
        (x) => `<div class="card"><div class="card-head"><strong>${esc(tr.T(x.planet))} · ${esc(tr.t("house"))} ${x.house} · ${esc(tr.T(x.sign))} ${esc(x.degree)}</strong>${tag(x.dignity, x.tone)}</div>
        ${labelLine("D9 / D10 / ShadBala", `${tr.T(x.d9Sign)} / ${tr.T(x.d10Sign)} / ${x.shadBalaRupas}`)}
        ${p(x.consideration)}</div>`,
      )
      .join("")}`;
  }

  function pariharaBody(data: Json, tr: Translator): string {
    const chart = (data?.chart ?? data) as Chart;
    const mangal = evaluateMangalDoshaParihara(chart, tr.lang);
    const ks = evaluateKaalSarpParihara(chart, tr.lang);
    const oppIdx = chart.planets.Moon.sign_index % 12;
    const match = evaluateMatchParihara(
      chart.planets.Moon.sign,
      chart.planets.Moon.nakshatra.name,
      chart.planets.Moon.nakshatra.pada,
      chart.houses[oppIdx]?.sign ?? "Aries",
      "Ashwini",
      1,
      tr.lang,
    );
    return `${h2(tr.t("parihara_mangal"))}<div class="card"><div class="card-head"><strong>${esc(mangal.summary)}</strong>${tag(mangal.status)}</div>${bullets(mangal.reasons)}</div>
      ${h2(tr.t("parihara_kaalsarp"))}<div class="card"><div class="card-head"><strong>${esc(ks.summary)}</strong>${tag(ks.status)}</div>${bullets(ks.reasons)}</div>
      ${h2(tr.t("parihara_match"))}<div class="card">
        ${labelLine(tr.t("bhakoot_dosha"), match.bhakootReason)}
        ${labelLine(tr.t("nadi_dosha"), match.nadiReason)}
        ${labelLine(tr.t("parihara_yoni"), `${match.yoni.yoniA} ↔ ${match.yoni.yoniB}: ${match.yoni.score}/${match.yoni.max}`)}
        ${labelLine(tr.t("parihara_vashya"), `${match.vashya.groupA} ↔ ${match.vashya.groupB}: ${match.vashya.score}/${match.vashya.max}`)}
      </div>`;
  }

  function brihatBody(data: Json, tr: Translator, style: ChartStyle = "north"): string {
    if (!data?.details) {
      const lag = data?.chart?.lagna?.sign ?? "—";
      const placements = (data?.placements ?? []) as Json[];
      const bhavas = (data?.bhavas ?? []) as Json[];
      const interp = (data?.interpretation ?? []) as Json[];
      return `${statsGrid([
        { label: tr.t("lagna"), value: tr.T(lag) },
        { label: tr.t("brihat_chapters"), value: String(bhavas.length || placements.length || 9) },
      ])}
      ${h2(tr.t("rep_planets_consideration"))}${placements.map((x) => `<div class="card"><strong>${esc(tr.T(x.planet))} · ${esc(tr.T(x.sign))} (H${x.house})</strong>${x.text ? p(x.text) : ""}</div>`).join("")}
      ${h2(tr.t("houses_title"))}${bhavas.map((b) => `<div class="card"><strong>${esc(tr.t("house"))} ${b.house} · ${esc(tr.T(b.sign))}</strong>${b.summary || b.text ? p(b.summary ?? b.text) : ""}</div>`).join("")}
      ${h2(tr.t("tab_interp"))}${interp.map((f) => `<div class="card"><strong>${esc(f.name)}</strong>${p(f.text)}</div>`).join("")}`;
    }
    const r = data as BrihatKundliData;
    return buildBrihatBodyHtml(r, tr, k, {
      ascendantHtml: ascendantBody(r.ascendant, tr),
      moonSignHtml: moonSignBody(r.moonSign, tr),
      natureHtml: natureBody(r.nature, tr),
      loveHtml: loveBody(r.love, tr),
      careerHtml: careerBody(r.career, tr),
      keyPointsHtml: keyPointsBody(r.keyPoints, tr),
      pariharaHtml: pariharaBody(r.chart, tr),
    }, style);
  }

  return {
    ascendant: ascendantBody,
    moonsign: moonSignBody,
    love: loveBody,
    career: careerBody,
    nature: natureBody,
    keypoints: keyPointsBody,
    planets: planetsConsiderationBody,
    parihara: pariharaBody,
    brihat: brihatBody,
  };
}
