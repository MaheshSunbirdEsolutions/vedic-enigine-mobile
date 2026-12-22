/**
 * Builds self-contained printable / Save-as-PDF HTML for every Chart tab view.
 * Reuses SVG chart drawing and print styles from `./reportHtml`.
 */
import type { Translator } from "@/i18n/translate";
import type { ChartStyle } from "@/state/preferences";
import type {
  Chart, ChartDetailsResponse, DailyReport, Dasha, Kundli, SarvatobhadraReport,
} from "@/types/api";
import type { AshtakavargaResult, BavPlanet } from "./ashtakavarga";
import type { BhavMadhyaAspectRow } from "./bhavMadhyaAspects";
import type { ChalitResult } from "./chalit";
import { PLANET_ORDER, placementsFor, retrogrades, SHODASHVARGA_CHARTS, signIndex, SIGNS } from "./chart";
import { FRIENDSHIP_PLANETS, type FriendshipRow } from "./friendship";
import type { JaiminiChartsResult } from "./jaiminiCharts";
import type { LalKitabChartResult } from "./lalKitabChart";
import { reportHtmlKit, wrapPrintableHtml } from "./reportHtml";
import type { ShadBhavBalaResult } from "./shadbala";
import { enrichTransitRows } from "./transitRows";
import type { computeWesternSystem } from "./western";

type WesternResult = ReturnType<typeof computeWesternSystem>;

type Json = Record<string, any>;

export type ChartPrintParams = {
  chart: Chart;
  kundli?: Kundli;
  dasha?: Dasha;
  view: string;
  style: ChartStyle;
  translator: Translator;
  avPlanet?: BavPlanet;
  bhavAspects?: BhavMadhyaAspectRow[];
  jaiminiCharts: JaiminiChartsResult;
  ashtak: AshtakavargaResult;
  chalit: ChalitResult;
  lkChart: LalKitabChartResult;
  shadBhav: ShadBhavBalaResult;
  friendshipRows: FriendshipRow[];
  western: WesternResult;
  charDasha?: Dasha | null;
  yoginiDasha?: Dasha | null;
  details?: ChartDetailsResponse;
  kpReport?: Json;
  dailyReport?: DailyReport;
  sarvatobhadraReport?: SarvatobhadraReport;
  birthIso?: string;
};

function dashaTableHtml(title: string, dasha: Dasha | null | undefined, tr: Translator): string {
  const { h2, p, table, tag } = reportHtmlKit;
  if (!dasha?.mahadashas?.length) return `${h2(title)}${p(tr.t("no_data"))}`;
  const current = dasha.current?.length
    ? `<p>${tag(`${tr.t("running_now")}: ${dasha.current.map(tr.T).join(" / ")}`, "accent")}</p>`
    : "";
  const rows = dasha.mahadashas.map((m) => [
    tr.T(m.lord),
    m.start.slice(0, 10),
    m.end.slice(0, 10),
    (m.sub ?? []).slice(0, 4).map((ad) => `${tr.T(ad.lord)} (${ad.start.slice(0, 7)})`).join(", ") || "—",
  ]);
  return `${h2(title)}${current}${table([tr.t("lord"), "Start", "End", "Sub-periods"], rows)}`;
}

function viewHeading(view: string, avPlanet: BavPlanet, tr: Translator): string {
  const { t, T } = tr;
  switch (view) {
    case "lagna_chandra": return t("chart_lagna_chandra");
    case "chalit": return t("chart_chalit");
    case "prastharashtakvarga": return `${t("prastharashtakvarga")} · ${T(avPlanet)}`;
    case "ashtakavarga": return t("chart_ashtakavarga");
    case "bhav_aspects": return t("bhav_aspects_title");
    case "kp_aspects": return t("kp_cusp_aspects");
    case "shodashvarga": return t("shodashvarga_title");
    case "friendship": return t("chart_friendship");
    case "vimshottari": return t("chart_vimshottari");
    case "shadbala": return t("chart_shadbala");
    case "char": return t("dasha_char");
    case "yogini": return t("dasha_yogini");
    case "western": return t("chart_western");
    case "astro_sketch": return t("chart_astro_sketch");
    case "upagraha": return t("chart_upagraha");
    case "sarvatobhadra": return t("chart_sarvatobhadra");
    case "transit": return t("chart_transit_today");
    case "lal_kitab": return t("chart_lal_kitab");
    case "karakamsa_arudha": return t("chart_karakamsa_arudha");
    default: return t("tab_chart");
  }
}

