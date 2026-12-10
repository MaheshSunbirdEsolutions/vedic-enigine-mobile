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
import { computeBhavMadhyaAspects, type BhavMadhyaAspectRow } from "@/domain/bhavMadhyaAspects";
import { computeChalit, type ChalitBhavRow } from "@/domain/chalit";
import {
  computeFriendshipTable, FRIENDSHIP_PLANETS, relationTone, type FriendshipMode, type FriendshipRow,
} from "@/domain/friendship";
import { computeLalKitabChart, type LalKitabChartResult, type LalKitabPlanetRow } from "@/domain/lalKitabChart";
import { computeJaiminiCharts, type ArudhaPadaRow, type JaiminiChartsResult, type KarakaRow } from "@/domain/jaiminiCharts";
import { computeShadBhavBala, type BhavBalaRow, type ShadBalaRow, type ShadBhavBalaResult } from "@/domain/shadbala";
import { computeWesternSystem, type WesternPlanetAspect, type WesternPoint } from "@/domain/western";
import { dignityTone } from "@/domain/tone";
import { useChartDetails, useDailyReport, useKpReport } from "@/hooks/useAstro";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences, type ChartStyle } from "@/state/preferences";
import { makeStyles, spacing, useTheme } from "@/theme";
import type { Birth, Chart, ChartDetailsResponse, DailyReport, Dasha, HouseRow, Kundli, PlanetPos, SarvatobhadraReport } from "@/types/api";

