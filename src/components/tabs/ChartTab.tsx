import { memo, useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AstroSketchWheel } from "@/components/kundli/AstroSketchWheel";
import { KundliChart } from "@/components/kundli/KundliChart";
import { SarvatobhadraView } from "@/components/kundli/SarvatobhadraView";
import { WesternWheel, type WesternWheelAspect } from "@/components/kundli/WesternWheel";
import { TransitsTable } from "@/components/horoscope/parts";
import type { Json } from "@/components/reports/parts";
import { DashaTreeView } from "@/components/tabs/DashaTab";
import { KpAspectsSection } from "@/components/tabs/KpTab";
import { Card, Chip, DataTable, EmptyState, QueryView, SegmentedControl, Section, SkeletonCards, Stat, StatRow, Text, type Column } from "@/components/ui";
import { todayIn } from "@/domain/birth";
import { labelsBySign, placementsFor, retrogrades, SHODASHVARGA_CHARTS, signIndex, SIGNS } from "@/domain/chart";
import { buildCharDasha, buildYoginiDasha } from "@/domain/altDashas";
import { BAV_PLANETS, computeAshtakavarga, type BavPlanet, type PrastharaRow } from "@/domain/ashtakavarga";
import { computeBhavMadhyaAspects } from "@/domain/bhavMadhyaAspects";
import { computeChalit, type ChalitBhavRow } from "@/domain/chalit";
import {
  computeFriendshipTable, FRIENDSHIP_PLANETS, relationTone, type FriendshipMode, type FriendshipRow,
} from "@/domain/friendship";
import { computeLalKitabChart, type LalKitabChartResult, type LalKitabPlanetRow } from "@/domain/lalKitabChart";
import { computeJaiminiCharts, type ArudhaPadaRow, type JaiminiChartsResult, type KarakaRow } from "@/domain/jaiminiCharts";
import { computeShadBhavBala, type BhavBalaRow, type ShadBalaRow, type ShadBhavBalaResult } from "@/domain/shadbala";
import { computeWesternSystem, type WesternPoint } from "@/domain/western";
import { dignityTone } from "@/domain/tone";
import { useChartDetails, useDailyReport, useKpReport, useKpToday } from "@/hooks/useAstro";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences, type ChartStyle } from "@/state/preferences";
import { makeStyles, spacing, useTheme } from "@/theme";
import type { Birth, Chart, ChartDetailsResponse, DailyReport, Dasha, HouseRow, Kundli, PlanetPos, SarvatobhadraReport } from "@/types/api";

type PlanetRow = { name: string; p: PlanetPos; retro: boolean };
type PositionRow = {
  name: string;
  isLagna?: boolean;
  sign: string;
  sign_index: number;
  degree_in_sign: string;
  nakshatra: PlanetPos["nakshatra"];
  house: number;
  chalit_house?: number;
  chandra_house?: number;
  dignity?: string;
  vargas?: Record<string, string>;
  retro: boolean;
};
type ChartKind = "D1" | "Chandra" | "D9";
type ChartView =
  | "all"
  | "lagna_chandra"
  | "d9"
  | "astro_sketch"
  | "prastharashtakvarga"
  | "bhav_aspects"
  | "shodashvarga"
  | "vimshottari"
  | "char"
  | "yogini"
  | "western"
  | "upagraha"
  | "sarvatobhadra"
  | "transit"
  | "chalit"
  | "ashtakavarga"
  | "kp_aspects"
  | "friendship"
  | "shadbala"
  | "lal_kitab"
  | "karakamsa_arudha";

