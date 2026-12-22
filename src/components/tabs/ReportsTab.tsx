/**
 * Reports tab: all 12 reports of the web app, chosen from a scrollable category strip.
 * The year applies to year-based reports; Print and Download PDF actions appear for the active
 * sub-tab once its data finishes loading.
 */
import { useState } from "react";
import { View } from "react-native";
import { useAppAuth } from "@/auth/useAppAuth";
import { DateField } from "@/components/form/DateField";
import { DailyView } from "@/components/horoscope/DailyView";
import {
  BabyNamesReport, BhriguReport, DoshaReport, FullReport, HealthIndexReport,
  IshtDevataReport, IssuesReport, LalKitabReport, LifeAreasReport, LifelongReport, NakshatraReport, NumerologyReport,
  TirthaReport, VarshphalReport, YearlyReport,
} from "@/components/reports/ReportViews";
import {
  AscendantReport, BrihatKundliReport, CareerHoroscopeReport, DoshaPariharaReport, KeyPointsReport,
  LoveHoroscopeReport, MoonSignReport, NatureHoroscopeReport, PlanetsConsiderationReport,
} from "@/components/reports/StandaloneReportViews";
import type { Json } from "@/components/reports/parts";
import { Button, FadeSwitch, IconButton, InlineError, QueryView, SegmentedControl, SkeletonCards, Text } from "@/components/ui";
import type { ReportId } from "@/api";
import { todayIn } from "@/domain/birth";
import { isValidDate } from "@/domain/birthForm";
import { useBookStatus, useChartBundle, useDailyReport, useReport, useSimpleReport } from "@/hooks/useAstro";
import { useReportExport } from "@/hooks/useReportExport";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles, radius, spacing } from "@/theme";
import type { Kundli } from "@/types/api";
import { SimpleReportView } from "./SimpleReportView";

/** Same order and backend endpoints as the web app (Reports.tsx). */
export const REPORTS = [
  { key: "simple", ep: "simple", label: "rep_simple" },
  { key: "daily", ep: "daily", label: "rep_daily" },
  { key: "lifepred", ep: "lifelong", label: "rep_life_pred" },
  { key: "yearpred", ep: "yearly", label: "rep_year_pred" },
  { key: "issues", ep: "issues", label: "rep_issues" },
  { key: "wrong", ep: "full", label: "rep_wrong" },
  { key: "full", ep: "full", label: "rep_full" },
  { key: "life", ep: "life-areas", label: "rep_life" },
  { key: "varsh", ep: "varshphal", label: "rep_varsh" },
  { key: "lk", ep: "lal-kitab", label: "rep_lk" },
  { key: "nak", ep: "nakshatra", label: "rep_nakshatra" },
  { key: "babynames", ep: "baby-names", label: "rep_baby_names" },
  { key: "ishtdevata", ep: "isht-devata", label: "rep_isht_devata" },
  { key: "healthindex", ep: "health-index", label: "rep_health_index" },
  { key: "ascendant", ep: "ascendant", label: "rep_ascendant" },
  { key: "moonsign", ep: "moon-sign", label: "rep_moon_sign" },
  { key: "love", ep: "love", label: "rep_love_horoscope" },
  { key: "career", ep: "career", label: "rep_career_horoscope" },
  { key: "nature", ep: "nature", label: "rep_nature_horoscope" },
  { key: "keypoints", ep: "key-points", label: "rep_key_points" },
  { key: "planets", ep: "planets-consideration", label: "rep_planets_consideration" },
  { key: "brihat", ep: "brihat-kundli", label: "rep_brihat_kundli" },
  { key: "tirtha", ep: "tirtha", label: "rep_tirtha" },
  { key: "bhrigu", ep: "bhrigu", label: "rep_bhrigu" },
  { key: "parihara", ep: "full", label: "rep_dosha_parihara" },
  { key: "numerology", ep: "numerology", label: "rep_numerology" },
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
  const isNumerology = rep === "numerology";
  const validDay = isValidDate(day);
  const simple = useSimpleReport(kundli, lang, isSimple);
  const daily = useDailyReport(kundli, lang, day, isDaily && validDay);
  const detailed = useReport<Json>(
    cur.ep as ReportId,
    kundli,
    lang,
    year,
    !isSimple && !isDaily,
    isNumerology ? numName : undefined,
  );
  const books = useBookStatus().data ?? { lalkitab: 0, bhrigu: 0 };
  const bundle = useChartBundle(kundli);
  const chart = bundle.data?.chart;

  const activeQuery = isSimple ? simple : isDaily ? daily : detailed;
  const activeData = activeQuery.data;
  const isSubTabAvailable =
    activeQuery.isSuccess && !activeQuery.isPending && !activeQuery.isError && !activeQuery.isPlaceholderData && !!activeQuery.data;
  const subTabKey = `${rep}:${isDaily ? day : isNumerology ? numName : year}:${lang}`;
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

      {(YEAR_REPORTS.includes(rep) || isDaily || isSubTabAvailable) && (
        <View style={s.tools}>
          {isDaily ? (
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
                {rep === "babynames" && <BabyNamesReport r={r} />}
                {rep === "ishtdevata" && <IshtDevataReport r={r} chart={chart} />}
                {rep === "healthindex" && <HealthIndexReport r={r} chart={chart} />}
                {rep === "ascendant" && <AscendantReport r={r} chart={chart} />}
                {rep === "moonsign" && <MoonSignReport r={r} chart={chart} />}
                {rep === "love" && <LoveHoroscopeReport r={r} chart={chart} />}
                {rep === "career" && <CareerHoroscopeReport r={r} chart={chart} />}
                {rep === "nature" && <NatureHoroscopeReport r={r} />}
                {rep === "keypoints" && <KeyPointsReport r={r} />}
                {rep === "planets" && <PlanetsConsiderationReport r={r} />}
                {rep === "brihat" && <BrihatKundliReport r={r} chart={chart} books={books} onYear={setYear} />}
                {rep === "tirtha" && <TirthaReport r={r} />}
                {rep === "bhrigu" && <BhriguReport r={r} books={books} />}
                {rep === "parihara" && <DoshaPariharaReport r={r} chart={chart} />}
                {rep === "numerology" && <NumerologyReport r={r} nameValue={numName} onNameChange={setNumName} />}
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
