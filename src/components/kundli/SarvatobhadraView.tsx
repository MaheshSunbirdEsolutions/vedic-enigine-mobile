import { memo, useMemo, useRef, useState } from "react";
import { GestureResponderEvent, LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Line, Rect, Text as SvgText } from "react-native-svg";
import { DateField } from "@/components/form/DateField";
import { H3 } from "@/components/reports/parts";
import { Card, Chip, DataTable, EmptyState, ErrorState, SegmentedControl, SkeletonCards, Stat, StatRow, type Column } from "@/components/ui";
import { todayIn } from "@/domain/birth";
import { PLANET_ORDER } from "@/domain/chart";
import { useSarvatobhadra } from "@/hooks/useAstro";
import { useI18n } from "@/i18n/I18nProvider";
import { useTheme } from "@/theme";
import type { Theme } from "@/theme";
import type { Kundli, SarvatobhadraReport } from "@/types/api";

type GridCell = {
  row: number;
  col: number;
  kind: string;
  en?: string;
  hi?: string;
  sub_en?: string;
  sub_hi?: string;
  label_en?: string;
  label_hi?: string;
  highlight_native?: boolean;
};

type ApiRayDir = {
  cells?: [number, number][];
  end_en?: string | null;
  end_hi?: string | null;
  end_kind?: string | null;
  hits?: string[];
  targets?: string[];
};

type PlanetVedhaRow = {
  planet: string;
  cell: [number, number];
  nakshatra?: string;
  sign?: string;
  degree_in_sign?: string;
  pada?: number;
  retrograde?: boolean;
  benefic?: boolean;
  vedha?: {
    left?: ApiRayDir;
    front?: ApiRayDir;
    right?: ApiRayDir;
  };
  directions?: {
    front?: ApiRayDir;
    left?: ApiRayDir;
    right?: ApiRayDir;
  };
  occupies?: string[];
  hits_pillars?: string[];
};

type ApiPillarVedhaHit = {
  planet: string;
  direction: "front" | "left" | "right" | "occupies" | string;
  benefic?: boolean;
  retrograde?: boolean;
};

type ApiPillarEntry = {
  status?: string;
  benefic_count?: number;
  malefic_count?: number;
  vedhas?: ApiPillarVedhaHit[];
};

type LegacyPillarRow = {
  target: string;
  native_value?: string;
  label_en?: string;
  label_hi?: string;
  piercing?: string[];
  piercing_planets?: string[];
  status?: string;
  status_label_en?: string;
  status_label_hi?: string;
};

type Props = {
  kundli?: Kundli;
  /** Optional preloaded report for direct component testing. */
  report?: SarvatobhadraReport;
};

const CELL = 80;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

const PILLAR_META = [
  { key: "nakshatra", en: "Janma Nakshatra", hi: "जन्म नक्षत्र", tagEn: "Nak", tagHi: "नक्ष" },
  { key: "rashi", en: "Janma Rashi", hi: "जन्म राशि", tagEn: "Rashi", tagHi: "राशि" },
  { key: "akshara", en: "Janma Akshara", hi: "जन्म अक्षर", tagEn: "Aksh", tagHi: "अक्ष" },
  { key: "tithi", en: "Birth Tithi", hi: "जन्म तिथि", tagEn: "Tithi", tagHi: "तिथि" },
  { key: "vara", en: "Birth Vara", hi: "जन्म वार", tagEn: "Vara", tagHi: "वार" },
] as const;

const DIR_LABEL: Record<string, { en: string; hi: string }> = {
  front: { en: "Front", hi: "सम्मुख" },
  left: { en: "Left", hi: "वाम" },
  right: { en: "Right", hi: "दक्षिण" },
  occupies: { en: "Occupies", hi: "स्थित" },
};

const CELL_FILL_LIGHT: Record<string, string> = {
  nakshatra: "#fffaf2",
  swara: "#fdf0d5",
  vowel: "#fdf0d5",
  vyanjana: "#f5efe6",
  rashi: "#fbeadf",
  tithi_vara: "#f6e3c2",
};

const STATUS_TONE: Record<string, "good" | "bad" | "mixed" | "neutral"> = {
  favorable: "good",
  benefic: "good",
  clear: "neutral",
  mixed: "mixed",
  afflicted: "bad",
  challenging: "bad",
};

function clampZoom(z: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z * 100) / 100));
}

function touchDistance(e: GestureResponderEvent): number | null {
  const touches = e.nativeEvent.touches;
  if (!touches || touches.length < 2) return null;
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.hypot(dx, dy);
}

