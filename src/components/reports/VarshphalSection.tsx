import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { KundliChart } from "@/components/kundli/KundliChart";
import { Block, Chips, Fold, H3, LabelLine, LkChart, Note, PageLinks, PlacementCard, RemedySet, type Json } from "@/components/reports/parts";
import { Chip, DataTable, SegmentedControl, Stat, StatRow, Text } from "@/components/ui";
import { labelsBySign, placementsFor, retrogrades } from "@/domain/chart";
import { dignityTone } from "@/domain/tone";
import { formatDate } from "@/domain/format";
import { computeLalKitabMonths } from "@/domain/lalKitabMonths";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences, type ChartStyle } from "@/state/preferences";
import { spacing, useTheme } from "@/theme";

type VarshSub = "all" | "tajika" | "tp" | "lk";

export function VarshphalReportView({ r, books }: { r: Json; books: Json }) {
  const { t, T, abbr, lang } = useI18n();
  const theme = useTheme();
  const c = theme.colors;
  const hi = lang === "hi";
  const chartStyle = usePreferences((s) => s.chartStyle);
  const setChartStyle = usePreferences((s) => s.setChartStyle);
  const [sub, setSub] = useState<VarshSub>("all");
  const [sahamActiveOnly, setSahamActiveOnly] = useState(false);
  const [muddaOpen, setMuddaOpen] = useState<string | null>(null);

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

  const allSahams = useMemo(() => ((tajika?.sahams ?? []) as Json[]), [tajika?.sahams]);
  const activeSahamCount = useMemo(
    () => allSahams.filter((s) => s.fructifies ?? s.active !== false).length,
    [allSahams],
  );
  const visibleSahams = useMemo(
    () => (sahamActiveOnly ? allSahams.filter((s) => s.fructifies ?? s.active !== false) : allSahams),
    [allSahams, sahamActiveOnly],
  );

  const segments: { value: VarshSub; label: string }[] = [
    { value: "all", label: hi ? "सभी (संपूर्ण वर्षफल)" : "All Sections" },
    ...(tajika ? [{ value: "tajika" as const, label: hi ? "ताजिक वर्षफल (सूर्य प्रवेश)" : "Tajika Varsha (Solar Return)" }] : []),
    { value: "tp", label: t("tp") || "Tithi Pravesha (year chart)" },
    ...(lk ? [{ value: "lk" as const, label: t("lk_annual") || (hi ? "वर्षफल कुंडली" : "Varshphal chart") }] : []),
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

  const muddaPeriods: Json[] = useMemo(
    () =>
      Array.isArray(tajika?.mudda_dasha)
        ? tajika.mudda_dasha
        : Array.isArray(tajika?.mudda_dasha?.periods)
          ? tajika.mudda_dasha.periods
          : [],
    [tajika],
  );

  const patyayiniPeriods: Json[] = Array.isArray(tajika?.patyayini_dasha)
    ? tajika.patyayini_dasha
    : Array.isArray(tajika?.patyayini_dasha?.periods)
      ? tajika.patyayini_dasha.periods
      : [];

  const tajikaYogas: Json[] = tajika?.tajika_yogas ?? tajika?.yogas ?? [];
  const tajikaAspects: Json[] = tajika?.tajika_aspects ?? tajika?.aspects ?? [];

  const tajikaPlanetRows = useMemo(
    () => (tajikaChart?.planets ? Object.entries<Json>(tajikaChart.planets).map(([p, v]) => ({ p, v })) : []),
    [tajikaChart],
  );
  const tajikaRetro = useMemo(() => (tajikaChart ? retrogrades(tajikaChart) : {}), [tajikaChart]);
  const pbByP = useMemo(
    () => Object.fromEntries(panchavargiyaRows.map((x) => [x.planet, x])),
    [panchavargiyaRows],
  );
  const hbByP = useMemo(
    () => Object.fromEntries(harshaRows.map((x) => [x.planet, x])),
    [harshaRows],
  );

  type MuddaRowUi = {
    key: string;
    isSub: boolean;
    lord: string;
    parentLord?: string;
    hasSub: boolean;
    active: boolean;
    house?: number;
    ownedHouses?: number[];
    strength?: string | number;
    days?: number | string;
    start?: string;
    end?: string;
  };
  const muddaTableRows = useMemo<MuddaRowUi[]>(() => {
    const out: MuddaRowUi[] = [];
    for (const md of muddaPeriods) {
      const subs = Array.isArray(md.sub) ? (md.sub as Json[]) : [];
      out.push({
        key: `md-${md.lord}-${md.start ?? ""}`,
        isSub: false,
        lord: String(md.lord ?? ""),
        hasSub: subs.length > 0,
        active: Boolean(md.active || md.current),
        house: md.house,
        ownedHouses: Array.isArray(md.owned_houses) ? md.owned_houses : undefined,
        strength: md.strength,
        days: md.days,
        start: md.start,
        end: md.end,
      });
      if (muddaOpen === md.lord && subs.length > 0) {
        for (const ad of subs) {
          out.push({
            key: `ad-${md.lord}-${ad.lord}-${ad.start ?? ""}`,
            isSub: true,
            lord: String(ad.lord ?? ""),
            parentLord: String(md.lord ?? ""),
            hasSub: false,
            active: Boolean(ad.active || ad.current),
            days: ad.days,
            start: ad.start,
            end: ad.end,
          });
        }
      }
    }
    return out;
  }, [muddaPeriods, muddaOpen]);

  return (
    <View testID="varshphal-report" style={{ gap: spacing.xs }}>
      {segments.length > 2 && (
        <SegmentedControl testID="varsh-subtab" scroll value={sub} onChange={setSub} segments={segments} />
      )}

      {showTajika && tajika && (() => {
        const annualHouses = (lk?.annual_houses ?? lk?.varshphal?.annual_houses) as Record<string, number> | undefined;
        const activeMasa = Array.isArray(tajika.masapravesha)
          ? (tajika.masapravesha as Json[]).find((m) => m.active)
          : undefined;
        const startMoment = tajika.solar_return_moment ?? tajika.moment;
        const validUntil = tajika.valid_until;
        const muddaCurrent = Array.isArray(tajika.mudda_dasha?.current) && tajika.mudda_dasha.current.length > 0
          ? (tajika.mudda_dasha.current as string[]).map(T).join(" / ")
          : (tajika.mudda_dasha?.starting_lord ? T(tajika.mudda_dasha.starting_lord) : "");
        const patCur = tajika.patyayini_dasha?.current
          ? (tajika.patyayini_dasha.current === "Lagna" ? t("lagna") : T(tajika.patyayini_dasha.current))
          : "";
        return (
          <View testID="varsh-tajika-section">
            <H3>{`${hi ? "ताजिक वर्षफल (सूर्य प्रवेश)" : "Tajika Varsha (Solar Return)"}${tajika.year ? ` — ${tajika.year}` : ""}`}</H3>

            {(tajika.overview || tajika.overview_hi || tajika.varshash?.selection_basis || tajika.varshash?.selection_basis_hi) && (
              <Block tone="good">
                {(tajika.overview || tajika.overview_hi) && (
                  <Text variant="body">
                    <Text weight="semibold">{`${hi ? "वार्षिक सारांश:" : "Annual Overview:"} `}</Text>
                    {hi ? (tajika.overview_hi ?? tajika.overview) : tajika.overview}
                  </Text>
                )}
                {(tajika.varshash?.selection_basis || tajika.varshash?.selection_basis_hi) && (
                  <Note>
                    {`${hi ? "वर्षेश चयन आधार:" : "Varshash Selection Basis:"} ${hi ? (tajika.varshash.selection_basis_hi ?? tajika.varshash.selection_basis) : tajika.varshash.selection_basis}`}
                  </Note>
                )}
              </Block>
            )}

            <StatRow>
              {startMoment && (
                <Stat
                  label={validUntil ? `${t("start")} → ${t("valid_until")}` : t("start")}
                  value={validUntil ? `${String(startMoment).replace("T", " ")} → ${String(validUntil).replace("T", " ")}` : String(startMoment).replace("T", " ").slice(0, 16)}
                >
                  {(tajika.daytime != null || tajika.vara_lord || tajika.hora_lord) && (
                    <Text variant="small">
                      {[
                        tajika.daytime != null ? (tajika.daytime ? (hi ? "दिवा प्रवेश" : "Daytime Return") : (hi ? "रात्रि प्रवेश" : "Nighttime Return")) : "",
                        tajika.vara_lord ? `${t("vara_lord")}: ${T(tajika.vara_lord)}` : "",
                        tajika.hora_lord ? `${t("hora_lord")}: ${T(tajika.hora_lord)}` : "",
                      ].filter(Boolean).join(" · ")}
                    </Text>
                  )}
                </Stat>
              )}
              <Stat
                label={hi ? "वर्षेश (वर्ष स्वामी)" : "Varshash (Year Lord)"}
                value={`${T(varshashPlanet ?? "") || "—"}${tajika.varshash?.sign ? ` (${T(tajika.varshash.sign)})` : ""}`}
              >
                {(tajika.varshash?.role || tajika.varshash?.house != null) && (
                  <Text variant="small">
                    {[
                      hi ? (tajika.varshash.role_hi ?? tajika.varshash.role) : tajika.varshash.role,
                      tajika.varshash.house != null ? `${t("house")} ${tajika.varshash.house}${tajika.varshash.dignity ? ` (${T(tajika.varshash.dignity)})` : ""}` : "",
                      tajika.varshash.panchavargiya_bala != null ? `${tajika.varshash.panchavargiya_bala}/20` : "",
                    ].filter(Boolean).join(" · ")}
                  </Text>
                )}
              </Stat>
              {tajika.muntha && (
                <Stat
                  label={tajika.muntha.natal_lagna != null ? `${t("muntha")} (${T(tajika.muntha.natal_lagna)} + ${tajika.completed_years ?? r.age ?? 0}y)` : t("muntha")}
                  value={`${T(tajika.muntha.sign)} (${t("house")} ${tajika.muntha.house ?? tajika.muntha.in_house ?? ""})`}
                >
                  {tajika.muntha.lord && (
                    <Text variant="small">
                      {`${t("lord")}: ${T(tajika.muntha.lord)}${tajika.muntha.lord_house != null ? ` (${t("house")} ${tajika.muntha.lord_house}${tajika.muntha.lord_dignity ? `, ${T(tajika.muntha.lord_dignity)}` : ""})` : ""}`}
                    </Text>
                  )}
                </Stat>
              )}
              {muddaCurrent ? (
                <Stat label={hi ? "मुद्दा दशा" : "Mudda Dasha"} value={muddaCurrent}>
                  {(patCur || activeMasa) && (
                    <Text variant="small">
                      {[
                        patCur ? `${hi ? "पत्यायिनी" : "Patyayini"}: ${patCur}` : "",
                        activeMasa ? `${hi ? "मास" : "Masa"} #${activeMasa.month}` : "",
                      ].filter(Boolean).join(" · ")}
                    </Text>
                  )}
                </Stat>
              ) : (tajika.age_completed ?? r.age) != null ? (
                <Stat label={t("age") || "Age"} value={String(tajika.age_completed ?? r.age)} />
              ) : null}
            </StatRow>

            {tajika.muntha && (tajika.muntha.note || tajika.muntha.note_hi || tajika.muntha.lord_aspects_muntha != null) && (
              <Block
                tone={tajika.muntha.nature === "favorable" ? "good" : "mixed"}
                title={`${t("muntha")}: ${T(tajika.muntha.sign)} (${t("house")} ${tajika.muntha.house ?? tajika.muntha.in_house ?? ""})`}
                right={
                  tajika.muntha.lord_aspects_muntha != null ? (
                    <Chip
                      tone={tajika.muntha.lord_aspects_muntha ? "good" : "mixed"}
                      label={tajika.muntha.lord_aspects_muntha
                        ? (hi ? "मुंथेश दृष्टि युक्त" : "Aspected by Muntha Lord")
                        : (hi ? "मुंथेश दृष्टि रहित" : "Unaspected by Muntha Lord")}
                    />
                  ) : undefined
                }
              >
                {(tajika.muntha.note || tajika.muntha.note_hi) && (
                  <Text variant="body">{hi ? (tajika.muntha.note_hi ?? tajika.muntha.note) : tajika.muntha.note}</Text>
                )}
              </Block>
            )}

            {tajikaBySign && (
              <>
                <View style={styles.filterRow}>
                  <SegmentedControl<ChartStyle>
                    value={chartStyle}
                    onChange={setChartStyle}
                    segments={[
                      { value: "north", label: t("north") },
                      { value: "south", label: t("south") },
                      { value: "east", label: t("east") },
                    ]}
                  />
                </View>
                <Block
                  title={`${hi ? "ताजिक वर्ष कुंडली (सूर्य प्रवेश)" : "Solar Return Chart (Tajika)"}${tajikaChart?.lagna?.sign ? ` — ${T(tajikaChart.lagna.sign)} ${tajikaChart.lagna.degree_in_sign ?? ""}` : ""}`}
                >
                  <KundliChart testID="varsh-tajika-chart" variant={chartStyle} lagna={tajikaBySign.lagna} ascLabel={t("asc")} centreLabel="Taj" signLabel={signShort} bySign={tajikaBySign.bySign} />
                  {(tajika.muntha || tajikaChart?.ayanamsa?.dms) && (
                    <Note>
                      {[
                        tajika.muntha ? `${t("muntha")}: ${T(tajika.muntha.sign)} (${t("house")} ${tajika.muntha.house ?? tajika.muntha.in_house ?? ""})` : "",
                        tajikaChart?.ayanamsa?.dms ? `${t("ayanamsa")}: ${tajikaChart.ayanamsa.dms}` : "",
                      ].filter(Boolean).join(" · ")}
                    </Note>
                  )}
                </Block>
              </>
            )}

            {sub === "all" && annualHouses && (
              <Block>
                <LkChart
                  testID="varsh-tajika-lk-chart"
                  caption={`${t("lk_annual")} (${t("year")} ${r.age ?? tajika.completed_years ?? ""})`}
                  houses={annualHouses}
                />
              </Block>
            )}

          {tajikaPlanetRows.length > 0 && (
            <>
              <H3>{hi ? "ताजिक वर्ष कुंडली ग्रह स्पष्ट" : "Solar Return Planetary Positions"}</H3>
              <DataTable
                scroll
                rowKey={(x: Json) => x.p}
                rows={tajikaPlanetRows}
                highlight={(x: Json) => x.p === varshashPlanet}
                columns={[
                  {
                    key: "g",
                    label: t("graha"),
                    width: 132,
                    render: ({ p }: Json) => (
                      <View style={styles.inlineCell}>
                        <Text weight="semibold">{T(p)}</Text>
                        {tajikaRetro[p] ? <Chip tone="neutral" label="R" /> : null}
                        {p === varshashPlanet ? <Chip tone="accent" label={hi ? "वर्षेश" : "Varshash"} /> : null}
                      </View>
                    ),
                  },
                  {
                    key: "sd",
                    label: `${t("sign")} & ${t("degree")}`,
                    width: 145,
                    render: ({ v }: Json) => `${T(v.sign)} ${v.degree_in_sign ?? ""}`.trim(),
                  },
                  {
                    key: "lon",
                    label: hi ? "देशांतर" : "Longitude",
                    width: 88,
                    render: ({ v }: Json) => (v.longitude != null ? `${Number(v.longitude).toFixed(2)}°` : "—"),
                  },
                  {
                    key: "nak",
                    label: t("nakshatra"),
                    width: 138,
                    render: ({ v }: Json) => (v.nakshatra?.name ? `${T(v.nakshatra.name)}${v.nakshatra.pada ? ` (${v.nakshatra.pada})` : ""}` : "—"),
                  },
                  { key: "h", label: t("house"), width: 58, render: ({ v }: Json) => <Text weight="semibold">{String(v.house ?? "—")}</Text> },
                  {
                    key: "dig",
                    label: t("dignity"),
                    width: 108,
                    render: ({ v }: Json) => (v.dignity && v.dignity !== "n/a" ? <Chip tone={dignityTone(v.dignity)} label={T(v.dignity)} /> : "—"),
                  },
                  {
                    key: "spd",
                    label: hi ? "गति (°/दिन)" : "Speed (°/d)",
                    width: 92,
                    render: ({ v }: Json) => (v.speed !== undefined ? String(v.speed) : "—"),
                  },
                  {
                    key: "pb",
                    label: hi ? "पंचवर्गीय" : "PB (/20)",
                    width: 78,
                    render: ({ p }: Json) => <Text weight="semibold">{pbByP[p] ? String(pbByP[p].total ?? "—") : "—"}</Text>,
                  },
                  {
                    key: "hb",
                    label: hi ? "हर्ष बल" : "Harsha (/20)",
                    width: 88,
                    render: ({ p }: Json) => <Text weight="semibold">{hbByP[p] ? String(hbByP[p].total ?? "—") : "—"}</Text>,
                  },
                ]}
              />
              {Array.isArray(tajikaChart?.placements) && tajikaChart.placements.length > 0 && (
                <Fold summary={`${t("planets_explained")} (${hi ? "ताजिक" : "Tajika Varsha"})`}>
                  {tajikaChart.placements.map((pl: Json) => (
                    <PlacementCard key={pl.planet} pl={pl} />
                  ))}
                </Fold>
              )}
            </>
          )}

          {panchaAdhikariRows.length > 0 && (
            <>
              <H3>{hi ? "पंचाधिकारी (वर्ष के पाँच स्वामी)" : "Pancha-Adhikari (5 Office Bearers)"}</H3>
              <DataTable
                scroll
                rowKey={(x: Json, i?: number) => `${x.role}-${i}`}
                rows={panchaAdhikariRows}
                highlight={(x: Json) => x.planet === varshashPlanet}
                columns={[
                  { key: "r", label: hi ? "पद" : "Role", width: 150, render: (x: Json) => <Text weight="semibold">{hi ? (x.role_hi ?? x.role) : x.role}</Text> },
                  { key: "p", label: t("graha"), width: 96, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                  {
                    key: "d",
                    label: `${t("house")} & ${t("dignity")}`,
                    width: 145,
                    render: (x: Json) => (x.house ? `${t("house")} ${x.house}${x.dignity ? ` (${T(x.dignity)})` : ""}` : "—"),
                  },
                  { key: "pb", label: "Panchavargiya Bala", width: 108, render: (x: Json) => (x.panchavargiya_bala != null ? `${x.panchavargiya_bala} / 20` : "—") },
                  { key: "hb", label: "Harsha Bala", width: 88, render: (x: Json) => (x.harsha_bala != null ? `${x.harsha_bala} / 20` : "—") },
                  {
                    key: "vl",
                    label: hi ? "वर्ष लग्न दृष्टि" : "Aspects Varsha Lagna",
                    width: 110,
                    render: (x: Json) => (x.aspects_varsha_lagna ? <Chip tone="good" label={hi ? "हाँ" : "Yes"} /> : "—"),
                  },
                  {
                    key: "vs",
                    label: "",
                    width: 96,
                    render: (x: Json) => (x.planet === varshashPlanet ? <Chip tone="accent" label={hi ? "वर्षेश" : "Varshash"} /> : null),
                  },
                ]}
              />
            </>
          )}

          {(panchavargiyaRows.length > 0 || harshaRows.length > 0) && (
            <Fold
              open
              summary={hi ? "पंचवर्गीय बल (0–20) & हर्ष बल (0–20)" : "Panchavargiya Bala (0–20) & Harsha Bala (0–20)"}
            >
              {panchavargiyaRows.length > 0 && (
                <View style={styles.masaWrap}>
                  <H3>{hi ? "पंचवर्गीय बल (0–20)" : "Panchavargiya Bala (0–20)"}</H3>
                  <DataTable
                    scroll
                    rowKey={(x: Json) => x.planet}
                    rows={panchavargiyaRows}
                    highlight={(x: Json) => x.planet === varshashPlanet}
                    columns={[
                      { key: "p", label: t("graha"), width: 88, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                      { key: "k", label: hi ? "क्षेत्र (/30)" : "Kshetra (/30)", width: 92, render: (x: Json) => String(x.kshetra ?? "—") },
                      { key: "u", label: hi ? "उच्च (/20)" : "Uchcha (/20)", width: 88, render: (x: Json) => String(x.uchcha ?? "—") },
                      { key: "h", label: hi ? "हद्दा (/15)" : "Hadda (/15)", width: 86, render: (x: Json) => String(x.hadda ?? "—") },
                      { key: "d3", label: "D3 (/10)", width: 72, render: (x: Json) => String(x.drekkana ?? "—") },
                      { key: "d9", label: "D9 (/5)", width: 66, render: (x: Json) => String(x.navamsha ?? "—") },
                      { key: "raw", label: hi ? "योग (/80)" : "Raw (/80)", width: 78, render: (x: Json) => String(x.raw_total ?? "—") },
                      {
                        key: "tot",
                        label: hi ? "विश्वपल (/20)" : "Score (/20)",
                        width: 132,
                        render: (x: Json) => {
                          const score = x.total ?? x.total_rupas ?? "—";
                          const gr = String(x.grade ?? x.tier ?? "");
                          const tone = gr === "strong" ? "good" : gr === "weak" ? "bad" : "mixed";
                          return (
                            <View style={styles.inlineCell}>
                              <Text weight="semibold">{String(score)}</Text>
                              {gr ? <Chip tone={tone} label={gr} /> : null}
                            </View>
                          );
                        },
                      },
                    ]}
                  />
                </View>
              )}

              {harshaRows.length > 0 && (
                <View style={styles.masaWrap}>
                  <H3>{hi ? "हर्ष बल (0–20)" : "Harsha Bala (0–20)"}</H3>
                  <DataTable
                    scroll
                    rowKey={(x: Json) => x.planet}
                    rows={harshaRows}
                    columns={[
                      { key: "p", label: t("graha"), width: 88, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
                      { key: "st", label: hi ? "स्थान (/5)" : "Sthana (/5)", width: 84, render: (x: Json) => String(x.sthana ?? "—") },
                      { key: "uo", label: hi ? "स्व/उच्च (/5)" : "Own/Exalt (/5)", width: 102, render: (x: Json) => String(x.uchcha_own ?? "—") },
                      { key: "gs", label: hi ? "स्त्री-पुरुष (/5)" : "Gender (/5)", width: 86, render: (x: Json) => String(x.gender_sign ?? "—") },
                      { key: "dr", label: hi ? "दिन-रात्रि (/5)" : "Day/Night (/5)", width: 98, render: (x: Json) => String(x.dina_ratri ?? "—") },
                      { key: "tot", label: hi ? "कुल (/20)" : "Total (/20)", width: 84, render: (x: Json) => <Text weight="semibold">{`${x.total ?? 0} / 20`}</Text> },
                    ]}
                  />
                </View>
              )}
            </Fold>
          )}

          {(muddaPeriods.length > 0 || patyayiniPeriods.length > 0) && (
            <Fold
              open
              summary={hi ? "मुद्दा दशा (विंशोत्तरी) & पत्यायिनी दशा" : "Mudda Dasha (Vimshottari) & Patyayini Dasha"}
            >
              {(tajika.mudda_dasha?.starting_lord || tajika.mudda_dasha?.year_days) && (
                <Note>
                  {[
                    tajika.mudda_dasha?.starting_lord ? `${hi ? "प्रारंभिक मुद्दा स्वामी:" : "Starting Mudda Lord:"} ${T(tajika.mudda_dasha.starting_lord)}` : "",
                    tajika.mudda_dasha?.year_days ? `${hi ? "सौर वर्ष अवधि:" : "Solar Year Length:"} ${tajika.mudda_dasha.year_days} ${hi ? "दिन" : "days"}` : "",
                    hi ? "(महादशा पर क्लिक करके अंतरदशा देखें)" : "(tap any Mahadasha row to expand Antardashas)",
                  ].filter(Boolean).join(" · ")}
                </Note>
              )}

              {muddaTableRows.length > 0 && (
                <View style={styles.masaWrap}>
                  <H3>{hi ? "मुद्दा दशा (विंशोत्तरी)" : "Mudda Dasha (Vimshottari)"}</H3>
                  <DataTable
                    scroll
                    rowKey={(x: MuddaRowUi) => x.key}
                    rows={muddaTableRows}
                    highlight={(x: MuddaRowUi) => x.active}
                    columns={[
                      {
                        key: "l",
                        label: t("lord"),
                        width: 152,
                        render: (x: MuddaRowUi) => {
                          if (x.isSub) {
                            return <Text variant="small">{`  ${T(x.parentLord ?? "")} / ${T(x.lord)}`}</Text>;
                          }
                          const isOpen = muddaOpen === x.lord;
                          return (
                            <Pressable
                              testID={`mudda-row-${x.lord}`}
                              onPress={() => x.hasSub && setMuddaOpen(isOpen ? null : x.lord)}
                              style={styles.inlineCell}
                            >
                              <Text weight="semibold">
                                {`${T(x.lord)}${x.hasSub ? (isOpen ? " ▾" : " ▸") : ""}`}
                              </Text>
                              {x.active ? <Chip tone="accent" label={hi ? "वर्तमान" : "Now"} /> : null}
                            </Pressable>
                          );
                        },
                      },
                      {
                        key: "h",
                        label: t("house"),
                        width: 112,
                        render: (x: MuddaRowUi) => {
                          if (x.isSub) return "—";
                          const owned = x.ownedHouses?.length ? ` (${x.ownedHouses.map((h) => `H${h}`).join(", ")})` : "";
                          return `${x.house ? `H${x.house}` : "—"}${owned}`;
                        },
                      },
                      { key: "st", label: hi ? "बल" : "Strength", width: 88, render: (x: MuddaRowUi) => (x.isSub ? "—" : String(x.strength ?? "—")) },
                      { key: "d", label: hi ? "दिन" : "Days", width: 64, render: (x: MuddaRowUi) => String(x.days ?? "—") },
                      { key: "s", label: t("start"), width: 152, render: (x: MuddaRowUi) => String(x.start ?? "").replace("T", " ") },
                      { key: "e", label: t("valid_until"), width: 152, render: (x: MuddaRowUi) => String(x.end ?? "").replace("T", " ") },
                    ]}
                  />
                </View>
              )}

              {patyayiniPeriods.length > 0 && (
                <View style={styles.masaWrap}>
                  <H3>{hi ? "पत्यायिनी दशा" : "Patyayini Dasha"}</H3>
                  <DataTable
                    scroll
                    rowKey={(pd: Json, i?: number) => `${pd.lord}-${i}`}
                    rows={patyayiniPeriods}
                    highlight={(pd: Json) => Boolean(pd.active || pd.current)}
                    columns={[
                      {
                        key: "l",
                        label: t("lord"),
                        width: 118,
                        render: (pd: Json) => (
                          <View style={styles.inlineCell}>
                            <Text weight="semibold">{pd.lord === "Lagna" ? t("lagna") : T(pd.lord)}</Text>
                            {pd.active || pd.current ? <Chip tone="accent" label={hi ? "वर्तमान" : "Now"} /> : null}
                          </View>
                        ),
                      },
                      { key: "deg", label: t("degree"), width: 78, render: (pd: Json) => (pd.degree_in_sign != null ? `${pd.degree_in_sign}°` : "—") },
                      { key: "sp", label: hi ? "अंतर°" : "Span°", width: 76, render: (pd: Json) => (pd.span_deg != null ? `${pd.span_deg}°` : "—") },
                      { key: "h", label: t("house"), width: 68, render: (pd: Json) => (pd.house ? `H${pd.house}` : "—") },
                      { key: "d", label: hi ? "दिन" : "Days", width: 64, render: (pd: Json) => String(pd.days ?? "—") },
                      { key: "s", label: t("start"), width: 152, render: (pd: Json) => String(pd.start ?? "").replace("T", " ") },
                      { key: "e", label: t("valid_until"), width: 152, render: (pd: Json) => String(pd.end ?? "").replace("T", " ") },
                    ]}
                  />
                </View>
              )}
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
            <Fold summary={`${hi ? "ताजिक दृष्टि (दीप्तांश)" : "Tajika Aspects (Deepthaamsha)"} (${tajikaAspects.length})`}>
              <DataTable
                scroll
                rowKey={(a: Json, i?: number) => `${a.fast ?? a.planet_a}-${a.slow ?? a.planet_b}-${i}`}
                rows={tajikaAspects}
                columns={[
                  { key: "fast", label: hi ? "तीव्र ग्रह" : "Fast", width: 96, render: (a: Json) => <Text weight="semibold">{T(a.fast ?? a.planet_a)}</Text> },
                  { key: "slow", label: hi ? "मंद ग्रह" : "Slow", width: 96, render: (a: Json) => <Text weight="semibold">{T(a.slow ?? a.planet_b)}</Text> },
                  {
                    key: "a",
                    label: hi ? "दृष्टि" : "Aspect",
                    width: 146,
                    render: (a: Json) => (
                      <Chip
                        tone={a.nature === "favorable" ? "good" : "bad"}
                        label={`${a.aspect ?? "—"}${a.angle != null ? ` (${a.angle}°)` : ""}`}
                      />
                    ),
                  },
                  { key: "o", label: hi ? "दीप्तांश अंतर" : "Orb", width: 90, render: (a: Json) => String(a.orb_dms ?? a.orb ?? "—") },
                  { key: "mo", label: hi ? "अधिकतम सीमा" : "Max Orb", width: 88, render: (a: Json) => (a.max_orb != null ? `${a.max_orb}°` : "—") },
                  {
                    key: "m",
                    label: hi ? "गति / योग" : "Motion",
                    width: 160,
                    render: (a: Json) =>
                      a.applying != null
                        ? a.applying
                          ? (hi ? "इत्थशाल (Applying)" : "Applying (Ithasala)")
                          : (hi ? "ईसराफ (Separating)" : "Separating (Ishrafa)")
                        : (a.nature ?? "—"),
                  },
                ]}
              />
            </Fold>
          )}

          {allSahams.length > 0 && (
            <Fold open summary={`${hi ? "सहम तालिका (वार्षिक बिंदु)" : "Sahams (Annual Points)"} (${allSahams.length})`}>
              <View style={styles.filterRow}>
                <SegmentedControl
                  scroll
                  testID="saham-filter"
                  value={sahamActiveOnly ? "active" : "all"}
                  onChange={(v) => setSahamActiveOnly(v === "active")}
                  segments={[
                    { value: "all", label: hi ? `सभी सहम (${allSahams.length})` : `All Sahams (${allSahams.length})` },
                    { value: "active", label: hi ? `फलदायी / सक्रिय (${activeSahamCount})` : `Active / Fructifying (${activeSahamCount})` },
                  ]}
                />
              </View>
              <DataTable
                scroll
                rowKey={(s: Json) => s.key ?? s.name}
                rows={visibleSahams}
                highlight={(s: Json) => Boolean(s.lord_aspects_saham)}
                columns={[
                  { key: "n", label: hi ? "सहम" : "Saham", width: 130, render: (s: Json) => <Text weight="semibold">{hi ? (s.name_hi ?? s.name) : s.name}</Text> },
                  { key: "f", label: hi ? "सूत्र" : "Formula", width: 155, render: (s: Json) => <Text variant="small">{s.formula ?? "—"}</Text> },
                  { key: "sd", label: `${t("sign")} & ${t("degree")}`, width: 145, render: (s: Json) => `${T(s.sign)} ${s.degree ?? s.degree_in_sign ?? ""}`.trim() },
                  { key: "nk", label: t("nakshatra"), width: 140, render: (s: Json) => (s.nakshatra ? `${T(s.nakshatra)}${s.pada != null ? ` (${s.pada})` : ""}` : "—") },
                  { key: "h", label: t("house"), width: 58, render: (s: Json) => <Text weight="semibold">{String(s.house ?? "—")}</Text> },
                  {
                    key: "l",
                    label: t("lord"),
                    width: 165,
                    render: (s: Json) => {
                      if (!s.saham_lord) return "—";
                      const extra = [
                        s.lord_house != null ? `H${s.lord_house}` : "",
                        s.lord_dignity ? T(s.lord_dignity) : "",
                      ].filter(Boolean).join(", ");
                      const label = extra ? `${T(s.saham_lord)} (${extra})` : T(s.saham_lord);
                      return (
                        <View style={[styles.lordHighlight, { backgroundColor: c.accentSoft, borderColor: c.accent }]}>
                          <Text variant="small" weight="semibold" style={{ color: c.accent }}>{label}</Text>
                        </View>
                      );
                    },
                  },
                  {
                    key: "la",
                    label: hi ? "स्वामी दृष्टि" : "Lord Aspect",
                    width: 120,
                    render: (s: Json) => (s.lord_aspects_saham ? <Chip tone="good" label={String(s.aspect ?? "Yes")} /> : "—"),
                  },
                  { key: "m", label: t("meaning"), width: 210, render: (s: Json) => <Text variant="small">{(hi ? s.meaning_hi : s.meaning) ?? "—"}</Text> },
                ]}
              />
            </Fold>
          )}

          {(tajika.tri_pataki || (Array.isArray(tajika.masapravesha) && tajika.masapravesha.length > 0)) && (
            <Fold
              open
              summary={
                hi
                  ? "त्रि-पताकी चक्र & मास प्रवेश (12 मासिक सूर्य प्रवेश)"
                  : "Tri-Pataki Chakra & Masapravesha (12 Monthly Returns)"
              }
            >
              {tajika.tri_pataki && (
                <Block
                  tone="accent"
                  title={`${hi ? "त्रि-पताकी चक्र" : "Tri-Pataki Chakra"} — ${hi ? "चंद्र पताका" : "Moon Banner"} #${tajika.tri_pataki.moon_banner}`}
                >
                  <Note>{hi ? tajika.tri_pataki.vedha_note_hi : tajika.tri_pataki.vedha_note}</Note>
                  <View style={styles.bannerList}>
                    {[1, 2, 3].map((slot) => {
                      const isMoon = slot === tajika.tri_pataki.moon_banner;
                      const items = (tajika.tri_pataki.banners?.[slot] ?? []) as Json[];
                      return (
                        <View
                          key={slot}
                          testID={`tripataki-banner-${slot}`}
                          style={[
                            styles.bannerCard,
                            {
                              borderColor: isMoon ? c.accent : c.line,
                              borderLeftColor: isMoon ? c.accent : c.line,
                              backgroundColor: isMoon ? c.accentSoft : c.card,
                            },
                          ]}
                        >
                          <View style={styles.bannerHeader}>
                            <Text variant="body" weight="semibold" style={{ color: isMoon ? c.accent : c.ink }}>
                              {`${hi ? "पताका" : "Banner"} #${slot}`}
                            </Text>
                            <View style={styles.bannerMeta}>
                              {isMoon ? <Chip tone="accent" label={T("Moon")} /> : null}
                              <Text variant="small" style={{ color: c.muted }}>
                                {items.length > 0
                                  ? `${items.length} ${hi ? "ग्रह" : items.length === 1 ? "planet" : "planets"}`
                                  : hi
                                    ? "रिक्त"
                                    : "Empty"}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.bannerChips}>
                            {items.length > 0 ? (
                              items.map((item: Json) => (
                                <Chip
                                  key={item.planet}
                                  tone={item.malefic ? "bad" : "good"}
                                  label={`${T(item.planet)} (H${item.house})`}
                                />
                              ))
                            ) : (
                              <Text variant="small" style={{ color: c.muted }}>—</Text>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </Block>
              )}

              {Array.isArray(tajika.masapravesha) && tajika.masapravesha.length > 0 && (
                <View style={styles.masaWrap}>
                  <H3>{hi ? "मास प्रवेश (12 मासिक सूर्य प्रवेश)" : "Masapravesha (12 Monthly Returns)"}</H3>
                  <DataTable
                    scroll
                    rowKey={(m: Json, i?: number) => String(m.month ?? i)}
                    rows={tajika.masapravesha}
                    highlight={(m: Json) => Boolean(m.active)}
                    columns={[
                      {
                        key: "m",
                        label: hi ? "मास" : "Month",
                        width: 90,
                        render: (m: Json) => (
                          <View style={styles.inlineCell}>
                            <Text weight="semibold">{String(m.month)}</Text>
                            {m.active ? <Chip tone="accent" label={hi ? "वर्तमान" : "Now"} /> : null}
                          </View>
                        ),
                      },
                      {
                        key: "dt",
                        label: t("start"),
                        width: 155,
                        render: (m: Json) => String(m.moment ?? "").replace("T", " "),
                      },
                      {
                        key: "l",
                        label: t("lagna"),
                        width: 145,
                        render: (m: Json) => `${T(m.lagna ?? "")}${m.lagna_degree ? ` ${m.lagna_degree}` : ""}`.trim() || "—",
                      },
                      {
                        key: "ms",
                        label: `${t("moon_sign")} (${t("house")})`,
                        width: 138,
                        render: (m: Json) => (m.moon_sign ? `${T(m.moon_sign)}${m.moon_house ? ` (H${m.moon_house})` : ""}` : "—"),
                      },
                      {
                        key: "mh",
                        label: t("muntha"),
                        width: 100,
                        render: (m: Json) => (m.muntha_sign ? T(m.muntha_sign) : (m.muntha_house ? `H${m.muntha_house}` : "—")),
                      },
                      {
                        key: "vl",
                        label: t("vara_lord"),
                        width: 112,
                        render: (m: Json) => (m.vara_lord ? T(m.vara_lord) : "—"),
                      },
                      {
                        key: "hl",
                        label: t("hora_lord"),
                        width: 100,
                        render: (m: Json) => (m.hora_lord ? T(m.hora_lord) : "—"),
                      },
                    ]}
                  />
                </View>
              )}
            </Fold>
          )}
        </View>
        );
      })()}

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
  bannerList: { flexDirection: "column", gap: spacing.sm, marginTop: spacing.xs },
  bannerCard: {
    borderWidth: 1,
    borderLeftWidth: 3,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  bannerHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  bannerMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  bannerChips: { flexDirection: "row", flexWrap: "wrap", gap: 6, paddingTop: 2 },
  masaWrap: { marginTop: spacing.sm, gap: spacing.xs },
  inlineCell: { flexDirection: "row", alignItems: "center", gap: 6 },
  lordHighlight: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, alignSelf: "flex-start" },
});
