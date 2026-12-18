import { memo, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Chip, Icon, SegmentedControl, Stat, StatRow, Text } from "@/components/ui";
import { buildCharDasha, buildLalKitabDasha, buildYoginiDasha, YOGINI_CYCLE } from "@/domain/altDashas";
import { currentKeys, flattenDasha, formatDuration, toggleKey, type DashaRow } from "@/domain/dasha";
import { formatDate } from "@/domain/format";
import { useDashaSystems } from "@/hooks/useAstro";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles, radius, spacing, useTheme } from "@/theme";
import type { Chart, Dasha, DashaSystemsResponse, Kundli } from "@/types/api";

export type DashaSystem = "vimshottari" | "char" | "yogini" | "lalkitab";
export type DashaFilter = "all" | "running" | "md";

const SYSTEMS: { key: DashaSystem; label: string }[] = [
  { key: "vimshottari", label: "dasha_vimshottari" },
  { key: "char", label: "dasha_char" },
  { key: "yogini", label: "dasha_yogini" },
  { key: "lalkitab", label: "dasha_lalkitab" },
];

/** Reusable expandable Mahadasha -> Antardasha -> Pratyantardasha view. */
export const DashaTreeView = memo(function DashaTreeView({
  dasha,
  now,
  expanded: controlledExpanded,
  onToggle: controlledOnToggle,
  testIDPrefix = "dasha",
}: {
  dasha: Dasha;
  now?: Date;
  expanded?: Set<string>;
  onToggle?: (key: string) => void;
  testIDPrefix?: string;
}) {
  const styles = useStyles();
  const theme = useTheme();
  const { t, T, lang } = useI18n();
  const [filter, setFilter] = useState<DashaFilter>("all");
  const [localExpanded, setLocalExpanded] = useState<Set<string> | null>(null);

  const runningSet = useMemo(() => currentKeys(dasha.mahadashas, now), [dasha.mahadashas, now]);
  const expanded = useMemo(() => {
    if (filter === "md") return new Set<string>();
    if (filter === "running") return runningSet;
    return controlledExpanded ?? localExpanded ?? runningSet;
  }, [controlledExpanded, filter, localExpanded, runningSet]);

  const rows = useMemo(() => {
    const all = flattenDasha(dasha.mahadashas, expanded, now);
    return filter === "running" ? all.filter((r) => r.current) : all;
  }, [dasha.mahadashas, expanded, filter, now]);

  const units = useMemo(() => ({ y: t("unit_y"), m: t("unit_m"), d: t("unit_d") }), [t]);
  const displayName = (lord: string) => (YOGINI_CYCLE.some((y) => y.name === lord) ? t(lord) : T(lord));
  const label = (r: DashaRow) =>
    r.level === 1
      ? `${displayName(r.lords[0])} ${t("mahadasha")}`
      : `${displayName(r.lords[r.level - 2])} – ${displayName(r.lords[r.level - 1])}`;

  const onToggle = (key: string) => {
    const curExpanded = controlledExpanded ?? localExpanded ?? runningSet;
    if (filter !== "all") {
      setFilter("all");
      if (!curExpanded.has(key)) {
        if (controlledOnToggle) controlledOnToggle(key);
        else setLocalExpanded(new Set([key]));
      }
      return;
    }
    if (controlledOnToggle) {
      controlledOnToggle(key);
      return;
    }
    setLocalExpanded((prev) => toggleKey(prev ?? runningSet, key));
  };

  const levelNames = [
    t("dasha_md_label"),
    t("dasha_ad_label"),
    t("dasha_pd_label"),
    t("dasha_sd_label") || "SD",
  ];
  const lordName = (item: unknown): string => {
    if (typeof item === "string") return displayName(item);
    if (item && typeof item === "object") {
      const obj = item as Record<string, unknown>;
      const raw = obj.lord ?? obj.sign ?? obj.name ?? obj.yogini ?? obj.planet;
      if (typeof raw === "string") return displayName(raw);
    }
    return "—";
  };
  const currentChain = (dasha?.current ?? []).map((item, idx) => `${levelNames[idx] ?? ""}: ${lordName(item)}`).join("  ·  ") || "—";
  const birthLord = dasha?.birth_dasha?.lord ? displayName(dasha.birth_dasha.lord) : "—";
  const birthBal = dasha?.birth_dasha?.balance_years != null ? dasha.birth_dasha.balance_years.toFixed(2) : "—";

  return (
    <>
      <StatRow>
        {dasha?.birth_dasha?.lord ? (
          <Stat
            label={t("birth_dasha")}
            value={`${birthLord} · ${birthBal} ${t("yrs_left")}`}
          />
        ) : (
          <Stat
            label="Sequence"
            value="Direct"
          />
        )}
        <Stat label={t("running_now")} value={currentChain} />
      </StatRow>
      <SegmentedControl<DashaFilter>
        scroll
        testID={`${testIDPrefix}-filter`}
        value={filter}
        onChange={setFilter}
        segments={[
          { value: "all", label: t("dasha_filter_all") },
          { value: "running", label: t("dasha_filter_running") },
          { value: "md", label: t("dasha_filter_md") },
        ]}
      />
      <Text variant="small" style={styles.hint}>{t("dasha_hint")}</Text>
      {rows.map((r) => (
        <Pressable
          key={`${testIDPrefix}-${r.key}`}
          testID={`${testIDPrefix}-${r.key}`}
          disabled={!r.expandable}
          onPress={() => onToggle(r.key)}
          accessibilityRole={r.expandable ? "button" : "text"}
          accessibilityState={{ expanded: r.expanded }}
          style={[
            styles.row,
            r.level === 1 ? styles.level1 : r.level === 2 ? styles.level2 : styles.level3,
            r.current && styles.cur,
          ]}
        >
          <View style={styles.rowTop}>
            <View style={styles.rowTitleWrap}>
              {r.expandable ? (
                <Icon
                  name={r.expanded ? "chevron-down" : "chevron-forward"}
                  size={16}
                  color={r.current ? theme.colors.accent : theme.colors.muted}
                />
              ) : null}
              <Text style={[styles.lord, (r.level === 3 || r.level === 4) && styles.muted, r.level === 1 && styles.b]}>
                {label(r)}
              </Text>
            </View>
            <View style={styles.badges}>
              {typeof r.meta?.natal_house === "number" && typeof r.meta?.annual_house === "number" && (
                <Chip tone="neutral" label={`H${r.meta.natal_house}→H${r.meta.annual_house}`} />
              )}
              {r.meta?.in_pakka_ghar === true && (
                <Chip tone="good" label="Pakka" />
              )}
              {r.current ? <Chip tone="good" label={t("dasha_active")} /> : null}
              <Chip
                tone={r.level === 1 ? "accent" : "neutral"}
                label={r.level === 4 ? (t("dasha_level_4") || "SD") : t(`dasha_level_${r.level}`)}
              />
            </View>
          </View>
          <View style={styles.rowMeta}>
            <Text variant="small">
              {formatDate(r.start, lang)} → {formatDate(r.end, lang)}
              {typeof r.meta?.age_from === "number" && typeof r.meta?.age_to === "number"
                ? ` · ${r.meta.age_from}–${r.meta.age_to}y`
                : ""}
            </Text>
            <Text variant="small" style={styles.dur}>{formatDuration(r.start, r.end, units)}</Text>
          </View>
        </Pressable>
      ))}
    </>
  );
});

