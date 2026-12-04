import { useMemo, useState } from "react";
import { View } from "react-native";
import { KundliChart } from "@/components/kundli/KundliChart";
import { WesternWheel } from "@/components/kundli/WesternWheel";
import { TransitsTable } from "@/components/horoscope/parts";
import { DashaTreeView } from "@/components/tabs/DashaTab";
import { Card, Chip, DataTable, QueryView, SegmentedControl, Section, SkeletonCards, Stat, StatRow, Text, type Column } from "@/components/ui";
import { todayIn } from "@/domain/birth";
import { labelsBySign, placementsFor, retrogrades, SHODASHVARGA_CHARTS, signIndex } from "@/domain/chart";
import { buildCharDasha } from "@/domain/altDashas";
import { BAV_PLANETS, computeAshtakavarga, type BavPlanet, type PrastharaRow } from "@/domain/ashtakavarga";
import { computeBhavMadhyaAspects, type BhavMadhyaAspectRow } from "@/domain/bhavMadhyaAspects";
import { computeWesternSystem, type WesternPlanetAspect, type WesternPoint } from "@/domain/western";
import { dignityTone } from "@/domain/tone";
import { useDailyReport } from "@/hooks/useAstro";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences } from "@/state/preferences";
import { makeStyles, spacing, useTheme } from "@/theme";
import type { Birth, Chart, DailyReport, Dasha, HouseRow, PlanetPos } from "@/types/api";

type PlanetRow = { name: string; p: PlanetPos; retro: boolean };
type ChartKind = "D1" | "Chandra" | "D9";
type ChartView =
  | "all"
  | "lagna_chandra"
  | "d9"
  | "prastharashtakvarga"
  | "bhav_aspects"
  | "shodashvarga"
  | "vimshottari"
  | "char"
  | "western"
  | "transit";