type PlanetRow = { name: string; p: PlanetPos; retro: boolean };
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

  const planetCols = useMemo<Column<PlanetRow>[]>(() => [
    { key: "g", label: t("graha"), width: 92, render: (r) => <Text style={styles.b}>{T(r.name)}{r.retro ? ` ${mark}` : ""}</Text> },
    {
      key: "s",
      label: t("sign"),
      width: 112,
      render: (r) => (
        <View>
          <Text style={styles.cellText}>{T(r.p.sign)}</Text>
          <Text variant="small">{r.p.degree_in_sign}</Text>
        </View>
      ),
    },
    { key: "n", label: t("nakshatra"), width: 150, render: (r) => `${T(r.p.nakshatra.name)} (${r.p.nakshatra.pada})` },
    {
      key: "h",
      label: t("house"),
      width: 96,
      render: (r) => {
        const ch = r.p.chalit_house;
        const shifted = typeof ch === "number" && ch !== r.p.house;
        return shifted ? `${r.p.house} (${t("chalit_short")}: ${ch})` : String(r.p.house);
      },
    },
    { key: "d", label: t("dignity"), width: 124, render: (r) => r.p.dignity === "n/a" ? "—" : <Chip tone={dignityTone(r.p.dignity)} label={T(r.p.dignity)} /> },
  ], [t, T, styles.b, styles.cellText, mark]);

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
    { key: "g", label: t("graha"), width: 96, render: (r) => <Text style={styles.b}>{T(r.name)}{r.retrograde ? ` ${mark}` : ""}</Text> },
    {
      key: "s",
      label: t("sign"),
      width: 112,
      render: (r) => (
        <View>
          <Text style={styles.cellText}>{T(r.sign)}</Text>
          <Text variant="small">{r.degreeInSign}</Text>
        </View>
      ),
    },
    { key: "h", label: t("house"), width: 64, render: (r) => String(r.house) },
    {
      key: "em",
      label: t("western_elements"),
      width: 150,
      render: (r) => `${t(`elem_${r.element}`)} · ${t(`mod_${r.modality}`)}`,
    },
  ], [t, T, styles.b, styles.cellText, mark]);

  const westernAspectCols = useMemo<Column<WesternPlanetAspect>[]>(() => [
    {
      key: "p",
      label: t("western_planets"),
      width: 150,
      render: (r) => <Text style={styles.b}>{`${T(r.planetA)} – ${T(r.planetB)}`}</Text>,
    },
    {
      key: "a",
      label: t("orb_aspects"),
      width: 120,
      render: (r) => <Chip tone={r.tone} label={t(r.aspectKey)} />,
    },
    { key: "o", label: "Orb", width: 78, render: (r) => r.orbText },
  ], [t, T, styles.b]);

  const bhavAspectCols = useMemo<Column<BhavMadhyaAspectRow>[]>(() => [
    { key: "h", label: t("house"), width: 52, render: (r) => <Text style={styles.b}>{String(r.house)}</Text> },
    {
      key: "bm",
      label: t("bhav_madhya"),
      width: 112,
      render: (r) => (
        <View>
          <Text style={styles.cellText}>{T(r.sign)}</Text>
          <Text variant="small">{r.degreeInSign}</Text>
        </View>
      ),
    },
    {
      key: "vd",
      label: t("vedic_drishti"),
      width: 148,
      render: (r) => (
        r.vedicDrishti.length > 0
          ? r.vedicDrishti.map((d) => `${T(d.planet)} (${d.aspectHouse})`).join(", ")
          : <Text style={styles.muted}>—</Text>
      ),
    },
    {
      key: "orb",
      label: t("orb_aspects"),
      width: 210,
      render: (r) => (
        r.orbAspects.length > 0 ? (
          <View style={styles.chips}>
            {r.orbAspects.map((a) => (
              <Chip key={`${r.house}-${a.planet}`} tone={a.tone}
                label={`${T(a.planet)} ${t(a.aspectKey)} ${a.orbText}`} />
            ))}
          </View>
        ) : <Text style={styles.muted}>—</Text>
      ),
    },
  ], [t, T, styles.b, styles.cellText, styles.muted, styles.chips]);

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
          view === "lagna_chandra" ? ["D1", "Chandra"] : view === "d9" ? ["D9"] : ["D1", "Chandra", "D9"];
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
            <DataTable scroll columns={ashtakCols} rows={ashtak.summary}
              rowKey={(r) => r.contributor} highlight={(r) => Boolean(r.isSummary)} />
          </Section>
        </View>
      )}
      {showFriendship && <ChartFriendshipSection rows={friendshipRows} />}
      {showShadbala && <ChartShadbalaSection res={shadBhav} />}
      {showLalKitab && <ChartLalKitabSection data={lkChart} style={style} bySign={lkLabels} signLabel={signShort} />}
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
            <DataTable scroll columns={bhavAspectCols} rows={bhavAspects} rowKey={(r) => String(r.house)} />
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
        const apiW = details?.western as {
          cusps?: number[];
          angles?: Record<string, { longitude?: number; sign?: string; degree_in_sign?: string }>;
          aspects?: WesternWheelAspect[];
          hemispheres?: Record<string, number>;
        } | undefined;
        const wheelAspects: WesternWheelAspect[] = apiW?.aspects?.length ? apiW.aspects : western.aspects;
        return (
          <View testID="western-section">
            <Section title={t("chart_western")}>
              <StatRow>
                <Stat label={t("western_rising")} value={`${T(western.ascendant.sign)} ${western.ascendant.degreeInSign}`} />
                <Stat label={T("Sun")} value={`${T(western.sun.sign)} ${western.sun.degreeInSign}`} />
                <Stat label={T("Moon")} value={`${T(western.moon.sign)} ${western.moon.degreeInSign}`} />
                {apiW?.angles?.MC?.sign && (
                  <Stat label="MC" value={`${T(apiW.angles.MC.sign)} ${apiW.angles.MC.degree_in_sign ?? ""}`} />
                )}
              </StatRow>
              <Card title={t("western_wheel")}>
                <WesternWheel
                  testID="western-wheel"
                  ascLongitude={apiW?.angles?.ASC?.longitude ?? western.ascendant.longitude}
                  planets={western.planets}
                  cusps={apiW?.cusps}
                  angles={apiW?.angles}
                  aspects={wheelAspects}
                  ascLabel={t("asc")}
                  centreLabel={t("western_tropical")}
                  abbr={abbr}
                  signLabel={(i) => signShort(SIGNS[i])}
                  retroMark={mark}
                />
              </Card>
              <View style={styles.chips}>
                {(["Fire", "Earth", "Air", "Water"] as const).map((el) => (
                  <Chip key={el} tone="neutral" label={`${t(`elem_${el}`)}: ${western.elements[el]}`} />
                ))}
                {(["Cardinal", "Fixed", "Mutable"] as const).map((md) => (
                  <Chip key={md} tone="accent" label={`${t(`mod_${md}`)}: ${western.modalities[md]}`} />
                ))}
              </View>
              <DataTable scroll columns={westernPlanetCols} rows={western.planets} rowKey={(r) => r.name} />
              {western.aspects.length > 0 && (
                <>
                  <Text variant="heading" style={styles.subhead}>{t("western_aspects")}</Text>
                  <DataTable scroll columns={westernAspectCols} rows={western.aspects}
                    rowKey={(r) => `${r.planetA}-${r.planetB}`} />
                </>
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
            {chalit.shifts.length > 0 && (
              <View style={styles.chips}>
                <Text variant="small" style={styles.muted}>{t("chalit_shifts")}:</Text>
                {chalit.shifts.map((s) => (
                  <Chip key={s.planet} tone="mixed" label={`${T(s.planet)} (${s.rashiHouse} → ${s.chalitHouse})`} />
                ))}
              </View>
            )}
            <DataTable scroll columns={chalitCols} rows={chalit.rows} rowKey={(r) => String(r.house)} />
          </Section>
        </View>
      )}
      {showCharts && (
        <>
          <Section title={t("positions")}>
            <DataTable scroll columns={planetCols} rows={rows} rowKey={(r) => r.name} />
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
  upagraha, d1, d1BySign, style, signLabel, loading,
}: {
  upagraha?: Record<string, unknown>;
  d1: { lagna: number; planets: Record<string, number> };
  d1BySign: string[][];
  style: ChartStyle;
  signLabel: (s: string) => string;
  loading: boolean;
}) {
  const styles = useStyles();
  const { t, T, abbr } = useI18n();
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

  const cols: Column<(typeof rows)[number]>[] = [
    { key: "n", label: t("graha"), width: 100, render: (r) => <Text style={styles.b}>{r.name}</Text> },
    { key: "c", label: t("category") || "Type", width: 92, render: (r) => r.category ?? "—" },
    {
      key: "s",
      label: t("sign"),
      width: 112,
      render: (r) => (
        <View>
          <Text style={styles.cellText}>{T(r.sign)}</Text>
          {r.degree_in_sign ? <Text variant="small">{r.degree_in_sign}</Text> : null}
        </View>
      ),
    },
    { key: "h", label: t("house"), width: 58, render: (r) => String(r.house ?? "—") },
    {
      key: "conj",
      label: t("conjunctions") || "Conjunctions",
      width: 120,
      render: (r) => (r.conjunctions ?? []).map(abbr).join(", ") || "—",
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
        <DataTable scroll columns={cols} rows={rows} rowKey={(r) => r.name} />
      </Section>
    </View>
  );
});

const ChartLalKitabSection = memo(function ChartLalKitabSection({
  data,
  style,
  bySign,
  signLabel,
}: {
  data: LalKitabChartResult;
  style: ChartStyle;
  bySign: string[][];
  signLabel: (sign: string) => string;
}) {
  const styles = useStyles();
  const { t, T } = useI18n();

  const cols = useMemo<Column<LalKitabPlanetRow>[]>(() => [
    { key: "g", label: t("graha"), width: 92, render: (r) => <Text style={styles.b}>{T(r.planet)}</Text> },
    {
      key: "h",
      label: t("house"),
      width: 112,
      render: (r) => (
        <View style={styles.chips}>
          <Text style={styles.b}>{String(r.house)}</Text>
          {r.isPakkaGhar ? <Chip tone="good" label={t("pakka")} /> : null}
        </View>
      ),
    },
    { key: "fs", label: t("lk_fixed_sign"), width: 102, render: (r) => T(r.fixedSign) },
    { key: "pk", label: t("lk_pakka_houses"), width: 92, render: (r) => r.pakkaHouses.join(", ") },
    { key: "s", label: t("sign"), width: 102, render: (r) => T(r.vedicSign) },
    {
      key: "d",
      label: t("dignity"),
      width: 112,
      render: (r) => (r.dignity === "n/a" ? "—" : <Chip tone={dignityTone(r.dignity)} label={T(r.dignity)} />),
    },
    { key: "w", label: t("occupants"), width: 120, render: (r) => r.companions.map(T).join(", ") || "—" },
  ], [t, T, styles.b, styles.chips]);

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
        <Text variant="small" style={styles.muted}>
          {t("empty_houses")}: {data.emptyHouses.join(", ") || t("none")}
        </Text>
        <DataTable scroll columns={cols} rows={data.rows} rowKey={(r) => r.planet} highlight={(r) => r.isPakkaGhar} />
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
    {
      key: "r",
      label: t("bala_rupas"),
      width: 78,
      render: (r) => <Chip tone={r.strong ? "good" : "bad"} label={r.totalRupas.toFixed(2)} />,
    },
    { key: "m", label: t("bala_min"), width: 64, render: (r) => r.requiredRupas.toFixed(1) },
    { key: "rk", label: t("bala_rank"), width: 58, render: (r) => `#${r.rank}` },
    { key: "st", label: t("bala_sthana"), width: 72, render: (r) => r.sthana.toFixed(1) },
    { key: "dg", label: t("bala_dig"), width: 64, render: (r) => r.dig.toFixed(1) },
    { key: "kl", label: t("bala_kala"), width: 68, render: (r) => r.kala.toFixed(1) },
    { key: "ch", label: t("bala_cheshta"), width: 74, render: (r) => r.cheshta.toFixed(1) },
    { key: "na", label: t("bala_naisargika"), width: 84, render: (r) => r.naisargika.toFixed(1) },
    { key: "dr", label: t("bala_drik"), width: 66, render: (r) => r.drik.toFixed(1) },
    { key: "tv", label: t("av_total"), width: 78, render: (r) => <Text style={styles.b}>{r.totalVirupas.toFixed(1)}</Text> },
  ], [t, T, styles.b]);

  const houseCols = useMemo<Column<BhavBalaRow>[]>(() => [
    { key: "h", label: t("house"), width: 56, render: (r) => <Text style={styles.b}>{String(r.house)}</Text> },
    { key: "s", label: t("sign"), width: 98, render: (r) => T(r.sign) },
    { key: "l", label: t("lord"), width: 88, render: (r) => T(r.lord) },
    { key: "r", label: t("bala_rupas"), width: 78, render: (r) => <Text style={styles.b}>{r.totalRupas.toFixed(2)}</Text> },
    { key: "rk", label: t("bala_rank"), width: 58, render: (r) => `#${r.rank}` },
    { key: "ad", label: t("bala_adhipati"), width: 84, render: (r) => r.adhipati.toFixed(1) },
    { key: "dg", label: t("bala_dig"), width: 66, render: (r) => r.dig.toFixed(1) },
    { key: "dr", label: t("bala_drik"), width: 66, render: (r) => r.drishti.toFixed(1) },
    { key: "tv", label: t("av_total"), width: 78, render: (r) => <Text style={styles.b}>{r.totalVirupas.toFixed(1)}</Text> },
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
  return (
    <View testID="transit-section">
      <Section title={t("chart_transit_today")}>
        {dailyReport ? (
          <TransitTodayBody report={dailyReport} lagna={lagna} moonLagna={moonLagna} style={style} signLabel={signLabel} />
        ) : (
          <QueryView query={dailyQuery} skeleton={<SkeletonCards count={1} />}>
            {(r) => <TransitTodayBody report={r} lagna={lagna} moonLagna={moonLagna} style={style} signLabel={signLabel} />}
          </QueryView>
        )}
      </Section>
    </View>
  );
});

const TransitTodayBody = memo(function TransitTodayBody({
  report,
  lagna,
  moonLagna,
  style,
  signLabel,
}: {
  report: DailyReport;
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
      <TransitsTable transits={report.transits} showLagnaAndBindus />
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