export const SarvatobhadraView = memo(function SarvatobhadraView({ kundli, report }: Props) {
  const { lang, t, T, abbr } = useI18n();
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const c = theme.colors;

  const [mode, setMode] = useState<"transit" | "natal">("transit");
  const [day, setDay] = useState(() => todayIn(kundli?.tz ?? "Asia/Kolkata"));
  const [showRays, setShowRays] = useState(true);
  const [activePlanet, setActivePlanet] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [chartWidth, setChartWidth] = useState(328);
  const [isPinching, setIsPinching] = useState(false);

  const pinchRef = useRef<{ dist: number; startZoom: number } | null>(null);

  const q = useSarvatobhadra(report ? null : (kundli ?? null), lang, day, !report && !!kundli);
  const sbc = report ?? q.data;

  const snapData = useMemo(() => {
    if (!sbc) return null;
    const raw = (mode === "transit" ? sbc.transit : sbc.natal) as Record<string, unknown> | undefined;
    if (!raw) return null;
    const planets = ((raw.planets ?? raw.vedhas ?? []) as PlanetVedhaRow[]);
    const rawPillars = raw.pillars ?? raw.pillar_status;
    const summary = raw.summary as { benefic_vedhas?: number; malefic_vedhas?: number; overall?: string } | undefined;
    return { planets, rawPillars, summary };
  }, [sbc, mode]);

  const statusLabel = (s: string) => {
    const key = s.toLowerCase();
    const m: Record<string, [string, string]> = {
      favorable: ["Favorable", "शुभ"],
      benefic: ["Benefic Vedha", "शुभ वेध"],
      clear: ["Clear", "शुद्ध / वेधरहित"],
      mixed: ["Mixed", "मिश्रित"],
      afflicted: ["Malefic Vedha", "अशुभ वेध"],
      challenging: ["Challenging", "सावधानी"],
    };
    return m[key] ? (lang === "hi" ? m[key][1] : m[key][0]) : s;
  };

  const pillarLabel = (k: string) => {
    const found = PILLAR_META.find((pm) => pm.key === k);
    return found ? (lang === "hi" ? found.hi : found.en) : k;
  };

  const onGridContainerLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 180 && Math.abs(w - chartWidth) > 4) {
      setChartWidth(w);
    }
  };

  const onTouchStart = (e: GestureResponderEvent) => {
    const d = touchDistance(e);
    if (d !== null && d > 0) {
      pinchRef.current = { dist: d, startZoom: zoom };
      setIsPinching(true);
    }
  };

  const onTouchMove = (e: GestureResponderEvent) => {
    const d = touchDistance(e);
    if (d !== null && pinchRef.current && pinchRef.current.dist > 0) {
      const next = clampZoom(pinchRef.current.startZoom * (d / pinchRef.current.dist));
      setZoom(next);
    }
  };

  const onTouchEnd = (e: GestureResponderEvent) => {
    if (!e.nativeEvent.touches || e.nativeEvent.touches.length < 2) {
      pinchRef.current = null;
      setIsPinching(false);
    }
  };

  if (!report && !kundli) {
    return <EmptyState message={t("no_data")} />;
  }
  if (q.isLoading && !sbc) return <SkeletonCards count={3} />;
  if (q.error && !sbc) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!sbc) return null;

  const nat = sbc.native;
  const cells: GridCell[] = Array.isArray(sbc.grid)
    ? (sbc.grid as GridCell[])
    : ((sbc.grid?.cells ?? []) as GridCell[]);
  const planets = snapData?.planets ?? [];

  const tagsByCoord: Record<string, string[]> = {};
  for (const pm of PILLAR_META) {
    const cellCoord = (nat as Record<string, { cell?: number[] } | undefined>)?.[pm.key]?.cell;
    if (Array.isArray(cellCoord) && cellCoord.length === 2) {
      const k = `${cellCoord[0]},${cellCoord[1]}`;
      tagsByCoord[k] = [...(tagsByCoord[k] ?? []), lang === "hi" ? pm.tagHi : pm.tagEn];
    }
  }

  const planetsByCell = new Map<string, PlanetVedhaRow[]>();
  for (const pl of planets) {
    if (Array.isArray(pl.cell) && pl.cell.length === 2) {
      const k = `${pl.cell[0]},${pl.cell[1]}`;
      planetsByCell.set(k, [...(planetsByCell.get(k) ?? []), pl]);
    }
  }

  const rayLines: { x1: number; y1: number; x2: number; y2: number; benefic: boolean; key: string }[] = [];
  if (showRays) {
    for (const pl of planets) {
      if (!Array.isArray(pl.cell) || pl.cell.length !== 2) continue;
      if (activePlanet && pl.planet !== activePlanet) continue;
      const hasApiShape = Boolean(pl.vedha);
      if (!activePlanet && hasApiShape && (!pl.hits_pillars || pl.hits_pillars.length === 0)) continue;

      const x1 = pl.cell[1] * CELL + CELL / 2;
      const y1 = pl.cell[0] * CELL + CELL / 2;
      const dirs = pl.vedha ?? pl.directions;
      if (!dirs) continue;

      for (const dir of ["left", "front", "right"] as const) {
        const ray = dirs[dir];
        const path = ray?.cells ?? [];
        if (!path.length) continue;
        if (!activePlanet && hasApiShape && (!ray?.hits || ray.hits.length === 0)) continue;
        const end = path[path.length - 1];
        rayLines.push({
          x1,
          y1,
          x2: end[1] * CELL + CELL / 2,
          y2: end[0] * CELL + CELL / 2,
          benefic: pl.benefic ?? (dir === "left"),
          key: `${pl.planet}-${dir}`,
        });
      }
    }
  }

  const cellLabel = (cell: GridCell) => {
    const en = cell.en ?? cell.label_en ?? "";
    const hi = cell.hi ?? cell.label_hi ?? en;
    if (cell.kind === "nakshatra") {
      if (lang === "hi") return hi;
      if (en === "Abhijit") return "Abhijit";
      return en.length > 10 ? `${en.slice(0, 9)}.` : en;
    }
    if (cell.kind === "rashi") return lang === "hi" ? hi : en.slice(0, 3);
    if (cell.kind === "tithi_vara") return lang === "hi" ? hi : en;
    if (cell.en && cell.hi && cell.hi !== cell.en) {
      return lang === "hi" ? hi : `${hi} / ${en}`;
    }
    return lang === "hi" ? hi : en;
  };

  const cellFill = (cell: GridCell, isNative: boolean) => {
    const isCenter = cell.row === 4 && cell.col === 4;
    if (theme.mode === "dark") {
      if (isNative) return c.accentSoft;
      if (isCenter) return c.mixedSoft;
      if (cell.kind === "nakshatra") return c.card;
      if (cell.kind === "rashi") return c.goodSoft;
      if (cell.kind === "swara" || cell.kind === "vowel") return c.mixedSoft;
      return c.panel;
    }
    if (isCenter) return "#f2dab0";
    return CELL_FILL_LIGHT[cell.kind] ?? "#fffaf2";
  };

  const nativeValueText = (k: string) => {
    if (!nat) return "—";
    if (k === "nakshatra") return `${T(nat.nakshatra.name)} (${t("pada")} ${nat.nakshatra.pada ?? 1})`;
    if (k === "rashi") return T(nat.rashi.sign);
    if (k === "akshara") {
      return lang === "hi"
        ? `${nat.akshara.syllable_hi} (${nat.akshara.letter_hi})`
        : `${nat.akshara.syllable_en} / ${nat.akshara.syllable_hi} (${nat.akshara.letter_en})`;
    }
    if (k === "tithi") {
      const paksha = (nat.tithi as { paksha?: string }).paksha;
      return `${paksha ? `${T(paksha)} ` : ""}${T(nat.tithi.name)} · ${lang === "hi" ? nat.tithi.group_hi : nat.tithi.group_en}`;
    }
    if (k === "vara") {
      const grp = (nat.vara as { group_en?: string; group_hi?: string });
      const grpTxt = lang === "hi" ? grp.group_hi : grp.group_en;
      const vName = lang === "hi" ? nat.vara.name_hi : nat.vara.name_en;
      return grpTxt ? `${vName} (${grpTxt})` : vName;
    }
    return "—";
  };

  type PillarRowUi = {
    key: string;
    target: string;
    val: string;
    hits: ApiPillarVedhaHit[];
    fallbackPlanets: string;
    statusKey: string;
    statusText: string;
  };

  const pillarRows: PillarRowUi[] = (() => {
    const rp = snapData?.rawPillars;
    if (Array.isArray(rp)) {
      return (rp as LegacyPillarRow[]).map((r, i) => ({
        key: `${r.target}-${i}`,
        target: (lang === "hi" ? r.label_hi : r.label_en) || pillarLabel(r.target),
        val: r.native_value ?? "—",
        hits: [],
        fallbackPlanets: (r.piercing_planets ?? r.piercing ?? []).map((p) => abbr(p)).join(", ") || "—",
        statusKey: (r.status ?? r.status_label_en ?? "clear").toLowerCase(),
        statusText: (lang === "hi" ? r.status_label_hi : r.status_label_en) || r.status || "—",
      }));
    }
    if (rp && typeof rp === "object") {
      const dict = rp as Record<string, ApiPillarEntry>;
      return PILLAR_META.map((pm) => {
        const entry = dict[pm.key] ?? {};
        const st = String(entry.status ?? "clear").toLowerCase();
        return {
          key: pm.key,
          target: lang === "hi" ? pm.hi : pm.en,
          val: nativeValueText(pm.key),
          hits: entry.vedhas ?? [],
          fallbackPlanets: "—",
          statusKey: st,
          statusText: statusLabel(st),
        };
      });
    }
    return [];
  })();

  const summaryInfo = (() => {
    if (snapData?.summary) {
      return {
        overall: String(snapData.summary.overall ?? "clear"),
        benefic: Number(snapData.summary.benefic_vedhas ?? 0),
        malefic: Number(snapData.summary.malefic_vedhas ?? 0),
      };
    }
    let ben = 0;
    let mal = 0;
    for (const row of pillarRows) {
      for (const h of row.hits) {
        if (h.benefic) ben += 1;
        else mal += 1;
      }
    }
    const overall = ben + mal === 0 ? "clear" : mal === 0 ? "favorable" : ben === 0 ? "challenging" : ben > mal ? "favorable" : mal > ben ? "challenging" : "mixed";
    return { overall, benefic: ben, malefic: mal };
  })();

  const planetChipsList: { planet: string; benefic?: boolean }[] = planets.length > 0
    ? planets.map((pl) => ({ planet: pl.planet, benefic: pl.benefic }))
    : PLANET_ORDER.map((p) => ({ planet: p }));

  const pillarCols: Column<PillarRowUi>[] = [
    { key: "target", label: lang === "hi" ? "तत्व" : "Target", width: 124, render: (r) => <Text style={styles.cellB}>{r.target}</Text> },
    { key: "val", label: lang === "hi" ? "जन्म मान" : "Native Value", width: 155, render: (r) => r.val },
    {
      key: "planets",
      label: lang === "hi" ? "वेध ग्रह" : "Piercing Planets (Vedha)",
      width: 210,
      render: (r) => {
        if (r.hits.length === 0) return r.fallbackPlanets;
        return (
          <View style={styles.inlineChips}>
            {r.hits.map((v, idx) => {
              const dir = DIR_LABEL[v.direction] ?? { en: v.direction, hi: v.direction };
              return (
                <Chip
                  key={`${v.planet}-${v.direction}-${idx}`}
                  tone={v.benefic ? "good" : "bad"}
                  label={`${T(v.planet)} (${lang === "hi" ? dir.hi : dir.en})`}
                />
              );
            })}
          </View>
        );
      },
    },
    {
      key: "status",
      label: lang === "hi" ? "स्थिति" : "Status",
      width: 120,
      render: (r) => <Chip tone={STATUS_TONE[r.statusKey] ?? "neutral"} label={r.statusText} />,
    },
  ];

  const renderDirCell = (pl: PlanetVedhaRow, dir: "left" | "front" | "right") => {
    const r = pl.vedha?.[dir] ?? pl.directions?.[dir];
    if (!r) return "—";
    const endLabel = lang === "hi" ? (r.end_hi ?? r.end_en) : (r.end_en ? T(r.end_en) : undefined);
    const hits = r.hits ?? r.targets ?? [];
    if (!endLabel && hits.length === 0) return "—";
    return (
      <View style={{ gap: 4 }}>
        {endLabel ? <Text style={styles.cellText}>{endLabel}</Text> : null}
        {hits.length > 0 && (
          <View style={styles.inlineChips}>
            {hits.map((h) => (
              <Chip key={h} tone={pl.benefic === false ? "bad" : pl.benefic === true ? "good" : "mixed"} label={pillarLabel(h)} />
            ))}
          </View>
        )}
      </View>
    );
  };

  const vedhaCols: Column<PlanetVedhaRow>[] = [
    {
      key: "planet",
      label: t("graha"),
      width: 132,
      render: (pl) => (
        <View style={styles.inlineChips}>
          <Text style={styles.cellB}>{T(pl.planet)}</Text>
          {typeof pl.benefic === "boolean" && (
            <Chip tone={pl.benefic ? "good" : "bad"} label={pl.benefic ? (lang === "hi" ? "शुभ" : "Ben") : (lang === "hi" ? "पाप" : "Mal")} />
          )}
          {pl.retrograde && !["Rahu", "Ketu"].includes(pl.planet) && (
            <Chip tone="neutral" label={lang === "hi" ? "वक्री" : "R"} />
          )}
        </View>
      ),
    },
    {
      key: "pos",
      label: `${t("nakshatra")} (28)`,
      width: 120,
      render: (pl) => `${pl.nakshatra ? T(pl.nakshatra) : "—"}${pl.pada ? ` (${pl.pada})` : ""}`,
    },
    {
      key: "sign",
      label: t("sign"),
      width: 148,
      render: (pl) => (pl.sign ? `${T(pl.sign)}${pl.degree_in_sign ? ` ${pl.degree_in_sign}` : ""}` : "—"),
    },
    { key: "left", label: lang === "hi" ? "वाम (Left)" : "Left (Vama)", width: 128, render: (pl) => renderDirCell(pl, "left") },
    { key: "front", label: lang === "hi" ? "सम्मुख (Front)" : "Front (Sammukha)", width: 128, render: (pl) => renderDirCell(pl, "front") },
    { key: "right", label: lang === "hi" ? "दक्षिण (Right)" : "Right (Dakshina)", width: 128, render: (pl) => renderDirCell(pl, "right") },
    {
      key: "hits",
      label: lang === "hi" ? "जन्म वेध" : "Target Hits",
      width: 160,
      render: (pl) => {
        const list = pl.hits_pillars ?? [];
        if (list.length === 0) return "—";
        return (
          <View style={styles.inlineChips}>
            {list.map((h) => (
              <Chip key={h} tone={pl.benefic === false ? "bad" : "good"} label={pillarLabel(h)} />
            ))}
          </View>
        );
      },
    },
  ];

  const svgSize = Math.round(chartWidth * zoom);

  return (
    <View testID="sarvatobhadra-section" style={styles.root}>
      <Card style={styles.controlsCard}>
        <H3>
          {lang === "hi" ? "सर्वतोभद्र चक्र (9×9 वेध चक्र)" : "Sarvatobhadra Chakra"}
        </H3>
        <Text style={styles.note}>
          {lang === "hi"
            ? "शास्त्रीय 9×9 सर्वतोभद्र चक्र (28 नक्षत्र अभिजित सहित, 16 स्वर, 20 व्यंजन, 12 राशियाँ, तिथि व वार) तथा सम्मुख, वाम एवं दक्षिण ग्रह वेध विश्लेषण।"
            : "Classical 9×9 Sarvatobhadra Chakra showing 28 Nakshatras (including Abhijit), 16 Swaras, 20 Consonants, 12 Rashis, Tithi & Vara with Front, Left and Right planetary Vedhas."}
        </Text>
        <SegmentedControl
          testID="sbc-mode"
          segments={[
            { value: "transit", label: lang === "hi" ? "गोचर सर्वतोभद्र" : "Transit (Gochara)" },
            { value: "natal", label: lang === "hi" ? "जन्म सर्वतोभद्र" : "Natal (Birth)" },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === "transit" && (
          <View style={styles.dateRow}>
            <DateField label={lang === "hi" ? "गोचर दिनांक" : "Transit Date"} value={day} onChange={setDay} testID="sbc-date" />
          </View>
        )}
      </Card>

      {/* 6 Native Target & Vedha Summary Cards */}
      <StatRow>
        <Stat label={lang === "hi" ? "जन्म नक्षत्र" : "Janma Nakshatra"} value={`${T(nat.nakshatra.name)} (${nat.nakshatra.pada ?? 1})`} />
        <Stat label={lang === "hi" ? "जन्म राशि" : "Janma Rashi"} value={T(nat.rashi.sign)} />
        <Stat
          label={lang === "hi" ? "जन्म अक्षर" : "Janma Akshara"}
          value={lang === "hi" ? `${nat.akshara.syllable_hi} (${nat.akshara.letter_hi})` : `${nat.akshara.syllable_en} (${nat.akshara.letter_en})`}
        />
        <Stat
          label={lang === "hi" ? "जन्म तिथि" : "Birth Tithi"}
          value={`${T(nat.tithi.name)} (${lang === "hi" ? nat.tithi.group_hi : nat.tithi.group_en})`}
        />
        <Stat label={lang === "hi" ? "जन्म वार" : "Birth Vara"} value={lang === "hi" ? nat.vara.name_hi : nat.vara.name_en} />
        <Stat label={lang === "hi" ? "वेध स्थिति" : "Vedha Summary"}>
          <Chip
            tone={STATUS_TONE[summaryInfo.overall.toLowerCase()] ?? "neutral"}
            label={statusLabel(summaryInfo.overall)}
          />
          <Text style={styles.note}>
            {`${summaryInfo.benefic} ${lang === "hi" ? "शुभ" : "benefic"} · ${summaryInfo.malefic} ${lang === "hi" ? "अशुभ" : "malefic"}`}
          </Text>
        </Stat>
      </StatRow>

      {/* Trace Vedha Rays Filter Chips */}
      <Card style={styles.controlsCard}>
        <View style={styles.traceHeader}>
          <Text style={styles.traceLabel}>
            {lang === "hi" ? "वेध देखने हेतु ग्रह चुनें:" : "Trace Vedha Rays:"}
          </Text>
          <Pressable
            testID="sbc-toggle-rays"
            onPress={() => setShowRays((x) => !x)}
            style={[styles.chip, showRays && styles.chipActive]}
          >
            <Text style={[styles.chipText, showRays && styles.chipTextActive]}>
              {showRays ? (lang === "hi" ? "किरणें: चालू" : "Rays: ON") : (lang === "hi" ? "किरणें: बंद" : "Rays: OFF")}
            </Text>
          </Pressable>
        </View>
        <View style={styles.chipRow}>
          <Pressable
            testID="sbc-filter-all"
            onPress={() => setActivePlanet(null)}
            style={[styles.chip, activePlanet === null && styles.chipSelectedOutline]}
          >
            <Text style={[styles.chipText, activePlanet === null && styles.chipTextActive]}>
              {lang === "hi" ? "सक्रिय वेध (सभी)" : "Active Hits (All)"}
            </Text>
          </Pressable>
          {planetChipsList.map(({ planet: p, benefic }) => {
            const isSel = activePlanet === p;
            const toneStyle = benefic === true ? styles.chipGood : benefic === false ? styles.chipBad : undefined;
            const toneText = benefic === true ? styles.chipTextGood : benefic === false ? styles.chipTextBad : undefined;
            return (
              <Pressable
                key={p}
                testID={`sbc-filter-${p}`}
                onPress={() => setActivePlanet((prev) => (prev === p ? null : p))}
                style={[styles.chip, !isSel && toneStyle, isSel && styles.chipSelectedOutline]}
              >
                <Text style={[styles.chipText, !isSel && toneText, isSel && styles.chipTextActive]}>
                  {T(p)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Zoomable 9x9 Grid SVG */}
      <Card style={styles.gridCard}>
        <View style={styles.zoomBar}>
          <Text style={styles.zoomHint}>
            {lang === "hi" ? "पिंच या बटन से ज़ूम करें" : "Pinch or tap + / − to zoom"}
          </Text>
          <View style={styles.zoomBtns}>
            <Pressable
              testID="sbc-zoom-out"
              accessibilityLabel="Zoom out"
              disabled={zoom <= MIN_ZOOM}
              onPress={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
              style={[styles.zoomBtn, zoom <= MIN_ZOOM && styles.zoomBtnDisabled]}
            >
              <Text style={styles.zoomBtnTxt}>−</Text>
            </Pressable>
            <Pressable
              testID="sbc-zoom-reset"
              accessibilityLabel="Reset zoom"
              onPress={() => setZoom(MIN_ZOOM)}
              style={styles.zoomLevelBtn}
            >
              <Text style={styles.zoomLevelTxt}>{`${Math.round(zoom * 100)}%`}</Text>
            </Pressable>
            <Pressable
              testID="sbc-zoom-in"
              accessibilityLabel="Zoom in"
              disabled={zoom >= MAX_ZOOM}
              onPress={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
              style={[styles.zoomBtn, zoom >= MAX_ZOOM && styles.zoomBtnDisabled]}
            >
              <Text style={styles.zoomBtnTxt}>+</Text>
            </Pressable>
          </View>
        </View>

        <View
          testID="sbc-grid-viewport"
          onLayout={onGridContainerLayout}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
          style={styles.viewport}
        >
          <ScrollView
            horizontal
            nestedScrollEnabled
            scrollEnabled={zoom > 1 && !isPinching}
            showsHorizontalScrollIndicator={zoom > 1}
            contentContainerStyle={styles.scrollCenter}
          >
            <ScrollView
              nestedScrollEnabled
              scrollEnabled={zoom > 1 && !isPinching}
              showsVerticalScrollIndicator={zoom > 1}
              style={{ maxHeight: zoom > 1 ? Math.round(chartWidth * 1.18) : undefined }}
            >
              <Svg
                testID="sbc-grid-svg"
                width={svgSize}
                height={svgSize}
                viewBox="-26 -24 772 768"
                accessibilityLabel="Sarvatobhadra 9x9 Grid"
              >
                <SvgText x={360} y={-8} fontSize={12} fontWeight="700" fill={c.muted} textAnchor="middle">
                  {lang === "hi" ? "पूर्व (East)" : "EAST"}
                </SvgText>
                <SvgText x={734} y={360} fontSize={12} fontWeight="700" fill={c.muted} textAnchor="middle" transform="rotate(90 734 360)">
                  {lang === "hi" ? "दक्षिण (South)" : "SOUTH"}
                </SvgText>
                <SvgText x={360} y={738} fontSize={12} fontWeight="700" fill={c.muted} textAnchor="middle">
                  {lang === "hi" ? "पश्चिम (West)" : "WEST"}
                </SvgText>
                <SvgText x={-12} y={360} fontSize={12} fontWeight="700" fill={c.muted} textAnchor="middle" transform="rotate(-90 -12 360)">
                  {lang === "hi" ? "उत्तर (North)" : "NORTH"}
                </SvgText>

                {cells.map((cell) => {
                  const x = cell.col * CELL;
                  const y = cell.row * CELL;
                  const coordKey = `${cell.row},${cell.col}`;
                  const tags = tagsByCoord[coordKey] ?? [];
                  const pls = planetsByCell.get(coordKey) ?? [];
                  const isNative = tags.length > 0 || Boolean(cell.highlight_native);
                  const fill = cellFill(cell, isNative);
                  const fontSz = cell.kind === "nakshatra" ? 9.5 : cell.kind === "rashi" ? 11.5 : cell.kind === "tithi_vara" ? 11 : 12;
                  const subText = lang === "hi" ? cell.sub_hi : cell.sub_en;

                  return (
                    <G key={`${cell.row}-${cell.col}`}>
                      <Rect
                        x={x}
                        y={y}
                        width={CELL}
                        height={CELL}
                        fill={fill}
                        stroke={isNative ? c.accent : c.chartLine}
                        strokeWidth={isNative ? 2.2 : 1}
                      />
                      {isNative && (
                        <Rect
                          x={x + 2}
                          y={y + 2}
                          width={CELL - 4}
                          height={CELL - 4}
                          fill="none"
                          stroke={c.accent}
                          strokeWidth={0.8}
                          strokeDasharray="3,2"
                          opacity={0.7}
                        />
                      )}
                      <SvgText
                        x={x + CELL / 2}
                        y={pls.length ? y + 18 : y + (subText ? 26 : CELL / 2 + 3)}
                        fontSize={fontSz}
                        fontWeight={cell.kind === "rashi" || cell.kind === "tithi_vara" || isNative ? "700" : "600"}
                        fill={c.ink}
                        textAnchor="middle"
                      >
                        {cellLabel(cell)}
                      </SvgText>
                      {subText && (
                        <SvgText
                          x={x + CELL / 2}
                          y={y + 44}
                          fontSize={8.2}
                          fill={c.muted}
                          textAnchor="middle"
                        >
                          {subText}
                        </SvgText>
                      )}
                      {tags.length > 0 && (
                        <SvgText
                          x={x + CELL / 2}
                          y={y + CELL - 8}
                          fontSize={8.5}
                          fontWeight="700"
                          fill={c.accent}
                          textAnchor="middle"
                        >
                          {`★ ${tags.join("/")}`}
                        </SvgText>
                      )}
                      {pls.length > 0 && (
                        <G>
                          {pls.map((pl, idx) => {
                            const cols = pls.length > 2 ? 2 : pls.length;
                            const colIdx = idx % cols;
                            const rowIdx = Math.floor(idx / cols);
                            const px = x + (CELL / (cols + 1)) * (colIdx + 1);
                            const py = y + 39 + rowIdx * 14;
                            const isSel = activePlanet === pl.planet;
                            const pColor = pl.benefic === false ? c.bad : c.good;
                            const retroTxt = pl.retrograde && !["Rahu", "Ketu"].includes(pl.planet) ? (lang === "en" ? "ᴿ" : "(व)") : "";
                            return (
                              <G key={pl.planet} onPress={() => setActivePlanet((prev) => (prev === pl.planet ? null : pl.planet))}>
                                {isSel && <Circle cx={px} cy={py - 3} r={11} fill={c.accentSoft} stroke={c.accent} strokeWidth={1.2} />}
                                <SvgText
                                  x={px}
                                  y={py}
                                  fontSize={10.5}
                                  fontWeight="700"
                                  fill={pColor}
                                  textAnchor="middle"
                                >
                                  {`${abbr(pl.planet)}${retroTxt}`}
                                </SvgText>
                              </G>
                            );
                          })}
                        </G>
                      )}
                    </G>
                  );
                })}

                {rayLines.map((rl) => (
                  <Line
                    key={rl.key}
                    x1={rl.x1}
                    y1={rl.y1}
                    x2={rl.x2}
                    y2={rl.y2}
                    stroke={rl.benefic ? c.good : c.bad}
                    strokeWidth={activePlanet ? 2.4 : 1.8}
                    strokeOpacity={0.72}
                    strokeDasharray={rl.benefic ? "5,3" : undefined}
                  />
                ))}
              </Svg>
            </ScrollView>
          </ScrollView>
        </View>

        <View style={styles.rayLegend}>
          <Chip tone="good" label={lang === "hi" ? "हरा = शुभ ग्रह / वेध" : "Green = Benefic Planet / Vedha"} />
          <Chip tone="bad" label={lang === "hi" ? "लाल = पाप ग्रह / वेध" : "Red = Malefic Planet / Vedha"} />
          <Chip tone="mixed" label={lang === "hi" ? "★ नारंगी बॉर्डर = 5 जन्म आधार" : "★ Orange Border = Native's 5 Targets"} />
        </View>
      </Card>

      {/* 5 Native Pillars Table */}
      {pillarRows.length > 0 && (
        <Card>
          <H3>{lang === "hi" ? "पंच अंग वेध फल (जन्म आधारों पर प्रभाव)" : "5 Native Targets — Sarvatobhadra Vedha Status"}</H3>
          <DataTable scroll columns={pillarCols} rowKey={(r) => r.key} rows={pillarRows} />
        </Card>
      )}

      {/* Planetary Positions & Tri-Directional Vedhas Table */}
      {planets.length > 0 && (
        <Card>
          <H3>{lang === "hi" ? "ग्रह नक्षत्र स्थिति एवं त्रिविध वेध" : "Planetary Positions & Tri-Directional Vedhas"}</H3>
          <DataTable scroll columns={vedhaCols} rowKey={(r) => r.planet} rows={planets} />
        </Card>
      )}
    </View>
  );
});

const makeStyles = (theme: Theme) =>
  StyleSheet.create({
    root: { gap: 12 },
    controlsCard: { gap: 10 },
    note: { fontSize: 12.5, lineHeight: 18, color: theme.colors.muted, fontFamily: theme.fonts.regular },
    dateRow: { marginTop: 2 },
    traceHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    traceLabel: { fontSize: 12.5, fontFamily: theme.fonts.semibold, color: theme.colors.ink },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.line,
      backgroundColor: theme.colors.card,
    },
    chipActive: { backgroundColor: theme.colors.accentSoft, borderColor: theme.colors.accent },
    chipSelectedOutline: {
      backgroundColor: theme.colors.accentSoft,
      borderColor: theme.colors.accent,
      borderWidth: 1.5,
    },
    chipGood: { backgroundColor: theme.colors.goodSoft, borderColor: "transparent" },
    chipBad: { backgroundColor: theme.colors.badSoft, borderColor: "transparent" },
    chipText: { fontSize: 12, fontFamily: theme.fonts.medium, color: theme.colors.muted },
    chipTextActive: { color: theme.colors.accent, fontFamily: theme.fonts.semibold },
    chipTextGood: { color: theme.colors.good, fontFamily: theme.fonts.semibold },
    chipTextBad: { color: theme.colors.bad, fontFamily: theme.fonts.semibold },
    gridCard: { gap: 10 },
    zoomBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    zoomHint: { fontSize: 11.5, fontFamily: theme.fonts.regular, color: theme.colors.muted, flexShrink: 1 },
    zoomBtns: { flexDirection: "row", alignItems: "center", gap: 6 },
    zoomBtn: {
      width: 30,
      height: 30,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.colors.line,
      backgroundColor: theme.colors.panel,
      alignItems: "center",
      justifyContent: "center",
    },
    zoomBtnDisabled: { opacity: 0.4 },
    zoomBtnTxt: { fontSize: 16, fontFamily: theme.fonts.bold, color: theme.colors.ink, lineHeight: 20 },
    zoomLevelBtn: {
      minWidth: 50,
      height: 30,
      paddingHorizontal: 8,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.colors.line,
      backgroundColor: theme.colors.card,
      alignItems: "center",
      justifyContent: "center",
    },
    zoomLevelTxt: { fontSize: 12, fontFamily: theme.fonts.semibold, color: theme.colors.ink },
    viewport: { width: "100%", overflow: "hidden", borderRadius: 10 },
    scrollCenter: { flexGrow: 1, justifyContent: "center", alignItems: "center" },
    rayLegend: { flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center" },
    inlineChips: { flexDirection: "row", flexWrap: "wrap", gap: 4, alignItems: "center" },
    cellText: { fontSize: 12.5, fontFamily: theme.fonts.regular, color: theme.colors.ink },
    cellB: { fontFamily: theme.fonts.semibold, fontSize: 13.5, color: theme.colors.ink },
  });
