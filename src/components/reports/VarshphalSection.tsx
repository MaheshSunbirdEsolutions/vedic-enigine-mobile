import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { KundliChart } from "@/components/kundli/KundliChart";
import { Block, Chips, Fold, H3, LabelLine, type Json } from "@/components/reports/parts";
import { Chip, DataTable, SegmentedControl, Stat, StatRow, Text } from "@/components/ui";
import { labelsBySign, placementsFor, retrogrades } from "@/domain/chart";
import { formatDate } from "@/domain/format";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences } from "@/state/preferences";
import { spacing } from "@/theme";

type VarshSub = "all" | "tajika" | "tp" | "lk";

export function VarshphalReportView({ r, books }: { r: Json; books: Json }) {
  const { t, T, abbr, lang } = useI18n();
  const chartStyle = usePreferences((s) => s.chartStyle);
  const [sub, setSub] = useState<VarshSub>("all");
  const [sahamActiveOnly, setSahamActiveOnly] = useState(true);

  const tp = r.tithi_pravesha;
  const tajika = r.tajika as Json | undefined;
  const lk = (r.lal_kitab ?? r.lal_kitab_varshphal) as Json | undefined;

  const tpChart = tp?.chart;
  const tpRows = useMemo(() => (tpChart?.planets ? Object.entries<any>(tpChart.planets).map(([p, v]) => ({ p, v })) : []), [tpChart]);

  const signShort = (s: string) => (lang === "en" ? s.slice(0, 3) : T(s));
  const mark = lang === "en" ? "ᴿ" : "(व)";
  const tajikaChart = tajika?.chart;

  const tajikaBySign = useMemo(() => {
    if (!tajikaChart) return null;
    const pl = placementsFor(tajikaChart, "D1");
    return { lagna: pl.lagna, bySign: labelsBySign(pl.planets, abbr, retrogrades(tajikaChart), mark) };
  }, [tajikaChart, abbr, mark]);

  const tpBySign = useMemo(() => {
    if (!tpChart) return null;
    const pl = placementsFor(tpChart, "D1");
    return { lagna: pl.lagna, bySign: labelsBySign(pl.planets, abbr, retrogrades(tpChart), mark) };
  }, [tpChart, abbr, mark]);

  const visibleSahams = useMemo(() => {
    const all = ((tajika?.sahams ?? []) as Json[]);
    return sahamActiveOnly ? all.filter((s) => s.active !== false) : all;
  }, [tajika?.sahams, sahamActiveOnly]);

  const segments: { value: VarshSub; label: string }[] = [
    { value: "all", label: t("chart_all") || "All" },
    ...(tajika ? [{ value: "tajika" as const, label: lang === "hi" ? "ताजिक वर्षफल" : "Tajika Varsha" }] : []),
    { value: "tp", label: t("tp") || "Tithi Pravesha" },
    ...(lk ? [{ value: "lk" as const, label: lang === "hi" ? "लाल किताब" : "Lal Kitab" }] : []),
  ];

  const showTajika = !!tajika && (sub === "all" || sub === "tajika");
  const showTp = !!tp && (sub === "all" || sub === "tp");
  const showLk = !!lk && (sub === "all" || sub === "lk");

  return (
    <View testID="varshphal-report" style={{ gap: spacing.xs }}>
      {segments.length > 2 && (
        <SegmentedControl testID="varsh-subtab" scroll value={sub} onChange={setSub} segments={segments} />
      )}

      {showTajika && tajika && (
        <View testID="varsh-tajika-section">
          <H3>{lang === "hi" ? "ताजिक वर्षफल (सौर प्रत्यागमन)" : "Tajika Varsha (Solar Return)"}</H3>
          <StatRow>
            <Stat label={lang === "hi" ? "वर्षेश" : "Varshesha"} value={T(tajika.varshesha ?? "") || "—"} />
            {tajika.muntha && (
              <Stat label={t("muntha")} value={`${T(tajika.muntha.sign)} · H${tajika.muntha.house ?? tajika.muntha.in_house ?? ""}`} />
            )}
            {tajika.moment && <Stat label={t("start")} value={String(tajika.moment).replace("T", " ").slice(0, 16)} />}
            {tajika.age_completed != null && <Stat label={t("age") || "Age"} value={String(tajika.age_completed)} />}
          </StatRow>

          {tajikaBySign && (
            <Block title={lang === "hi" ? "ताजिक वर्ष कुंडली" : "Tajika Varsha Chart"}>
              <KundliChart testID="varsh-tajika-chart" variant={chartStyle} lagna={tajikaBySign.lagna} ascLabel={t("asc")} centreLabel="Taj" signLabel={signShort} bySign={tajikaBySign.bySign} />
            </Block>
          )}

          {tajika.pancha_adhikari && (
            <>
              <H3>{lang === "hi" ? "पंचाधिकारी (वर्ष के पाँच स्वामी)" : "Pancha-Adhikari (5 Office Bearers)"}</H3>
              <DataTable
                scroll
                rowKey={(x: Json) => x.role}
                rows={Object.entries<any>(tajika.pancha_adhikari).map(([role, val]) => ({
                  role,
                  planet: typeof val === "string" ? val : val?.planet ?? "—",
                  detail: typeof val === "object" && val?.house ? `H${val.house}${val.sign ? ` · ${T(val.sign)}` : ""}` : "—",
                }))}
                columns={[
                  { key: "r", label: t("role") || "Role", width: 150, render: (x: Json) => x.role.replace(/_/g, " ") },
                  { key: "p", label: t("graha"), width: 100, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                  { key: "d", label: t("details") || "Details", width: 130, render: (x: Json) => x.detail },
                ]}
              />
            </>
          )}

          {tajika.panchavargiya_bala && (
            <Fold summary={lang === "hi" ? "पंचवर्गीय बल (Tajika Strength)" : "Panchavargiya Bala"}>
              <DataTable
                scroll
                rowKey={(x: Json) => x.planet}
                rows={Object.entries<any>(tajika.panchavargiya_bala).map(([planet, v]) => ({ planet, ...v }))}
                columns={[
                  { key: "p", label: t("graha"), width: 88, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                  { key: "tot", label: t("av_total"), width: 76, render: (x: Json) => String(x.total_rupas ?? x.total ?? "—") },
                  { key: "t", label: t("rating") || "Tier", width: 96, render: (x: Json) => x.tier ?? "—" },
                  { key: "k", label: "Kshetra", width: 68, render: (x: Json) => String(x.kshetra ?? "—") },
                  { key: "u", label: "Uchcha", width: 68, render: (x: Json) => String(x.uchcha ?? "—") },
                  { key: "h", label: "Hadda", width: 68, render: (x: Json) => String(x.hadda ?? "—") },
                ]}
              />
            </Fold>
          )}

          {tajika.harsha_bala && (
            <Fold summary={lang === "hi" ? "हर्ष बल" : "Harsha Bala"}>
              <DataTable
                scroll
                rowKey={(x: Json) => x.planet}
                rows={Object.entries<any>(tajika.harsha_bala).map(([planet, v]) => ({ planet, ...v }))}
                columns={[
                  { key: "p", label: t("graha"), width: 88, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                  { key: "tot", label: t("av_total"), width: 68, render: (x: Json) => `${x.total ?? 0}/20` },
                  { key: "st", label: t("rating") || "Strength", width: 110, render: (x: Json) => x.strength ?? "—" },
                ]}
              />
            </Fold>
          )}

          {Array.isArray(tajika.mudda_dasha) && tajika.mudda_dasha.length > 0 && (
            <Fold summary={lang === "hi" ? "ताजिक मुद्धा दशा" : "Tajika Mudda Dasha"} open>
              {tajika.mudda_dasha.map((d: Json, i: number) => (
                <LabelLine key={`${d.lord}-${i}`} label={`${T(d.lord)}${d.current ? " *" : ""}`}>
                  {`${formatDate(d.start, lang)} → ${formatDate(d.end, lang)}`}
                </LabelLine>
              ))}
            </Fold>
          )}

          {Array.isArray(tajika.patyayini_dasha) && tajika.patyayini_dasha.length > 0 && (
            <Fold summary={lang === "hi" ? "पत्यायिनी दशा" : "Patyayini Dasha"}>
              {tajika.patyayini_dasha.map((d: Json, i: number) => (
                <LabelLine key={`${d.lord}-${i}`} label={`${T(d.lord)}${d.current ? " *" : ""}`}>
                  {`${formatDate(d.start, lang)} → ${formatDate(d.end, lang)}`}
                </LabelLine>
              ))}
            </Fold>
          )}

          {Array.isArray(tajika.yogas) && tajika.yogas.length > 0 && (
            <>
              <H3>{lang === "hi" ? "ताजिक योग" : "Tajika Yogas"}</H3>
              {tajika.yogas.map((y: Json, i: number) => (
                <Block key={`${y.name}-${i}`} tone={y.type === "benefic" ? "good" : "neutral"} title={y.name}
                  right={Array.isArray(y.planets) ? <Chip tone="accent" label={y.planets.map(T).join(" · ")} /> : undefined}>
                  {y.description ? <Text variant="body">{y.description}</Text> : null}
                </Block>
              ))}
            </>
          )}

          {Array.isArray(tajika.aspects) && tajika.aspects.length > 0 && (
            <Fold summary={lang === "hi" ? "ताजिक ग्रह दृष्टियाँ" : "Tajika Planetary Aspects"}>
              <DataTable
                scroll
                rowKey={(a: Json, i?: number) => `${a.planet_a}-${a.planet_b}-${i}`}
                rows={tajika.aspects}
                columns={[
                  { key: "p", label: t("graha"), width: 130, render: (a: Json) => `${T(a.planet_a)} – ${T(a.planet_b)}` },
                  { key: "a", label: t("aspect") || "Aspect", width: 110, render: (a: Json) => a.aspect ?? "—" },
                  { key: "n", label: t("nature") || "Nature", width: 100, render: (a: Json) => a.nature ?? "—" },
                  { key: "o", label: "Orb", width: 70, render: (a: Json) => String(a.orb ?? "—") },
                ]}
              />
            </Fold>
          )}

          {Array.isArray(tajika.sahams) && tajika.sahams.length > 0 && (
            <Fold summary={lang === "hi" ? "ताजिक सहम (Sahams)" : "Tajika Sahams"}>
              <View style={styles.filterRow}>
                <SegmentedControl
                  value={sahamActiveOnly ? "active" : "all"}
                  onChange={(v) => setSahamActiveOnly(v === "active")}
                  segments={[
                    { value: "active", label: lang === "hi" ? "केवल सक्रिय" : "Active Only" },
                    { value: "all", label: t("chart_all") || "All" },
                  ]}
                />
              </View>
              <DataTable
                scroll
                rowKey={(s: Json) => s.name}
                rows={visibleSahams}
                columns={[
                  { key: "n", label: t("name"), width: 120, render: (s: Json) => <Text weight="semibold">{s.name}</Text> },
                  { key: "s", label: t("sign"), width: 105, render: (s: Json) => T(s.sign) },
                  { key: "d", label: t("deg") || "Deg", width: 85, render: (s: Json) => s.degree_in_sign ?? "—" },
                  { key: "h", label: t("house"), width: 58, render: (s: Json) => String(s.house ?? "—") },
                  { key: "a", label: t("status") || "Status", width: 76, render: (s: Json) => s.active === false ? "—" : "Active" },
                ]}
              />
            </Fold>
          )}

          {Array.isArray(tajika.masapravesha) && tajika.masapravesha.length > 0 && (
            <Fold summary={lang === "hi" ? "12 मासप्रवेश (मासिक संक्रांति)" : "12 Masapravesha (Monthly Ingresses)"}>
              <DataTable
                scroll
                rowKey={(m: Json, i?: number) => String(m.month ?? i)}
                rows={tajika.masapravesha}
                columns={[
                  { key: "m", label: t("month") || "Month", width: 64, render: (m: Json) => String(m.month) },
                  { key: "dt", label: t("date"), width: 135, render: (m: Json) => String(m.moment ?? "").replace("T", " ").slice(0, 16) },
                  { key: "l", label: t("lagna"), width: 100, render: (m: Json) => T(m.lagna ?? "") },
                  { key: "ll", label: t("lord"), width: 90, render: (m: Json) => T(m.lagna_lord ?? "") },
                  { key: "mh", label: t("muntha"), width: 70, render: (m: Json) => `H${m.muntha_house ?? "—"}` },
                ]}
              />
            </Fold>
          )}
        </View>
      )}

      {showTp && tp && (
        <View testID="varsh-tp-section">
          <H3>{t("tp")}</H3>
          <StatRow>
            <Stat label={t("start")} value={String(tp.moment).replace("T", " ").slice(0, 16)} />
            <Stat label={t("valid_until")} value={String(tp.valid_until).replace("T", " ").slice(0, 16)} />
            {tp.vara_lord ? <Stat label={t("vara_lord")} value={T(tp.vara_lord)} /> : null}
            {tp.hora_lord ? <Stat label={t("hora_lord")} value={T(tp.hora_lord)} /> : null}
            {tp.year_lord ? <Stat label={t("year_lord")} value={T(tp.year_lord)} /> : null}
            {tpChart?.lagna?.sign ? <Stat label={t("lagna")} value={T(tpChart.lagna.sign)} /> : null}
            {tp.muntha && <Stat label={t("muntha")} value={`${T(tp.muntha.sign)} (${t("house")} ${tp.muntha.in_house ?? tp.muntha.house ?? ""})`} />}
          </StatRow>
          {tpBySign && (
            <KundliChart testID="varsh-tp-chart" variant={chartStyle} lagna={tpBySign.lagna} ascLabel={t("asc")} centreLabel="TP" signLabel={signShort} bySign={tpBySign.bySign} />
          )}
          <DataTable
            scroll
            rowKey={(x: Json) => x.p}
            rows={tpRows}
            columns={[
              { key: "g", label: t("graha"), width: 84, render: (x: Json) => <Text weight="semibold">{T(x.p)}</Text> },
              { key: "s", label: t("sign"), width: 112, render: (x: Json) => `${T(x.v.sign)} ${x.v.degree_in_sign ?? ""}` },
              { key: "h", label: t("house"), width: 64, render: (x: Json) => String(x.v.house) },
              { key: "d", label: t("dignity"), width: 100, render: (x: Json) => (x.v.dignity === "n/a" ? "—" : T(x.v.dignity)) },
            ]}
          />
          {r.bhav_names && tpRows.length > 0 && (
            <Fold summary={t("bhav")}>
              {tpRows.map(({ p, v }) => (
                <LabelLine key={p} label={`${T(p)} · H${v.house}`}>
                  {`${r.bhav_names?.[v.house]?.name ?? ""} ${r.bhav_names?.[v.house]?.meaning ? `— ${r.bhav_names[v.house].meaning}` : ""}`}
                </LabelLine>
              ))}
            </Fold>
          )}
          {tp.mudda_dasha?.length > 0 && (
            <>
              <H3>{t("mudda")}</H3>
              {tp.mudda_dasha.map((d: Json, i: number) => (
                <LabelLine key={`${d.lord}-${i}`} label={T(d.lord)}>{`${d.start} → ${d.end} (${d.days}${t("unit_d")})`}</LabelLine>
              ))}
            </>
          )}
          {tp.yogas?.length > 0 && (
            <>
              <H3>{t("yogas")}</H3>
              {tp.yogas.map((y: Json, i: number) => (
                <Block key={`${y.name}-${i}`} tone={y.nature === "benefic" ? "good" : "neutral"} title={y.name}>
                  {y.text ? <Text variant="body">{y.text}</Text> : null}
                </Block>
              ))}
            </>
          )}
        </View>
      )}

      {showLk && lk && (() => {
        const annualHouses = (lk.annual_houses ?? lk.varshphal?.annual_houses) as Record<string, number> | undefined;
        const annualBySign: string[][] = Array.from({ length: 12 }, () => []);
        if (annualHouses) {
          for (const [planet, house] of Object.entries(annualHouses)) {
            const hIdx = Math.max(0, Math.min(11, (Number(house) || 1) - 1));
            annualBySign[hIdx].push(abbr(planet));
          }
        }
        return (
          <View testID="varsh-lk-section">
            <H3>{t("lk_annual")}</H3>
            {annualHouses && (
              <KundliChart
                testID="varsh-lk-chart"
                variant={chartStyle}
                lagna={0}
                ascLabel={t("asc")}
                centreLabel="LK"
                signLabel={signShort}
                bySign={annualBySign}
              />
            )}
            {Array.isArray(lk.planets) && lk.planets.length > 0 && (
              <Fold summary={t("lk_annual")} open>
                {lk.planets.map((lp: Json, idx: number) => (
                  <Block key={`${lp.planet}-${idx}`} tone={lp.nature === "benefic" ? "good" : lp.nature === "challenging" ? "bad" : "neutral"}
                    title={`${T(lp.planet)} · ${t("house")} ${lp.annual_house ?? lp.house}`}>
                    {lp.text ? <Text variant="body">{lp.text}</Text> : null}
                  </Block>
                ))}
              </Fold>
            )}
            {Array.isArray(lk.remedies) && lk.remedies.length > 0 && (
              <Chips>
                {lk.remedies.map((rem: string, i: number) => (
                  <Chip key={i} tone="accent" label={rem} />
                ))}
              </Chips>
            )}
          </View>
        );
      })()}
      {void books}
    </View>
  );
}

const styles = StyleSheet.create({
  filterRow: { marginBottom: spacing.xs },
});
