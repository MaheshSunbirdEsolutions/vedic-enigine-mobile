import { memo, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { G, Line, Rect, Text as SvgText } from "react-native-svg";
import { DateField } from "@/components/form/DateField";
import { H3 } from "@/components/reports/parts";
import { Card, Chip, DataTable, EmptyState, ErrorState, SegmentedControl, SkeletonCards, type Column } from "@/components/ui";
import { todayIn } from "@/domain/birth";
import { PLANET_ORDER } from "@/domain/chart";
import { useSarvatobhadra } from "@/hooks/useAstro";
import { useI18n } from "@/i18n/I18nProvider";
import { useTheme } from "@/theme";
import type { Theme } from "@/theme";
import type { Kundli, SarvatobhadraReport } from "@/types/api";

type VedhaInfo = {
  planet: string;
  cell: [number, number];
  nakshatra?: string;
  sign?: string;
  pada?: number;
  directions?: {
    front?: { cells?: [number, number][]; targets?: string[]; hits?: string[] };
    left?: { cells?: [number, number][]; targets?: string[]; hits?: string[] };
    right?: { cells?: [number, number][]; targets?: string[]; hits?: string[] };
  };
};

type PillarStatusRow = {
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

const CELL = 44;
const GRID_PX = CELL * 9;

export const SarvatobhadraView = memo(function SarvatobhadraView({ kundli, report }: Props) {
  const { lang, t, T, abbr } = useI18n();
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const c = theme.colors;

  const [mode, setMode] = useState<"transit" | "natal">("transit");
  const [day, setDay] = useState(() => todayIn(kundli?.tz ?? "Asia/Kolkata"));
  const [showRays, setShowRays] = useState(true);
  const [activePlanet, setActivePlanet] = useState<string | null>(null);

  const q = useSarvatobhadra(report ? null : (kundli ?? null), lang, day, !report && !!kundli);
  const sbc = report ?? q.data;

  const modeData = useMemo(() => {
    if (!sbc) return null;
    const raw = (mode === "transit" ? sbc.transit : sbc.natal) as Record<string, unknown> | undefined;
    if (!raw) return null;
    const vedhas = ((raw.vedhas ?? raw.planets ?? []) as VedhaInfo[]);
    const pillars = ((raw.pillar_status ?? raw.pillars ?? []) as PillarStatusRow[]);
    return { vedhas, pillars };
  }, [sbc, mode]);

  if (!report && !kundli) {
    return <EmptyState message={t("no_data")} />;
  }
  if (q.isLoading && !sbc) return <SkeletonCards count={3} />;
  if (q.error && !sbc) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!sbc) return null;

  const nat = sbc.native;
  const cells = sbc.grid?.cells ?? [];
  const vedhas = modeData?.vedhas ?? [];

  const planetsByCell = new Map<string, string[]>();
  for (const v of vedhas) {
    if (Array.isArray(v.cell) && v.cell.length === 2) {
      const k = `${v.cell[0]},${v.cell[1]}`;
      planetsByCell.set(k, [...(planetsByCell.get(k) ?? []), abbr(v.planet)]);
    }
  }

  const highlightedVedhas = showRays
    ? activePlanet
      ? vedhas.filter((v) => v.planet === activePlanet)
      : vedhas
    : [];

  const cellFill = (kind: string, highlightNative?: boolean) => {
    if (highlightNative) return c.accentSoft;
    if (kind === "corner") return c.neutralSoft;
    if (kind === "nakshatra") return c.card;
    if (kind === "rashi") return c.goodSoft;
    if (kind === "swara" || kind === "vowel") return c.mixedSoft;
    return c.panel;
  };

  type PillarRowUi = { key: string; target: string; val: string; planets: string; status: string };
  const pillarCols: Column<PillarRowUi>[] = [
    { key: "target", label: lang === "hi" ? "तत्व" : "Target", width: 100, render: (r) => <Text style={styles.cellB}>{r.target}</Text> },
    { key: "val", label: lang === "hi" ? "जन्म मान" : "Native Value", width: 110, render: (r) => r.val },
    { key: "planets", label: lang === "hi" ? "वेध ग्रह" : "Piercing Planets", width: 120, render: (r) => r.planets },
    { key: "status", label: lang === "hi" ? "स्थिति" : "Status", width: 100, render: (r) => r.status },
  ];

  type VedhaRowUi = { key: string; planet: string; pos: string; front: string; left: string; right: string };
  const vedhaCols: Column<VedhaRowUi>[] = [
    { key: "planet", label: t("planet"), width: 88, render: (r) => <Text style={styles.cellB}>{r.planet}</Text> },
    { key: "pos", label: t("nakshatra"), width: 115, render: (r) => r.pos },
    { key: "front", label: lang === "hi" ? "सन्मुख" : "Front", width: 110, render: (r) => r.front },
    { key: "left", label: lang === "hi" ? "वाम" : "Left", width: 110, render: (r) => r.left },
    { key: "right", label: lang === "hi" ? "दक्षिण" : "Right", width: 110, render: (r) => r.right },
  ];

  return (
    <View testID="sarvatobhadra-section" style={styles.root}>
      <Card style={styles.controlsCard}>
        <H3>
          {lang === "hi" ? "सर्वतोभद्र चक्र (9×9 वेध चक्र)" : "Sarvatobhadra Chakra (9×9 Vedha Grid)"}
        </H3>
        <Text style={styles.note}>
          {lang === "hi"
            ? "28 नक्षत्र (अभिजित सहित), 16 स्वर, 20 व्यंजन, 12 राशियाँ तथा सम्मुख, वाम व दक्षिण ग्रह वेध विश्लेषण।"
            : "Classical 9×9 Sarvatobhadra Chakra showing 28 Nakshatras (incl. Abhijit), vowels, consonants, 12 Rashis, and Front/Left/Right Vedhas."}
        </Text>
        <SegmentedControl
          testID="sbc-mode"
          segments={[
            { value: "transit", label: lang === "hi" ? "गोचर वेध" : "Transit Vedha" },
            { value: "natal", label: lang === "hi" ? "जन्म वेध" : "Natal Vedha" },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === "transit" && (
          <View style={styles.dateRow}>
            <DateField label={lang === "hi" ? "गोचर दिनांक" : "Transit Date"} value={day} onChange={setDay} testID="sbc-date" />
          </View>
        )}
        <View style={styles.chipRow}>
          <Pressable
            testID="sbc-toggle-rays"
            onPress={() => setShowRays((x) => !x)}
            style={[styles.chip, showRays && styles.chipActive]}
          >
            <Text style={[styles.chipText, showRays && styles.chipTextActive]}>
              {showRays ? (lang === "hi" ? "वेध किरणें: चालू" : "Vedha Rays: ON") : (lang === "hi" ? "वेध किरणें: बंद" : "Vedha Rays: OFF")}
            </Text>
          </Pressable>
          <Pressable
            testID="sbc-filter-all"
            onPress={() => setActivePlanet(null)}
            style={[styles.chip, activePlanet === null && styles.chipActive]}
          >
            <Text style={[styles.chipText, activePlanet === null && styles.chipTextActive]}>{t("all") || "All"}</Text>
          </Pressable>
          {PLANET_ORDER.map((p) => (
            <Pressable
              key={p}
              testID={`sbc-filter-${p}`}
              onPress={() => setActivePlanet((prev) => (prev === p ? null : p))}
              style={[styles.chip, activePlanet === p && styles.chipActive]}
            >
              <Text style={[styles.chipText, activePlanet === p && styles.chipTextActive]}>{abbr(p)}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {/* 5 Native Pillars */}
      <View style={styles.pillarsGrid}>
        <Card style={styles.pillarBox}><Text style={styles.pillarLabel}>{t("nakshatra")}</Text><Text style={styles.pillarVal}>{nat.nakshatra.name} ({nat.nakshatra.pada ?? 1})</Text></Card>
        <Card style={styles.pillarBox}><Text style={styles.pillarLabel}>{t("sign")}</Text><Text style={styles.pillarVal}>{T(nat.rashi.sign)}</Text></Card>
        <Card style={styles.pillarBox}><Text style={styles.pillarLabel}>{lang === "hi" ? "नाड़ी/अक्षर" : "Akshara"}</Text><Text style={styles.pillarVal}>{lang === "hi" ? nat.akshara.syllable_hi : nat.akshara.syllable_en}</Text></Card>
        <Card style={styles.pillarBox}><Text style={styles.pillarLabel}>{lang === "hi" ? "तिथि व वार" : "Tithi & Vara"}</Text><Text style={styles.pillarVal}>{nat.tithi.name} · {lang === "hi" ? nat.vara.name_hi : nat.vara.name_en}</Text></Card>
      </View>

      {/* 9x9 Grid SVG */}
      <Card style={styles.gridCard}>
        <Svg width={332} height={332} viewBox={`0 0 ${GRID_PX} ${GRID_PX}`} accessibilityLabel="Sarvatobhadra 9x9 Grid">
          {cells.map((cell) => {
            const x = cell.col * CELL;
            const y = cell.row * CELL;
            const label = lang === "hi" ? cell.label_hi : cell.label_en;
            const pls = planetsByCell.get(`${cell.row},${cell.col}`) ?? [];
            return (
              <G key={`${cell.row}-${cell.col}`}>
                <Rect
                  x={x}
                  y={y}
                  width={CELL}
                  height={CELL}
                  fill={cellFill(cell.kind, cell.highlight_native)}
                  stroke={cell.highlight_native ? c.accent : c.chartLine}
                  strokeWidth={cell.highlight_native ? 1.5 : 0.8}
                />
                <SvgText
                  x={x + CELL / 2}
                  y={y + (pls.length ? 16 : 24)}
                  fontSize={label.length > 4 ? 7.5 : 9}
                  fontWeight={cell.highlight_native ? "700" : "500"}
                  fill={cell.highlight_native ? c.accent : c.ink}
                  textAnchor="middle"
                >
                  {label}
                </SvgText>
                {pls.length > 0 && (
                  <SvgText x={x + CELL / 2} y={y + 34} fontSize={8} fontWeight="700" fill={c.good} textAnchor="middle">
                    {pls.join(",")}
                  </SvgText>
                )}
              </G>
            );
          })}

          {/* Tri-Directional Vedha Rays */}
          {highlightedVedhas.map((v) => {
            if (!Array.isArray(v.cell) || !v.directions) return null;
            const sx = v.cell[1] * CELL + CELL / 2;
            const sy = v.cell[0] * CELL + CELL / 2;
            const dirs: { key: "front" | "left" | "right"; color: string }[] = [
              { key: "front", color: c.accent },
              { key: "left", color: c.good },
              { key: "right", color: c.bad },
            ];
            return dirs.flatMap(({ key, color }) =>
              (v.directions?.[key]?.cells ?? []).map((target, idx) => (
                <Line
                  key={`${v.planet}-${key}-${idx}`}
                  x1={sx}
                  y1={sy}
                  x2={target[1] * CELL + CELL / 2}
                  y2={target[0] * CELL + CELL / 2}
                  stroke={color}
                  strokeWidth={1.6}
                  strokeOpacity={0.7}
                  strokeDasharray={key === "front" ? undefined : "3,2"}
                />
              )),
            );
          })}
        </Svg>
        <View style={styles.rayLegend}>
          <Chip tone="mixed" label={lang === "hi" ? "सन्मुख (Front)" : "Front (Sammukh)"} />
          <Chip tone="good" label={lang === "hi" ? "वाम (Left)" : "Left (Vama)"} />
          <Chip tone="bad" label={lang === "hi" ? "दक्षिण (Right)" : "Right (Dakshina)"} />
        </View>
      </Card>

      {/* 5 Native Pillars Table */}
      {(modeData?.pillars.length ?? 0) > 0 && (
        <Card>
          <H3>{lang === "hi" ? "पंच अंग वेध फल" : "5 Native Targets — Vedha Status"}</H3>
          <DataTable
            scroll
            columns={pillarCols}
            rowKey={(r) => r.key}
            rows={modeData!.pillars.map((r, i) => ({
              key: `${r.target}-${i}`,
              target: (lang === "hi" ? r.label_hi : r.label_en) || r.target,
              val: r.native_value ?? "—",
              planets: (r.piercing_planets ?? r.piercing ?? []).map((p) => abbr(p)).join(", ") || "—",
              status: (lang === "hi" ? r.status_label_hi : r.status_label_en) || r.status || "—",
            }))}
          />
        </Card>
      )}

      {/* Planetary Tri-Directional Vedhas Table */}
      {vedhas.length > 0 && (
        <Card>
          <H3>{lang === "hi" ? "ग्रह वेध विवरण (त्रि-दिशा)" : "Planetary Tri-Directional Vedhas"}</H3>
          <DataTable
            scroll
            columns={vedhaCols}
            rowKey={(r) => r.key}
            rows={vedhas.map((v) => ({
              key: v.planet,
              planet: T(v.planet),
              pos: `${v.nakshatra ?? "—"}${v.pada ? ` (${v.pada})` : ""}`,
              front: (v.directions?.front?.targets ?? v.directions?.front?.hits ?? []).join(", ") || "—",
              left: (v.directions?.left?.targets ?? v.directions?.left?.hits ?? []).join(", ") || "—",
              right: (v.directions?.right?.targets ?? v.directions?.right?.hits ?? []).join(", ") || "—",
            }))}
          />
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
    chipText: { fontSize: 12, fontFamily: theme.fonts.medium, color: theme.colors.muted },
    chipTextActive: { color: theme.colors.accent, fontFamily: theme.fonts.semibold },
    pillarsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    pillarBox: { width: "48%", gap: 2, paddingVertical: 10 },
    pillarLabel: { fontSize: 11, fontFamily: theme.fonts.medium, color: theme.colors.muted },
    pillarVal: { fontSize: 13.5, fontFamily: theme.fonts.semibold, color: theme.colors.ink },
    gridCard: { alignItems: "center", gap: 10 },
    rayLegend: { flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center" },
    cellB: { fontFamily: theme.fonts.semibold, fontSize: 13.5, color: theme.colors.ink },
  });