/** Generates a complete HTML document for printing or saving the active Kundli Chart tab as PDF. */
export function buildChartPrintHtml({
  chart,
  kundli,
  dasha,
  view,
  style,
  translator: tr,
  avPlanet = "Sun",
  bhavAspects = [],
  jaiminiCharts,
  ashtak,
  chalit,
  lkChart,
  shadBhav,
  friendshipRows,
  western,
  charDasha,
  yoginiDasha,
  details,
  kpReport,
  dailyReport,
  sarvatobhadraReport,
  birthIso,
}: ChartPrintParams): string {
  const { h2, h3, p, note, table, statsGrid, chartSvg, tag } = reportHtmlKit;
  const { t, T, abbr, lang } = tr;
  const retro = retrogrades(chart);
  const mark = lang === "en" ? "ᴿ" : "(व)";

  const d1 = placementsFor(chart, "D1");
  const chandra = placementsFor(chart, "Chandra");
  const d9 = placementsFor(chart, "D9");
  const moon = chart.planets.Moon;
  const ds = chart.doshas;
  const doshaSummary = [
    ds.manglik.present ? t("manglik") : "",
    ds.kaal_sarp.present ? t("kaal_sarp") : "",
  ].filter(Boolean).join(", ") || t("none");

  const summaryHtml = statsGrid([
    { label: t("lagna"), value: `${T(chart.lagna.sign)} ${chart.lagna.degree_in_sign}` },
    { label: t("moon_sign"), value: T(moon.sign) },
    { label: t("nakshatra"), value: `${T(moon.nakshatra.name)} · ${t("pada")} ${moon.nakshatra.pada}` },
    { label: `${t("ayanamsa")} (${chart.ayanamsa.name})`, value: chart.ayanamsa.dms },
    { label: t("doshas"), value: doshaSummary },
  ]);

  const baseChartsHtml = `
    <div class="charts">
      ${chartSvg(t("d1"), d1.lagna, d1.planets, tr, style)}
      ${chartSvg(t("chandra"), chandra.lagna, chandra.planets, tr, style)}
      ${chartSvg(t("d9"), d9.lagna, d9.planets, tr, style)}
    </div>`;

  const planetRows = Object.entries(chart.planets).map(([name, pos]) => {
    const moonIdx = chart.planets.Moon?.sign_index;
    const chandraH = typeof moonIdx === "number" ? String(((pos.sign_index - moonIdx + 12) % 12) + 1) : "—";
    return [
      `${T(name)}${retro[name] ? ` ${mark}` : ""}`,
      `${T(pos.sign)} ${pos.degree_in_sign}`,
      `${T(pos.nakshatra.name)} (${pos.nakshatra.pada})`,
      String(pos.house),
      chandraH,
      pos.dignity === "n/a" ? "—" : T(pos.dignity),
      chart.vargas?.D9?.planets?.[name] ? T(chart.vargas.D9.planets[name]) : "—",
    ];
  });

  const positionsHtml = `
    ${h2(t("positions"))}
    ${table([t("graha"), t("sign"), t("nakshatra"), t("house"), "Chandra H", t("dignity"), "D9"], planetRows)}
    ${h2(t("houses_title"))}
    ${table(
      [t("house"), t("sign"), t("lord"), t("occupants")],
      chart.houses.map((h) => [String(h.house), T(h.sign), T(h.lord), h.planets.map(T).join(", ") || "—"]),
    )}`;

  let body = "";

  if (view === "lagna_chandra" || view === "all") {
    body = `${summaryHtml}${baseChartsHtml}${positionsHtml}`;
  } else if (view === "karakamsa_arudha") {
    const arudhaMap = Object.fromEntries(jaiminiCharts.arudhas.map((a) => [a.pada, a.arudhaSignIndex]));
    body = `
      ${p(t("jaimini_sub"))}
      ${statsGrid([
        { label: t("atmakaraka"), value: T(jaiminiCharts.atmakaraka.planet) },
        { label: t("karakamsa_swamsa_lagna"), value: T(jaiminiCharts.karakamsaSign) },
        { label: t("arudha_lagna"), value: T(jaiminiCharts.alSign) },
        { label: t("upapada_lagna"), value: T(jaiminiCharts.ulSign) },
        { label: t("ishta_indicator"), value: `${T(jaiminiCharts.ishtaSign)} · ${T(jaiminiCharts.ishtaPlanet)}` },
      ])}
      <div class="charts">
        ${chartSvg(`${t("karakamsa_d9_chart")} · ${T(jaiminiCharts.karakamsaSign)}`, jaiminiCharts.karakamsa.lagna, jaiminiCharts.karakamsa.planets, tr, style)}
        ${chartSvg(`${t("swamsa_d9_chart")} · ${T(jaiminiCharts.karakamsaSign)}`, jaiminiCharts.swamsa.lagna, jaiminiCharts.swamsa.planets, tr, style)}
        ${chartSvg(t("arudha_padas_chart"), jaiminiCharts.d1Lagna, arudhaMap, tr, style)}
        ${chartSvg(`${t("arudha_al_chart")} · ${T(jaiminiCharts.alSign)}`, jaiminiCharts.alSignIndex, jaiminiCharts.d1Planets, tr, style)}
      </div>
      ${h3(t("karakamsa_houses_title"))}
      ${table(
        [t("graha"), t("karaka_role"), "Sign (D1)", "Rashi H", "Karakamsa H", "D9 Sign", "Swamsa H"],
        PLANET_ORDER.map((pl) => {
          const k = jaiminiCharts.karakas.find((x) => x.planet === pl);
          const d1Idx = jaiminiCharts.d1Planets[pl];
          const d9Idx = jaiminiCharts.swamsa.planets[pl];
          return [
            T(pl),
            k ? k.code : "—",
            typeof d1Idx === "number" ? T(SIGNS[d1Idx]) : "—",
            typeof d1Idx === "number" ? String(((d1Idx - jaiminiCharts.d1Lagna + 12) % 12) + 1) : "—",
            typeof d1Idx === "number" ? String(((d1Idx - jaiminiCharts.karakamsa.lagna + 12) % 12) + 1) : "—",
            typeof d9Idx === "number" ? T(SIGNS[d9Idx]) : "—",
            typeof d9Idx === "number" ? String(((d9Idx - jaiminiCharts.swamsa.lagna + 12) % 12) + 1) : "—",
          ];
        }),
      )}
      ${h3(t("chara_karakas_title"))}
      ${table(
        [t("karaka_role"), t("graha"), t("karaka_covers")],
        jaiminiCharts.karakas.map((k) => [k.code, T(k.planet), lang === "hi" ? k.coversHi : k.coversEn]),
      )}
      ${h3(t("arudha_padas_title"))}
      ${table(
        [t("pada_col"), t("sign"), t("house_from_lagna"), t("house_from_al"), t("planets_in_it")],
        jaiminiCharts.arudhas.map((a) => [
          a.pada,
          T(a.arudhaSign),
          `${t("house")} ${a.houseFromLagna}`,
          String(a.houseFromAL),
          a.planetsInIt.map(T).join(", ") || "—",
        ]),
      )}`;
  } else if (view === "chalit") {
    const shifts = chalit.shifts.length
      ? `<p>${chalit.shifts.map((s) => tag(`${T(s.planet)} (${s.rashiHouse} → ${s.chalitHouse})`, "mixed")).join(" ")}</p>`
      : "";
    body = `
      <div class="charts">
        ${chartSvg(t("chalit_chart"), d1.lagna, chalit.chartPlacements, tr, style)}
        ${chartSvg(t("d1"), d1.lagna, d1.planets, tr, style)}
      </div>
      ${shifts}
      ${h2("Bhava Chalit Cusps (Sripati)")}
      ${table(
        [t("house"), t("chalit_begin"), t("bhav_madhya"), t("chalit_end"), t("occupants")],
        chalit.rows.map((r) => [
          String(r.house),
          `${T(r.startSign)} ${r.startDeg}`,
          `${T(r.midSign)} ${r.midDeg}`,
          `${T(r.endSign)} ${r.endDeg}`,
          r.planets.map(T).join(", ") || "—",
        ]),
      )}
      ${h2("Chalit House — Planetary positions")}
      ${table(
        [t("graha"), t("sign"), t("degree"), "Rashi H", "Chalit H", "Status"],
        Object.entries(chart.planets).map(([name, pos]) => {
          const shifted = typeof pos.chalit_house === "number" && pos.chalit_house !== pos.house;
          return [
            `${T(name)}${retro[name] ? ` ${mark}` : ""}`,
            T(pos.sign),
            pos.degree_in_sign,
            String(pos.house),
            typeof pos.chalit_house === "number" ? String(pos.chalit_house) : "—",
            shifted ? "Shifted" : "Same",
          ];
        }),
      )}`;
  } else if (view === "prastharashtakvarga") {
    const rows = ashtak.prasthara[avPlanet] ?? [];
    body = `
      ${h2(`${t("prastharashtakvarga")} · ${T(avPlanet)}`)}
      ${table(
        [t("graha"), ...ashtak.signs.map((s, idx) => `${idx + 1} ${T(s).slice(0, 3)}`), t("av_total")],
        rows.map((r) => [
          r.contributor === "Total" ? t("av_total") : r.contributor === "Lagna" ? t("lagna") : T(r.contributor),
          ...r.cells.map(String),
          String(r.total),
        ]),
      )}`;
  } else if (view === "ashtakavarga") {
    const savPlanets = Object.fromEntries(ashtak.sav.map((v, i) => [String(v), i]));
    void savPlanets;
    body = `
      ${h2("Sarvashtakavarga – bindus per sign")}
      ${table(
        [t("graha"), ...ashtak.signs.map((s, idx) => `${idx + 1} ${T(s).slice(0, 3)}`), t("av_total")],
        ashtak.summary.map((r) => [
          r.contributor === "Total" ? t("av_total") : r.contributor === "SAV" ? t("av_sav") : T(r.contributor),
          ...r.cells.map(String),
          String(r.total),
        ]),
      )}
      ${h2("Houses (whole sign)")}
      ${table(
        [t("house"), t("sign"), t("lord"), "SAV Bindus", "Status"],
        chart.houses.map((h) => {
          const bindus = ashtak.sav[(d1.lagna + h.house - 1) % 12] ?? 0;
          const status = bindus >= 30 ? "Strong (≥30)" : bindus >= 25 ? "Balanced (25–29)" : "Weak (<25)";
          return [String(h.house), T(h.sign), T(h.lord), String(bindus), status];
        }),
      )}`;
  } else if (view === "bhav_aspects") {
    const rows: string[][] = [];
    for (const r of bhavAspects) {
      const midpoint = `${T(r.sign)} ${r.degreeInSign}`;
      for (const a of r.orbAspects) {
        const pl = chart.planets[a.planet];
        rows.push([
          String(r.house),
          midpoint,
          T(a.planet),
          pl ? `${T(pl.sign)} (House ${pl.house})` : "—",
          t(a.aspectKey),
          a.orbText,
          a.tone,
        ]);
      }
      for (const d of r.vedicDrishti) {
        const pl = chart.planets[d.planet];
        rows.push([
          String(r.house),
          midpoint,
          T(d.planet),
          pl ? `${T(pl.sign)} (House ${pl.house})` : "—",
          "Vedic Drishti",
          "—",
          "mixed",
        ]);
      }
    }
    body = `
      ${h2(t("bhav_aspects_title"))}
      ${table([t("house"), "Midpoint (Madhya)", t("graha"), t("sign"), "Aspect", "Orb", "Status"], rows)}`;
  } else if (view === "kp_aspects") {
    const cusps = ((kpReport?.cusps ?? []) as Json[]);
    const hits = ((kpReport?.notable_aspects ?? kpReport?.aspect_hits ?? []) as Json[]);
    body = kpReport
      ? `
        ${hits.length ? `${h2("Notable Aspect Hits")}${table(
          ["Graha", "Target", "Aspect", "Orb", "Status"],
          hits.map((h) => [
            T(String(h.planet ?? h.from ?? "—")),
            String(h.cusp ?? h.target ?? "—"),
            String(h.aspect ?? "—"),
            String(h.orb ?? "—"),
            String(h.nature ?? h.status ?? "—"),
          ]),
        )}` : ""}
        ${cusps.length ? `${h2("KP Cusps & Aspects")}${table(
          [t("house"), t("sign"), t("lord"), "Star / Sub", "Planets"],
          cusps.map((c) => [
            String(c.house ?? "—"),
            `${T(String(c.sign ?? ""))} ${String(c.degree_in_sign ?? "")}`.trim(),
            T(String(c.sign_lord ?? "—")),
            `${T(String(c.star_lord ?? "—"))} / ${T(String(c.sub_lord ?? "—"))}`,
            Array.isArray(c.planets) && c.planets.length ? c.planets.map(T).join(", ") : "—",
          ]),
        )}` : p(t("no_data"))}`
      : p(t("no_data"));
  } else if (view === "shodashvarga") {
    const chartsHtml = SHODASHVARGA_CHARTS.filter((v) => v === "D1" || Boolean(chart.vargas[v])).map((v) => {
      const pl = placementsFor(chart, v);
      return chartSvg(`${v} · ${t(`varga_${v.toLowerCase()}`)}`, pl.lagna, pl.planets, tr, style);
    }).join("");
    const matrixRows = ["Lagna", ...PLANET_ORDER].map((planet) => [
      planet === "Lagna" ? t("asc") : T(planet),
      ...SHODASHVARGA_CHARTS.map((v) => {
        const sign = v === "D1"
          ? (planet === "Lagna" ? chart.lagna.sign : chart.planets[planet]?.sign)
          : (planet === "Lagna" ? chart.vargas?.[v]?.lagna : chart.vargas?.[v]?.planets?.[planet]);
        return sign ? abbr(sign) : "—";
      }),
    ]);
    body = `
      <div class="charts">${chartsHtml}</div>
      ${h2("All divisional charts (planet signs)")}
      <div class="compact-tbl">${table([t("graha"), ...SHODASHVARGA_CHARTS], matrixRows)}</div>`;
  } else if (view === "friendship") {
    body = `
      ${h2(t("maitri_compound"))}
      ${table(
        [t("graha"), ...FRIENDSHIP_PLANETS.map(T)],
        friendshipRows.map((r) => [
          T(r.planet),
          ...FRIENDSHIP_PLANETS.map((other) => {
            const rel = r.cells[other]?.compound;
            return !rel || rel === "self" ? "—" : t(`rel_${rel}`);
          }),
        ]),
      )}`;
  } else if (view === "vimshottari") {
    body = dashaTableHtml(t("chart_vimshottari"), dasha, tr);
  } else if (view === "char") {
    body = dashaTableHtml(t("dasha_char"), charDasha, tr);
  } else if (view === "yogini") {
    body = dashaTableHtml(t("dasha_yogini"), yoginiDasha, tr);
  } else if (view === "shadbala") {
    const strongestPlanet = shadBhav.planets.find((p) => p.rank === 1)?.planet ?? shadBhav.planets[0]?.planet ?? "—";
    const strongestHouse = shadBhav.houses.find((h) => h.rank === 1)?.house ?? shadBhav.houses[0]?.house ?? 1;
    body = `
      ${statsGrid([
        { label: t("bala_strongest_graha"), value: T(strongestPlanet) },
        { label: t("bala_strongest_house"), value: `${t("house")} ${strongestHouse}` },
      ])}
      ${h2(t("bala_shadbala"))}
      ${table(
        [t("graha"), t("bala_sthana"), t("bala_dig"), t("bala_kala"), t("bala_cheshta"), t("bala_naisargika"), t("bala_drik"), t("av_total"), t("bala_rupas"), "Required", "Ratio", "#", "Status"],
        shadBhav.planets.map((r) => [
          T(r.planet),
          r.sthana.toFixed(1),
          r.dig.toFixed(1),
          r.kala.toFixed(1),
          r.cheshta.toFixed(1),
          r.naisargika.toFixed(1),
          r.drik.toFixed(1),
          r.totalVirupas.toFixed(1),
          r.totalRupas.toFixed(2),
          r.requiredRupas.toFixed(2),
          r.requiredRupas > 0 ? (r.totalRupas / r.requiredRupas).toFixed(2) : "—",
          String(r.rank),
          r.strong ? t("bala_strong") : t("bala_low"),
        ]),
      )}
      ${h2(t("bala_bhavbala"))}
      ${table(
        [t("house"), t("sign"), t("lord"), "Bhavadhipati", "Bhava Dig", "Bhava Drik", t("av_total"), t("bala_rupas"), "#"],
        shadBhav.houses.map((r) => [
          String(r.house),
          T(r.sign),
          T(r.lord),
          r.adhipati.toFixed(1),
          r.dig.toFixed(1),
          r.drishti.toFixed(1),
          r.totalVirupas.toFixed(1),
          r.totalRupas.toFixed(2),
          String(r.rank),
        ]),
      )}`;
  } else if (view === "western") {
    const apiW = details?.western as Json | undefined;
    body = `
      ${statsGrid([
        { label: t("western_rising"), value: `${T(western.ascendant.sign)} ${western.ascendant.degreeInSign}` },
        { label: T("Sun"), value: `${T(western.sun.sign)} ${western.sun.degreeInSign}` },
        { label: T("Moon"), value: `${T(western.moon.sign)} ${western.moon.degreeInSign}` },
        ...(apiW?.angles?.MC?.sign ? [{ label: "MC", value: `${T(apiW.angles.MC.sign)} ${apiW.angles.MC.degree_in_sign ?? ""}` }] : []),
      ])}
      ${h2(t("western_elements"))}
      ${table(["Element / Modality", "Count"], [
        ...(["Fire", "Earth", "Air", "Water"] as const).map((el) => [t(`elem_${el}`), String(western.elements[el])]),
        ...(["Cardinal", "Fixed", "Mutable"] as const).map((md) => [t(`mod_${md}`), String(western.modalities[md])]),
      ])}
      ${h2("Western Planets")}
      ${table(
        [t("graha"), t("sign"), t("degree"), t("house"), "Element / Mode", "Status"],
        western.planets.map((r) => [
          T(r.name),
          T(r.sign),
          r.degreeInSign,
          String(r.house),
          `${t(`elem_${r.element}`)} · ${t(`mod_${r.modality}`)}`,
          r.retrograde ? "Retrograde" : "Direct",
        ]),
      )}
      ${western.aspects.length ? `${h2("Aspect")}${table(
        ["Graha 1", "Aspect", "Graha 2", "Orb", "Status"],
        western.aspects.map((a) => [T(a.planetA), t(a.aspectKey), T(a.planetB), a.orbText, a.tone]),
      )}` : ""}`;
  } else if (view === "astro_sketch") {
    const elems = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
    const mods = { Movable: 0, Fixed: 0, Dual: 0 };
    const eKeys = ["Fire", "Earth", "Air", "Water"] as const;
    const mKeys = ["Movable", "Fixed", "Dual"] as const;
    let totalPts = 0;
    const addPt = (pt: { sign?: string; sign_index?: number }, w: number) => {
      const idx = typeof pt.sign_index === "number" ? (pt.sign_index - 1 + 12) % 12 : signIndex(pt.sign ?? "");
      if (idx < 0 || idx > 11) return;
      elems[eKeys[idx % 4]] += w;
      mods[mKeys[idx % 3]] += w;
      totalPts += w;
    };
    addPt(chart.lagna, 2);
    for (const pt of Object.values(chart.planets)) addPt(pt, 1);
    const denom = Math.max(1, totalPts);
    body = `
      <div class="charts">
        ${chartSvg(t("sketch_d1_title"), d1.lagna, d1.planets, tr, style)}
        ${chartSvg(t("sketch_d9_title"), d9.lagna, d9.planets, tr, style)}
      </div>
      ${h2(t("sketch_elem_mod"))}
      ${table(["Trait", "Count"], [
        ...eKeys.map((el) => [t(`elem_${el}`), `${elems[el]} (${Math.round((elems[el] / denom) * 100)}%)`]),
        ...mKeys.map((md) => [t(`mod_${md}`), `${mods[md]} (${Math.round((mods[md] / denom) * 100)}%)`]),
      ])}
      ${h2(t("sketch_shadbala_title"))}
      ${table([t("graha"), t("sketch_req"), t("bala_rupas"), "Status"], shadBhav.planets.map((r) => [T(r.planet), String(r.requiredRupas), r.totalRupas.toFixed(2), r.strong ? "✓" : "—"]))}
      ${h2(t("sketch_sav_title"))}
      ${table([t("house"), t("sign"), t("av_sav")], Array.from({ length: 12 }, (_, idx) => {
        const signIdx = (d1.lagna + idx) % 12;
        return [`H${idx + 1}`, T(SIGNS[signIdx]), String(ashtak.sav[signIdx] ?? 0)];
      }))}`;
  } else if (view === "upagraha") {
    const rows = ((details?.upagraha?.upagrahas ?? details?.upagraha?.planets ?? []) as Json[]);
    const upaPlacements: Record<string, number> = {};
    for (const r of rows) {
      const idx = typeof r.sign_index === "number" ? (r.sign_index - 1 + 12) % 12 : signIndex(String(r.sign ?? ""));
      if (idx >= 0 && idx < 12 && r.name) upaPlacements[String(r.name)] = idx;
    }
    const houseOf = (r?: Json) =>
      r?.from_lagna ?? r?.house ?? (r?.sign ? ((signIndex(String(r.sign)) - d1.lagna + 12) % 12) + 1 : null);
    const findRow = (...names: string[]) => rows.find((r) => names.includes(String(r.name)));
    const gulika = findRow("Gulika");
    const mandi = findRow("Mandi");
    const dhuma = findRow("Dhuma", "Dhooma");
    body = rows.length
      ? `
        ${p(t("upagraha_sub"))}
        ${statsGrid([
          { label: t("upagraha_gulika_card"), value: gulika ? `${T(String(gulika.sign))} · H${houseOf(gulika) ?? "—"}` : "—" },
          { label: t("upagraha_mandi_card"), value: mandi ? `${T(String(mandi.sign))} · H${houseOf(mandi) ?? "—"}` : "—" },
          { label: t("upagraha_dhuma_card"), value: dhuma ? `${T(String(dhuma.sign))} · H${houseOf(dhuma) ?? "—"}` : "—" },
        ])}
        <div class="charts">
          ${chartSvg(`${t("upagraha_chart_only")} (${rows.length} ${t("upagraha_satellites_unit")})`, d1.lagna, upaPlacements, tr, style)}
        </div>
        ${table(
          ["Satellite (Upagraha)", "Group", t("sign"), "Degree", t("nakshatra"), "From Lagna", "From Moon", "Formula / Time", "Status"],
          rows.map((r) => {
            const nName = typeof r.nakshatra === "string" ? r.nakshatra : r.nakshatra?.name;
            const nPada = r.pada ?? (typeof r.nakshatra === "object" ? r.nakshatra?.pada : undefined);
            const rawStatus = String(r.nature ?? r.status ?? "");
            return [
              String(r.name ?? "—"),
              String(r.category ?? r.group ?? "—"),
              T(String(r.sign ?? "—")),
              String(r.degree_in_sign ?? "—"),
              nName ? `${T(String(nName))}${nPada != null ? ` (${nPada})` : ""}` : "—",
              `H${houseOf(r) ?? "—"}`,
              `H${r.from_moon ?? r.moon_house ?? "—"}`,
              String(r.formula ?? r.time ?? r.formula_time ?? "—"),
              rawStatus ? rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1) : "—",
            ];
          }),
        )}`
      : p(t("no_data"));
  } else if (view === "sarvatobhadra") {
    const sbc = sarvatobhadraReport as Json | undefined;
    const vedhas = ((sbc?.transit?.vedhas ?? sbc?.transit?.planets ?? []) as Json[]);
    const pillars = ((sbc?.transit?.pillar_status ?? sbc?.transit?.pillars ?? []) as Json[]);
    body = sbc
      ? `
        ${sbc.native ? statsGrid([
          { label: t("nakshatra"), value: `${T(sbc.native.nakshatra?.name)} (${sbc.native.nakshatra?.pada ?? ""})` },
          { label: t("moon_sign"), value: T(sbc.native.rashi?.sign) },
          { label: t("tithi"), value: String(sbc.native.tithi?.name ?? "—") },
          { label: t("vara"), value: String(lang === "hi" ? sbc.native.vara?.name_hi : sbc.native.vara?.name_en ?? "—") },
        ]) : ""}
        ${pillars.length ? `${h2("Sarvatobhadra Pillars")}${table(
          ["Pillar", "Native", "Piercing", "Status"],
          pillars.map((pl) => [
            String(lang === "hi" ? (pl.label_hi ?? pl.target) : (pl.label_en ?? pl.target)),
            String(pl.native_value ?? "—"),
            Array.isArray(pl.piercing_planets) && pl.piercing_planets.length ? pl.piercing_planets.map(T).join(", ") : "—",
            String(lang === "hi" ? (pl.status_label_hi ?? pl.status ?? "—") : (pl.status_label_en ?? pl.status ?? "—")),
          ]),
        )}` : ""}
        ${vedhas.length ? `${h2("Vedhas")}${table(
          [t("graha"), t("nakshatra"), "Front Hits", "Left Hits", "Right Hits"],
          vedhas.map((v) => [
            T(String(v.planet ?? "—")),
            `${T(String(v.nakshatra ?? "—"))}${v.pada ? ` (${v.pada})` : ""}`,
            (v.directions?.front?.targets ?? v.directions?.front?.hits ?? []).join(", ") || "—",
            (v.directions?.left?.targets ?? v.directions?.left?.hits ?? []).join(", ") || "—",
            (v.directions?.right?.targets ?? v.directions?.right?.hits ?? []).join(", ") || "—",
          ]),
        )}` : ""}`
      : p(t("no_data"));
  } else if (view === "transit") {
    if (dailyReport) {
      const cb = dailyReport.chandrabala;
      const rows = enrichTransitRows(dailyReport.transits, details?.transit_today, ashtak, d1.lagna, chandra.lagna);
      const transitPlanets = Object.fromEntries(
        rows.map((trItem) => [trItem.planet, signIndex(trItem.sign)] as const).filter(([, s]) => s >= 0),
      );
      body = `
        ${p(t("transit_today_sub"))}
        ${statsGrid([
          { label: t("transit_moon"), value: `${T(cb.moon_sign)} (${cb.house_from_moon})` },
          { label: t("chandrabala"), value: `${cb.label} · ${cb.bindus}/8 (SAV ${cb.sav})` },
        ])}
        <div class="charts">
          ${chartSvg(`${t("transit_from_lagna")} (${T(SIGNS[d1.lagna])})`, d1.lagna, transitPlanets, tr, style)}
          ${chartSvg(`${t("transit_from_moon")} (${T(SIGNS[chandra.lagna])})`, chandra.lagna, transitPlanets, tr, style)}
        </div>
        ${table(
          [t("graha"), t("sign"), t("transit_degree"), t("nakshatra"), t("transit_from_lagna"), t("transit_from_moon"), t("transit_bav_bindus"), t("transit_status")],
          rows.map((trItem) => [
            `${T(trItem.planet)}${trItem.retrograde ? " (R)" : ""}`,
            T(trItem.sign),
            trItem.degree,
            `${T(trItem.nakshatra)}${trItem.pada != null ? ` (${trItem.pada})` : ""}`,
            String(trItem.fromLagna),
            String(trItem.fromMoon),
            trItem.bindus != null ? String(trItem.bindus) : "—",
            trItem.good ? t("transit_favorable") : t("transit_care"),
          ]),
        )}`;
    } else {
      body = p(t("no_data"));
    }
  } else if (view === "lal_kitab") {
    const age = birthIso ? Math.max(1, new Date().getFullYear() - new Date(birthIso).getFullYear() + 1) : undefined;
    body = `
      <div class="charts">
        ${chartSvg(t("lk_chart"), 0, lkChart.chartPlacements, tr, style)}
        ${chartSvg(`Varshphal chart${age ? ` (Age ${age})` : ""}`, 0, lkChart.chartPlacements, tr, style)}
      </div>
      ${note(`${t("empty_houses")}: ${lkChart.emptyHouses.join(", ") || t("none")}`)}
      ${h2("Planets & Lal Kitab Houses")}
      ${table(
        [t("graha"), "Natal House", `Varshphal House${age ? ` (${age})` : ""}`, "Pakka Ghar", "Sign (D1)", "Lal Kitab Theme"],
        lkChart.rows.map((r) => [
          T(r.planet),
          `House ${r.house}`,
          `House ${r.house}`,
          r.pakkaHouses.map((h) => `House ${h}`).join(", "),
          T(r.vedicSign),
          r.companions.map(T).join(", ") || "—",
        ]),
      )}
      ${h2("Houses & Occupants (1–12)")}
      ${table(
        [t("house"), "Pakka Ghar", "Natal House", "Varshphal House"],
        Array.from({ length: 12 }, (_, i) => i + 1).map((house) => {
          const pks = lkChart.rows.filter((x) => x.pakkaHouses.includes(house)).map((x) => T(x.planet)).join(", ") || "—";
          const occ = lkChart.rows.filter((x) => x.house === house).map((x) => T(x.planet)).join(", ");
          return [`House ${house}`, pks, occ || "Sleeping (Empty)", occ || "—"];
        }),
      )}`;
  }

  const heading = viewHeading(view, avPlanet, tr);
  const docTitle = kundli ? `${kundli.name} – ${heading}` : heading;
  return wrapPrintableHtml({
    docTitle,
    heading,
    kundli,
    chart,
    translator: tr,
    body,
  });
}