export function ChartTab({
  chart, kundli, dasha, dailyReport, kpReport, chartDetails, sarvatobhadraReport, birthIso, now, initialView = "all",
}: {
  chart: Chart;
  kundli?: Kundli;
  dasha?: Dasha;
  dailyReport?: DailyReport;
  kpReport?: Json;
  chartDetails?: ChartDetailsResponse;
  sarvatobhadraReport?: SarvatobhadraReport;
  birthIso?: string;
  now?: Date;
  initialView?: ChartView;
}) {
  const styles = useStyles();
  const theme = useTheme();
  const { t, T, abbr, lang } = useI18n();
  const style = usePreferences((s) => s.chartStyle);
  const setStyle = usePreferences((s) => s.setChartStyle);
  const [view, setView] = useState<ChartView>(initialView);
  const [avPlanet, setAvPlanet] = useState<BavPlanet>("Sun");
  const [westernStyle, setWesternStyle] = useState<"wheel" | ChartStyle>("wheel");
  const needsDetails =
    !chartDetails &&
    !!kundli &&
    (view === "western" ||
      view === "upagraha" ||
      view === "transit" ||
      view === "char" ||
      view === "yogini" ||
      view === "lal_kitab" ||
      view === "kp_aspects" ||
      view === "shadbala" ||
      view === "astro_sketch");
  const detailsQuery = useChartDetails(kundli ?? null, lang, needsDetails);
  const details = chartDetails ?? detailsQuery.data;
  const retro = useMemo(() => retrogrades(chart), [chart]);
  const ashtak = useMemo(() => computeAshtakavarga(chart), [chart]);
  const bhavAspects = useMemo(() => computeBhavMadhyaAspects(chart), [chart]);
  const chalit = useMemo(() => computeChalit(chart), [chart]);
  const friendshipRows = useMemo(() => computeFriendshipTable(chart), [chart]);
  const shadBhav = useMemo(() => computeShadBhavBala(chart, birthIso), [chart, birthIso]);
  const lkChart = useMemo(() => computeLalKitabChart(chart), [chart]);
  const jaiminiCharts = useMemo(() => computeJaiminiCharts(chart), [chart]);
  const effectiveBirth = birthIso ?? kundli?.datetime_local ?? dasha?.mahadashas[0]?.start ?? "2000-01-01T00:00:00";
  const charDasha = useMemo(() => {
    if (view !== "all" && view !== "char") return null;
    const apiChara = details?.chara as { mahadashas?: Dasha["mahadashas"]; birth_dasha?: Dasha["birth_dasha"]; current?: string[] } | undefined;
    if (apiChara?.mahadashas?.length) return apiChara as Dasha;
    return buildCharDasha(chart, effectiveBirth, now);
  }, [view, details?.chara, chart, effectiveBirth, now]);
  const yoginiDasha = useMemo(() => {
    if (view !== "all" && view !== "yogini") return null;
    const apiYogini = details?.yogini as { mahadashas?: Dasha["mahadashas"]; birth_dasha?: Dasha["birth_dasha"]; current?: string[] } | undefined;
    if (apiYogini?.mahadashas?.length) return apiYogini as Dasha;
    return buildYoginiDasha(chart.planets.Moon?.longitude ?? 0, effectiveBirth, now);
  }, [view, details?.yogini, chart.planets.Moon?.longitude, effectiveBirth, now]);
  const western = useMemo(() => computeWesternSystem(chart), [chart]);
  const hasTransitSource = Boolean(dailyReport || kundli);
  const showTransit = hasTransitSource && (view === "all" || view === "transit");
  const hasKpSource = Boolean(kpReport || kundli);
  const showKpAspects = hasKpSource && (view === "all" || view === "kp_aspects");
  const mark = lang === "en" ? "ᴿ" : "(व)";
  const d1 = useMemo(() => placementsFor(chart, "D1"), [chart]);
  const chandra = useMemo(() => placementsFor(chart, "Chandra"), [chart]);
  const d9 = useMemo(() => placementsFor(chart, "D9"), [chart]);
  const signShort = useCallback((s: string) => (lang === "en" ? s.slice(0, 3) : T(s)), [lang, T]);
  const d1Labels = useMemo(() => labelsBySign(d1.planets, abbr, retro, mark), [d1.planets, abbr, retro, mark]);
  const chandraLabels = useMemo(() => labelsBySign(chandra.planets, abbr, retro, mark), [chandra.planets, abbr, retro, mark]);
  const d9Labels = useMemo(() => labelsBySign(d9.planets, abbr, {}, mark), [d9.planets, abbr, mark]);
  const lkLabels = useMemo(
    () => labelsBySign(lkChart.chartPlacements, abbr, retro, mark),
    [lkChart.chartPlacements, abbr, retro, mark],
  );
  const chalitLabels = useMemo(
    () => labelsBySign(chalit.chartPlacements, abbr, retro, mark),
    [chalit.chartPlacements, abbr, retro, mark],
  );
  const shodashItems = useMemo(() => {
    if (view !== "all" && view !== "shodashvarga") return [];
    return SHODASHVARGA_CHARTS.filter((v) => v === "D1" || Boolean(chart.vargas[v])).map((v) => {
      const pl = placementsFor(chart, v);
      return {
        v,
        lagna: pl.lagna,
        bySign: labelsBySign(pl.planets, abbr, v === "D1" ? retro : {}, mark),
      };
    });
  }, [view, chart, abbr, retro, mark]);
  const moon = chart.planets.Moon;
  const ds = chart.doshas;
  const rows = useMemo<PlanetRow[]>(
    () => Object.entries(chart.planets).map(([name, p]) => ({ name, p, retro: retro[name] })),
    [chart.planets, retro],
  );

  const positionRows = useMemo<PositionRow[]>(() => {
    const l = chart.lagna;
    const lagnaRow: PositionRow = {
      name: "Lagna",
      isLagna: true,
      sign: l.sign,
      sign_index: l.sign_index,
      degree_in_sign: l.degree_in_sign,
      nakshatra: l.nakshatra,
      house: l.house ?? 1,
      chalit_house: l.chalit_house ?? 1,
      chandra_house: l.chandra_house,
      vargas: l.vargas,
      retro: false,
    };
    return [
      lagnaRow,
      ...rows.map((r) => ({
        name: r.name,
        sign: r.p.sign,
        sign_index: r.p.sign_index,
        degree_in_sign: r.p.degree_in_sign,
        nakshatra: r.p.nakshatra,
        house: r.p.house,
        chalit_house: r.p.chalit_house,
        chandra_house: r.p.chandra_house,
        dignity: r.p.dignity,
        vargas: r.p.vargas,
        retro: r.retro,
      })),
    ];
  }, [chart.lagna, rows]);

  const planetCols = useMemo<Column<PositionRow>[]>(() => [
    {
      key: "g",
      label: t("graha"),
      width: 108,
      render: (r) => (
        <View style={styles.grahaCell}>
          <Text style={styles.b}>{T(r.name)}</Text>
          {r.retro ? (
            <View style={styles.retroBadge}>
              <Text style={styles.retroText}>{lang === "hi" ? "व" : "R"}</Text>
            </View>
          ) : null}
        </View>
      ),
    },
    { key: "s", label: t("sign"), width: 108, render: (r) => T(r.sign) },
    { key: "deg", label: t("degree"), width: 92, render: (r) => r.degree_in_sign },
    { key: "n", label: t("nakshatra"), width: 150, render: (r) => `${T(r.nakshatra.name)} (${r.nakshatra.pada})` },
    { key: "nl", label: lang === "hi" ? "नक्षत्र स्वामी" : "Nak. lord", width: 94, render: (r) => (r.nakshatra.lord ? T(r.nakshatra.lord) : "—") },
    { key: "h", label: t("house"), width: 68, render: (r) => String(r.house) },
    {
      key: "ch",
      label: lang === "hi" ? "चलित भाव" : "Chalit House",
      width: 96,
      render: (r) => <Text style={styles.b}>{typeof r.chalit_house === "number" ? String(r.chalit_house) : "—"}</Text>,
    },
    {
      key: "chh",
      label: lang === "hi" ? "चंद्र भाव" : "Chandra House",
      width: 108,
      render: (r) => {
        if (typeof r.chandra_house === "number") return String(r.chandra_house);
        const moonIdx = chart.planets.Moon?.sign_index;
        return typeof moonIdx === "number" ? String(((r.sign_index - moonIdx + 12) % 12) + 1) : "—";
      },
    },
    {
      key: "d",
      label: t("dignity"),
      width: 114,
      render: (r) => {
        if (r.isLagna || !r.dignity) return null;
        return r.dignity === "n/a" ? "—" : <Chip tone={dignityTone(r.dignity)} label={T(r.dignity)} />;
      },
    },
    {
      key: "d9",
      label: "D9",
      width: 98,
      render: (r) => {
        const v = r.isLagna ? (chart.vargas?.D9?.lagna ?? r.vargas?.D9) : (chart.vargas?.D9?.planets?.[r.name] ?? r.vargas?.D9);
        return v ? T(v) : "—";
      },
    },
    {
      key: "d10",
      label: "D10",
      width: 98,
      render: (r) => {
        const v = r.isLagna ? (chart.vargas?.D10?.lagna ?? r.vargas?.D10) : (chart.vargas?.D10?.planets?.[r.name] ?? r.vargas?.D10);
        return v ? T(v) : "—";
      },
    },
  ], [t, T, lang, styles.b, styles.grahaCell, styles.retroBadge, styles.retroText, chart.vargas, chart.planets.Moon?.sign_index]);

  const houseCols = useMemo<Column<HouseRow>[]>(() => [
    { key: "h", label: t("house"), width: 64, render: (h) => String(h.house) },
    { key: "s", label: t("sign"), width: 108, render: (h) => T(h.sign) },
    { key: "l", label: t("lord"), width: 92, render: (h) => T(h.lord) },
    { key: "o", label: t("occupants"), width: 140, render: (h) => h.planets.map(T).join(", ") || "—" },
  ], [t, T]);

  const buildAshtakCols = useCallback((binary: boolean): Column<PrastharaRow>[] => {
    const rowLabel = (k: PrastharaRow["contributor"]) =>
      k === "Total" ? t("av_total") : k === "SAV" ? t("av_sav") : k === "Lagna" ? t("lagna") : T(k);
    return [
      {
        key: "c",
        label: t("graha"),
        width: 86,
        render: (r) => <Text style={r.isSummary ? styles.b : styles.cellText}>{rowLabel(r.contributor)}</Text>,
      },
      ...ashtak.signs.map((s, idx) => ({
        key: s,
        label: `${idx + 1} ${signShort(s)}`,
        width: 54,
        render: (r: PrastharaRow) => {
          const val = r.cells[idx];
          const tone = r.isSummary
            ? styles.b
            : binary
              ? val === 1 ? [styles.b, { color: theme.colors.accent }] : styles.muted
              : val >= 5
                ? [styles.b, { color: theme.colors.good }]
                : val <= 2
                  ? styles.muted
                  : styles.cellText;
          return <Text style={tone}>{String(val)}</Text>;
        },
      })),
      {
        key: "tot",
        label: t("av_total"),
        width: 58,
        render: (r) => <Text style={styles.b}>{String(r.total)}</Text>,
      },
    ];
  }, [ashtak.signs, t, T, signShort, styles.b, styles.cellText, styles.muted, theme.colors.accent, theme.colors.good]);

  const prastharaCols = useMemo(() => buildAshtakCols(true), [buildAshtakCols]);
  const ashtakCols = useMemo(() => buildAshtakCols(false), [buildAshtakCols]);
  const showPrasthara = view === "all" || view === "prastharashtakvarga";
  const showAshtak = view === "all" || view === "ashtakavarga";
  const showFriendship = view === "all" || view === "friendship";
  const showShadbala = view === "all" || view === "shadbala";
  const showLalKitab = view === "all" || view === "lal_kitab";
  const showKarakamsaArudha = view === "all" || view === "karakamsa_arudha";
  const showBhavAspects = view === "all" || view === "bhav_aspects";
  const showShodashvarga = view === "all" || view === "shodashvarga";
  const showVimshottari = !!dasha && (view === "all" || view === "vimshottari");
  const showChar = view === "all" || view === "char";
  const showYogini = view === "yogini" || (view === "all" && Boolean(details?.yogini));
  const showAstroSketch = view === "astro_sketch" || (view === "all" && Boolean(details));
  const showUpagraha = view === "upagraha" || (view === "all" && Boolean(details?.upagraha));
  const showSarvatobhadra = view === "sarvatobhadra";
  const showWestern = view === "all" || view === "western";
  const showChalit = view === "all" || view === "chalit";
  const showCharts = view === "all" || view === "lagna_chandra" || view === "d9";

  const chalitCols = useMemo<Column<ChalitBhavRow>[]>(() => [
    { key: "h", label: t("house"), width: 52, render: (r) => <Text style={styles.b}>{String(r.house)}</Text> },
    {
      key: "sb",
      label: t("chalit_begin"),
      width: 112,
      render: (r) => (
        <View>
          <Text style={styles.cellText}>{T(r.startSign)}</Text>
          <Text variant="small">{r.startDeg}</Text>
        </View>
      ),
    },
    {
      key: "sm",
      label: t("bhav_madhya"),
      width: 112,
      render: (r) => (
        <View>
          <Text style={styles.b}>{T(r.midSign)}</Text>
          <Text variant="small">{r.midDeg}</Text>
        </View>
      ),
    },
    {
      key: "se",
      label: t("chalit_end"),
      width: 112,
      render: (r) => (
        <View>
          <Text style={styles.cellText}>{T(r.endSign)}</Text>
          <Text variant="small">{r.endDeg}</Text>
        </View>
      ),
    },
    {
      key: "o",
      label: t("occupants"),
      width: 140,
      render: (r) => r.planets.map(T).join(", ") || "—",
    },
  ], [t, T, styles.b, styles.cellText]);

  const westernPlanetCols = useMemo<Column<WesternPoint>[]>(() => [
    { key: "g", label: t("graha"), width: 112, render: (r) => <Text style={styles.b}>{T(r.name)}</Text> },
    { key: "s", label: t("sign"), width: 108, render: (r) => T(r.sign) },
    { key: "deg", label: t("degree"), width: 98, render: (r) => r.degreeInSign },
    { key: "h", label: t("house"), width: 64, render: (r) => String(r.house) },
    {
      key: "em",
      label: lang === "hi" ? "तत्व / गुण" : "Element / Mode",
      width: 150,
      render: (r) => `${t(`elem_${r.element}`)} · ${t(`mod_${r.modality}`)}`,
    },
    {
      key: "st",
      label: t("status"),
      width: 114,
      render: (r) => (
        <Chip
          tone={r.retrograde ? "mixed" : "good"}
          label={r.retrograde ? (lang === "hi" ? "वक्री" : "Retrograde") : (lang === "hi" ? "मार्गी" : "Direct")}
        />
      ),
    },
  ], [t, T, lang, styles.b]);

  type BhavAspectFlatRow = {
    key: string;
    house: number;
    midpoint: string;
    planet: string;
    planetSign: string;
    aspect: string;
    orb: string;
    tone: "good" | "bad" | "mixed" | "neutral" | "accent";
    status: string;
  };

  const bhavAspectFlatRows = useMemo<BhavAspectFlatRow[]>(() => {
    const out: BhavAspectFlatRow[] = [];
    for (const r of bhavAspects) {
      const midpoint = `${T(r.sign)} ${r.degreeInSign}`;
      for (const a of r.orbAspects) {
        const p = chart.planets[a.planet];
        out.push({
          key: `${r.house}-orb-${a.planet}-${a.aspectKey}`,
          house: r.house,
          midpoint,
          planet: a.planet,
          planetSign: p ? `${T(p.sign)} (House ${p.house})` : "—",
          aspect: t(a.aspectKey),
          orb: a.orbText,
          tone: a.tone,
          status: a.tone === "good" ? "favorable" : a.tone === "bad" ? "challenging" : a.tone === "mixed" ? "mixed" : "neutral",
        });
      }
      for (const d of r.vedicDrishti) {
        const p = chart.planets[d.planet];
        out.push({
          key: `${r.house}-vd-${d.planet}`,
          house: r.house,
          midpoint,
          planet: d.planet,
          planetSign: p ? `${T(p.sign)} (House ${p.house})` : "—",
          aspect: "Vedic Drishti",
          orb: "—",
          tone: "mixed",
          status: "mixed",
        });
      }
    }
    return out;
  }, [bhavAspects, chart.planets, t, T]);

  const bhavAspectCols = useMemo<Column<BhavAspectFlatRow>[]>(() => [
    { key: "h", label: t("house"), width: 52, render: (r) => <Text style={styles.b}>{String(r.house)}</Text> },
    { key: "bm", label: "Midpoint (Madhya)", width: 150, render: (r) => r.midpoint },
    { key: "g", label: t("graha"), width: 92, render: (r) => <Text style={styles.b}>{T(r.planet)}</Text> },
    { key: "s", label: t("sign"), width: 145, render: (r) => r.planetSign },
    { key: "a", label: "Aspect", width: 112, render: (r) => r.aspect },
    { key: "o", label: "Orb", width: 88, render: (r) => r.orb },
    { key: "st", label: "Status", width: 112, render: (r) => <Chip tone={r.tone} label={r.status} /> },
  ], [t, T, styles.b]);

  return (
    <View testID="chart-tab">
      <StatRow>
        <Stat label={t("lagna")} value={`${T(chart.lagna.sign)} ${chart.lagna.degree_in_sign}`} />
        <Stat label={t("moon_sign")} value={T(moon.sign)} />
        <Stat label={t("nakshatra")} value={`${T(moon.nakshatra.name)} · ${t("pada")} ${moon.nakshatra.pada}`} />
        <Stat label={`${t("ayanamsa")} (${chart.ayanamsa.name})`} value={chart.ayanamsa.dms} />
        <Stat label={t("doshas")}>
          <View style={styles.chips}>
            {ds.manglik.present && <Chip tone="bad" label={t("manglik")} />}
            {ds.kaal_sarp.present && <Chip tone="bad" label={t("kaal_sarp")} />}
            {!ds.manglik.present && !ds.kaal_sarp.present && <Chip tone="good" label={t("none")} />}
          </View>
        </Stat>
      </StatRow>
      <SegmentedControl testID="chart-style" value={style} onChange={setStyle}
        segments={[
          { value: "north", label: t("north") },
          { value: "south", label: t("south") },
          { value: "east", label: t("east") },
        ]} />
      <SegmentedControl testID="chart-view" value={view} onChange={setView} scroll
        segments={[
          // { value: "all", label: t("chart_all") },
          { value: "lagna_chandra", label: t("chart_lagna_chandra") },
          { value: "chalit", label: t("chart_chalit") },
          { value: "prastharashtakvarga", label: t("chart_prasthara") },
          { value: "ashtakavarga", label: t("chart_ashtakavarga") },
          { value: "bhav_aspects", label: t("chart_bhav_aspects") },
          ...(hasKpSource ? [{ value: "kp_aspects" as const, label: t("kp_cusp_aspects") }] : []),
          { value: "shodashvarga", label: t("chart_shodashvarga") },
          { value: "friendship", label: t("chart_friendship") },
          ...(dasha ? [{ value: "vimshottari" as const, label: t("chart_vimshottari") }] : []),
          { value: "shadbala", label: t("chart_shadbala") },
          { value: "char", label: t("dasha_char") },
          { value: "yogini", label: t("dasha_yogini") },
          { value: "western", label: t("chart_western") },
          { value: "astro_sketch", label: t("chart_astro_sketch") },
          { value: "upagraha", label: t("chart_upagraha") },
          { value: "sarvatobhadra", label: t("chart_sarvatobhadra") },
          ...(hasTransitSource ? [{ value: "transit" as const, label: t("chart_transit_today") }] : []),
          { value: "lal_kitab", label: t("chart_lal_kitab") },
          { value: "karakamsa_arudha", label: t("chart_karakamsa_arudha") },
          { value: "d9", label: t("chart_d9") },
        ]} />
      {showCharts && (() => {
        const stripDivisionPrefix = (label: string) => label.replace(/^D\d+\s*[·.\-]\s*/i, "");
        const chartMap: Record<ChartKind, {
          title: string;
          lagna: number;
          ascLabel: string;
          centreLabel: string;
          bySign: string[][];
        }> = {
          D1: { title: stripDivisionPrefix(t("d1")), lagna: d1.lagna, ascLabel: t("asc"), centreLabel: t("rashi"), bySign: d1Labels },
          Chandra: { title: t("chandra"), lagna: chandra.lagna, ascLabel: t("chandra_short"), centreLabel: t("chandra_short"), bySign: chandraLabels },
          D9: { title: stripDivisionPrefix(t("d9")), lagna: d9.lagna, ascLabel: t("asc"), centreLabel: t("rashi"), bySign: d9Labels },
        };
        const visible: ChartKind[] =
          view === "lagna_chandra" ? ["D1", "Chandra", "D9"] : view === "d9" ? ["D9"] : ["D1", "Chandra", "D9"];
        return visible.map((kind) => {
          const cfg = chartMap[kind];
          return (
            <Card key={kind} title={cfg.title}>
              <KundliChart testID={`chart-${kind}`} variant={style} lagna={cfg.lagna}
                ascLabel={cfg.ascLabel} centreLabel={cfg.centreLabel}
                signLabel={signShort}
                bySign={cfg.bySign} />
            </Card>
          );
        });
      })()}
      {showAshtak && (
        <View testID="ashtakavarga-section">
          <Section title={t("chart_ashtakavarga")}>
            <Card title="Sarvashtakavarga – bindus per sign">
              <KundliChart
                testID="chart-sav"
                variant={style}
                lagna={d1.lagna}
                ascLabel={t("asc")}
                centreLabel="SAV"
                signLabel={signShort}
                bySign={ashtak.sav.map((v) => [String(v)])}
              />
            </Card>
            <DataTable scroll columns={ashtakCols} rows={ashtak.summary}
              rowKey={(r) => r.contributor} highlight={(r) => Boolean(r.isSummary)} />
            <Section title="Houses (whole sign)">
              <DataTable
                scroll
                columns={[
                  { key: "h", label: t("house"), width: 64, render: (h) => <Text style={styles.b}>{String(h.house)}</Text> },
                  { key: "s", label: t("sign"), width: 108, render: (h) => T(h.sign) },
                  { key: "l", label: t("lord"), width: 100, render: (h) => T(h.lord) },
                  { key: "b", label: "SAV Bindus", width: 96, render: (h) => <Text style={styles.b}>{String(h.bindus)}</Text> },
                  {
                    key: "st",
                    label: "Status",
                    width: 140,
                    render: (h) => (
                      <Chip
                        tone={h.bindus >= 30 ? "good" : h.bindus >= 25 ? "mixed" : "bad"}
                        label={h.bindus >= 30 ? "Strong (≥30)" : h.bindus >= 25 ? "Balanced (25–29)" : "Weak (<25)"}
                      />
                    ),
                  },
                ]}
                rows={chart.houses.map((h) => ({
                  house: h.house,
                  sign: h.sign,
                  lord: h.lord,
                  bindus: ashtak.sav[(d1.lagna + h.house - 1) % 12] ?? 0,
                }))}
                rowKey={(h) => String(h.house)}
              />
            </Section>
          </Section>
        </View>
      )}
      {showFriendship && <ChartFriendshipSection rows={friendshipRows} />}
      {showShadbala && <ChartShadbalaSection res={shadBhav} />}
      {showLalKitab && <ChartLalKitabSection data={lkChart} style={style} bySign={lkLabels} signLabel={signShort} birthIso={birthIso} />}
      {showKarakamsaArudha && (
        <ChartKarakamsaArudhaSection
          data={jaiminiCharts}
          style={style}
          retro={retro}
          mark={mark}
          signLabel={signShort}
        />
      )}
      {showPrasthara && (
        <View testID="prastharashtakvarga-section">
          <Section title={t("prastharashtakvarga")}>
            <SegmentedControl scroll testID="prasthara-planet" value={avPlanet} onChange={setAvPlanet}
              segments={BAV_PLANETS.map((p) => ({ value: p, label: T(p) }))} />
            <DataTable scroll columns={prastharaCols} rows={ashtak.prasthara[avPlanet]}
              rowKey={(r) => r.contributor} highlight={(r) => r.contributor === "Total"} />
          </Section>
        </View>
      )}
      {showBhavAspects && (
        <View testID="bhav-aspects-section">
          <Section title={t("bhav_aspects_title")}>
            <DataTable scroll columns={bhavAspectCols} rows={bhavAspectFlatRows} rowKey={(r) => r.key} />
          </Section>
        </View>
      )}
      {showKpAspects && (
        <ChartKpAspectsSection kundli={kundli} kpReport={kpReport} />
      )}
      {showShodashvarga && (
        <View testID="shodashvarga-section">
          <Section title={t("shodashvarga_title")}>
            <View testID="shodashvarga-list">
              {shodashItems.map(({ v, lagna, bySign }) => (
                <Card key={v} title={`${v} · ${t(`varga_${v.toLowerCase()}`)}`}>
                  <KundliChart testID={`shodash-${v}`} variant={style} lagna={lagna}
                    ascLabel={t("asc")} centreLabel={v}
                    signLabel={signShort}
                    bySign={bySign} />
                </Card>
              ))}
            </View>
            <View testID="chart-vargas-all-table">
              <Section title={t("vargas_all")}>
                <DataTable
                  scroll
                  columns={[
                    { key: "g", label: t("graha"), width: 88, render: (r: { planet: string }) => <Text style={styles.b}>{r.planet === "Lagna" ? t("asc") : T(r.planet)}</Text> },
                    ...SHODASHVARGA_CHARTS.map((v) => ({
                      key: v,
                      label: v,
                      subLabel: t(`varga_${v.toLowerCase()}`).replace(/\s*\([^)]*\)/g, "").trim(),
                      width: 108,
                      render: (r: { planet: string }) => {
                        const sign = v === "D1"
                          ? (r.planet === "Lagna" ? chart.lagna.sign : chart.planets[r.planet]?.sign)
                          : (r.planet === "Lagna" ? chart.vargas?.[v]?.lagna : chart.vargas?.[v]?.planets?.[r.planet]);
                        return sign ? signShort(sign) : "—";
                      },
                    })),
                  ]}
                  rows={["Lagna", "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"].map((planet) => ({ planet }))}
                  rowKey={(r) => r.planet}
                />
              </Section>
            </View>
          </Section>
        </View>
      )}
      {showVimshottari && dasha && (
        <View testID="vimshottari-section">
          <Section title={t("chart_vimshottari")}>
            <DashaTreeView dasha={dasha} now={now} testIDPrefix="vimshottari" />
          </Section>
        </View>
      )}
      {showChar && charDasha && (
        <View testID="char-dasha-section">
          <Section title={t("dasha_char")}>
            <DashaTreeView dasha={charDasha} now={now} testIDPrefix="char-dasha" />
          </Section>
        </View>
      )}
      {showYogini && yoginiDasha && (
        <View testID="yogini-dasha-section">
          <Section title={t("dasha_yogini")}>
            <DashaTreeView dasha={yoginiDasha} now={now} testIDPrefix="yogini-dasha" />
          </Section>
        </View>
      )}
      {showAstroSketch && (
        <ChartAstroSketchSection
          chart={chart}
          shadBhav={shadBhav}
          savRow={ashtak.sav}
          western={western}
          style={style}
          d1={{ lagna: d1.lagna, bySign: d1Labels }}
          d9={{ lagna: d9.lagna, bySign: d9Labels }}
          abbr={abbr}
          signShort={signShort}
        />
      )}
      {showUpagraha && (
        <ChartUpagrahaSection
          upagraha={details?.upagraha}
          d1={d1}
          moonLagna={chandra.lagna}
          d1BySign={d1Labels}
          style={style}
          signLabel={signShort}
          loading={detailsQuery.isLoading}
        />
      )}
      {showSarvatobhadra && (
        <SarvatobhadraView kundli={kundli} report={sarvatobhadraReport} />
      )}
      {showWestern && (() => {
        type ApiAngle = { sign?: string; sign_index?: number; degree?: string; degree_in_sign?: string; longitude?: number };
        type ApiPlanet = {
          longitude?: number;
          sign?: string;
          sign_index?: number;
          degree_in_sign?: string;
          degree?: string;
          house?: number;
          element?: string;
          modality?: string;
          retrograde?: boolean;
          name?: string;
          planet?: string;
        };
        type ApiCusp = {
          house?: number;
          sign?: string;
          degree?: string;
          degree_in_sign?: string;
          longitude?: number;
          lord?: string;
          planets?: string[];
        };
        type ApiAspect = WesternWheelAspect & {
          orb_dms?: string;
          orbText?: string;
          aspectKey?: string;
          tone?: "good" | "bad" | "mixed" | "neutral" | "accent";
        };
        const apiW = details?.western as {
          zodiac?: string;
          house_system?: string;
          ascendant?: ApiAngle;
          mc?: ApiAngle;
          dc?: ApiAngle;
          ic?: ApiAngle;
          angles?: Record<string, ApiAngle>;
          planets?: ApiPlanet[] | Record<string, ApiPlanet>;
          cusps?: (number | ApiCusp)[];
          aspects?: ApiAspect[];
          elements?: Record<"Fire" | "Earth" | "Air" | "Water", number>;
          modalities?: Record<"Cardinal" | "Fixed" | "Mutable", number>;
          hemispheres?: Record<string, number>;
          dominant_element?: string;
          dominant_modality?: string;
        } | undefined;

        if (!apiW && kundli && detailsQuery.isLoading) {
          return (
            <View testID="western-section">
              <Section title={t("chart_western")}>
                <SkeletonCards count={2} />
              </Section>
            </View>
          );
        }

        const ascObj = apiW?.ascendant ?? apiW?.angles?.ASC;
        const dcObj = apiW?.dc ?? apiW?.angles?.DC;
        const mcObj = apiW?.mc ?? apiW?.angles?.MC;
        const icObj = apiW?.ic ?? apiW?.angles?.IC;
        const ascSign = ascObj?.sign ?? western.ascendant.sign;
        const ascSignIdx = typeof ascObj?.sign_index === "number"
          ? Math.max(0, (ascObj.sign_index - 1) % 12)
          : Math.max(0, signIndex(ascSign));
        const ascDeg = ascObj?.degree ?? ascObj?.degree_in_sign ?? western.ascendant.degreeInSign;
        const ascLon = Number(ascObj?.longitude ?? western.ascendant.longitude);

        const toPoint = (name: string, p: ApiPlanet): WesternPoint => {
          const signName = String(p.sign ?? "Aries");
          return {
            name,
            longitude: Number(p.longitude ?? 0),
            sign: signName,
            signIndex: typeof p.sign_index === "number"
              ? Math.max(0, (p.sign_index - 1) % 12)
              : Math.max(0, signIndex(signName)),
            degreeInSign: String(p.degree_in_sign ?? p.degree ?? ""),
            house: Number(p.house ?? 1),
            retrograde: Boolean(p.retrograde),
            element: (p.element ?? "Fire") as WesternPoint["element"],
            modality: (p.modality ?? "Cardinal") as WesternPoint["modality"],
          };
        };

        const wheelPlanets: WesternPoint[] = Array.isArray(apiW?.planets)
          ? apiW.planets.map((p) => toPoint(String(p.planet ?? p.name ?? ""), p))
          : apiW?.planets && typeof apiW.planets === "object" && Object.keys(apiW.planets).length > 0
            ? Object.entries(apiW.planets).map(([name, p]) => toPoint(name, p))
            : western.planets;

        const wheelCusps = Array.isArray(apiW?.cusps) && apiW.cusps.length === 12
          ? apiW.cusps.map((c) => (typeof c === "number" ? c : Number(c?.longitude ?? 0)))
          : undefined;

        const anglesForWheel: Record<string, { longitude?: number; sign?: string }> = {
          ...(apiW?.angles ?? {}),
          ...(ascObj ? { ASC: ascObj } : {}),
          ...(dcObj ? { DC: dcObj } : {}),
          ...(mcObj ? { MC: mcObj } : {}),
          ...(icObj ? { IC: icObj } : {}),
        };

        const wheelAspects: ApiAspect[] = apiW?.aspects?.length ? apiW.aspects : western.aspects;

        const elements = apiW?.elements ?? western.elements;
        const modalities = apiW?.modalities ?? western.modalities;
        const elSum = (["Fire", "Earth", "Air", "Water"] as const).reduce((acc, k) => acc + (elements[k] ?? 0), 0) || 1;
        const modSum = (["Cardinal", "Fixed", "Mutable"] as const).reduce((acc, k) => acc + (modalities[k] ?? 0), 0) || 1;
        const domEl = apiW?.dominant_element
          ?? (["Fire", "Earth", "Air", "Water"] as const).reduce((a, b) => (elements[b] > elements[a] ? b : a), "Fire");
        const domMod = apiW?.dominant_modality
          ?? (["Cardinal", "Fixed", "Mutable"] as const).reduce((a, b) => (modalities[b] > modalities[a] ? b : a), "Cardinal");

        const hemi = apiW?.hemispheres;
        const eastCnt = hemi?.eastern ?? hemi?.east ?? wheelPlanets.filter((p) => [10, 11, 12, 1, 2, 3].includes(p.house)).length;
        const westCnt = hemi?.western ?? hemi?.west ?? wheelPlanets.filter((p) => [4, 5, 6, 7, 8, 9].includes(p.house)).length;
        const northCnt = hemi?.northern ?? hemi?.north ?? wheelPlanets.filter((p) => [1, 2, 3, 4, 5, 6].includes(p.house)).length;
        const southCnt = hemi?.southern ?? hemi?.south ?? wheelPlanets.filter((p) => [7, 8, 9, 10, 11, 12].includes(p.house)).length;

        const wBySign: string[][] = Array.from({ length: 12 }, () => []);
        for (const p of wheelPlanets) {
          wBySign[p.signIndex].push(`${abbr(p.name)}${p.retrograde ? mark : ""}`);
        }

        const cuspRows = Array.isArray(apiW?.cusps) && apiW.cusps.length > 0 && typeof apiW.cusps[0] === "object"
          ? (apiW.cusps as ApiCusp[]).map((cs, idx) => ({
              house: Number(cs.house ?? idx + 1),
              sign: String(cs.sign ?? "Aries"),
              degree: String(cs.degree ?? cs.degree_in_sign ?? ""),
              lord: String(cs.lord ?? ""),
              planets: Array.isArray(cs.planets) ? cs.planets : [],
            }))
          : chalit.rows.map((r) => ({
              house: r.house,
              sign: r.midSign,
              degree: r.midDeg,
              lord: chart.houses[r.house - 1]?.lord ?? "",
              planets: wheelPlanets.filter((p) => p.house === r.house).map((p) => p.name),
            }));

        const aspectToneOf = (a: ApiAspect): "good" | "bad" | "mixed" | "neutral" | "accent" => {
          if (a.tone) return a.tone;
          const n = String(a.nature ?? "").toLowerCase();
          if (n === "harmonious" || n === "favorable") return "good";
          if (n === "challenging") return "bad";
          if (n === "mixed") return "mixed";
          return "neutral";
        };

        const aspectRows = wheelAspects.map((a, idx) => {
          const p1 = a.planet1 ?? a.planetA ?? a.planet_a ?? "";
          const p2 = a.planet2 ?? a.planetB ?? a.planet_b ?? "";
          const tone = aspectToneOf(a);
          const aspLabel = a.aspect ? a.aspect : a.aspectKey ? t(a.aspectKey) : "—";
          const natLabel = a.nature ?? (tone === "good" ? "favorable" : tone === "bad" ? "challenging" : tone === "mixed" ? "mixed" : "neutral");
          return {
            key: `${p1}-${aspLabel}-${p2}-${idx}`,
            p1,
            aspect: aspLabel,
            p2,
            orb: a.orb_dms ?? a.orbText ?? (typeof a.orb === "number" ? `${a.orb.toFixed(2)}°` : "—"),
            tone,
            nature: natLabel,
          };
        });

        const renderBar = (label: string, count: number, total: number) => {
          const pct = Math.round((count / total) * 100);
          return (
            <View key={label} style={{ gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text variant="small">{label}</Text>
                <Text variant="small" style={styles.b}>{`${count} (${pct}%)`}</Text>
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: "#EFE6DE", overflow: "hidden" }}>
                <View style={{ height: 6, width: `${pct}%`, backgroundColor: "#8C2D19", borderRadius: 3 }} />
              </View>
            </View>
          );
        };

        return (
          <View testID="western-section">
            <Section title={t("chart_western")}>
              <StatRow>
                <Stat label="ASC / DC" value={`${T(ascSign)} ${ascDeg}`}>
                  {dcObj?.sign ? (
                    <Text variant="small">{`DC: ${T(dcObj.sign)} ${dcObj.degree ?? dcObj.degree_in_sign ?? ""}`}</Text>
                  ) : null}
                </Stat>
                <Stat
                  label="MC / IC"
                  value={mcObj?.sign ? `${T(mcObj.sign)} ${mcObj.degree ?? mcObj.degree_in_sign ?? ""}` : "—"}
                >
                  {icObj?.sign ? (
                    <Text variant="small">{`IC: ${T(icObj.sign)} ${icObj.degree ?? icObj.degree_in_sign ?? ""}`}</Text>
                  ) : null}
                </Stat>
                <Stat label="Zodiac / Houses" value={apiW?.zodiac ?? "Tropical (Sayana)"}>
                  <Text variant="small">{apiW?.house_system ?? "Placidus"}</Text>
                </Stat>
                <Stat label="Dominant Element / Mode" value={domEl}>
                  <Text variant="small">{domMod}</Text>
                </Stat>
              </StatRow>

              <SegmentedControl<"wheel" | ChartStyle>
                testID="western-chart-style"
                scroll
                value={westernStyle}
                onChange={setWesternStyle}
                segments={[
                  { value: "wheel", label: t("western_wheel") },
                  { value: "north", label: t("north") },
                  { value: "south", label: t("south") },
                  { value: "east", label: t("east") },
                ]}
              />

              {westernStyle === "wheel" ? (
                <Card title={t("western_wheel")}>
                  <WesternWheel
                    testID="western-wheel"
                    ascLongitude={ascLon}
                    planets={wheelPlanets}
                    cusps={wheelCusps}
                    angles={anglesForWheel}
                    aspects={wheelAspects}
                    ascLabel={t("asc")}
                    centreLabel={t("western_tropical")}
                    abbr={abbr}
                    signLabel={(i) => signShort(SIGNS[i])}
                    retroMark={mark}
                  />
                  <View style={[styles.chips, { marginTop: 10, justifyContent: "center" }]}>
                    <Chip tone="good" label="Trine 120°" />
                    <Chip tone="accent" label="Sextile 60°" />
                    <Chip tone="bad" label="Square 90° / Opp 180°" />
                    <Chip tone="mixed" label="Conjunction 0°" />
                  </View>
                </Card>
              ) : (
                <Card title={t("chart_western")}>
                  <KundliChart
                    testID="western-kundli"
                    variant={westernStyle}
                    lagna={ascSignIdx}
                    ascLabel={t("asc")}
                    centreLabel="Sayana"
                    signLabel={signShort}
                    bySign={wBySign}
                  />
                </Card>
              )}

              <Card title="Element Balance">
                <View style={{ gap: 10 }}>
                  {(["Fire", "Earth", "Air", "Water"] as const).map((el) => renderBar(t(`elem_${el}`), elements[el] ?? 0, elSum))}
                </View>
              </Card>
              <Card title="Modality & Hemisphere Emphasis">
                <View style={{ gap: 10 }}>
                  {(["Cardinal", "Fixed", "Mutable"] as const).map((md) => renderBar(t(`mod_${md}`), modalities[md] ?? 0, modSum))}
                  <Text variant="small" style={styles.muted}>
                    {`East ${eastCnt} / West ${westCnt} · North (Below) ${northCnt} / South (Above) ${southCnt}`}
                  </Text>
                </View>
              </Card>

              <Section title={t("positions")}>
                <DataTable scroll columns={westernPlanetCols} rows={wheelPlanets} rowKey={(r) => r.name} />
              </Section>

              <Section title={t("bhava_cusps")}>
                <DataTable
                  scroll
                  columns={[
                    { key: "h", label: t("house"), width: 64, render: (r) => String(r.house) },
                    { key: "s", label: t("sign"), width: 108, render: (r) => T(r.sign) },
                    { key: "deg", label: t("degree"), width: 98, render: (r) => r.degree },
                    { key: "l", label: t("lord"), width: 98, render: (r) => T(r.lord) || "—" },
                    {
                      key: "p",
                      label: t("occupants"),
                      width: 180,
                      render: (r) => (r.planets.length > 0 ? r.planets.map(T).join(", ") : "—"),
                    },
                  ]}
                  rows={cuspRows}
                  rowKey={(r) => String(r.house)}
                />
              </Section>

              {aspectRows.length > 0 && (
                <Section title={t("aspect_type")}>
                  <DataTable
                    scroll
                    columns={[
                      { key: "p1", label: `${t("graha")} 1`, width: 112, render: (r) => <Text style={styles.b}>{T(r.p1)}</Text> },
                      { key: "a", label: t("aspect_type"), width: 112, render: (r) => T(r.aspect) },
                      { key: "p2", label: `${t("graha")} 2`, width: 112, render: (r) => <Text style={styles.b}>{T(r.p2)}</Text> },
                      { key: "o", label: t("orb"), width: 92, render: (r) => <Text style={styles.muted}>{r.orb}</Text> },
                      {
                        key: "st",
                        label: t("status"),
                        width: 118,
                        render: (r) => <Chip tone={r.tone} label={T(r.nature)} />,
                      },
                    ]}
                    rows={aspectRows}
                    rowKey={(r) => r.key}
                  />
                </Section>
              )}
            </Section>
          </View>
        );
      })()}
      {showTransit && (
        <ChartTransitSection
          kundli={kundli}
          dailyReport={dailyReport}
          lagna={d1.lagna}
          moonLagna={chandra.lagna}
          style={style}
          signLabel={signShort}
        />
      )}
      {showChalit && (
        <View testID="chalit-section">
          <Section title={t("chart_chalit")}>
            <Card title={t("chalit_chart")}>
              <KundliChart
                testID="chart-chalit"
                variant={style}
                lagna={d1.lagna}
                ascLabel={t("asc")}
                centreLabel={t("chalit_short")}
                signLabel={signShort}
                bySign={chalitLabels}
              />
            </Card>
            <Card title={t("d1")}>
              <KundliChart
                testID="chart-chalit-rashi"
                variant={style}
                lagna={d1.lagna}
                ascLabel={t("asc")}
                centreLabel={t("rashi")}
                signLabel={signShort}
                bySign={d1Labels}
              />
            </Card>
            {chalit.shifts.length > 0 && (
              <View style={styles.chips}>
                <Text variant="small" style={styles.muted}>{t("chalit_shifts")}:</Text>
                {chalit.shifts.map((s) => (
                  <Chip key={s.planet} tone="mixed" label={`${T(s.planet)} (${s.rashiHouse} → ${s.chalitHouse})`} />
                ))}
              </View>
            )}
            <Section title="Bhava Chalit Cusps (Sripati)">
              <DataTable scroll columns={chalitCols} rows={chalit.rows} rowKey={(r) => String(r.house)} />
            </Section>
            <Section title="Chalit House — Planetary positions">
              <DataTable
                scroll
                columns={[
                  { key: "g", label: t("graha"), width: 92, render: (r) => <Text style={styles.b}>{T(r.name)}{r.retro ? ` ${mark}` : ""}</Text> },
                  { key: "s", label: t("sign"), width: 108, render: (r) => T(r.p.sign) },
                  { key: "deg", label: "Degree", width: 98, render: (r) => r.p.degree_in_sign },
                  { key: "rh", label: "Rashi H", width: 76, render: (r) => String(r.p.house) },
                  { key: "ch", label: "Chalit H", width: 76, render: (r) => typeof r.p.chalit_house === "number" ? String(r.p.chalit_house) : "—" },
                  {
                    key: "st",
                    label: "Status",
                    width: 96,
                    render: (r) => {
                      const shifted = typeof r.p.chalit_house === "number" && r.p.chalit_house !== r.p.house;
                      return <Chip tone={shifted ? "mixed" : "good"} label={shifted ? "Shifted" : "Same"} />;
                    },
                  },
                ]}
                rows={rows}
                rowKey={(r) => r.name}
              />
            </Section>
          </Section>
        </View>
      )}
      {showCharts && (
        <>
          <Section title={t("positions")}>
            <DataTable scroll columns={planetCols} rows={positionRows} rowKey={(r) => r.name} />
          </Section>
          <Section title={t("houses_title")}>
            <DataTable scroll columns={houseCols} rows={chart.houses} rowKey={(h) => String(h.house)} />
          </Section>
        </>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  b: { fontFamily: t.fonts.semibold, fontSize: 14 },
  grahaCell: { flexDirection: "row", alignItems: "center", gap: 6 },
  retroBadge: {
    backgroundColor: t.colors.fill,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  retroText: { fontFamily: t.fonts.semibold, fontSize: 11, color: t.colors.muted },
  cellText: { fontSize: 14 },
  muted: { fontSize: 14, color: t.colors.muted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginVertical: spacing.xs },
  subhead: { marginTop: spacing.md, marginBottom: spacing.xs },
  barRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  barLbl: { width: 84, fontSize: 12.5, fontFamily: t.fonts.medium, color: t.colors.ink },
  barTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: t.colors.fill, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 5 },
  barVal: { width: 46, textAlign: "right", fontSize: 12, fontFamily: t.fonts.semibold, color: t.colors.ink },
}));

