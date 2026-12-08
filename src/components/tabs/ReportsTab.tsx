/**
 * Reports tab: all 12 reports of the web app, chosen from a scrollable category strip.
 * The year applies to year-based reports; Print and Download PDF actions appear for the active
 * sub-tab once its data finishes loading.
 */
import { useMemo, useState } from "react";
import { View } from "react-native";
import { useAppAuth } from "@/auth/useAppAuth";
import { DateField } from "@/components/form/DateField";
import { DailyView } from "@/components/horoscope/DailyView";
import {
  BabyNamesReport, BhriguReport, CalculatorsReport, DailyTransitsReport, DoshaReport, FullReport, HealthIndexReport,
  IshtDevataReport, IssuesReport, LalKitabReport, LifeAreasReport, LifelongReport, NakshatraReport, NumerologyReport,
  PredictionsReport, TirthaReport, VarshphalReport, YearlyReport,
} from "@/components/reports/ReportViews";
import type { Json } from "@/components/reports/parts";
import { Button, FadeSwitch, IconButton, InlineError, QueryView, SegmentedControl, SkeletonCards, Text } from "@/components/ui";
import type { ReportId } from "@/api";
import { computeBabyNamesReport } from "@/domain/babyNames";
import { todayIn } from "@/domain/birth";
import { isValidDate } from "@/domain/birthForm";
import { computeHealthIndex, computeIshtDevata } from "@/domain/ishtHealth";
import { computeNumerologyReport } from "@/domain/numerology";
import { computeGeneralPredictions, computeVedicCalculators } from "@/domain/predictionsCalculators";
import { useBookStatus, useChartBundle, useDailyReport, useReport, useSimpleReport } from "@/hooks/useAstro";
import { useReportExport } from "@/hooks/useReportExport";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles, radius, spacing } from "@/theme";
import type { Kundli } from "@/types/api";
import { SimpleReportView } from "./SimpleReportView";

/** Same order and labels as the web app. "wrong" and "full" share one engine report. */
export const REPORTS = [
  { key: "simple", ep: "simple", label: "rep_simple" },
  { key: "daily", ep: "daily", label: "rep_daily" },
  { key: "transits", ep: "daily", label: "rep_transits" },
  { key: "predictions", ep: "predictions", label: "rep_predictions" },
  { key: "lifepred", ep: "lifelong", label: "rep_life_pred" },
  { key: "yearpred", ep: "yearly", label: "rep_year_pred" },
  { key: "issues", ep: "issues", label: "rep_issues" },
  { key: "wrong", ep: "full", label: "rep_wrong" },
  { key: "full", ep: "full", label: "rep_full" },
  { key: "life", ep: "life-areas", label: "rep_life" },
  { key: "varsh", ep: "varshphal", label: "rep_varsh" },
  { key: "lk", ep: "lal-kitab", label: "rep_lk" },
  { key: "numerology", ep: "numerology", label: "rep_numerology" },
  { key: "babynames", ep: "babynames", label: "rep_baby_names" },
  { key: "ishtdevata", ep: "ishtdevata", label: "rep_isht_devata" },
  { key: "healthindex", ep: "healthindex", label: "rep_health_index" },
  { key: "calculators", ep: "calculators", label: "rep_calculators" },
  { key: "nak", ep: "nakshatra", label: "rep_nakshatra" },
  { key: "tirtha", ep: "tirtha", label: "rep_tirtha" },
  { key: "bhrigu", ep: "bhrigu", label: "rep_bhrigu" },
] as const;
export type ReportKey = (typeof REPORTS)[number]["key"];

const YEAR_REPORTS: ReportKey[] = ["yearpred", "varsh"];

