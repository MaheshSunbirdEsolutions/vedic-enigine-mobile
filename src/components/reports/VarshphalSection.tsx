import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { KundliChart } from "@/components/kundli/KundliChart";
import { Block, Chips, Fold, H3, LabelLine, Note, PageLinks, PlacementCard, RemedySet, type Json } from "@/components/reports/parts";
import { Chip, DataTable, SegmentedControl, Stat, StatRow, Text } from "@/components/ui";
import { labelsBySign, placementsFor, retrogrades } from "@/domain/chart";
import { formatDate } from "@/domain/format";
import { computeLalKitabMonths } from "@/domain/lalKitabMonths";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences } from "@/state/preferences";
import { spacing } from "@/theme";

type VarshSub = "all" | "tajika" | "tp" | "lk";

export function VarshphalReportView({ r, books }: { r: Json; books: Json }) {
  const { t, T, abbr, lang } = useI18n();
  const hi = lang === "hi";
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
    return sahamActiveOnly ? all.filter((s) => s.fructifies ?? s.active !== false) : all;
  }, [tajika?.sahams, sahamActiveOnly]);

  const segments: { value: VarshSub; label: string }[] = [
    { value: "all", label: t("chart_all") || "All" },
    ...(tajika ? [{ value: "tajika" as const, label: hi ? "ताजिक वर्षफल" : "Tajika Varsha" }] : []),
    { value: "tp", label: t("tp") || "Tithi Pravesha" },
    ...(lk ? [{ value: "lk" as const, label: hi ? "वर्षफल कुंडली" : "Varshphal Chart" }] : []),
  ];

  const showTajika = !!tajika && (sub === "all" || sub === "tajika");
  const showTp = !!tp && (sub === "all" || sub === "tp");
  const showLk = !!lk && (sub === "all" || sub === "lk");

  const varshashPlanet = tajika?.varshash?.planet ?? tajika?.varshesha;
  const panchaAdhikariRows: Json[] = useMemo(() => {
    const raw = tajika?.pancha_adhikari;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    return Object.entries<any>(raw).map(([role, val]) => ({
      role: role.replace(/_/g, " "),
      planet: typeof val === "string" ? val : val?.planet ?? "—",
      house: typeof val === "object" ? val?.house : undefined,
      dignity: typeof val === "object" ? val?.dignity : undefined,
      panchavargiya_bala: typeof val === "object" ? val?.panchavargiya_bala : undefined,
      harsha_bala: typeof val === "object" ? val?.harsha_bala : undefined,
      aspects_varsha_lagna: typeof val === "object" ? val?.aspects_varsha_lagna : undefined,
    }));
  }, [tajika]);

  const panchavargiyaRows: Json[] = useMemo(() => {
    const raw = tajika?.panchavargiya_bala;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    return Object.entries<any>(raw).map(([planet, v]) => ({ planet, ...v }));
  }, [tajika]);

  const harshaRows: Json[] = useMemo(() => {
    const raw = tajika?.harsha_bala;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    return Object.entries<any>(raw).map(([planet, v]) => ({ planet, ...v }));
  }, [tajika]);

  const muddaPeriods: Json[] = Array.isArray(tajika?.mudda_dasha)
    ? tajika.mudda_dasha
    : Array.isArray(tajika?.mudda_dasha?.periods)
      ? tajika.mudda_dasha.periods
      : [];

  const patyayiniPeriods: Json[] = Array.isArray(tajika?.patyayini_dasha)
    ? tajika.patyayini_dasha
    : Array.isArray(tajika?.patyayini_dasha?.periods)
      ? tajika.patyayini_dasha.periods
      : [];

  const tajikaYogas: Json[] = tajika?.tajika_yogas ?? tajika?.yogas ?? [];
  const tajikaAspects: Json[] = tajika?.tajika_aspects ?? tajika?.aspects ?? [];

  return (
    <View testID="varshphal-report" style={{ gap: spacing.xs }}>
      {segments.length > 2 && (
        <SegmentedControl testID="varsh-subtab" scroll value={sub} onChange={setSub} segments={segments} />
      )}

      {showTajika && tajika && (
        <View testID="varsh-tajika-section">
          <H3>{hi ? "ताजिक वर्षफल (सौर प्रत्यागमन)" : "Tajika Varsha (Solar Return)"}</H3>
          <StatRow>
            <Stat label={hi ? "वर्षेश" : "Varshesha"} value={T(varshashPlanet ?? "") || "—"} />
            {tajika.muntha && (
              <Stat label={t("muntha")} value={`${T(tajika.muntha.sign)} · H${tajika.muntha.house ?? tajika.muntha.in_house ?? ""}`} />
            )}
            {(tajika.solar_return_moment ?? tajika.moment) && (
              <Stat label={t("start")} value={String(tajika.solar_return_moment ?? tajika.moment).replace("T", " ").slice(0, 16)} />
            )}
            {(tajika.age_completed ?? r.age) != null && <Stat label={t("age") || "Age"} value={String(tajika.age_completed ?? r.age)} />}
          </StatRow>

          {tajikaBySign && (
            <Block title={hi ? "ताजिक वर्ष कुंडली" : "Tajika Varsha Chart"}>
              <KundliChart testID="varsh-tajika-chart" variant={chartStyle} lagna={tajikaBySign.lagna} ascLabel={t("asc")} centreLabel="Taj" signLabel={signShort} bySign={tajikaBySign.bySign} />
            </Block>
          )}

          {panchaAdhikariRows.length > 0 && (
            <>
              <H3>{hi ? "पंचाधिकारी (वर्ष के पाँच स्वामी)" : "Pancha-Adhikari (5 Office Bearers)"}</H3>
              <DataTable
                scroll
                rowKey={(x: Json, i?: number) => `${x.role}-${i}`}
                rows={panchaAdhikariRows}
                columns={[
                  { key: "r", label: hi ? "पद" : "Role", width: 150, render: (x: Json) => <Text weight="semibold">{hi ? (x.role_hi ?? x.role) : x.role}</Text> },
                  { key: "p", label: t("graha"), width: 96, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                  {
                    key: "d",
                    label: `${t("house")} & ${t("dignity")}`,
                    width: 145,
                    render: (x: Json) => (x.house ? `${t("house")} ${x.house}${x.dignity ? ` (${T(x.dignity)})` : ""}` : "—"),
                  },
                  { key: "pb", label: "Panchavargiya", width: 108, render: (x: Json) => (x.panchavargiya_bala != null ? `${x.panchavargiya_bala} / 20` : "—") },
                  { key: "hb", label: "Harsha", width: 88, render: (x: Json) => (x.harsha_bala != null ? `${x.harsha_bala} / 20` : "—") },
                  {
                    key: "vl",
                    label: hi ? "वर्ष लग्न दृष्टि" : "Aspects Lagna",
                    width: 110,
                    render: (x: Json) => (x.aspects_varsha_lagna ? <Chip tone="good" label={hi ? "हाँ" : "Yes"} /> : "—"),
                  },
                ]}
              />
            </>
          )}

          {panchavargiyaRows.length > 0 && (
            <Fold summary={hi ? "पंचवर्गीय बल (Tajika Strength)" : "Panchavargiya Bala (0–20)"}>
              <DataTable
                scroll
                rowKey={(x: Json) => x.planet}
                rows={panchavargiyaRows}
                columns={[
                  { key: "p", label: t("graha"), width: 88, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                  { key: "k", label: "Kshetra", width: 68, render: (x: Json) => String(x.kshetra ?? "—") },
                  { key: "u", label: "Uchcha", width: 68, render: (x: Json) => String(x.uchcha ?? "—") },
                  { key: "h", label: "Hadda", width: 68, render: (x: Json) => String(x.hadda ?? "—") },
                  { key: "d3", label: "D3", width: 56, render: (x: Json) => String(x.drekkana ?? "—") },
                  { key: "d9", label: "D9", width: 56, render: (x: Json) => String(x.navamsha ?? "—") },
                  { key: "tot", label: t("av_total"), width: 76, render: (x: Json) => <Text weight="semibold">{String(x.total_rupas ?? x.total ?? "—")}</Text> },
                  { key: "t", label: t("rating") || "Tier", width: 96, render: (x: Json) => x.grade ?? x.tier ?? "—" },
                ]}
              />
            </Fold>
          )}

          {harshaRows.length > 0 && (
            <Fold summary={hi ? "हर्ष बल (0–20)" : "Harsha Bala (0–20)"}>
              <DataTable
                scroll
                rowKey={(x: Json) => x.planet}
                rows={harshaRows}
                columns={[
                  { key: "p", label: t("graha"), width: 88, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                  { key: "st", label: "Sthana", width: 72, render: (x: Json) => String(x.sthana ?? "—") },
                  { key: "uo", label: "Own/Exalt", width: 84, render: (x: Json) => String(x.uchcha_own ?? "—") },
                  { key: "gs", label: "Gender", width: 72, render: (x: Json) => String(x.gender_sign ?? "—") },
                  { key: "dr", label: "Day/Night", width: 80, render: (x: Json) => String(x.dina_ratri ?? "—") },
                  { key: "tot", label: t("av_total"), width: 72, render: (x: Json) => <Text weight="semibold">{`${x.total ?? 0}/20`}</Text> },
                ]}
              />
            </Fold>
          )}

          {muddaPeriods.length > 0 && (
            <Fold summary={hi ? "ताजिक मुद्धा दशा" : "Tajika Mudda Dasha"} open>
              {muddaPeriods.map((d: Json, i: number) => (
                <LabelLine key={`${d.lord}-${i}`} label={`${T(d.lord)}${d.active || d.current ? " *" : ""}`}>
                  {`${formatDate(d.start, lang)} → ${formatDate(d.end, lang)}${d.days != null ? ` (${d.days}d)` : ""}`}
                </LabelLine>
              ))}
            </Fold>
          )}

          {patyayiniPeriods.length > 0 && (
            <Fold summary={hi ? "पत्यायिनी दशा" : "Patyayini Dasha"}>
              {patyayiniPeriods.map((d: Json, i: number) => (
                <LabelLine key={`${d.lord}-${i}`} label={`${d.lord === "Lagna" ? t("lagna") : T(d.lord)}${d.active || d.current ? " *" : ""}`}>
                  {`${formatDate(d.start, lang)} → ${formatDate(d.end, lang)}${d.days != null ? ` (${d.days}d)` : ""}`}
                </LabelLine>
              ))}
            </Fold>
          )}

          {tajikaYogas.length > 0 && (
            <>
              <H3>{hi ? "ताजिक योग" : "Tajika Yogas"}</H3>
              {tajikaYogas.map((y: Json, i: number) => (
                <Block key={`${y.name}-${i}`} tone={y.nature === "favorable" || y.type === "benefic" ? "good" : y.nature === "challenging" ? "bad" : "neutral"}
                  title={hi ? (y.name_hi ?? y.name) : y.name}
                  right={Array.isArray(y.planets) ? <Chip tone="accent" label={y.planets.map(T).join(" · ")} /> : undefined}>
                  {(hi ? y.description_hi : y.description) ? <Text variant="body">{hi ? (y.description_hi ?? y.description) : y.description}</Text> : null}
                </Block>
              ))}
            </>
          )}

          {tajikaAspects.length > 0 && (
            <Fold summary={hi ? "ताजिक ग्रह दृष्टियाँ" : "Tajika Planetary Aspects"}>
              <DataTable
                scroll
                rowKey={(a: Json, i?: number) => `${a.fast ?? a.planet_a}-${a.slow ?? a.planet_b}-${i}`}
                rows={tajikaAspects}
                columns={[
                  { key: "p", label: t("graha"), width: 140, render: (a: Json) => `${T(a.fast ?? a.planet_a)} – ${T(a.slow ?? a.planet_b)}` },
                  { key: "a", label: "Aspect", width: 120, render: (a: Json) => `${a.aspect ?? "—"}${a.angle != null ? ` (${a.angle}°)` : ""}` },
                  { key: "n", label: "Motion / Nature", width: 130, render: (a: Json) => a.applying != null ? (a.applying ? "Applying" : "Separating") : (a.nature ?? "—") },
                  { key: "o", label: "Orb", width: 84, render: (a: Json) => String(a.orb_dms ?? a.orb ?? "—") },
                ]}
              />
            </Fold>
          )}

          {Array.isArray(tajika.sahams) && tajika.sahams.length > 0 && (
            <Fold summary={hi ? "ताजिक सहम (Sahams)" : "Tajika Sahams"}>
              <View style={styles.filterRow}>
                <SegmentedControl
                  value={sahamActiveOnly ? "active" : "all"}
                  onChange={(v) => setSahamActiveOnly(v === "active")}
                  segments={[
                    { value: "active", label: hi ? "केवल सक्रिय" : "Active Only" },
                    { value: "all", label: t("chart_all") || "All" },
                  ]}
                />
              </View>
              <DataTable
                scroll
                rowKey={(s: Json) => s.key ?? s.name}
                rows={visibleSahams}
                columns={[
                  { key: "n", label: t("name"), width: 130, render: (s: Json) => <Text weight="semibold">{hi ? (s.name_hi ?? s.name) : s.name}</Text> },
                  { key: "s", label: t("sign"), width: 105, render: (s: Json) => T(s.sign) },
                  { key: "d", label: "Deg", width: 85, render: (s: Json) => s.degree ?? s.degree_in_sign ?? "—" },
                  { key: "h", label: t("house"), width: 58, render: (s: Json) => String(s.house ?? "—") },
                  { key: "l", label: t("lord"), width: 105, render: (s: Json) => (s.saham_lord ? T(s.saham_lord) : "—") },
                  { key: "a", label: "Status", width: 84, render: (s: Json) => (s.fructifies ?? s.active !== false) ? "Active" : "—" },
                ]}
              />
            </Fold>
          )}

          {tajika.tri_pataki && (
            <Fold summary={hi ? "त्रि-पताकी चक्र" : "Tri-Pataki Chakra"}>
              <Note>{hi ? tajika.tri_pataki.vedha_note_hi : tajika.tri_pataki.vedha_note}</Note>
              {[1, 2, 3].map((slot) => (
                <LabelLine key={slot} label={`${hi ? "पताका" : "Banner"} #${slot}${slot === tajika.tri_pataki.moon_banner ? ` (${T("Moon")})` : ""}`}>
                  {(tajika.tri_pataki.banners?.[slot] ?? []).map((item: Json) => `${T(item.planet)} (H${item.house})`).join(", ") || "—"}
                </LabelLine>
              ))}
            </Fold>
          )}

          {Array.isArray(tajika.masapravesha) && tajika.masapravesha.length > 0 && (
            <Fold summary={hi ? "12 मासप्रवेश (मासिक संक्रांति)" : "12 Masapravesha (Monthly Ingresses)"}>
              <DataTable
                scroll
                rowKey={(m: Json, i?: number) => String(m.month ?? i)}
                rows={tajika.masapravesha}
                columns={[
                  { key: "m", label: t("lk_month") || "Month", width: 64, render: (m: Json) => String(m.month) },
                  { key: "dt", label: t("date"), width: 135, render: (m: Json) => String(m.moment ?? "").replace("T", " ").slice(0, 16) },
                  { key: "l", label: t("lagna"), width: 100, render: (m: Json) => T(m.lagna ?? "") },
                  { key: "ms", label: t("moon_sign"), width: 112, render: (m: Json) => (m.moon_sign ? `${T(m.moon_sign)}${m.moon_house ? ` (H${m.moon_house})` : ""}` : "—") },
                  { key: "mh", label: t("muntha"), width: 92, render: (m: Json) => (m.muntha_sign ? T(m.muntha_sign) : `H${m.muntha_house ?? "—"}`) },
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
          {(() => {
            const lkAnnual = (lk?.annual_houses ?? lk?.varshphal?.annual_houses) as Record<string, number> | undefined;
            if (!lkAnnual) return null;
            const bySign: string[][] = Array.from({ length: 12 }, () => []);
            for (const [planet, house] of Object.entries(lkAnnual)) {
              const hIdx = Math.max(0, Math.min(11, (Number(house) || 1) - 1));
              bySign[hIdx].push(abbr(planet));
            }
            const ageNum = lk?.age ?? r.age;
            return (
              <View style={styles.filterRow}>
                <H3>{`${t("lk_annual")}${ageNum != null ? ` (${t("year")} ${ageNum})` : ""}`}</H3>
                <KundliChart
                  testID="varsh-tp-lk-chart"
                  variant={chartStyle}
                  lagna={0}
                  ascLabel={t("asc")}
                  centreLabel="LK"
                  signLabel={signShort}
                  bySign={bySign}
                />
              </View>
            );
          })()}
          <DataTable
            scroll
            rowKey={(x: Json) => x.p}
            rows={tpRows}
            columns={[
              { key: "g", label: t("graha"), width: 84, render: (x: Json) => <Text weight="semibold">{T(x.p)}</Text> },
              { key: "h", label: `${t("house")} (TP)`, width: 80, render: (x: Json) => String(x.v.house) },
              { key: "b", label: t("bhav"), width: 110, render: (x: Json) => r.bhav_names?.[x.v.house]?.name ?? "" },
              { key: "s", label: t("sign"), width: 100, render: (x: Json) => T(x.v.sign) },
              { key: "d", label: t("dignity"), width: 100, render: (x: Json) => (x.v.dignity === "n/a" ? "—" : T(x.v.dignity)) },
              { key: "m", label: t("meaning"), width: 220, render: (x: Json) => <Text variant="small">{r.bhav_names?.[x.v.house]?.meaning ?? ""}</Text> },
            ]}
          />
          {tp.placements ? <Fold summary={t("planets_explained")}>{tp.placements.map((pl: Json) => <PlacementCard key={pl.planet} pl={pl} compact />)}</Fold> : null}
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
        return (
          <View testID="varsh-lk-section">
            <H3>{t("lk_annual")}</H3>
            {annualHouses && (() => {
              const months = computeLalKitabMonths(annualHouses);
              if (!months.length) return null;
              return (
                <Fold summary={`${t("lk_12_months")}${lk.age != null || r.age != null ? ` (${lk.age ?? r.age})` : ""}`}>
                  {months.map((m) => {
                    const mBySign: string[][] = Array.from({ length: 12 }, () => []);
                    for (const [planet, house] of Object.entries(m.houses)) {
                      const hIdx = Math.max(0, Math.min(11, (Number(house) || 1) - 1));
                      mBySign[hIdx].push(abbr(planet));
                    }
                    return (
                      <Block key={m.month} tone="neutral" title={`${t("lk_month")} ${m.month}`}>
                        <KundliChart
                          testID={`varsh-lk-month-${m.month}`}
                          variant={chartStyle}
                          lagna={0}
                          ascLabel={t("asc")}
                          centreLabel={`M${m.month}`}
                          signLabel={signShort}
                          bySign={mBySign}
                        />
                        <Fold summary={hi ? "ग्रह स्थिति देखें" : "View Placements"}>
                          <DataTable
                            scroll
                            rows={Object.entries<number>(m.houses).map(([planet, house]) => ({ planet, house }))}
                            rowKey={(x: Json) => x.planet}
                            columns={[
                              { key: "g", label: t("graha"), width: 88, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                              { key: "h", label: t("house"), width: 64, render: (x: Json) => <Text weight="semibold">{String(x.house)}</Text> },
                              { key: "b", label: t("bhav"), width: 112, render: (x: Json) => r.bhav_names?.[x.house]?.name ?? "—" },
                              { key: "c", label: t("meaning"), width: 210, render: (x: Json) => <Text variant="small">{r.bhav_names?.[x.house]?.meaning ?? "—"}</Text> },
                            ]}
                          />
                        </Fold>
                      </Block>
                    );
                  })}
                </Fold>
              );
            })()}
            {Array.isArray(lk.planets) && lk.planets.length > 0 && (
              <Fold summary={t("lk_annual")} open>
                {lk.planets.map((e: Json, idx: number) => {
                  const x = e.annual ?? e;
                  return (
                    <Block
                      key={`${e.planet}-${idx}`}
                      tone={x.pakka_ghar ? "good" : x.nature === "benefic" ? "good" : x.nature === "challenging" ? "bad" : "neutral"}
                      title={`${T(e.planet)} – ${t("house")} ${x.house ?? e.annual_house ?? e.house}${x.house_info ? ` (${x.house_info.name})` : ""}`}
                      right={x.pakka_ghar ? <Chip tone="good" label={t("pakka")} /> : undefined}
                    >
                      {x.title_hi ? <Note>“{x.title_hi}”</Note> : null}
                      {x.theme || x.text ? <Text variant="body">{x.theme ?? x.text}</Text> : null}
                      {Array.isArray(x.upay) && x.upay.length > 0 ? (
                        <Text variant="small">{`${t("lk_upay")}: ${x.upay.join(" · ")}`}</Text>
                      ) : null}
                      {Array.isArray(x.pdf_pages) && x.pdf_pages.length > 0 ? (
                        <PageLinks kind="lalkitab" pages={x.pdf_pages} books={books} />
                      ) : null}
                      {e.vedic ? <Fold summary={t("vedic_view")}><PlacementCard pl={e.vedic} /></Fold> : null}
                      {e.other_remedies ? <Fold summary={t("other_remedies")}><RemedySet fs={e.other_remedies} /></Fold> : null}
                    </Block>
                  );
                })}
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
    </View>
  );
}

const styles = StyleSheet.create({
  filterRow: { marginBottom: spacing.xs },
});