const ChartAstroSketchSection = memo(function ChartAstroSketchSection({
  chart, shadBhav, savRow, western, style, d1, d9, abbr, signShort,
}: {
  chart: Chart;
  shadBhav: ShadBhavBalaResult;
  savRow: number[];
  western: ReturnType<typeof computeWesternSystem>;
  style: ChartStyle;
  d1: { lagna: number; bySign: string[][] };
  d9: { lagna: number; bySign: string[][] };
  abbr: (n: string) => string;
  signShort: (s: string) => string;
}) {
  const styles = useStyles();
  const theme = useTheme();
  const { t, T } = useI18n();
  const c = theme.colors;
  const maxRupas = Math.max(8, ...shadBhav.planets.map((p) => p.totalRupas));
  const maxSav = Math.max(40, ...savRow);

  return (
    <View testID="astro-sketch-section">
      <Section title={t("chart_astro_sketch")}>
        <Card title="360° Sidereal Mandala">
          <AstroSketchWheel
            testID="astro-sketch-wheel"
            chart={chart}
            abbr={abbr}
            signLabel={(idx) => signShort(SIGNS[idx])}
            tSign={T}
          />
        </Card>
        <Card title={`${t("rashi")} & ${t("navamsa")}`}>
          <KundliChart testID="sketch-d1" variant={style} lagna={d1.lagna} ascLabel={t("asc")} centreLabel={t("rashi")} signLabel={signShort} bySign={d1.bySign} />
          <View style={StyleSheet.create({ gap: { height: 10 } }).gap} />
          <KundliChart testID="sketch-d9" variant={style} lagna={d9.lagna} ascLabel={t("asc")} centreLabel={t("navamsa")} signLabel={signShort} bySign={d9.bySign} />
        </Card>
        <Card title={t("western_elements")}>
          {(["Fire", "Earth", "Air", "Water"] as const).map((el) => (
            <View key={el} style={styles.barRow}>
              <Text style={styles.barLbl}>{t(`elem_${el}`)}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${Math.min(100, (western.elements[el] / 9) * 100)}%`, backgroundColor: c.accent }]} />
              </View>
              <Text style={styles.barVal}>{String(western.elements[el])}</Text>
            </View>
          ))}
        </Card>
        <Card title={t("bala_shadbala")}>
          {shadBhav.planets.map((p) => (
            <View key={p.planet} style={styles.barRow}>
              <Text style={styles.barLbl}>{T(p.planet)}</Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${Math.min(100, (p.totalRupas / maxRupas) * 100)}%`,
                      backgroundColor: p.strong ? c.good : c.bad,
                    },
                  ]}
                />
              </View>
              <Text style={styles.barVal}>{p.totalRupas.toFixed(1)}</Text>
            </View>
          ))}
        </Card>
        <Card title={t("av_sav")}>
          {savRow.map((val, idx) => {
            const signIdx = ((d1.lagna + idx) % 12);
            return (
              <View key={idx} style={styles.barRow}>
                <Text style={styles.barLbl}>{`H${idx + 1} ${signShort(SIGNS[signIdx])}`}</Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${Math.min(100, (val / maxSav) * 100)}%`,
                        backgroundColor: val >= 28 ? c.good : val >= 24 ? c.mixed : c.bad,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.barVal}>{String(val)}</Text>
              </View>
            );
          })}
        </Card>
      </Section>
    </View>
  );
});

const ChartUpagrahaSection = memo(function ChartUpagrahaSection({
  upagraha, d1, moonLagna, d1BySign, style, signLabel, loading,
}: {
  upagraha?: Record<string, unknown>;
  d1: { lagna: number; planets: Record<string, number> };
  moonLagna: number;
  d1BySign: string[][];
  style: ChartStyle;
  signLabel: (s: string) => string;
  loading: boolean;
}) {
  const styles = useStyles();
  const { t, T } = useI18n();
  const rows = useMemo(
    () =>
      ((upagraha?.upagrahas ?? upagraha?.planets ?? []) as {
        name: string;
        category?: string;
        sign: string;
        sign_index?: number;
        house?: number;
        degree_in_sign?: string;
        nakshatra?: string | { name: string };
        conjunctions?: string[];
      }[]),
    [upagraha],
  );

  const upagrahaBySign = useMemo(() => {
    const out: string[][] = Array.from({ length: 12 }, () => []);
    for (const r of rows) {
      const idx = typeof r.sign_index === "number" ? (r.sign_index - 1 + 12) % 12 : signIndex(r.sign);
      if (idx >= 0 && idx < 12) out[idx].push(r.name.slice(0, 3));
    }
    return out;
  }, [rows]);

  const combinedBySign = useMemo(
    () => Array.from({ length: 12 }, (_, i) => [...d1BySign[i], ...upagrahaBySign[i]]),
    [d1BySign, upagrahaBySign],
  );

  if (loading && rows.length === 0) {
    return (
      <View testID="upagraha-section">
        <Section title={t("chart_upagraha")}><SkeletonCards count={2} /></Section>
      </View>
    );
  }
  if (rows.length === 0) {
    return (
      <View testID="upagraha-section">
        <Section title={t("chart_upagraha")}>
          <EmptyState message={t("no_data") || "Satellite chart (Upagrahas) requires live engine /chart/details."} />
        </Section>
      </View>
    );
  }

  const cols: Column<Json>[] = [
    {
      key: "n",
      label: "Satellite (Upagraha)",
      width: 210,
      render: (r) => (
        <View>
          <Text style={styles.b}>{r.name}</Text>
          {r.meaning || r.description ? <Text variant="small" style={styles.muted}>{r.meaning ?? r.description}</Text> : null}
        </View>
      ),
    },
    { key: "c", label: "Group", width: 100, render: (r) => <Chip tone="neutral" label={r.category ?? r.group ?? "—"} /> },
    { key: "s", label: t("sign"), width: 96, render: (r) => T(r.sign) },
    { key: "deg", label: "Degree", width: 92, render: (r) => r.degree_in_sign ?? "—" },
    {
      key: "nak",
      label: t("nakshatra"),
      width: 145,
      render: (r) => {
        const nName = typeof r.nakshatra === "string" ? r.nakshatra : r.nakshatra?.name;
        const nPada = r.pada ?? (typeof r.nakshatra === "object" ? r.nakshatra?.pada : undefined);
        return nName ? `${T(nName)}${nPada != null ? ` (${nPada})` : ""}` : "—";
      },
    },
    {
      key: "h",
      label: "From Lagna",
      width: 88,
      render: (r) => {
        const h = r.from_lagna ?? r.house ?? (r.sign ? ((signIndex(r.sign) - d1.lagna + 12) % 12) + 1 : null);
        return <Text style={styles.b}>{h ? `H${h}` : "—"}</Text>;
      },
    },
    {
      key: "mh",
      label: "From Moon",
      width: 88,
      render: (r) => {
        const mh = r.from_moon ?? r.moon_house ?? (r.sign ? ((signIndex(r.sign) - moonLagna + 12) % 12) + 1 : null);
        return mh ? `H${mh}` : "—";
      },
    },
    { key: "ft", label: "Formula / Time", width: 155, render: (r) => r.formula ?? r.time ?? "—" },
    {
      key: "st",
      label: "Status",
      width: 108,
      render: (r) => {
        const nat = String(r.nature ?? r.status ?? "").toLowerCase();
        const tone = nat === "favorable" || nat === "good" ? "good" : nat === "mixed" ? "mixed" : nat ? "bad" : "neutral";
        return <Chip tone={tone} label={r.nature ?? r.status ?? "—"} />;
      },
    },
  ];

  return (
    <View testID="upagraha-section">
      <Section title={t("chart_upagraha")}>
        <Card title={t("chart_upagraha")}>
          <KundliChart testID="chart-upagraha-only" variant={style} lagna={d1.lagna} ascLabel={t("asc")} centreLabel="Upa" signLabel={signLabel} bySign={upagrahaBySign} />
          <View style={{ height: 10 }} />
          <KundliChart testID="chart-upagraha-overlay" variant={style} lagna={d1.lagna} ascLabel={t("asc")} centreLabel="D1+U" signLabel={signLabel} bySign={combinedBySign} />
        </Card>
        <DataTable scroll columns={cols} rows={rows as Json[]} rowKey={(r) => r.name} />
        {(() => {
          const conjRows = rows
            .map((r) => {
              const sIdx = signIndex(r.sign);
              const list = (r.conjunctions && r.conjunctions.length > 0)
                ? r.conjunctions
                : Object.entries(d1.planets)
                    .filter(([, pSign]) => pSign === sIdx)
                    .map(([pName]) => pName);
              return { r, list };
            })
            .filter(({ list }) => list.length > 0);
          if (conjRows.length === 0) return null;
          return (
            <Card title="Natal Planet Conjunctions with Upagrahas">
              <View style={{ gap: 6 }}>
                {conjRows.map(({ r, list }) => (
                  <Text key={r.name} variant="small">
                    <Text style={styles.b}>{r.name}</Text>
                    {` (${T(r.sign)}, H${r.house ?? ((signIndex(r.sign) - d1.lagna + 12) % 12) + 1}): ${list.map((p: string) => T(p)).join(", ")}`}
                  </Text>
                ))}
              </View>
            </Card>
          );
        })()}
      </Section>
    </View>
  );
});

const ChartLalKitabSection = memo(function ChartLalKitabSection({
  data,
  style,
  bySign,
  signLabel,
  birthIso,
}: {
  data: LalKitabChartResult;
  style: ChartStyle;
  bySign: string[][];
  signLabel: (sign: string) => string;
  birthIso?: string;
}) {
  const styles = useStyles();
  const { t, T } = useI18n();

  const age = birthIso ? Math.max(1, new Date().getFullYear() - new Date(birthIso).getFullYear() + 1) : undefined;

  const cols = useMemo<Column<LalKitabPlanetRow>[]>(() => [
    { key: "g", label: t("graha"), width: 92, render: (r) => <Text style={styles.b}>{T(r.planet)}</Text> },
    { key: "h", label: "Natal House", width: 100, render: (r) => <Text style={styles.b}>{`House ${r.house}`}</Text> },
    { key: "vp", label: `Varshphal House${age ? ` (${age})` : ""}`, width: 140, render: (r) => `House ${r.house}` },
    { key: "pk", label: "Pakka Ghar", width: 130, render: (r) => r.pakkaHouses.map((h) => `House ${h}`).join(", ") },
    { key: "s", label: "Sign (D1)", width: 108, render: (r) => T(r.vedicSign) },
    {
      key: "w",
      label: "Lal Kitab Theme",
      width: 260,
      render: (r) => `${T(r.planet)} in House ${r.house}${r.isPakkaGhar ? " (Pakka Ghar)" : ""}${r.companions.length ? ` · with ${r.companions.map(T).join(", ")}` : ""}`,
    },
  ], [t, T, styles.b, age]);

  return (
    <View testID="lal-kitab-section">
      <Section title={t("chart_lal_kitab")}>
        <Card title={t("lk_chart")}>
          <KundliChart
            testID="chart-lal-kitab"
            variant={style}
            lagna={0}
            ascLabel={t("asc")}
            centreLabel={t("lk_short")}
            signLabel={signLabel}
            bySign={bySign}
          />
        </Card>
        <Card title={`Varshphal chart (Running year of age ${birthIso ? Math.max(1, new Date().getFullYear() - new Date(birthIso).getFullYear() + 1) : "—"})`}>
          <KundliChart
            testID="chart-lal-kitab-varshphal"
            variant={style}
            lagna={0}
            ascLabel={t("asc")}
            centreLabel="VP"
            signLabel={signLabel}
            bySign={bySign}
          />
        </Card>
        <Text variant="small" style={styles.muted}>
          {t("empty_houses")}: {data.emptyHouses.join(", ") || t("none")}
        </Text>
        <Section title="Planets & Lal Kitab Houses">
          <DataTable scroll columns={cols} rows={data.rows} rowKey={(r) => r.planet} highlight={(r) => r.isPakkaGhar} />
        </Section>
        <Section title="Houses & Occupants (1–12)">
          <DataTable
            scroll
            columns={[
              { key: "h", label: t("house"), width: 88, render: (r: { house: number }) => <Text style={styles.b}>{`House ${r.house}`}</Text> },
              {
                key: "pk",
                label: "Pakka Ghar",
                width: 130,
                render: (r: { house: number }) => {
                  const pks = data.rows.filter((x) => x.pakkaHouses.includes(r.house)).map((x) => T(x.planet));
                  return pks.length > 0 ? pks.join(", ") : "—";
                },
              },
              {
                key: "nh",
                label: "Natal House",
                width: 180,
                render: (r: { house: number }) => {
                  const occ = data.rows.filter((x) => x.house === r.house).map((x) => x.planet);
                  return occ.length > 0 ? (
                    <View style={styles.chips}>
                      {occ.map((p) => <Chip key={p} tone="neutral" label={T(p)} />)}
                    </View>
                  ) : <Chip tone="mixed" label="Sleeping (Empty)" />;
                },
              },
              {
                key: "vp",
                label: "Varshphal House",
                width: 180,
                render: (r: { house: number }) => {
                  const occ = data.rows.filter((x) => x.house === r.house).map((x) => x.planet);
                  return occ.length > 0 ? (
                    <View style={styles.chips}>
                      {occ.map((p) => <Chip key={p} tone="neutral" label={T(p)} />)}
                    </View>
                  ) : "—";
                },
              },
            ]}
            rows={Array.from({ length: 12 }, (_, i) => ({ house: i + 1 }))}
            rowKey={(r) => String(r.house)}
          />
        </Section>
      </Section>
    </View>
  );
});

type ShadBalaMode = "both" | "shadbala" | "bhavbala";

const ChartShadbalaSection = memo(function ChartShadbalaSection({ res }: { res: ShadBhavBalaResult }) {
  const styles = useStyles();
  const { t, T } = useI18n();
  const [mode, setMode] = useState<ShadBalaMode>("both");

  const planetCols = useMemo<Column<ShadBalaRow>[]>(() => [
    { key: "g", label: t("graha"), width: 88, render: (r) => <Text style={styles.b}>{T(r.planet)}</Text> },
    { key: "st", label: t("bala_sthana"), width: 72, render: (r) => r.sthana.toFixed(1) },
    { key: "dg", label: t("bala_dig"), width: 64, render: (r) => r.dig.toFixed(1) },
    { key: "kl", label: t("bala_kala"), width: 68, render: (r) => r.kala.toFixed(1) },
    { key: "ch", label: t("bala_cheshta"), width: 74, render: (r) => r.cheshta.toFixed(1) },
    { key: "na", label: t("bala_naisargika"), width: 84, render: (r) => r.naisargika.toFixed(1) },
    { key: "dr", label: t("bala_drik"), width: 66, render: (r) => r.drik.toFixed(1) },
    { key: "tv", label: t("av_total"), width: 78, render: (r) => <Text style={styles.b}>{r.totalVirupas.toFixed(1)}</Text> },
    { key: "r", label: t("bala_rupas"), width: 74, render: (r) => <Text style={styles.b}>{r.totalRupas.toFixed(2)}</Text> },
    { key: "m", label: "Required", width: 78, render: (r) => r.requiredRupas.toFixed(2) },
    { key: "rt", label: "Ratio", width: 64, render: (r) => (r.requiredRupas > 0 ? (r.totalRupas / r.requiredRupas).toFixed(2) : "—") },
    { key: "rk", label: "#", width: 48, render: (r) => String(r.rank) },
    { key: "status", label: "Status", width: 92, render: (r) => <Chip tone={r.strong ? "good" : "bad"} label={r.strong ? "Strong" : "Weak"} /> },
  ], [t, T, styles.b]);

  const houseCols = useMemo<Column<BhavBalaRow>[]>(() => [
    { key: "h", label: t("house"), width: 56, render: (r) => <Text style={styles.b}>{String(r.house)}</Text> },
    { key: "s", label: t("sign"), width: 98, render: (r) => T(r.sign) },
    { key: "l", label: t("lord"), width: 88, render: (r) => T(r.lord) },
    { key: "ad", label: "Bhavadhipati", width: 98, render: (r) => r.adhipati.toFixed(1) },
    { key: "dg", label: "Bhava Dig", width: 82, render: (r) => r.dig.toFixed(1) },
    { key: "dr", label: "Bhava Drik", width: 84, render: (r) => r.drishti.toFixed(1) },
    { key: "tv", label: t("av_total"), width: 78, render: (r) => <Text style={styles.b}>{r.totalVirupas.toFixed(1)}</Text> },
    { key: "r", label: t("bala_rupas"), width: 74, render: (r) => <Text style={styles.b}>{r.totalRupas.toFixed(2)}</Text> },
    { key: "rk", label: "#", width: 48, render: (r) => String(r.rank) },
  ], [t, T, styles.b]);

  return (
    <View testID="shadbala-section">
      <Section title={t("chart_shadbala")}>
        <SegmentedControl<ShadBalaMode>
          scroll
          testID="shadbala-mode"
          value={mode}
          onChange={setMode}
          segments={[
            { value: "both", label: t("chart_all") },
            { value: "shadbala", label: t("bala_shadbala") },
            { value: "bhavbala", label: t("bala_bhavbala") },
          ]}
        />
        {(mode === "both" || mode === "shadbala") && (
          <View testID="shadbala-planets-table">
            <Text variant="heading" style={styles.subhead}>{t("bala_shadbala")}</Text>
            <DataTable scroll columns={planetCols} rows={res.planets} rowKey={(r) => r.planet} highlight={(r) => r.rank === 1} />
          </View>
        )}
        {(mode === "both" || mode === "bhavbala") && (
          <View testID="bhavbala-houses-table">
            <Text variant="heading" style={styles.subhead}>{t("bala_bhavbala")}</Text>
            <DataTable scroll columns={houseCols} rows={res.houses} rowKey={(r) => String(r.house)} highlight={(r) => r.rank === 1} />
          </View>
        )}
      </Section>
    </View>
  );
});

const ChartFriendshipSection = memo(function ChartFriendshipSection({ rows }: { rows: FriendshipRow[] }) {
  const styles = useStyles();
  const theme = useTheme();
  const { t, T } = useI18n();
  const [mode, setMode] = useState<FriendshipMode>("compound");

  const cols = useMemo<Column<FriendshipRow>[]>(() => [
    { key: "p", label: t("graha"), width: 88, render: (r) => <Text style={styles.b}>{T(r.planet)}</Text> },
    ...FRIENDSHIP_PLANETS.map((other) => ({
      key: other,
      label: T(other),
      width: 92,
      render: (r: FriendshipRow) => {
        const rel = r.cells[other][mode];
        if (rel === "self") return <Text style={styles.muted}>—</Text>;
        const tone = relationTone(rel);
        const color = tone === "good" ? theme.colors.good : tone === "bad" ? theme.colors.bad : theme.colors.muted;
        return <Text style={[styles.cellText, { color }]}>{t(`rel_${rel}`)}</Text>;
      },
    })),
  ], [mode, t, T, styles.b, styles.cellText, styles.muted, theme.colors.good, theme.colors.bad, theme.colors.muted]);

  return (
    <View testID="friendship-section">
      <Section title={t("chart_friendship")}>
        <SegmentedControl<FriendshipMode>
          scroll
          testID="friendship-mode"
          value={mode}
          onChange={setMode}
          segments={[
            { value: "compound", label: t("maitri_compound") },
            { value: "natural", label: t("maitri_natural") },
            { value: "temporary", label: t("maitri_temporary") },
          ]}
        />
        <DataTable scroll columns={cols} rows={rows} rowKey={(r) => r.planet} />
      </Section>
    </View>
  );
});

const ChartKpAspectsSection = memo(function ChartKpAspectsSection({
  kundli,
  kpReport,
}: {
  kundli?: Birth;
  kpReport?: Json;
}) {
  const { t, lang } = useI18n();
  const kpQuery = useKpReport<Json>(kundli ?? null, lang, !kpReport && !!kundli);
  return (
    <View testID="kp-aspects-section">
      <Section title={t("kp_cusp_aspects")}>
        {kpReport ? (
          <KpAspectsSection r={kpReport} testID="chart-kp-aspects-body" />
        ) : (
          <QueryView query={kpQuery} skeleton={<SkeletonCards count={1} />}>
            {(r) => <KpAspectsSection r={r} testID="chart-kp-aspects-body" />}
          </QueryView>
        )}
      </Section>
    </View>
  );
});

const ChartTransitSection = memo(function ChartTransitSection({
  kundli,
  dailyReport,
  lagna,
  moonLagna,
  style,
  signLabel,
}: {
  kundli?: Birth;
  dailyReport?: DailyReport;
  lagna: number;
  moonLagna: number;
  style: ChartStyle;
  signLabel: (sign: string) => string;
}) {
  const { t, lang } = useI18n();
  const day = todayIn(kundli?.tz ?? "Asia/Kolkata");
  const dailyQuery = useDailyReport(kundli ?? null, lang, day, !dailyReport && !!kundli);
  const kpTodayQuery = useKpToday<Json>(kundli!, lang, day, !dailyReport && !!kundli);
  const kpTransits = kpTodayQuery.data?.transits as Json[] | undefined;
  return (
    <View testID="transit-section">
      <Section title={t("chart_transit_today")}>
        {dailyReport ? (
          <TransitTodayBody report={dailyReport} kpTransits={kpTransits} lagna={lagna} moonLagna={moonLagna} style={style} signLabel={signLabel} />
        ) : (
          <QueryView query={dailyQuery} skeleton={<SkeletonCards count={1} />}>
            {(r) => <TransitTodayBody report={r} kpTransits={kpTransits} lagna={lagna} moonLagna={moonLagna} style={style} signLabel={signLabel} />}
          </QueryView>
        )}
      </Section>
    </View>
  );
});

const TransitTodayBody = memo(function TransitTodayBody({
  report,
  kpTransits,
  lagna,
  moonLagna,
  style,
  signLabel,
}: {
  report: DailyReport;
  kpTransits?: Json[];
  lagna: number;
  moonLagna: number;
  style: ChartStyle;
  signLabel: (sign: string) => string;
}) {
  const { t, T, abbr } = useI18n();
  const cb = report.chandrabala;
  const transitPlanets = Object.fromEntries(
    report.transits
      .map((tr) => [tr.planet, signIndex(tr.sign)] as const)
      .filter(([, s]) => s >= 0),
  );
  const bySign = labelsBySign(transitPlanets, abbr);
  const charts = [
    { key: "rashi", title: t("transit_rashi_chart"), lagna, ascLabel: t("asc"), centreLabel: t("rashi") },
    { key: "moon", title: t("transit_moon_chart"), lagna: moonLagna, ascLabel: t("chandra_short"), centreLabel: t("chandra_short") },
  ] as const;

  return (
    <>
      <StatRow>
        <Stat label={t("transit_moon")} value={`${T(cb.moon_sign)} (${cb.house_from_moon})`} />
        <Stat label={t("chandrabala")} value={`${cb.label} · ${cb.bindus}/8 (SAV ${cb.sav})`} />
      </StatRow>
      {charts.map((cfg) => (
        <Card key={cfg.key} title={cfg.title}>
          <KundliChart
            testID={`transit-chart-${cfg.key}`}
            variant={style}
            lagna={cfg.lagna}
            ascLabel={cfg.ascLabel}
            centreLabel={cfg.centreLabel}
            signLabel={signLabel}
            bySign={bySign}
          />
        </Card>
      ))}
      <TransitsTable
        transits={report.transits.map((tr) => {
          const kp = kpTransits?.find((k) => k.planet === tr.planet);
          return kp
            ? { ...tr, degree_in_sign: kp.degree_in_sign, pada: kp.pada, retrograde: kp.retrograde }
            : tr;
        })}
        showLagnaAndBindus
      />
    </>
  );
});

const ChartKarakamsaArudhaSection = memo(function ChartKarakamsaArudhaSection({
  data,
  style,
  retro,
  mark,
  signLabel,
}: {
  data: JaiminiChartsResult;
  style: ChartStyle;
  retro: Record<string, boolean>;
  mark: string;
  signLabel: (sign: string) => string;
}) {
  const styles = useStyles();
  const { t, T, abbr, lang } = useI18n();
  const [arudhaMode, setArudhaMode] = useState<"padas" | "al">("padas");

  const karakamsaBySign = useMemo(
    () => labelsBySign(data.karakamsa.planets, abbr, retro, mark),
    [data.karakamsa.planets, abbr, retro, mark],
  );
  const swamsaBySign = useMemo(
    () => labelsBySign(data.swamsa.planets, abbr, {}, mark),
    [data.swamsa.planets, abbr, mark],
  );
  const alPlanetBySign = useMemo(
    () => labelsBySign(data.d1Planets, abbr, retro, mark),
    [data.d1Planets, abbr, retro, mark],
  );

  const karakaCols = useMemo<Column<KarakaRow>[]>(() => [
    { key: "c", label: t("karaka_role"), width: 64, render: (r) => <Text style={styles.b}>{r.code}</Text> },
    { key: "n", label: t("meaning"), width: 120, render: (r) => lang === "hi" ? r.labelHi : r.labelEn },
    { key: "g", label: t("graha"), width: 88, render: (r) => <Text style={styles.b}>{T(r.planet)}</Text> },
    { key: "s", label: t("sign"), width: 98, render: (r) => T(r.d1Sign) },
    { key: "d9", label: t("d9_sign"), width: 98, render: (r) => T(r.d9Sign) },
    { key: "deg", label: t("degree"), width: 74, render: (r) => `${r.jaiminiDeg.toFixed(2)}°` },
  ], [t, T, lang, styles.b]);

  const arudhaCols = useMemo<Column<ArudhaPadaRow>[]>(() => [
    { key: "p", label: t("pada_col"), width: 62, render: (r) => <Text style={styles.b}>{r.pada}</Text> },
    { key: "s", label: t("sign"), width: 100, render: (r) => T(r.arudhaSign) },
    { key: "l", label: t("lord"), width: 88, render: (r) => T(r.lord) },
    { key: "hl", label: t("house_from_lagna"), width: 92, render: (r) => `H${r.houseFromLagna}` },
    { key: "ha", label: t("house_from_al"), width: 82, render: (r) => `H${r.houseFromAL}` },
  ], [t, T, styles.b]);

  return (
    <View testID="karakamsa-arudha-section">
      <Section title={t("chart_karakamsa_arudha")}>
        <StatRow>
          <Stat label={t("atmakaraka")} value={T(data.atmakaraka.planet)} />
          <Stat label={t("karakamsa_lagna")} value={T(data.karakamsaSign)} />
          <Stat label={t("arudha_lagna")} value={T(data.alSign)} />
          <Stat label={t("upapada_lagna")} value={T(data.ulSign)} />
        </StatRow>

        <Card title={t("karakamsa_chart")}>
          <KundliChart
            testID="chart-karakamsa"
            variant={style}
            lagna={data.karakamsa.lagna}
            ascLabel={t("asc")}
            centreLabel={t("karakamsa_short")}
            signLabel={signLabel}
            bySign={karakamsaBySign}
          />
        </Card>

        <Card title={t("swamsa_chart")}>
          <KundliChart
            testID="chart-swamsa"
            variant={style}
            lagna={data.swamsa.lagna}
            ascLabel={t("asc")}
            centreLabel={t("swamsa_short")}
            signLabel={signLabel}
            bySign={swamsaBySign}
          />
        </Card>

        <Card title={t("arudha_chart")}>
          <SegmentedControl
            testID="arudha-chart-mode"
            value={arudhaMode}
            onChange={setArudhaMode}
            segments={[
              { value: "padas", label: t("arudha_mode_padas") },
              { value: "al", label: t("arudha_mode_al") },
            ]}
          />
          <KundliChart
            testID="chart-arudha"
            variant={style}
            lagna={arudhaMode === "padas" ? data.d1Lagna : data.alSignIndex}
            ascLabel={arudhaMode === "padas" ? t("asc") : "AL"}
            centreLabel={arudhaMode === "padas" ? t("arudha_short") : "AL"}
            signLabel={signLabel}
            bySign={arudhaMode === "padas" ? data.arudhaBySign : alPlanetBySign}
          />
        </Card>

        <Text variant="heading" style={styles.subhead}>Karakamsa & Swamsa Planetary Houses</Text>
        <DataTable
          scroll
          columns={[
            { key: "g", label: t("graha"), width: 88, render: (p: string) => <Text style={styles.b}>{T(p)}</Text> },
            {
              key: "k",
              label: "Karaka",
              width: 72,
              render: (p: string) => {
                const k = data.karakas.find((x) => x.planet === p);
                return k ? <Chip tone="mixed" label={k.code} /> : "—";
              },
            },
            {
              key: "d1",
              label: "Sign (D1)",
              width: 108,
              render: (p: string) => {
                const idx = data.d1Planets[p];
                return typeof idx === "number" ? T(SIGNS[idx]) : "—";
              },
            },
            {
              key: "rh",
              label: "Rashi H",
              width: 74,
              render: (p: string) => {
                const idx = data.d1Planets[p];
                return typeof idx === "number" ? String(((idx - data.d1Lagna + 12) % 12) + 1) : "—";
              },
            },
            {
              key: "kh",
              label: "Karakamsa H",
              width: 104,
              render: (p: string) => {
                const idx = data.d1Planets[p];
                return <Text style={styles.b}>{typeof idx === "number" ? String(((idx - data.karakamsa.lagna + 12) % 12) + 1) : "—"}</Text>;
              },
            },
            {
              key: "d9",
              label: "D9 Sign",
              width: 108,
              render: (p: string) => {
                const idx = data.swamsa.planets[p];
                return typeof idx === "number" ? T(SIGNS[idx]) : "—";
              },
            },
            {
              key: "sh",
              label: "Swamsa H",
              width: 88,
              render: (p: string) => {
                const idx = data.swamsa.planets[p];
                return <Text style={styles.b}>{typeof idx === "number" ? String(((idx - data.swamsa.lagna + 12) % 12) + 1) : "—"}</Text>;
              },
            },
          ]}
          rows={["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]}
          rowKey={(p) => p}
        />

        <Text variant="heading" style={styles.subhead}>{t("karakas")}</Text>
        <View testID="karaka-table">
          <DataTable scroll columns={karakaCols} rows={data.karakas} rowKey={(r) => r.code} highlight={(r) => r.code === "AK"} />
        </View>

        <Text variant="heading" style={styles.subhead}>{t("arudhas")}</Text>
        <View testID="arudha-table">
          <DataTable scroll columns={arudhaCols} rows={data.arudhas} rowKey={(r) => r.pada} highlight={(r) => r.pada === "AL" || r.pada === "UL"} />
        </View>
      </Section>
    </View>
  );
});