export function ReportsTab({ kundli }: { kundli: Kundli }) {
  const { t, T, lang } = useI18n();
  const { email } = useAppAuth();
  const s = useStyles();
  const [rep, setRep] = useState<ReportKey>("simple");
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [day, setDay] = useState(() => todayIn(kundli.tz));
  const [numNameEdit, setNumNameEdit] = useState<{ kundliId: string | undefined; value: string } | null>(null);
  const numName = numNameEdit && numNameEdit.kundliId === kundli.id ? numNameEdit.value : (kundli.name ?? "");
  const setNumName = (value: string) => setNumNameEdit({ kundliId: kundli.id, value });
  const cur = REPORTS.find((r) => r.key === rep)!;
  const isSimple = rep === "simple";
  const isDaily = rep === "daily";
  const isTransits = rep === "transits";
  const isDailyLike = isDaily || isTransits;
  const isNumerology = rep === "numerology";
  const isPredictions = rep === "predictions";
  const isCalculators = rep === "calculators";
  const isBabyNames = rep === "babynames";
  const isIshtDevata = rep === "ishtdevata";
  const isHealthIndex = rep === "healthindex";
  const isClientBundle = isPredictions || isCalculators || isBabyNames || isIshtDevata || isHealthIndex;
  const validDay = isValidDate(day);
  const simple = useSimpleReport(kundli, lang, isSimple);
  const daily = useDailyReport(kundli, lang, day, isDailyLike && validDay);
  const detailed = useReport<Json>(
    cur.ep as ReportId,
    kundli,
    lang,
    year,
    !isSimple && !isDailyLike && !isNumerology && !isClientBundle,
  );
  const books = useBookStatus().data ?? { lalkitab: 0, bhrigu: 0 };
  const bundle = useChartBundle(kundli);
  const chart = bundle.data?.chart;
  const dasha = bundle.data?.dasha;
  const sade = bundle.data?.sade;
  const numerologyData = useMemo(
    () => (isNumerology ? computeNumerologyReport(kundli, lang, numName) : null),
    [isNumerology, kundli, lang, numName],
  );
  const predictionsData = useMemo(
    () => (isPredictions && chart ? computeGeneralPredictions(chart, dasha, sade, lang) : null),
    [isPredictions, chart, dasha, sade, lang],
  );
  const calculatorsData = useMemo(
    () => (isCalculators && chart ? computeVedicCalculators(chart, dasha, kundli, lang) : null),
    [isCalculators, chart, dasha, kundli, lang],
  );
  const babyNamesData = useMemo(
    () => (isBabyNames && chart ? computeBabyNamesReport(chart, kundli, lang) : null),
    [isBabyNames, chart, kundli, lang],
  );
  const ishtDevataData = useMemo(
    () => (isIshtDevata && chart ? computeIshtDevata(chart, lang) : null),
    [isIshtDevata, chart, lang],
  );
  const healthIndexData = useMemo(
    () => (isHealthIndex && chart ? computeHealthIndex(chart, kundli, sade, lang) : null),
    [isHealthIndex, chart, kundli, sade, lang],
  );

  const activeQuery = isSimple ? simple : isDailyLike ? daily : isClientBundle ? bundle : detailed;
  const activeData = isNumerology
    ? numerologyData
    : isPredictions
      ? predictionsData
      : isCalculators
        ? calculatorsData
        : isBabyNames
          ? babyNamesData
          : isIshtDevata
            ? ishtDevataData
            : isHealthIndex
              ? healthIndexData
              : activeQuery.data;
  const isSubTabAvailable =
    isNumerology ||
    (isPredictions
      ? Boolean(predictionsData)
      : isCalculators
        ? Boolean(calculatorsData)
        : isBabyNames
          ? Boolean(babyNamesData)
          : isIshtDevata
            ? Boolean(ishtDevataData)
            : isHealthIndex
              ? Boolean(healthIndexData)
              : activeQuery.isSuccess && !activeQuery.isPending && !activeQuery.isError && !activeQuery.isPlaceholderData && !!activeQuery.data);
  const subTabKey = `${rep}:${isDailyLike ? day : isNumerology ? numName : year}:${lang}`;
  const { busyAction, exportError, printReport, downloadPdf } = useReportExport(subTabKey);

  const exportInput = {
    key: rep,
    title: t(cur.label),
    kundli,
    data: activeData,
    chart,
    year,
  };

  return (
    <View testID="reports-tab">
      <SegmentedControl<ReportKey> scroll testID="report" value={rep} onChange={setRep}
        segments={REPORTS.map((r) => ({ value: r.key, label: t(r.label) }))} />

      {(YEAR_REPORTS.includes(rep) || isDailyLike || isSubTabAvailable) && (
        <View style={s.tools}>
          {isDailyLike ? (
            <View style={s.dayWrap}>
              <DateField testID="report-daily-date" label={t("date")} value={day} onChange={setDay} error={validDay ? null : t("err_date_format")} />
            </View>
          ) : YEAR_REPORTS.includes(rep) ? (
            <View style={s.year} accessibilityLabel={t("year")}>
              <IconButton icon="chevron-back" size={34} label={`${t("year")} ${year - 1}`} onPress={() => setYear((y) => y - 1)} testID="year-prev" />
              <Text weight="semibold" style={s.yearText}>{year}</Text>
              <IconButton icon="chevron-forward" size={34} label={`${t("year")} ${year + 1}`} onPress={() => setYear((y) => y + 1)} testID="year-next" />
            </View>
          ) : <View style={s.flex} />}
          {isSubTabAvailable && (
            <View style={s.exportRow} testID={`report-export-${rep}`}>
              <Button size="sm" variant="secondary" icon="print-outline" label={t("report_print")}
                loading={busyAction === "print"} disabled={busyAction !== null}
                onPress={() => void printReport(exportInput)} testID={`report-print-${rep}`} />
              <Button size="sm" variant="secondary" icon="download-outline" label={t("report_download_pdf")}
                loading={busyAction === "pdf"} disabled={busyAction !== null}
                onPress={() => void downloadPdf(exportInput)} testID={`report-download-${rep}`} />
            </View>
          )}
        </View>
      )}
      <InlineError message={exportError} />

      <Text variant="title" style={s.title}>{t(cur.label)}{rep === "varsh" && detailed.data?.year ? ` ${detailed.data.year}` : ""}</Text>
      {chart ? (
        <Text variant="small" style={s.meta}>
          {kundli.name} · {t("lagna")}: {T(chart.lagna.sign)} · {t("moon_sign")}: {T(chart.planets.Moon.sign)} · {t("nakshatra")}: {T(chart.planets.Moon.nakshatra.name)}
        </Text>
      ) : null}

      <FadeSwitch id={rep}>
        {isSimple ? (
          <QueryView query={simple} skeleton={<SkeletonCards count={4} />}>{(r) => <SimpleReportView report={r} />}</QueryView>
        ) : isDaily ? (
          <QueryView query={daily} skeleton={<SkeletonCards count={4} lines={4} />}>
            {(r) => (
              <DailyView
                r={r}
                kundli={kundli}
                chart={chart}
                userEmail={email}
                lockToUserEmail={Boolean(email)}
                showAllDetails
                onSelectDay={setDay}
              />
            )}
          </QueryView>
        ) : isTransits ? (
          <QueryView query={daily} skeleton={<SkeletonCards count={4} lines={4} />}>
            {(r) => (
              <DailyTransitsReport
                r={r}
                chart={chart}
                day={day}
                tz={kundli.tz}
                onSelectDay={setDay}
              />
            )}
          </QueryView>
        ) : isPredictions ? (
          <QueryView query={bundle} skeleton={<SkeletonCards count={4} lines={3} />}>
            {() => predictionsData ? <PredictionsReport r={predictionsData} /> : null}
          </QueryView>
        ) : isCalculators ? (
          <QueryView query={bundle} skeleton={<SkeletonCards count={4} lines={3} />}>
            {({ chart: c, dasha: d, sade: sd }) => (
              <CalculatorsReport chart={c} dasha={d} sade={sd} kundli={kundli} />
            )}
          </QueryView>
        ) : isBabyNames ? (
          <QueryView query={bundle} skeleton={<SkeletonCards count={4} lines={3} />}>
            {() => babyNamesData ? <BabyNamesReport r={babyNamesData} /> : null}
          </QueryView>
        ) : isIshtDevata ? (
          <QueryView query={bundle} skeleton={<SkeletonCards count={4} lines={3} />}>
            {({ chart: c }) => <IshtDevataReport chart={c} />}
          </QueryView>
        ) : isHealthIndex ? (
          <QueryView query={bundle} skeleton={<SkeletonCards count={4} lines={3} />}>
            {() => healthIndexData ? <HealthIndexReport r={healthIndexData} /> : null}
          </QueryView>
        ) : isNumerology && numerologyData ? (
          <NumerologyReport r={numerologyData} nameValue={numName} onNameChange={setNumName} />
        ) : (
          <QueryView query={detailed} skeleton={<SkeletonCards count={4} lines={4} />}>
            {(r) => (
              <View>
                {rep === "lifepred" && <LifelongReport r={r} />}
                {rep === "yearpred" && <YearlyReport r={r} onYear={setYear} />}
                {rep === "issues" && <IssuesReport r={r} />}
                {rep === "wrong" && <DoshaReport r={r} />}
                {rep === "full" && <FullReport r={r} />}
                {rep === "life" && <LifeAreasReport r={r} />}
                {rep === "varsh" && <VarshphalReport r={r} books={books} />}
                {rep === "lk" && <LalKitabReport r={r} books={books} />}
                {rep === "nak" && <NakshatraReport r={r} />}
                {rep === "tirtha" && <TirthaReport r={r} />}
                {rep === "bhrigu" && <BhriguReport r={r} books={books} />}
              </View>
            )}
          </QueryView>
        )}
      </FadeSwitch>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  tools: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, marginBottom: spacing.md },
  dayWrap: { flexGrow: 1, minWidth: 220 },
  year: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: t.colors.fill, borderRadius: radius.pill, padding: 3 },
  yearText: { minWidth: 44, textAlign: "center", fontSize: 15 },
  exportRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs },
  flex: { flex: 1 },
  title: { marginTop: spacing.xs },
  meta: { marginBottom: spacing.md },
}));
