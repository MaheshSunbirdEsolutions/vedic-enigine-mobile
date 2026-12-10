import { View } from "react-native";
import { Chip, DataTable, Stat, StatRow, Text, type Column } from "@/components/ui";
import { humanize } from "@/domain/format";
import { isAcceptable, matchDoshas } from "@/domain/match";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles, spacing } from "@/theme";
import type { Koota, MatchResult } from "@/types/api";

type Row = Koota & { key: string };

export function MatchResultView({ m }: { m: MatchResult }) {
  const styles = useStyles();
  const { t, T, lang } = useI18n();
  const ok = isAcceptable(m);
  const doshas = matchDoshas(m);
  const name = (k: string) => (T(k) === k ? humanize(k) : T(k));
  const rows: Row[] = Object.entries(m.kootas).map(([key, v]) => ({ key, ...v }));
  const cols: Column<Row>[] = [
    {
      key: "k",
      label: t("koota"),
      flex: 1.3,
      render: (r) => (
        <View>
          <Text style={styles.b}>{name(r.key)}{r.simplified ? " *" : ""}</Text>
          {r.cancelled ? <Chip tone="good" label={t("parihara_cancelled")} /> : null}
        </View>
      ),
    },
    { key: "g", label: t("groom"), render: (r) => (r.groom ? T(r.groom) : "—") },
    { key: "b", label: t("bride"), render: (r) => (r.bride ? T(r.bride) : "—") },
    {
      key: "s",
      label: t("score"),
      flex: 0.8,
      render: (r) =>
        r.raw_score != null && r.raw_score !== r.score
          ? `${r.score} / ${r.max} (${r.raw_score})`
          : `${r.score} / ${r.max}`,
    },
  ];
  const manglikReason = lang === "hi" ? (m.manglik.reason_hi ?? m.manglik.reason_en) : (m.manglik.reason_en ?? m.manglik.reason_hi);
  const cancellations = [
    ...(m.doshas.nadi_cancellations ?? []),
    ...(m.doshas.bhakoot_cancellations ?? []),
  ];

  return (
    <View testID="match-result">
      <StatRow>
        <Stat label={t("guna_milan")}>
          <Text style={styles.big} testID="match-total">{m.total}<Text style={styles.max}> / {m.max}</Text></Text>
          {m.raw_total != null && m.raw_total !== m.total && (
            <Text variant="small" style={styles.muted}>Raw: {m.raw_total}</Text>
          )}
        </Stat>
        <Stat label={t("verdict")}><Chip tone={ok ? "good" : "bad"} label={t(ok ? "acceptable" : "below")} /></Stat>
        <Stat label={t("doshas")}>
          <View style={styles.chips}>
            {doshas.length
              ? doshas.map((d) => <Chip key={d} tone="bad" label={t(d)} />)
              : <Chip tone="good" label={t("none")} />}
            {m.doshas.nadi_cancelled && <Chip tone="good" label={`${t("nadi_dosha")}: ${t("parihara_cancelled")}`} />}
            {m.doshas.bhakoot_cancelled && <Chip tone="good" label={`${t("bhakoot_dosha")}: ${t("parihara_cancelled")}`} />}
          </View>
        </Stat>
        <Stat label={t("manglik_gb")} value={`${t(m.manglik.groom ? "yes" : "no")} / ${t(m.manglik.bride ? "yes" : "no")}`}>
          {m.manglik.compatible !== undefined && (
            <Chip tone={m.manglik.compatible ? "good" : "bad"} label={m.manglik.mutual_cancellation ? t("parihara_cancelled") : (m.manglik.status ?? (m.manglik.compatible ? "Compatible" : "Check"))} />
          )}
        </Stat>
      </StatRow>
      {cancellations.length > 0 && (
        <View style={styles.box}>
          {cancellations.map((c, idx) => (
            <Text key={idx} variant="small">• {c}</Text>
          ))}
        </View>
      )}
      {manglikReason ? (
        <View style={styles.box}>
          <Text variant="small">{manglikReason}</Text>
        </View>
      ) : null}
      <DataTable columns={cols} rows={rows} rowKey={(r) => r.key} />
      <Text variant="small" style={styles.note}>* {t("simplified")} · {t("match_note")}</Text>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  b: { fontFamily: t.fonts.semibold, fontSize: 14 },
  big: { fontSize: 40, fontFamily: t.fonts.bold, color: t.colors.accent, lineHeight: 42 },
  max: { fontSize: 18, color: t.colors.muted, fontFamily: t.fonts.regular },
  muted: { color: t.colors.muted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  box: {
    marginBottom: spacing.sm,
    padding: spacing.sm,
    borderRadius: 10,
    backgroundColor: t.colors.panel,
    borderWidth: 1,
    borderColor: t.colors.lineSoft,
    gap: 4,
  },
  note: { marginTop: 12 },
}));
