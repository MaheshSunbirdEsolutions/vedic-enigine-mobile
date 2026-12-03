import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { SegmentedControl, Stat, StatRow, Text } from "@/components/ui";
import { buildCharDasha, buildLalKitabDasha, buildYoginiDasha, YOGINI_CYCLE } from "@/domain/altDashas";
import { currentKeys, flattenDasha, toggleKey, type DashaRow } from "@/domain/dasha";
import { formatDate } from "@/domain/format";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles, spacing } from "@/theme";
import type { Chart, Dasha } from "@/types/api";

export type DashaSystem = "vimshottari" | "char" | "yogini" | "lalkitab";

const SYSTEMS: { key: DashaSystem; label: string }[] = [
  { key: "vimshottari", label: "dasha_vimshottari" },
  { key: "char", label: "dasha_char" },
  { key: "yogini", label: "dasha_yogini" },
  { key: "lalkitab", label: "dasha_lalkitab" },
];

/** Dasha tab: Vimshottari (MD → AD → PD), Char Dasha (Jaimini), Yogini Dasha, and Lal Kitab Dasha. */
export function DashaTab({ dasha, chart, birthIso, now }: {
  dasha: Dasha;
  chart?: Chart;
  birthIso?: string;
  now?: Date;
}) {
  const styles = useStyles();
  const { t, T, lang } = useI18n();
  const [system, setSystem] = useState<DashaSystem>("vimshottari");
  const [expandedBySystem, setExpandedBySystem] = useState<Partial<Record<DashaSystem, Set<string>>>>({});

  const effectiveBirth = birthIso ?? dasha.mahadashas[0]?.start ?? new Date().toISOString();
  const moonLon = chart?.planets?.Moon?.longitude ?? (dasha as Dasha & { moon_longitude?: number }).moon_longitude;

  const datasets = useMemo<Record<DashaSystem, Dasha | null>>(() => ({
    vimshottari: dasha,
    char: chart ? buildCharDasha(chart, effectiveBirth, now) : null,
    yogini: moonLon !== undefined ? buildYoginiDasha(moonLon, effectiveBirth, now) : null,
    lalkitab: buildLalKitabDasha(effectiveBirth, now),
  }), [chart, dasha, effectiveBirth, moonLon, now]);

  const availableSystems = useMemo(
    () => SYSTEMS.filter((s) => datasets[s.key] !== null),
    [datasets],
  );

  const activeDasha = datasets[system] ?? dasha;
  const expanded = useMemo(
    () => expandedBySystem[system] ?? currentKeys(activeDasha.mahadashas, now),
    [activeDasha.mahadashas, expandedBySystem, now, system],
  );
  const rows = useMemo(
    () => flattenDasha(activeDasha.mahadashas, expanded, now),
    [activeDasha.mahadashas, expanded, now],
  );

  const displayName = (lord: string) => (YOGINI_CYCLE.some((y) => y.name === lord) ? t(lord) : T(lord));
  const label = (r: DashaRow) =>
    r.level === 1
      ? `${displayName(r.lords[0])} ${t("mahadasha")}`
      : `${displayName(r.lords[r.level - 2])} – ${displayName(r.lords[r.level - 1])}`;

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
      <StatRow>
        <Stat
          label={t("birth_dasha")}
          value={`${displayName(activeDasha.birth_dasha.lord)} · ${activeDasha.birth_dasha.balance_years.toFixed(2)} ${t("yrs_left")}`}
        />
        <Stat
          label={t("running_now")}
          value={activeDasha.current.map(displayName).join(" / ") || "—"}
        />
      </StatRow>
      <Text variant="small" style={styles.hint}>{t("dasha_hint")}</Text>
      {rows.map((r) => (
        <Pressable
          key={`${system}-${r.key}`}
          testID={`dasha-${r.key}`}
          disabled={!r.expandable}
          onPress={() => onToggle(r.key)}
          accessibilityRole={r.expandable ? "button" : "text"}
          accessibilityState={{ expanded: r.expanded }}
          style={[styles.row, { paddingLeft: 8 + (r.level - 1) * 20 }, r.current && styles.cur]}
        >
          <Text style={[styles.lord, r.level === 3 && styles.muted, r.level === 1 && styles.b]}>
            {r.expandable ? (r.expanded ? "▾ " : "▸ ") : "  "}{label(r)}
          </Text>
          <Text variant="small">{formatDate(r.start, lang)} → {formatDate(r.end, lang)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  hint: { marginBottom: spacing.sm },
  row: { paddingVertical: 9, paddingRight: 8, borderBottomWidth: 1, borderBottomColor: t.colors.lineSoft },
  cur: { backgroundColor: t.colors.accentSoft },
  lord: { fontSize: 15 },
  b: { fontFamily: t.fonts.semibold },
  muted: { color: t.colors.muted },
}));