/** Dasha tab: Vimshottari (MD → AD → PD → SD), Char Dasha (Jaimini), Yogini Dasha, and Lal Kitab Dasha. */
export function DashaTab({ dasha, chart, kundli, dashaSystems, birthIso, now }: {
  dasha: Dasha;
  chart?: Chart;
  kundli?: Kundli;
  dashaSystems?: DashaSystemsResponse;
  birthIso?: string;
  now?: Date;
}) {
  const { t, lang } = useI18n();
  const [system, setSystem] = useState<DashaSystem>("vimshottari");
  const [expandedBySystem, setExpandedBySystem] = useState<Partial<Record<DashaSystem, Set<string>>>>({});
  const sysQuery = useDashaSystems(kundli ?? null, lang, !dashaSystems && !!kundli && system !== "vimshottari");
  const apiSys = dashaSystems ?? sysQuery.data;

  const effectiveBirth = birthIso ?? kundli?.datetime_local ?? dasha.mahadashas[0]?.start ?? new Date().toISOString();
  const moonLon = chart?.planets?.Moon?.longitude ?? (dasha as Dasha & { moon_longitude?: number }).moon_longitude;

  const datasets = useMemo<Record<DashaSystem, Dasha | null>>(() => ({
    vimshottari: dasha,
    char: (apiSys?.chara as unknown as Dasha | undefined)?.mahadashas
      ? (apiSys!.chara as unknown as Dasha)
      : chart ? buildCharDasha(chart, effectiveBirth, now) : null,
    yogini: (apiSys?.yogini as unknown as Dasha | undefined)?.mahadashas
      ? (apiSys!.yogini as unknown as Dasha)
      : moonLon !== undefined ? buildYoginiDasha(moonLon, effectiveBirth, now) : null,
    lalkitab: (apiSys?.lal_kitab as unknown as Dasha | undefined)?.mahadashas
      ? (apiSys!.lal_kitab as unknown as Dasha)
      : buildLalKitabDasha(effectiveBirth, now),
  }), [apiSys, chart, dasha, effectiveBirth, moonLon, now]);

  const availableSystems = useMemo(
    () => SYSTEMS.filter((s) => datasets[s.key] !== null),
    [datasets],
  );

  const activeDasha = datasets[system] ?? dasha;
  const expanded = useMemo(
    () => expandedBySystem[system] ?? currentKeys(activeDasha.mahadashas, now),
    [activeDasha.mahadashas, expandedBySystem, now, system],
  );

  const onToggle = (key: string) => {
    setExpandedBySystem((prev) => ({
      ...prev,
      [system]: toggleKey(prev[system] ?? currentKeys(activeDasha.mahadashas, now), key),
    }));
  };

  return (
    <View testID="dasha-tab">
      {availableSystems.length > 1 ? (
        <SegmentedControl<DashaSystem>
          scroll
          testID="dasha-system"
          value={system}
          onChange={setSystem}
          segments={availableSystems.map((s) => ({ value: s.key, label: t(s.label) }))}
        />
      ) : null}
      <DashaTreeView
        key={system}
        dasha={activeDasha}
        now={now}
        expanded={expanded}
        onToggle={onToggle}
        testIDPrefix="dasha"
      />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  hint: { marginBottom: spacing.sm },
  row: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: t.colors.lineSoft,
    backgroundColor: t.colors.card,
    marginBottom: 6,
  },
  level1: {},
  level2: { marginLeft: 14, borderLeftWidth: 3, borderLeftColor: t.colors.accentSoft },
  level3: { marginLeft: 28, backgroundColor: t.colors.panel },
  level4: { marginLeft: 40, backgroundColor: t.colors.fill },
  cur: { backgroundColor: t.colors.accentSoft, borderColor: t.colors.accent },
  rowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.xs },
  rowTitleWrap: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  badges: { flexDirection: "row", alignItems: "center", gap: 4 },
  rowMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  dur: { color: t.colors.muted, fontFamily: t.fonts.medium },
  lord: { fontSize: 15, flexShrink: 1 },
  b: { fontFamily: t.fonts.semibold },
  muted: { color: t.colors.muted },
}));