export function ChartTab({ chart, kundli, dasha, dailyReport, birthIso, now }: {
  chart: Chart;
  kundli?: Birth;
  dasha?: Dasha;
  dailyReport?: DailyReport;
  birthIso?: string;
  now?: Date;
}) {
  const styles = useStyles();
  const theme = useTheme();
  const { t, T, abbr, lang } = useI18n();
  const style = usePreferences((s) => s.chartStyle);
  const setStyle = usePreferences((s) => s.setChartStyle);
  const [view, setView] = useState<ChartView>("all");
  const [avPlanet, setAvPlanet] = useState<BavPlanet>("Sun");
  const retro = useMemo(() => retrogrades(chart), [chart]);
  const ashtak = useMemo(() => computeAshtakavarga(chart), [chart]);
  const bhavAspects = useMemo(() => computeBhavMadhyaAspects(chart), [chart]);
  const effectiveBirth = birthIso ?? dasha?.mahadashas[0]?.start ?? "2000-01-01T00:00:00";
  const charDasha = useMemo(() => buildCharDasha(chart, effectiveBirth, now), [chart, effectiveBirth, now]);
  const western = useMemo(() => computeWesternSystem(chart), [chart]);
  const hasTransitSource = Boolean(dailyReport || kundli);
  const showTransit = hasTransitSource && (view === "all" || view === "transit");
  const day = todayIn(kundli?.tz ?? "Asia/Kolkata");
  const dailyQuery = useDailyReport(kundli ?? null, lang, day, !dailyReport && !!kundli && showTransit);
  const mark = lang === "en" ? "ᴿ" : "(व)";
  const d1 = placementsFor(chart, "D1");
  const chandra = placementsFor(chart, "Chandra");
  const d9 = placementsFor(chart, "D9");
  const moon = chart.planets.Moon;
  const ds = chart.doshas;
  const rows: PlanetRow[] = Object.entries(chart.planets).map(([name, p]) => ({ name, p, retro: retro[name] }));

  const planetCols: Column<PlanetRow>[] = [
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
    { key: "h", label: t("house"), width: 64, render: (r) => String(r.p.house) },
    { key: "d", label: t("dignity"), width: 124, render: (r) => r.p.dignity === "n/a" ? "—" : <Chip tone={dignityTone(r.p.dignity)} label={T(r.p.dignity)} /> },
  ];
  const houseCols: Column<HouseRow>[] = [
    { key: "h", label: t("house"), width: 64, render: (h) => String(h.house) },
    { key: "s", label: t("sign"), width: 108, render: (h) => T(h.sign) },
    { key: "l", label: t("lord"), width: 92, render: (h) => T(h.lord) },
    { key: "o", label: t("occupants"), width: 140, render: (h) => h.planets.map(T).join(", ") || "—" },
  ];

  const signShort = (s: string) => (lang === "en" ? s.slice(0, 3) : T(s));
  const rowLabel = (k: PrastharaRow["contributor"]) =>
    k === "Total" ? t("av_total") : k === "SAV" ? t("av_sav") : k === "Lagna" ? t("lagna") : T(k);

  const prastharaCols: Column<PrastharaRow>[] = [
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
        const tone = r.isSummary ? styles.b : val === 1 ? [styles.b, { color: theme.colors.accent }] : styles.muted;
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
  const showPrasthara = view === "all" || view === "prastharashtakvarga";
  const showBhavAspects = view === "all" || view === "bhav_aspects";
  const showShodashvarga = view === "all" || view === "shodashvarga";
  const showVimshottari = !!dasha && (view === "all" || view === "vimshottari");
  const showChar = view === "all" || view === "char";
  const showWestern = view === "all" || view === "western";
  const showCharts = view === "all" || view === "lagna_chandra" || view === "d9";

  const westernPlanetCols: Column<WesternPoint>[] = [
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
  ];

  const westernAspectCols: Column<WesternPlanetAspect>[] = [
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
  ];

  const bhavAspectCols: Column<BhavMadhyaAspectRow>[] = [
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
  ];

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
        segments={[{ value: "north", label: t("north") }, { value: "south", label: t("south") }]} />
      <SegmentedControl testID="chart-view" value={view} onChange={setView} scroll
        segments={[
          { value: "all", label: t("chart_all") },
          { value: "lagna_chandra", label: t("chart_lagna_chandra") },
          { value: "d9", label: t("chart_d9") },
          { value: "prastharashtakvarga", label: t("chart_prasthara") },
          { value: "bhav_aspects", label: t("chart_bhav_aspects") },
          { value: "shodashvarga", label: t("chart_shodashvarga") },
          ...(dasha ? [{ value: "vimshottari" as const, label: t("chart_vimshottari") }] : []),
          { value: "char", label: t("dasha_char") },
          { value: "western", label: t("chart_western") },
          ...(hasTransitSource ? [{ value: "transit" as const, label: t("chart_transit_today") }] : []),
        ]} />
      {showCharts && (() => {
        const chartMap: Record<ChartKind, {
          title: string;
          pl: { lagna: number; planets: Record<string, number> };
          ascLabel: string;
          centreLabel: string;
          retro: Record<string, boolean>;
        }> = {
          D1: { title: t("d1"), pl: d1, ascLabel: t("asc"), centreLabel: t("rashi"), retro },
          Chandra: { title: t("chandra"), pl: chandra, ascLabel: t("chandra_short"), centreLabel: t("chandra_short"), retro },
          D9: { title: t("d9"), pl: d9, ascLabel: t("asc"), centreLabel: t("rashi"), retro: {} },
        };
        const visible: ChartKind[] =
          view === "lagna_chandra" ? ["D1", "Chandra"] : view === "d9" ? ["D9"] : ["D1", "Chandra", "D9"];
        return visible.map((kind) => {
          const cfg = chartMap[kind];
          return (
            <Card key={kind} title={cfg.title}>
              <KundliChart testID={`chart-${kind}`} variant={style} lagna={cfg.pl.lagna}
                ascLabel={cfg.ascLabel} centreLabel={cfg.centreLabel}
                signLabel={signShort}
                bySign={labelsBySign(cfg.pl.planets, abbr, cfg.retro, mark)} />
            </Card>
          );
        });
      })()}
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
      {showShodashvarga && (
        <View testID="shodashvarga-section">
          <Section title={t("shodashvarga_title")}>
            <View testID="shodashvarga-list">
              {SHODASHVARGA_CHARTS.filter((v) => v === "D1" || Boolean(chart.vargas[v])).map((v) => {
                const pl = placementsFor(chart, v);
                return (
                  <Card key={v} title={`${v} · ${t(`varga_${v.toLowerCase()}`)}`}>
                    <KundliChart testID={`shodash-${v}`} variant={style} lagna={pl.lagna}
                      ascLabel={t("asc")} centreLabel={v}
                      signLabel={signShort}
                      bySign={labelsBySign(pl.planets, abbr, v === "D1" ? retro : {}, mark)} />
                  </Card>
                );
              })}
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
      {showChar && (
        <View testID="char-dasha-section">
          <Section title={t("dasha_char")}>
            <DashaTreeView dasha={charDasha} now={now} testIDPrefix="char-dasha" />
          </Section>
        </View>
      )}
      {showWestern && (
        <View testID="western-section">
          <Section title={t("chart_western")}>
            <StatRow>
              <Stat label={t("western_rising")} value={`${T(western.ascendant.sign)} ${western.ascendant.degreeInSign}`} />
              <Stat label={T("Sun")} value={`${T(western.sun.sign)} ${western.sun.degreeInSign}`} />
              <Stat label={T("Moon")} value={`${T(western.moon.sign)} ${western.moon.degreeInSign}`} />
            </StatRow>
            <Card title={t("western_wheel")}>
              <WesternWheel
                testID="western-wheel"
                ascLongitude={western.ascendant.longitude}
                planets={western.planets}
                ascLabel={t("asc")}
                centreLabel={t("western_tropical")}
                abbr={abbr}
                signLabel={signShort}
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
      )}
      {showTransit && (
        <View testID="transit-section">
          <Section title={t("chart_transit_today")}>
            {dailyReport ? (
              <TransitTodayBody report={dailyReport} lagna={d1.lagna} moonLagna={chandra.lagna} style={style} signLabel={signShort} />
            ) : (
              <QueryView query={dailyQuery} skeleton={<SkeletonCards count={1} />}>
                {(r) => <TransitTodayBody report={r} lagna={d1.lagna} moonLagna={chandra.lagna} style={style} signLabel={signShort} />}
              </QueryView>
            )}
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
}));

function TransitTodayBody({
  report,
  lagna,
  moonLagna,
  style,
  signLabel,
}: {
  report: DailyReport;
  lagna: number;
  moonLagna: number;
  style: "north" | "south";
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
}
