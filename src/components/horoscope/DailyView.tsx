/**
 * Personalized Daily Horoscope view for a Kundli (Natal summary, Chandrabala, Tarabala,
 * Dasha backdrop, Health watch, 7-day strip, and 9 planetary transits).
 * Port of web/components/DailyReport.tsx.
 */
import { View } from "react-native";
import { Block, Bullets, Fold, H2, LabelLine, Note, P, rateTone } from "@/components/reports/parts";
import { Chip, Stat, StatRow, Text } from "@/components/ui";
import { formatDate, formatTime } from "@/domain/format";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles, spacing, useTheme } from "@/theme";
import type { Chart, DailyNatalSummary, DailyReport, Kundli } from "@/types/api";
import { EmailShareSection } from "./EmailShareSection";
import { AreaOutlookList, GuidanceCards, TransitsTable, WeekStrip, YogaCautionChips } from "./parts";

export type DailyViewProps = {
  r: DailyReport;
  kundli?: Kundli;
  chart?: Chart | null;
  userEmail?: string | null;
  lockToUserEmail?: boolean;
  showAllDetails?: boolean;
  onSelectDay?: (day: string) => void;
};

function resolveNatal(r: DailyReport, chart?: Chart | null): DailyNatalSummary | null {
  if (r.natal) return r.natal;
  const moon = chart?.planets?.Moon;
  if (!chart?.lagna || !moon) return null;
  return {
    lagna: chart.lagna.sign,
    moon_sign: moon.sign,
    moon_lord: chart.houses?.find((h) => h.sign === moon.sign)?.lord,
    nakshatra: moon.nakshatra?.name,
    pada: moon.nakshatra?.pada,
  };
}

export function DailyView({
  r,
  kundli,
  chart,
  userEmail,
  lockToUserEmail = false,
  showAllDetails = false,
  onSelectDay,
}: DailyViewProps) {
  const s = useStyles();
  const theme = useTheme();
  const { t, T, lang } = useI18n();
  const p = r.panchang;
  const cb = r.chandrabala;
  const tb = r.tarabala;
  const tip = r.daily_tip;
  const natal = resolveNatal(r, chart);
  const rashiLabel = natal?.moon_sign
    ? `${T(natal.moon_sign)}${natal.moon_rashi_sanskrit ? ` (${natal.moon_rashi_sanskrit})` : ""}`
    : "";
  const tm = (v?: string) => formatTime(v, r.date, lang);
  const titleText = `${kundli ? `${kundli.name} · ` : ""}${rashiLabel ? `${t("janma_rashi")}: ${rashiLabel} · ` : ""}${formatDate(r.date, lang)}`;

  const sadeChip = r.sade_sati ? (
    <Chip
      tone={r.sade_sati.sade_sati || r.sade_sati.dhaiya ? "bad" : "neutral"}
      label={`${t("sade_sati_status")}: ${
        r.sade_sati.sade_sati ? (r.sade_sati.phase || t("yes")) : (r.sade_sati.dhaiya || t("none"))
      }`}
    />
  ) : null;

  return (
    <View testID="daily-view">
      <View style={s.headRow}>
        <View style={s.titleWrap}>
          <H2>{titleText}</H2>
        </View>
        <View style={s.scoreRow}>
          <Chip tone={rateTone(r.rating)} label={r.rating_label} />
          <Text variant="small" style={s.scoreText}>{t("score")}: {r.score}</Text>
        </View>
      </View>

      {kundli && (
        <EmailShareSection
          kind="kundli"
          kundli={kundli}
          tz={kundli.tz}
          lat={kundli.lat}
          lon={kundli.lon}
          day={r.date}
          userEmail={userEmail}
          lockToUserEmail={lockToUserEmail}
        />
      )}

      <P>{r.summary}</P>

      {natal && (natal.moon_sign || natal.lagna) ? (
        <StatRow>
          <Stat label={t("natal_profile")} value={kundli?.name || "—"}>
            <Text variant="small">{kundli?.place || kundli?.tz || r.tz}</Text>
          </Stat>
          <Stat highlight label={t("janma_rashi")} value={rashiLabel || "—"}>
            {natal.moon_lord ? <Text variant="small">{t("lord")}: {T(natal.moon_lord)}</Text> : null}
          </Stat>
          <Stat
            label={t("lagna")}
            value={natal.lagna ? `${T(natal.lagna)}${natal.lagna_sanskrit ? ` (${natal.lagna_sanskrit})` : ""}` : "—"}
          >
            {natal.ghat_nakshatra ? <Text variant="small">{t("ghat_nak")}: {T(natal.ghat_nakshatra)}</Text> : null}
          </Stat>
          <Stat label={t("janma_nakshatra")} value={natal.nakshatra ? T(natal.nakshatra) : "—"}>
            {natal.pada ? <Text variant="small">{t("pada")} {natal.pada}</Text> : null}
          </Stat>
        </StatRow>
      ) : null}

      <StatRow>
        <Stat label={`${t("vara")} / ${t("tithi")}`} value={`${T(p.vara)} · ${T(p.tithi.name)}`}>
          <Text variant="small">{t("ends")}: {tm(p.tithi.ends)}</Text>
        </Stat>
        <Stat label={`${t("nakshatra")} / ${t("yoga")}`} value={T(p.nakshatra.name)}>
          <Text variant="small">{T(p.yoga?.name)} · {T(p.karana?.name)}</Text>
        </Stat>
        <Stat label={t("chandrabala")} value={`${cb.label} · ${T(cb.moon_sign)} (${cb.house_from_moon})`}>
          <View style={s.chandraMeta}>
            <Chip tone={cb.chandrashtama ? "bad" : cb.favourable ? "good" : "mixed"} label={`${cb.bindus}/8 (SAV ${cb.sav})`} />
          </View>
        </Stat>
        {tb ? (
          <Stat label={t("tarabala")} value={`${T(tb.name)}${tb.index ? ` (#${tb.index})` : ""}`}>
            <Text variant="small" style={tb.good === false ? { color: theme.colors.bad } : tb.good ? { color: theme.colors.good } : undefined}>
              {tb.meaning}
            </Text>
          </Stat>
        ) : null}
        {r.dasha_now?.length > 0 ? (
          <Stat label={t("running_now")} value={r.dasha_now.map(T).join(" → ")}>
            <View style={s.dashaMeta}>
              {r.dasha_reading?.rating_label ? (
                <Chip tone={rateTone(r.dasha_reading.rating)} label={r.dasha_reading.rating_label} />
              ) : null}
              {r.dasha_period ? (
                <Text variant="small">{formatDate(r.dasha_period.start, lang)} → {formatDate(r.dasha_period.end, lang)}</Text>
              ) : null}
            </View>
          </Stat>
        ) : null}
        <Stat label={`${t("rahu_kaal")} / ${t("abhijit_muhurta")}`} value={`${tm(p.rahu_kaal.start)}–${tm(p.rahu_kaal.end)}`}>
          <Text variant="small">
            {p.abhijit ? `${t("abhijit_muhurta")}: ${tm(p.abhijit.start)}–${tm(p.abhijit.end)}` : `${t("sunrise")} ${tm(p.sunrise)}`}
          </Text>
        </Stat>
      </StatRow>

      <YogaCautionChips yogas={r.yogas} cautions={r.cautions} extra={sadeChip} />

      {r.dasha_reading ? (
        <Block
          tone={rateTone(r.dasha_reading.rating)}
          title={t("dasha_backdrop")}
          right={<Chip tone={rateTone(r.dasha_reading.rating)} label={r.dasha_reading.rating_label} />}
        >
          {r.dasha_reading.themes?.length ? (
            <LabelLine label={t("dasha_themes")}>{r.dasha_reading.themes.join(" · ")}</LabelLine>
          ) : null}
          {r.dasha_reading.karaka_focus ? (
            <LabelLine label={t("karaka_focus")}>{r.dasha_reading.karaka_focus}</LabelLine>
          ) : null}
          {r.dasha_reading.reasons?.length ? <Bullets items={r.dasha_reading.reasons} /> : null}
        </Block>
      ) : null}

      <GuidanceCards favour={r.guidance.favour} avoid={r.guidance.avoid} />

      {tip ? (
        <View style={s.tipWrap}>
          <View style={[s.tipCard, { borderLeftColor: theme.colors.mixed, backgroundColor: theme.colors.card }, theme.shadow]}>
            <Text variant="subheading">{t("daily_tip")} · {T(tip.planet)}</Text>
            <LabelLine label={t("lucky_colour")}>{tip.colour}</LabelLine>
            {tip.lucky_numbers?.length ? (
              <LabelLine label={t("lucky_numbers")}>{tip.lucky_numbers.join(", ")}</LabelLine>
            ) : null}
            {tip.deity ? <LabelLine label={t("deity_worship")}>{tip.deity}</LabelLine> : null}
            <P>{tip.practice}</P>
            <Note>
              {t("sys_mantra")}: {tip.mantra} · {t("daana")}: {tip.daana}
            </Note>
          </View>
        </View>
      ) : null}

      <AreaOutlookList areas={r.areas} />

      {r.health_watch?.length ? (
        <View testID="daily-health-watch" style={s.tipWrap}>
          <View style={[s.tipCard, { borderLeftColor: theme.colors.accent, backgroundColor: theme.colors.card }, theme.shadow]}>
            <Text variant="muted" style={s.hwHeading}>{t("health_watch")}</Text>
            {r.health_watch.map((hw) => {
              const starLabel = hw.kind === "birth" ? t("birth_nak_watch") : t("today_nak_watch");
              const watchTxt = hw.watch.trim();
              const wrappedWatch = watchTxt.startsWith("(") ? watchTxt : `(${watchTxt})`;
              return (
                <Text key={`${hw.kind}-${hw.nakshatra}`} style={s.hwLine}>
                  <Text weight="bold">{`${starLabel} (${T(hw.nakshatra)}): `}</Text>
                  <Text>{`${hw.parts} `}</Text>
                  <Text variant="small" style={s.scoreText}>{wrappedWatch}</Text>
                </Text>
              );
            })}
            <Note>{t("health_disclaimer")}</Note>
          </View>
        </View>
      ) : null}

      <WeekStrip
        title={t("next_7_days")}
        items={r.week ?? []}
        activeDate={r.date}
        onSelectDay={onSelectDay}
        renderMeta={(w) => (
          <>
            <Text variant="small">{T(w.moon_sign)} ({w.house_from_moon})</Text>
            <Text variant="small" style={w.chandrashtama ? { color: theme.colors.bad } : undefined}>
              {T(w.nakshatra)} · {w.tara}{w.chandrashtama ? " · ⚠ 8th" : ""}
            </Text>
          </>
        )}
      />

      <Fold summary={t("transits_today")} open={showAllDetails}>
        <TransitsTable transits={r.transits} showLagnaAndBindus />
      </Fold>

      <Note>{t("method")}: {r.method}</Note>
      <Note>{r.disclaimer}</Note>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  headRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm, marginBottom: spacing.sm },
  titleWrap: { flex: 1, minWidth: 200 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  scoreText: { color: t.colors.muted },
  chandraMeta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4, marginTop: 4 },
  dashaMeta: { flexDirection: "column", alignItems: "flex-start", gap: 4, marginTop: 4 },
  tipWrap: { marginBottom: spacing.md },
  hwHeading: { fontSize: 13.5, lineHeight: 19, marginBottom: 4 },
  hwLine: { fontSize: 13.5, lineHeight: 20 },
  tipCard: {
    borderRadius: 14,
    padding: spacing.md,
    paddingLeft: spacing.lg,
    borderLeftWidth: 4,
    borderWidth: t.dark ? 1 : 0.5,
    borderColor: t.dark ? t.colors.line : t.colors.lineSoft,
    gap: 4,
  },
}));
