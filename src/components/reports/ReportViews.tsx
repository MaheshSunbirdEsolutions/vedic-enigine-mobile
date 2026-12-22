/**
 * The 11 detailed reports, ported from web/components/Reports.tsx so the phone shows the same
 * content as the web app. Each view takes the engine payload for POST /report/<id>.
 * The 12th, the simple summary, is SimpleReportView in components/tabs.
 */
import { useMemo, useState } from "react";
import { Linking, View } from "react-native";
import { KundliChart } from "@/components/kundli/KundliChart";
import { TransitsTable } from "@/components/horoscope/parts";
import { Button, Chip, DataTable, IconButton, SegmentedControl, Stat, StatRow, Text, TextField } from "@/components/ui";
import { type BabyNamesReportData } from "@/domain/babyNames";
import { todayIn } from "@/domain/birth";
import { labelsBySign, retrogrades, SHODASHVARGA_CHARTS, signIndex } from "@/domain/chart";
import { isCurrent } from "@/domain/dasha";
import { evaluateKaalSarpParihara, evaluateMangalDoshaParihara } from "@/domain/doshaCancellations";
import { formatDate, humanize } from "@/domain/format";
import { computeIshtDevata, type HealthIndexResult } from "@/domain/ishtHealth";
import { computeLalKitabMonths } from "@/domain/lalKitabMonths";
import { analyzeLalKitabTeva } from "@/domain/lalKitabTeva";
import type { NumDigit, NumerologyReportData, NumTone } from "@/domain/numerology";
import {
  buildGocharOverlay, computeAvakahada, computeGemstonesForLagna, computeRashiCompatibility, lookupDashaAtDate,
  type GeneralPredictionsData,
} from "@/domain/predictionsCalculators";
import { bhriguReadingText } from "@/domain/reportHtml";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences } from "@/state/preferences";
import { makeStyles, radius, spacing, useTheme } from "@/theme";
import type { Chart, DailyReport, Dasha, Kundli, SadeSati } from "@/types/api";
import { VarshphalReportView } from "./VarshphalSection";
import {
  AfflList, BhavTable, Block, Bullets, ChartGrid, Chips, Fold, H2, H3, HealthWatch, LabelLine, LkChart, MiniChart, NakDoshas,
  Note, P, PageLinks, PlacementCard, RemedyDays, RemedyPlan, RemedySet, RinBlock, ScoreBar, rateTone, verdictTone, type Json,
} from "./parts";

const PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const ym = (s: string) => s.slice(0, 7);

// ---------- Current issues & remedies ----------
export function IssuesReport({ r }: { r: Json }) {
  const { t, T, lang } = useI18n();
  const tp = r.tithi_pravesha, ss = r.sade_sati;
  return (
    <>
      <StatRow>
        <Stat label={t("as_of")} value={formatDate(r.as_of, lang)} />
        <Stat label={t("running_now")} value={r.dasha_now.map(T).join(" / ")} />
        <Stat label={t("age_running")} value={String(r.age_running)} />
        {tp ? <Stat label={t("tp")} value={`${formatDate(tp.moment, lang)} → ${formatDate(tp.valid_until, lang)}`}>
          <Text variant="small">{t("vara_lord")}: {T(tp.vara_lord)} · {t("hora_lord")}: {T(tp.hora_lord)}</Text>
        </Stat> : null}
        <Stat label={t("tab_sade")} value={ss.sade_sati ? T(ss.phase) : ss.dhaiya ? T(ss.dhaiya) : t("no")} />
      </StatRow>
      {r.issues.map((i: Json) => (
        <Block key={i.rank} tone={i.priority === "high" ? "bad" : i.priority === "medium" ? "mixed" : "neutral"}
          title={`${i.rank}. ${i.area_name}`} right={<Chip tone={i.priority === "high" ? "bad" : i.priority === "medium" ? "mixed" : "neutral"} label={t(i.priority)} />}>
          <Note>{t("key_planet")}: {T(i.key_planet)} · {lang === "hi" ? "अंक" : "score"} {i.score}</Note>
          <ScoreBar ratio={(i.score * 7) / 100} tone={i.priority === "high" ? "bad" : i.priority === "medium" ? "mixed" : "accent"} />
          {i.house_info ? <Note>{t("this_house")} {i.house_info.house} – {i.house_info.name}: {i.house_info.meaning}</Note> : null}
          <Text weight="semibold">{t("why")}:</Text>
          <Bullets items={i.evidence.map((e: Json) => `${e.text} (${e.source})`)} />
          <Text weight="semibold">{t("key_planet")}:</Text>
          <PlacementCard pl={i.remedies.full.placement} />
          {i.other_planets?.length > 0 && <Fold summary={t("also_involved")}>{i.other_planets.map((pl: Json) => <PlacementCard key={pl.planet} pl={pl} compact />)}</Fold>}
          <Fold summary={`${t("remedies")} – ${T(i.key_planet)}`} open={i.rank <= 2}><RemedySet fs={i.remedies.full} /></Fold>
        </Block>
      ))}
      <RemedyDays days={r.remedy_days} note={r.remedy_days_note} />
      <NakDoshas list={r.nakshatra_doshas} />
      <HealthWatch rows={r.health_watch} />
      <RinBlock rin={r.rin} rules={r.upay_rules} />
      <H2>{t("natal_afflictions")}</H2>
      <AfflList list={r.natal_afflictions} />
      <Note>{r.disclaimer}</Note>
    </>
  );
}

// ---------- Dosha analysis ("what's wrong") ----------
export function DoshaReport({ r }: { r: Json }) {
  const { t, lang } = useI18n();
  const bad = r.interpretation.filter((f: Json) => f.nature === "challenging" || f.category === "dosha");
  const mangalP = r.chart ? evaluateMangalDoshaParihara(r.chart, lang) : null;
  const ksP = r.chart ? evaluateKaalSarpParihara(r.chart, lang) : null;
  return (
    <>
      <AfflList list={r.afflictions} />
      {mangalP && ksP ? (
        <View testID="dosha-report-parihara">
          <H2>{t("rep_dosha_parihara")}</H2>
          <Block tone={mangalP.status === "active" ? "bad" : "good"} title={`${t("manglik")}: ${mangalP.summary}`}>
            <Bullets items={mangalP.reasons} />
          </Block>
          <Block tone={ksP.status === "active" ? "bad" : ksP.status === "reduced" ? "mixed" : "good"} title={`${t("kaal_sarp")}: ${ksP.summary}`}>
            <Bullets items={ksP.reasons} />
          </Block>
        </View>
      ) : null}
      <NakDoshas list={r.nakshatra_doshas || []} />
      <RemedyPlan plan={r.remedy_plan} />
      {bad.length > 0 && (
        <>
          <H2>{`${t("cat_dosha")} / ${t("cat_yoga")}`}</H2>
          {bad.map((f: Json) => <Block key={f.id} tone="bad" title={f.name}><P>{f.text}</P><Note>{t("source")}: {f.source}</Note></Block>)}
        </>
      )}
    </>
  );
}

// ---------- Full kundli ----------
export function FullReport({ r }: { r: Json }) {
  const { t, T, lang } = useI18n();
  const c = r.chart, j = r.jaimini, av = r.ashtakavarga;
  const vargas = Object.keys(c.vargas);
  const vmap = (D: string) => Object.fromEntries(Object.entries<any>(c.vargas[D].planets).map(([p, s]) => [p, SIGNS.indexOf(s)]));
  const d1 = Object.fromEntries(Object.entries<any>(c.planets).map(([p, v]) => [p, v.sign_index - 1]));
  const short = (s: string) => (lang === "en" ? s.slice(0, 3) : T(s));
  const vargaCaption = (D: string) => {
    const key = `varga_${D.toLowerCase()}`;
    const name = t(key);
    return name !== key ? `${D} · ${name}` : D;
  };
  const planetRows = Object.entries<any>(c.planets).map(([p, v]) => ({ p, v }));
  const savTotal = av.sav.reduce((a: number, b: number) => a + b, 0);
  return (
    <>
      <H3>{t("shodashvarga_title")}</H3>
      <ChartGrid>
        {SHODASHVARGA_CHARTS.filter((D) => D === "D1" || c.vargas[D]).map((D) => (
          <MiniChart key={D} testID={`full-chart-${D}`} caption={vargaCaption(D)} lagna={D === "D1" ? c.lagna.sign_index - 1 : SIGNS.indexOf(c.vargas[D].lagna)} planets={D === "D1" ? d1 : vmap(D)} />
        ))}
      </ChartGrid>
      <H3>{t("positions")}</H3>
      <DataTable scroll rows={planetRows} rowKey={(x) => x.p} columns={[
        { key: "g", label: t("graha"), width: 90, render: (x) => <Text weight="semibold">{T(x.p)}</Text> },
        { key: "s", label: t("sign"), width: 100, render: (x) => T(x.v.sign) },
        { key: "d", label: t("degree"), width: 90, render: (x) => x.v.degree_in_sign },
        { key: "n", label: t("nakshatra"), width: 150, render: (x) => `${T(x.v.nakshatra.name)} (${x.v.nakshatra.pada})` },
        { key: "h", label: t("house"), width: 60, render: (x) => String(x.v.house) },
        { key: "y", label: t("dignity"), width: 110, render: (x) => (x.v.dignity === "n/a" ? "—" : T(x.v.dignity)) },
      ]} />
      <H3>{t("bhav_table")}</H3>
      <BhavTable rows={r.bhavas} />
      <H3>{t("planets_explained")}</H3>
      {r.placements.map((pl: Json) => <PlacementCard key={pl.planet} pl={pl} />)}
      <View testID="full-vargas-all-table">
        <H3>{t("vargas_all")}</H3>
        <DataTable scroll rows={["Lagna", ...Object.keys(c.planets)]} rowKey={(p) => p} columns={[
          { key: "g", label: t("graha"), width: 88, render: (p) => <Text weight="semibold">{T(p)}</Text> },
          ...vargas.map((D) => {
            const k = `varga_${D.toLowerCase()}`;
            const raw = t(k);
            const subLabel = raw !== k ? raw.replace(/\s*\([^)]*\)/g, "").trim() : undefined;
            return {
              key: D,
              label: D,
              subLabel,
              width: 108,
              render: (p: string) => short(p === "Lagna" ? c.vargas[D].lagna : c.vargas[D].planets[p]),
            };
          }),
        ]} />
      </View>
      {j?.karakamsa && j?.swamsa && j?.arudha_chart ? (() => {
        const km = j.karakamsa;
        const sw = j.swamsa;
        const ac = j.arudha_chart;
        const signIdxOf = (v: Json) => (
          typeof v === "string"
            ? signIndex(v)
            : typeof v?.sign_index === "number"
              ? Math.max(0, (v.sign_index - 1) % 12)
              : signIndex(String(v?.sign ?? "Aries"))
        );
        const kmSigns = Object.fromEntries(
          Object.entries<Json>(km.planets ?? {}).map(([p, v]) => [p, signIdxOf(v)]),
        );
        const swSigns = Object.fromEntries(
          Object.entries<Json>(sw.planets ?? {}).map(([p, v]) => [p, signIdxOf(v)]),
        );
        const retroMap = retrogrades(c);
        const alSign = ac.al_sign ?? j.arudhas?.AL ?? c.lagna.sign;
        const ulSign = ac.ul_sign ?? j.arudhas?.UL ?? "";
        const alIdx = signIndex(alSign);
        const arBySignRaw = (ac.by_sign ?? ac.padas_by_sign ?? {}) as Record<string, string[] | string>;
        const arBySignGrid = SIGNS.map((sg) => {
          const val = arBySignRaw[sg];
          return Array.isArray(val) ? val : val ? [String(val)] : [];
        });
        const chartStyle = usePreferences.getState().chartStyle;
        const kmHasDetails = Object.values<Json>(km.planets ?? {}).some((v) => v && typeof v === "object" && "house" in v);

        return (
          <>
            <H3>{t("chart_karakamsa_arudha")}</H3>
            <StatRow>
              {km.atmakaraka ? <Stat label="Atmakaraka (AK)" value={T(km.atmakaraka)} /> : null}
              <Stat label={t("karakamsa_lagna")} value={T(km.lagna_sign)} />
              <Stat label={t("arudha_lagna")} value={T(alSign)} />
              {ulSign ? <Stat label={t("upapada_lagna")} value={T(ulSign)} /> : null}
              {sw.ishta_sign ? (
                <Stat
                  label="Ishta Indicator (12th Swamsa)"
                  value={`${T(sw.ishta_sign)}${Array.isArray(sw.ishta_planets) && sw.ishta_planets.length ? ` · ${sw.ishta_planets.map(T).join(", ")}` : ""}`}
                />
              ) : null}
            </StatRow>
            <ChartGrid>
              <MiniChart
                caption={`${t("karakamsa_chart")} · ${T(km.lagna_sign)}`}
                lagna={Math.max(0, (km.lagna_sign_index ?? 1) - 1)}
                planets={kmSigns}
                retro={retroMap}
              />
              <MiniChart
                caption={`${t("swamsa_chart")} · ${T(sw.lagna_sign ?? km.lagna_sign)}`}
                lagna={Math.max(0, (sw.lagna_sign_index ?? km.lagna_sign_index ?? 1) - 1)}
                planets={swSigns}
              />
              <View style={{ width: "100%", maxWidth: 320, alignSelf: "center", gap: 6 }}>
                <Text variant="label" style={{ textAlign: "center" }}>{t("arudha_chart")}</Text>
                <KundliChart
                  variant={chartStyle}
                  lagna={Math.max(0, (c.lagna.sign_index ?? 1) - 1)}
                  ascLabel={t("asc")}
                  centreLabel={t("arudha_short")}
                  signLabel={(sg) => T(sg).slice(0, 3)}
                  bySign={arBySignGrid}
                />
              </View>
              <MiniChart
                caption={`${t("arudha_lagna")} · ${T(alSign)}`}
                lagna={alIdx >= 0 ? alIdx : Math.max(0, (c.lagna.sign_index ?? 1) - 1)}
                planets={kmSigns}
                retro={retroMap}
              />
            </ChartGrid>
            {kmHasDetails && (
              <>
                <H3>Karakamsa &amp; Swamsa Planetary Houses</H3>
                <DataTable
                  scroll
                  rows={Object.entries<Json>(km.planets ?? {})}
                  rowKey={([p]) => p}
                  columns={[
                    { key: "g", label: t("graha"), width: 90, render: ([p]) => <Text weight="semibold">{T(p)}</Text> },
                    { key: "k", label: "Karaka", width: 74, render: ([, kv]) => (kv.karaka ? <Chip tone="mixed" label={kv.karaka} /> : "—") },
                    { key: "s1", label: `${t("sign")} (D1)`, width: 105, render: ([, kv]) => T(kv.sign ?? "") },
                    { key: "rh", label: "Rashi H", width: 72, render: ([, kv]) => String(kv.rashi_house ?? "—") },
                    { key: "kh", label: "Karakamsa H", width: 102, render: ([, kv]) => <Text weight="semibold">{String(kv.house ?? "—")}</Text> },
                    {
                      key: "s9",
                      label: `D9 ${t("sign")}`,
                      width: 105,
                      render: ([p]) => (sw.planets?.[p]?.sign ? T(sw.planets[p].sign) : "—"),
                    },
                    {
                      key: "sh",
                      label: "Swamsa H",
                      width: 88,
                      render: ([p]) => <Text weight="semibold">{String(sw.planets?.[p]?.house ?? "—")}</Text>,
                    },
                  ]}
                />
              </>
            )}
          </>
        );
      })() : null}
      <H3>{t("karakas")}</H3>
      <DataTable rows={Object.entries<any>(j.karakas)} rowKey={([k]) => k} columns={[
        { key: "k", label: t("karaka_role"), flex: 0.6, render: ([k]) => <Text weight="semibold">{k}</Text> },
        { key: "p", label: t("graha"), flex: 0.8, render: ([, v]) => T(v.planet) },
        { key: "m", label: t("meaning"), flex: 1.6, render: ([, v]) => <Text variant="small">{v.meaning}</Text> },
      ]} />
      <H3>{t("arudhas")}</H3>
      {Array.isArray(j.arudha_chart?.rows) && j.arudha_chart.rows.length > 0 ? (
        <DataTable
          scroll
          rows={j.arudha_chart.rows}
          rowKey={(rw: Json) => rw.pada}
          columns={[
            { key: "p", label: "Pada", width: 68, render: (rw: Json) => <Text weight="semibold">{rw.pada}</Text> },
            { key: "s", label: t("sign"), width: 108, render: (rw: Json) => T(rw.sign) },
            { key: "fl", label: "From Lagna", width: 96, render: (rw: Json) => `${t("house")} ${rw.house_from_lagna}` },
            { key: "fa", label: "From AL", width: 84, render: (rw: Json) => String(rw.house_from_al ?? "—") },
            { key: "o", label: t("occupants"), width: 165, render: (rw: Json) => (Array.isArray(rw.occupants) && rw.occupants.length ? rw.occupants.map(T).join(", ") : "—") },
          ]}
        />
      ) : (
        <DataTable rows={Object.entries<any>(j.arudhas)} rowKey={([k]) => k} columns={[
          { key: "k", label: "", render: ([k]) => <Text weight="semibold">{k}</Text> },
          { key: "s", label: t("sign"), render: ([, v]) => T(v) },
          { key: "h", label: t("house"), render: ([k]) => String(j.arudha_houses[k]) },
        ]} />
      )}
      <H3>{t("sav")}</H3>
      <SavRow signs={av.signs.map(short)} values={av.sav} total={savTotal} />
      <H3>{t("dasha_ad")}</H3>
      {r.dasha.mahadashas.map((md: Json) => (
        <Block key={md.start} tone={isCurrent(md) ? "accent" : "neutral"} title={`${T(md.lord)} · ${formatDate(md.start, lang)} → ${formatDate(md.end, lang)}`}>
          <Note>{md.sub.map((a: Json) => `${T(a.lord)} ${ym(a.start)}`).join(" · ")}</Note>
        </Block>
      ))}
      <H2>{t("tab_interp")}</H2>
      {r.interpretation.map((f: Json) => (
        <Block key={f.id} tone={f.nature === "benefic" ? "good" : f.nature === "challenging" ? "bad" : "mixed"} title={f.name}>
          <P>{f.text}</P><Note>{t("source")}: {f.source}</Note>
        </Block>
      ))}
      <H2>{t("natal_afflictions")}</H2>
      <AfflList list={r.afflictions} />
      <RemedyPlan plan={r.remedy_plan} />
    </>
  );
}

function SavRow({ signs, values, total }: { signs: string[]; values: number[]; total: number }) {
  const s = useStyles();
  const th = useTheme();
  return (
    <View style={s.sav}>
      {signs.map((sg, i) => {
        const v = values[i];
        const color = v >= 30 ? th.colors.good : v < 25 ? th.colors.bad : th.colors.ink;
        return (
          <View key={sg + i} style={s.savCell}>
            <Text variant="label">{sg}</Text>
            <Text weight={v >= 30 || v < 25 ? "bold" : "medium"} style={{ color }}>{v}</Text>
          </View>
        );
      })}
      <View style={[s.savCell, s.savTotal]}><Text variant="label">Σ</Text><Text weight="bold">{total}</Text></View>
    </View>
  );
}

// ---------- Life areas ----------
export function LifeAreasReport({ r }: { r: Json }) {
  const { t, T } = useI18n();
  return (
    <>
      {r.areas.map((a: Json) => (
        <Block key={a.area} tone={verdictTone(a.verdict_key)} title={a.title} right={<Chip tone={verdictTone(a.verdict_key)} label={a.verdict} />}>
          <Note>{t("house")} {a.house} ({T(a.sign)}, {T(a.lord)}) · {a.varga} · {T(a.karaka)}{a.chara_karaka ? ` · ${T(a.chara_karaka)}` : ""}</Note>
          {a.house_info ? <Note>{t("this_house")} {a.house_info.name}: {a.house_info.meaning}</Note> : null}
          <Bullets items={a.points.map((p: Json) => p.text)} />
          {a.lord_placement ? <><Text weight="semibold">{t("house_lord_sits")}:</Text><PlacementCard pl={a.lord_placement} compact /></> : null}
          {a.occupants?.length > 0 && <Fold summary={`${t("planets_in_house")} (${a.occupants.length})`}>{a.occupants.map((pl: Json) => <PlacementCard key={pl.planet} pl={pl} compact />)}</Fold>}
          {a.periods.length > 0 && <LabelLine label={t("periods")}>{a.periods.map((w: Json) => `${T(w.md)}–${T(w.ad)} (${ym(w.start)} → ${ym(w.end)})`).join(" · ")}</LabelLine>}
          {a.remedy ? <Fold summary={`${t("remedies")} – ${T(a.lord)}`}><RemedySet fs={a.remedy} /></Fold> : null}
        </Block>
      ))}
      <Note>{r.areas[0]?.source}</Note>
    </>
  );
}

// ---------- Lal Kitab ----------
function LkRows({ list, annual, books }: { list: Json[]; annual: boolean; books: Json }) {
  const { t, T } = useI18n();
  return (
    <>
      {list.map((e: Json) => {
        const x = annual ? e.annual : e;
        return (
          <Block key={e.planet} tone={x.pakka_ghar ? "good" : "neutral"}
            title={`${T(e.planet)} – ${t("house")} ${x.house}${x.house_info ? ` (${x.house_info.name})` : ""}`}
            right={x.pakka_ghar ? <Chip tone="good" label={t("pakka")} /> : undefined}>
            {x.title_hi ? <Note>“{x.title_hi}”</Note> : null}
            {x.house_info ? <Note>{t("meaning")}: {x.house_info.meaning}</Note> : null}
            {x.theme ? <P>{x.theme}</P> : null}
            {x.upay?.length ? <><Text weight="semibold">{t("lk_upay")}:</Text><Bullets items={x.upay} /></> : <Note>{t("upay_pending")}</Note>}
            <Note>Lal Kitab (Arun Sanhita), p. {x.book_page} · {t("read_in_book")}:</Note>
            <PageLinks kind="lalkitab" pages={x.pdf_pages || []} books={books} />
            {e.vedic ? <Fold summary={t("vedic_view")}><PlacementCard pl={e.vedic} /></Fold> : null}
            {e.other_remedies ? <Fold summary={t("other_remedies")}><RemedySet fs={e.other_remedies} /></Fold> : null}
          </Block>
        );
      })}
    </>
  );
}

function LalKitabTevaWorksheet({
  natalHouses,
  annualHouses,
  age: _age,
  quick: _quick,
  apiTeva,
  planets,
  books,
  initialMode = "natal",
}: {
  natalHouses: Record<string, number>;
  annualHouses: Record<string, number>;
  age: number;
  quick: Json[];
  apiTeva?: Json;
  planets?: Json[];
  books?: Json;
  initialMode?: "natal" | "annual" | "worksheet";
}) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const [mode] = useState<"natal" | "annual" | "worksheet">(initialMode);
  const [wsHouses, setWsHouses] = useState<Record<string, number>>(() => ({ ...natalHouses }));
  const activeHouses = mode === "annual" ? annualHouses : mode === "worksheet" ? wsHouses : natalHouses;
  const teva = useMemo(() => analyzeLalKitabTeva(activeHouses, lang), [activeHouses, lang]);

  const stepPlanet = (planet: string, delta: number) => {
    setWsHouses((prev) => {
      const cur = prev[planet] ?? natalHouses[planet] ?? 1;
      const next = ((cur - 1 + delta + 12) % 12) + 1;
      return { ...prev, [planet]: next };
    });
  };

  return (
    <View testID="lk-teva-section">
      {initialMode === "worksheet" ? (
        <Note>
          {lang === "hi"
            ? "दृष्टि, मसनूई ग्रह, पितृ ऋण और उपाय को लाइव देखने के लिए किसी भी ग्रह को दूसरे लाल किताब भाव (1–12) में ले जाएं।"
            : "Move any planet to another Lal Kitab house (1–12) to inspect Drishti, Masnui Grah, Pitri Rin and Upay live."}
        </Note>
      ) : (
        <>
          <H2>{t("lk_teva")}</H2>
          <Note>{t("lk_teva_note")}</Note>
        </>
      )}

      {initialMode !== "worksheet" && (
        <LkChart
          testID="lk-teva-chart"
          caption={lang === "hi" ? "टेवा तालिका" : "Teva Sheet"}
          houses={activeHouses}
        />
      )}

      {mode === "worksheet" && (
        <View testID="lk-worksheet-section">
          <View style={s.wsActions}>
            <Button
              testID="lk-ws-load-natal"
              size="sm"
              variant="secondary"
              label={t("lk_load_natal")}
              onPress={() => setWsHouses({ ...natalHouses })}
            />
            <Button
              testID="lk-ws-load-annual"
              size="sm"
              variant="secondary"
              label={t("lk_load_annual")}
              onPress={() => setWsHouses({ ...annualHouses })}
            />
          </View>
          <LkChart testID="lk-ws-live-chart" caption={lang === "hi" ? "ग्रह-भाव अभ्यास" : "Interactive Worksheet"} houses={wsHouses} />
          <H3>{t("lk_planet_movers")}</H3>
          <View style={s.wsGrid}>
            {PLANETS.map((planet) => {
              const h = wsHouses[planet] ?? 1;
              return (
                <View key={planet} style={s.wsMover}>
                  <Text weight="semibold" style={s.flex}>{T(planet)}</Text>
                  <Text variant="small" testID={`lk-ws-house-${planet}`}>{lang === "hi" ? "भाव" : "House"} {h}</Text>
                  <View style={s.wsMoverBtns}>
                    <IconButton
                      testID={`lk-ws-move-${planet}-prev`}
                      icon="chevron-back"
                      size={28}
                      label={`${planet} prev house`}
                      onPress={() => stepPlanet(planet, -1)}
                    />
                    <IconButton
                      testID={`lk-ws-move-${planet}-next`}
                      icon="chevron-forward"
                      size={28}
                      label={`${planet} next house`}
                      onPress={() => stepPlanet(planet, 1)}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {apiTeva?.teva_type ? (
        <StatRow>
          <Stat
            label={lang === "hi" ? "टेवा पैटर्न" : "Teva Pattern"}
            value={typeof apiTeva.teva_type === "string"
              ? apiTeva.teva_type
              : String((apiTeva.teva_type as { label?: string; name?: string })?.label ?? (apiTeva.teva_type as { name?: string })?.name ?? apiTeva.teva_type)}
          />
        </StatRow>
      ) : null}
      <StatRow>
        <Stat
          label={lang === "hi" ? "खाली (सोए) भाव" : "Empty (sleeping) houses"}
          value={teva.houseRows.filter((h) => h.occupants.length === 0).map((h) => h.house).join(", ") || "—"}
        />
        <Stat
          label={lang === "hi" ? "जाग्रत भाव (स्थित / दृष्ट)" : "Awakened houses (occupied / aspected)"}
          value={teva.houseRows.filter((h) => h.occupants.length > 0 || h.aspectedByHouses.length > 0).map((h) => h.house).join(", ") || "—"}
        />
        <Stat
          label={lang === "hi" ? "अदृष्ट खाली भाव" : "Un-aspected empty houses"}
          value={teva.houseRows.filter((h) => h.occupants.length === 0 && h.aspectedByHouses.length === 0).map((h) => h.house).join(", ") || "—"}
        />
      </StatRow>
      <DataTable
        scroll
        rows={teva.planetRows}
        rowKey={(x) => x.planet}
        columns={[
          { key: "p", label: lang === "hi" ? "ग्रह" : "Planet", width: 84, render: (x) => <Text weight="semibold">{T(x.planet)}</Text> },
          { key: "h", label: lang === "hi" ? "भाव" : "House", width: 64, render: (x) => <Text weight="semibold">{String(x.house)}</Text> },
          {
            key: "pk",
            label: lang === "hi" ? "पक्का घर" : "Pakka Ghar",
            width: 92,
            render: (x) => {
              const PAKKA_GHAR: Record<string, string> = {
                Sun: "1", Moon: "4", Mars: "3, 8", Mercury: "7", Jupiter: "2",
                Venus: "7", Saturn: "8", Rahu: "12", Ketu: "6",
              };
              return PAKKA_GHAR[x.planet] ?? (teva.houseRows.filter((hr) => hr.pakkaLords.includes(x.planet)).map((hr) => hr.house).join(", ") || "—");
            },
          },
          {
            key: "st",
            label: lang === "hi" ? "स्थिति" : "Status",
            width: 100,
            render: (x) => {
              const FIXED_LORDS: Record<number, string> = {
                1: "Mars", 2: "Venus", 3: "Mercury", 4: "Moon", 5: "Sun", 6: "Mercury",
                7: "Venus", 8: "Mars", 9: "Jupiter", 10: "Saturn", 11: "Saturn", 12: "Jupiter",
              };
              const isOwn = FIXED_LORDS[x.house] === x.planet;
              const isEx = x.dignity === "exalted";
              const isDeb = x.dignity === "debilitated";
              const label = isOwn ? "Own" : isEx ? "Exalted" : isDeb ? "Debilitated" : "Regular";
              const tone = isOwn || isEx ? "good" : isDeb ? "bad" : "neutral";
              return <Chip tone={tone} label={label} />;
            },
          },
          {
            key: "hl",
            label: lang === "hi" ? "भाव स्वामी" : "House Lord",
            width: 152,
            render: (x) => {
              const FIXED_LORDS: Record<number, string> = {
                1: "Mars", 2: "Venus", 3: "Mercury", 4: "Moon", 5: "Sun", 6: "Mercury",
                7: "Venus", 8: "Mars", 9: "Jupiter", 10: "Saturn", 11: "Saturn", 12: "Jupiter",
              };
              const FRIENDS: Record<string, string[]> = {
                Sun: ["Moon", "Mars", "Jupiter"],
                Moon: ["Sun", "Mercury"],
                Mars: ["Sun", "Moon", "Jupiter"],
                Mercury: ["Sun", "Venus", "Rahu"],
                Jupiter: ["Sun", "Moon", "Mars"],
                Venus: ["Mercury", "Saturn", "Rahu", "Ketu"],
                Saturn: ["Mercury", "Venus", "Rahu", "Ketu"],
                Rahu: ["Mercury", "Venus", "Saturn"],
                Ketu: ["Venus", "Saturn", "Rahu"],
              };
              const ENEMIES: Record<string, string[]> = {
                Sun: ["Venus", "Saturn", "Rahu", "Ketu"],
                Moon: ["Rahu", "Ketu"],
                Mars: ["Mercury", "Rahu", "Ketu"],
                Mercury: ["Moon"],
                Jupiter: ["Mercury", "Venus"],
                Venus: ["Sun", "Moon"],
                Saturn: ["Sun", "Moon", "Mars"],
                Rahu: ["Sun", "Moon", "Mars"],
                Ketu: ["Sun", "Moon", "Mars"],
              };
              const lord = FIXED_LORDS[x.house];
              if (!lord) return "—";
              const relLabel =
                lord === x.planet
                  ? "Own"
                  : FRIENDS[x.planet]?.includes(lord)
                    ? "Friend"
                    : ENEMIES[x.planet]?.includes(lord)
                      ? "Enemy"
                      : "Neutral";
              const relTone: "good" | "bad" | "neutral" =
                relLabel === "Own" || relLabel === "Friend" ? "good" : relLabel === "Enemy" ? "bad" : "neutral";
              return (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text variant="small">{T(lord)}</Text>
                  <Chip tone={relTone} label={relLabel} />
                </View>
              );
            },
          },
          {
            key: "dr",
            label: lang === "hi" ? "दृष्टि" : "Aspects (Drishti)",
            width: 210,
            render: (x) => {
              const LK_DRISHTI: Record<number, number[]> = {
                1: [7], 2: [6], 3: [9, 11], 4: [10], 5: [9], 6: [12],
                7: [1], 8: [2], 9: [3, 5], 10: [4], 11: [5], 12: [6],
              };
              const targets = LK_DRISHTI[x.house] ?? [];
              if (!targets.length) return "—";
              const targetPlanets = targets
                .flatMap((n) => teva.houseRows.find((hr) => hr.house === n)?.occupants ?? [])
                .map(T);
              const houseStr = `${lang === "hi" ? "भाव" : "House"} ${targets.join(", ")}`;
              return targetPlanets.length ? `${houseStr} → ${targetPlanets.join(", ")}` : houseStr;
            },
          },
          {
            key: "ab",
            label: lang === "hi" ? "दृष्ट द्वारा" : "Aspected By",
            width: 170,
            render: (x) => {
              const LK_DRISHTI: Record<number, number[]> = {
                1: [7], 2: [6], 3: [9, 11], 4: [10], 5: [9], 6: [12],
                7: [1], 8: [2], 9: [3, 5], 10: [4], 11: [5], 12: [6],
              };
              const aspectors = teva.planetRows
                .filter((other) => other.planet !== x.planet && (LK_DRISHTI[other.house] ?? []).includes(x.house))
                .map((other) => T(other.planet));
              return aspectors.length ? aspectors.join(", ") : "—";
            },
          },
        ]}
      />
      {Array.isArray(apiTeva?.masnui) && apiTeva.masnui.length > 0 && (
        <>
          <H3>{lang === "hi" ? "मसनूई ग्रह (संयुक्त योग)" : "Masnui Grah (Compound Yogas)"}</H3>
          {apiTeva.masnui.map((m: string | { house?: number; planets?: string[]; name?: string }, idx: number) => {
            const title = typeof m === "string"
              ? m
              : `${m?.house != null ? `${lang === "hi" ? "भाव" : "House"} ${m.house}: ` : ""}${Array.isArray(m?.planets) ? m.planets.map((p) => T(p)).join(" + ") : ""}`;
            const sub = typeof m === "object" && m?.name ? T(m.name) : "";
            return (
              <Block key={idx} tone="neutral" title={title}>
                {sub ? <P>{sub}</P> : null}
              </Block>
            );
          })}
        </>
      )}
      {mode === "worksheet" && Array.isArray(planets) && planets.length > 0 && (
        <>
          <H3>{t("rep_lk")}</H3>
          <LkRows list={planets} annual={false} books={books} />
        </>
      )}
    </View>
  );
}

export function LalKitabReport({ r, books }: { r: Json; books: Json }) {
  const { t, T, lang } = useI18n();
  const [lkView, setLkView] = useState<"charts" | "months" | "teva" | "worksheet">("charts");
  const months = useMemo(() => {
    if (Array.isArray(r.month_charts) && r.month_charts.length > 0) {
      return r.month_charts.map((mc: Json) => {
        const houses = (mc.month_houses ?? mc.houses ?? mc.planet_houses ?? {}) as Record<string, number>;
        return {
          month: Number(mc.month ?? 1),
          houses,
          focusPlanets: (mc.focus_planets ?? mc.active_planets ?? Object.entries<number>(houses).filter(([, h]) => h === 1).map(([p]) => p)) as string[],
        };
      });
    }
    return computeLalKitabMonths(r.varshphal?.annual_houses);
  }, [r.month_charts, r.varshphal?.annual_houses]);
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const visibleMonths = monthFilter === "all" ? months : months.filter((m: Json) => String(m.month) === monthFilter);
  const showCharts = lkView === "charts";
  const showMonths = lkView === "months";
  const showTeva = lkView === "teva" || lkView === "worksheet";

  return (
    <>
      <Note>{t("lk_note")}</Note>
      <SegmentedControl
        scroll
        testID="lk-view-mode"
        value={lkView}
        onChange={setLkView}
        segments={[
          { value: "charts", label: t("rep_lk") },
          { value: "months", label: `${t("lk_12_months")} (${r.age})` },
          { value: "teva", label: lang === "hi" ? "टेवा तालिका" : "Teva Sheet" },
          { value: "worksheet", label: lang === "hi" ? "ग्रह-भाव अभ्यास" : "Interactive Worksheet" },
        ]}
      />
      {showCharts && (
        <>
          <ChartGrid>
            <LkChart caption={t("lk_chart")} houses={r.varshphal.natal_houses} />
            <LkChart caption={`${t("lk_annual")} (${t("age_running")} ${r.age})`} houses={r.varshphal.annual_houses} />
          </ChartGrid>
          <LabelLine label={t("empty_houses")}>{r.empty_houses.join(", ")}</LabelLine>
          <LkRows list={r.planets} annual={false} books={books} />
          <H3>{t("lk_quick")}</H3>
          <Bullets items={r.quick.filter(Boolean).map((q: Json) => <Text key={q.planet}><Text weight="semibold">{T(q.planet)}: </Text>{q.text}</Text>)} />
          <Note>{r.quick.find(Boolean)?.source}</Note>
          <RinBlock rin={r.rin} rules={r.rules} />
        </>
      )}
      {showMonths && months.length > 0 && (
        <View testID="lk-months-section">
          <H3>{t("lk_12_months")}</H3>
          <SegmentedControl
            scroll
            testID="lk-month-picker"
            value={monthFilter}
            onChange={setMonthFilter}
            segments={[
              { value: "all", label: t("chart_all") },
              ...months.map((m: Json) => ({ value: String(m.month), label: `${t("lk_month")} ${m.month}` })),
            ]}
          />
          {visibleMonths.map((m: Json) => (
            <Block
              key={m.month}
              tone="neutral"
              title={`${t("lk_month")} ${m.month}`}
              right={<Text variant="small">{t("house")} {m.month} → 1</Text>}
            >
              <LkChart
                testID={`lk-month-chart-${m.month}`}
                caption={`${t("lk_month")} ${m.month} (${t("age_running")} ${r.age})`}
                houses={m.houses}
              />
              <Fold summary={lang === "hi" ? "ग्रह स्थिति देखें" : "View Placements"}>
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
              {m.focusPlanets.length > 0 ? (
                <Note>{t("lk_active_house")}: {m.focusPlanets.map(T).join(", ")}</Note>
              ) : null}
            </Block>
          ))}
        </View>
      )}
      {showTeva && (
        <LalKitabTevaWorksheet
          key={lkView}
          initialMode={lkView === "worksheet" ? "worksheet" : "natal"}
          natalHouses={r.varshphal.natal_houses}
          annualHouses={r.varshphal.annual_houses}
          age={r.age}
          quick={r.quick}
          apiTeva={r.teva}
          planets={r.planets}
          books={books}
        />
      )}
    </>
  );
}

// ---------- Varshphal ----------
export function VarshphalReport({ r, books }: { r: Json; books: Json }) {
  const { t, T } = useI18n();
  if (r.tajika) return <VarshphalReportView r={r} books={books} />;
  const tp = r.tithi_pravesha, tc = tp.chart;
  const d1 = Object.fromEntries(Object.entries<any>(tc.planets).map(([p, v]) => [p, v.sign_index - 1]));
  const rows = Object.entries<any>(tc.planets).map(([p, v]) => ({ p, v }));
  return (
    <>
      <H3>{t("tp")}</H3>
      <StatRow>
        <Stat label={t("start")} value={tp.moment.replace("T", " ").slice(0, 16)} />
        <Stat label={t("valid_until")} value={tp.valid_until.replace("T", " ").slice(0, 16)} />
        <Stat label={t("vara_lord")} value={T(tp.vara_lord)} />
        <Stat label={t("hora_lord")} value={T(tp.hora_lord)} />
        <Stat label={t("lagna")} value={T(tc.lagna.sign)} />
      </StatRow>
      <ChartGrid>
        <MiniChart caption={t("tp")} lagna={tc.lagna.sign_index - 1} planets={d1} />
        <LkChart caption={`${t("lk_annual")} (${t("year")} ${r.age})`} houses={r.lal_kitab.varshphal.annual_houses} />
      </ChartGrid>
      <DataTable scroll rows={rows} rowKey={(x) => x.p} columns={[
        { key: "g", label: t("graha"), width: 84, render: (x) => <Text weight="semibold">{T(x.p)}</Text> },
        { key: "h", label: `${t("house")} (TP)`, width: 80, render: (x) => String(x.v.house) },
        { key: "b", label: t("bhav"), width: 110, render: (x) => r.bhav_names?.[x.v.house]?.name ?? "" },
        { key: "s", label: t("sign"), width: 100, render: (x) => T(x.v.sign) },
        { key: "d", label: t("dignity"), width: 100, render: (x) => (x.v.dignity === "n/a" ? "—" : T(x.v.dignity)) },
        { key: "m", label: t("meaning"), width: 220, render: (x) => <Text variant="small">{r.bhav_names?.[x.v.house]?.meaning ?? ""}</Text> },
      ]} />
      {tp.placements ? <Fold summary={t("planets_explained")}>{tp.placements.map((pl: Json) => <PlacementCard key={pl.planet} pl={pl} compact />)}</Fold> : null}
      <H3>{t("lk_annual")}</H3>
      <LkRows list={r.lal_kitab.planets} annual books={books} />
    </>
  );
}

// ---------- Nakshatra & remedy muhurta ----------
export function NakshatraReport({ r }: { r: Json }) {
  const { t, T } = useI18n();
  return (
    <>
      <StatRow>
        <Stat label={t("janma_nak")} value={`${T(r.janma_nakshatra)} (${r.pada})`}><Text variant="small">{T(r.lord)}</Text></Stat>
        <Stat label={t("anujanma")} value={T(r.anujanma)} />
        <Stat label={t("trijanma")} value={T(r.trijanma)} />
        <Stat label={t("ghat_nak")} value={T(r.ghat_nakshatra)} />
      </StatRow>
      <NakDoshas list={r.birth_doshas} showEmpty />
      {r.planets_considered?.length > 0 && <Note>{t("considered")}: {r.planets_considered.map(T).join(", ")}</Note>}
      <RemedyDays days={r.remedy_days} note={r.remedy_days_note} />
      <H3>{t("taras")}</H3>
      {r.taras.map((x: Json, i: number) => (
        <Block key={i} tone={x.good === true ? "good" : x.good === false ? "bad" : "neutral"} title={`${i + 1}. ${x.tara}`}
          right={x.good === true ? <Chip tone="good" label={t("good")} /> : x.good === false ? <Chip tone="bad" label={t("avoid")} /> : undefined}>
          <Note>{x.meaning}</Note>
          <Text>{x.nakshatras.map(T).join(", ")}</Text>
        </Block>
      ))}
      <HealthWatch rows={r.health} />
      {r.placements?.length > 0 && <Fold summary={t("planets_explained")}>{r.placements.map((pl: Json) => <PlacementCard key={pl.planet} pl={pl} />)}</Fold>}
      <Note>{r.source}</Note>
    </>
  );
}

// ---------- Temples & tantra ----------
const DOSHA_KEYS = ["manglik", "kaal_sarp", "pitra", "sade_sati", "guru_chandal", "surya_grahan", "chandra_grahan", "shrapit", "vish", "angarak"];
const DOSHA_HI: Record<string, string> = {
  manglik: "मांगलिक",
  kaal_sarp: "कालसर्प",
  pitra: "पितृ",
  sade_sati: "साढ़ेसाती",
  dhaiya: "ढैय्या",
  guru_chandal: "गुरु चांडाल",
  surya_grahan: "सूर्य ग्रहण",
  chandra_grahan: "चन्द्र ग्रहण",
  shrapit: "श्रापित",
  vish: "विष",
  angarak: "अंगारक",
};
const doshaLabel = (d: string, lang: "en" | "hi") => (lang === "hi" ? (DOSHA_HI[d] ?? humanize(d)) : humanize(d));

function TempleCard({ x }: { x: Json }) {
  const { t, T, lang } = useI18n();
  const host = (u: string) => { try { return new URL(u).hostname.replace("www.", ""); } catch { return u; } };
  return (
    <Block tone="accent" title={x.name}>
      <Note>{x.place}, {x.state}</Note>
      <Chips>
        {x.planets.map((p: string) => <Chip key={p} tone="neutral" label={T(p)} />)}
        {x.doshas.slice(0, 4).map((d: string) => <Chip key={d} tone="mixed" label={doshaLabel(d, lang)} />)}
      </Chips>
      <P>{x.what}</P>
      <Note>{t("when_to_go")}: {x.when} · {t("deity_label")}: {x.deity}</Note>
      {x.reasons?.length > 0 && <LabelLine label={t("why_here")}>{x.reasons.join("; ")}</LabelLine>}
      <Chips>
        {x.sources.map((u: string, i: number) => <Chip key={i} tone="neutral" label={host(u)} onPress={() => void Linking.openURL(u)} />)}
      </Chips>
    </Block>
  );
}

export function TirthaReport({ r }: { r: Json }) {
  const { t, T, lang } = useI18n();
  const [fp, setFp] = useState("");
  const [fd, setFd] = useState("");
  const list = r.directory.filter((x: Json) => (!fp || x.planets.includes(fp)) && (!fd || x.doshas.includes(fd)));
  const tn = r.tantra;
  return (
    <>
      <Note>{r.note}</Note>
      <H2>{t("temples_for_you")}</H2>
      {r.planets_considered?.length > 0 && <Note>{t("considered")}: {r.planets_considered.map(T).join(", ")}</Note>}
      {r.suggested.map((x: Json) => <TempleCard key={x.id} x={x} />)}
      {r.next_ashlesha?.length > 0 && (
        <LabelLine label={t("next_ashlesha")}>
          {r.next_ashlesha.map((a: Json) => formatDate(a.date, lang) + (a.from !== "sunrise" ? ` (${t("from_time")} ${a.from.slice(11, 16)})` : "")).join(" · ")}
        </LabelLine>
      )}

      <H2>{t("tantra_layer")}</H2>
      <Note>{t("tantra_mapping_note")}</Note>
      <H3>{t("for_you")}</H3>
      {tn.for_you.map((m: Json) => <Block key={m.planet} tone="mixed" title={`${T(m.planet)} → ${m.mahavidya}`}><Bullets items={m.items} /></Block>)}
      <H3>{t("tantra_principles")}</H3>
      <Bullets ordered items={tn.principles.map((p: Json) => `${p.text} (${t("book_page")} ${p.page})`)} />
      <Note>{tn.book}</Note>
      <H3>{t("ten_flowers")}</H3>
      <P>{tn.ten_flowers.verse}</P>
      <Chips>{tn.ten_flowers.flowers.map((f: Json) => <Chip key={f.key} tone="good" label={f.name} />)}</Chips>
      <Note>{tn.ten_flowers.source}</Note>
      <Fold summary={t("mahavidya_table")}>
        {tn.mahavidyas.map((m: Json) => (
          <Block key={m.planet} title={`${T(m.planet)} · ${m.mahavidya}`}>
            <Note>{m.essence}</Note>
            <LabelLine label={t("open_practice")}>{`${m.practice} (${m.days})`}</LabelLine>
            <LabelLine label={t("inner_flowers")}>{m.inner_flowers.join(", ")}</LabelLine>
          </Block>
        ))}
      </Fold>
      <Note>{tn.excluded_note}</Note>

      <H2>{t("temple_directory")}</H2>
      <Text variant="label">{t("planet")}</Text>
      <SegmentedControl scroll value={fp || "all"} onChange={(v) => setFp(v === "all" ? "" : v)}
        segments={[{ value: "all", label: t("all") }, ...PLANETS.map((p) => ({ value: p, label: T(p) }))]} />
      <Text variant="label">{t("dosha")}</Text>
      <SegmentedControl scroll value={fd || "all"} onChange={(v) => setFd(v === "all" ? "" : v)}
        segments={[{ value: "all", label: t("all") }, ...DOSHA_KEYS.map((d) => ({ value: d, label: doshaLabel(d, lang) }))]} />
      {list.length === 0 ? <Note>{t("none")}</Note> : list.map((x: Json) => <TempleCard key={x.id} x={x} />)}
    </>
  );
}

// ---------- Life-long prediction ----------
export function LifelongReport({ r }: { r: Json }) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const th = useTheme();
  const o = r.overview, st = r.story;
  const chapters: Json[] = st?.chapters ?? [];
  const threeCol = chapters.length % 4 !== 0 && chapters.length % 3 === 0;
  return (
    <>
      {st ? (
        <>
          <H2>{t("life_story")}</H2>
          <View style={s.timelineTrack} accessibilityElementsHidden>
            {chapters.map((c: Json) => {
              const tone = th.tones[rateTone(c.rating)];
              return (
                <View key={c.n} style={[s.timelineSlice, {
                  flex: Math.max(1, c.age_to - c.age_from),
                  backgroundColor: c.status === "present" ? th.colors.accent : tone.fg,
                  opacity: c.status === "present" ? 1 : 0.45,
                }]} />
              );
            })}
          </View>
          <View style={s.timeline} testID="life-story-grid">
            {chapters.map((c: Json) => {
              const tone = th.tones[rateTone(c.rating)];
              return (
                <View key={c.n} style={[s.seg, threeCol && s.segThreeCol, { backgroundColor: tone.bg },
                  c.status === "present" && { borderColor: th.colors.accent, borderWidth: 1.5 }]}>
                  <Text variant="label" numberOfLines={1} style={{ color: tone.fg }}>{T(c.lord)}</Text>
                  <Text variant="small" numberOfLines={1}>{Math.round(c.age_from)}–{Math.round(c.age_to)}</Text>
                </View>
              );
            })}
          </View>
          {st.prologue.map((p: string, i: number) => <P key={i}>{p}</P>)}
          {st.chapters.map((c: Json) => (
            <Block key={c.n} tone={c.status === "present" ? "accent" : rateTone(c.rating)} title={c.title}
              right={<Chip tone={rateTone(c.rating)} label={c.rating_label} />}>
              <Note>
                {t("chapter")} {c.n} · {c.start.slice(0, 4)}–{c.end.slice(0, 4)} · {t("age")} {Math.round(c.age_from)}–{Math.round(c.age_to)}
                {c.status === "present" ? ` · ${t("current_period")}` : ""}
              </Note>
              {c.paragraphs.map((p: string, i: number) => <Text key={i} weight={i === 0 ? "medium" : undefined} style={s.para}>{p}</Text>)}
            </Block>
          ))}
          {st.epilogue.map((p: string, i: number) => <P key={i}>{p}</P>)}
        </>
      ) : null}
      <Fold summary={t("detailed_analysis")}>
        <H2>{t("overview")}</H2>
        <P>{o.text}</P>
        <StatRow>
          <Stat label={t("strongest")} value={o.strongest.map(T).join(", ")} />
          <Stat label={t("weakest")} value={o.weakest.map(T).join(", ")} />
        </StatRow>
        {o.yogas.length > 0 && <><Text weight="semibold">{t("yogas_present")}:</Text><Chips>{o.yogas.map((y: string) => <Chip key={y} tone="good" label={y} />)}</Chips></>}
        {o.doshas.length > 0 && <><Text weight="semibold">{t("cat_dosha")} / {t("natal_afflictions")}:</Text><Chips>{o.doshas.map((a: Json, i: number) => <Chip key={i} tone="bad" label={a.text} />)}</Chips></>}

        <H2>{t("dasha_journey")}</H2>
        {r.journey.map((m: Json) => (
          <Block key={m.lord + m.start} tone={m.current ? "accent" : rateTone(m.rating)} title={`${T(m.lord)} ${t("mahadasha")}`}
            right={<Chip tone={rateTone(m.rating)} label={m.rating_label} />}>
            <Note>{formatDate(m.start, lang)} → {formatDate(m.end, lang)} · {t("age")} {m.age_from}–{m.age_to}{m.current ? ` · ${t("current_period")}` : ""}</Note>
            <P>{m.text}</P>
            <Note>{m.reasons.join(" · ")}</Note>
            {m.best_ad ? (
              <Note>
                {t("best_period")}: {T(m.best_ad.lord)} ({ym(m.best_ad.start)} → {ym(m.best_ad.end)}) · {t("hardest_period")}: {T(m.hardest_ad.lord)} ({ym(m.hardest_ad.start)} → {ym(m.hardest_ad.end)})
              </Note>
            ) : null}
            <Fold summary={`${t("antardashas")} (${m.antardashas.length})`} open={m.current}>
              <DataTable scroll rows={m.antardashas} rowKey={(a: Json) => a.start} highlight={(a: Json) => isCurrent({ start: a.start, end: a.end })} columns={[
                { key: "l", label: "AD", width: 80, render: (a: Json) => <Text weight="semibold">{T(a.lord)}</Text> },
                { key: "s", label: t("start"), width: 100, render: (a: Json) => a.start },
                { key: "e", label: t("end"), width: 100, render: (a: Json) => a.end },
                { key: "a", label: t("age"), width: 50, render: (a: Json) => String(a.age_from) },
                { key: "r", label: t("rating"), width: 120, render: (a: Json) => <Chip tone={rateTone(a.rating)} label={a.rating_label} /> },
                { key: "m", label: t("meaning"), width: 240, render: (a: Json) => <Text variant="small">{a.themes.join("; ")}</Text> },
              ]} />
            </Fold>
          </Block>
        ))}

        <H2>{t("milestones")}</H2>
        <DataTable rows={r.milestones} rowKey={(_m: Json, i: number) => String(i)} columns={[
          { key: "a", label: t("age"), flex: 0.4, render: (m: Json) => <Text weight="semibold">{String(m.age)}</Text> },
          { key: "d", label: `${t("start")} – ${t("end")}`, flex: 1, render: (m: Json) => <Text variant="small">{m.start} – {m.end || "—"}</Text> },
          { key: "x", label: "", flex: 1.6, render: (m: Json) => m.text },
        ]} />

        <H2>{t("life_areas_summary")}</H2>
        {r.life_areas.map((a: Json) => (
          <Block key={a.area} tone={verdictTone(a.verdict_key)} title={a.title} right={<Chip tone={verdictTone(a.verdict_key)} label={a.verdict} />}>
            <Bullets items={a.points} />
            {a.periods.length > 0 && <Note>{t("windows")}: {a.periods.map((w: Json) => `${T(w.md)}–${T(w.ad)} (${ym(w.start)} → ${ym(w.end)})`).join(" · ")}</Note>}
          </Block>
        ))}
      </Fold>
      <Note>{t("method")}: {r.method}</Note>
      <Note>{r.disclaimer} {t("remedy_hint")}</Note>
    </>
  );
}

// ---------- Year-wise prediction ----------
export function YearlyReport({ r, onYear }: { r: Json; onYear: (y: number) => void }) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const tp = r.tithi_pravesha;
  return (
    <>
      <View style={s.yearHead}>
        <Text variant="hero">{r.year}</Text>
        <Chip tone={rateTone(r.rating)} label={r.rating_label} />
      </View>
      <P>{r.summary}</P>

      <H3>{t("area_outlook")}</H3>
      {r.areas.map((a: Json) => (
        <Block key={a.area} tone={rateTone(a.rating)} title={a.title} right={<Chip tone={rateTone(a.rating)} label={a.rating_label} />}>
          <Bullets items={a.reasons} />
        </Block>
      ))}

      <H3>{t("dasha_periods_year")}</H3>
      {r.periods.map((p: Json) => (
        <Block key={p.start} tone={rateTone(p.rating)} title={`${T(p.md)} / ${T(p.ad)}`} right={<Chip tone={rateTone(p.rating)} label={p.rating_label} />}>
          <Note>{formatDate(p.start, lang)} → {formatDate(p.end, lang)}</Note>
          <P>{p.themes.join("; ")}</P>
          <Note>{p.reasons.join(" · ")}</Note>
        </Block>
      ))}

      <H3>{t("transits_year")}</H3>
      <DataTable scroll rows={r.transits} rowKey={(_x: Json, i: number) => String(i)} columns={[
        { key: "g", label: t("graha"), width: 80, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
        { key: "s", label: t("sign"), width: 100, render: (x: Json) => T(x.sign) },
        { key: "f", label: t("start"), width: 100, render: (x: Json) => x.from },
        { key: "t", label: t("end"), width: 100, render: (x: Json) => x.to },
        { key: "h", label: "", width: 260, render: (x: Json) => <View><Chip tone={x.good ? "good" : "bad"} label={String(x.house_from_moon)} /><Text variant="small">{x.text}</Text></View> },
      ]} />
      {(r.sade_sati?.sade_sati || r.sade_sati?.dhaiya) && <LabelLine label={t("tab_sade")}>{r.sade_sati.sade_sati ? T(r.sade_sati.phase) : T(r.sade_sati.dhaiya)}</LabelLine>}

      <H3>{t("month_by_month")}</H3>
      <View style={s.months}>
        {r.months.map((m: Json) => (
          <View key={m.month} style={s.month}>
            <Text variant="label">{m.month}</Text>
            <Chip tone={rateTone(m.rating)} label={m.rating_label} />
            {m.notes?.length ? <Text variant="small">{m.notes.join(" · ")}</Text> : null}
          </View>
        ))}
      </View>

      {tp ? (
        <>
          <H3>{t("tp_year")}</H3>
          <P>{formatDate(tp.moment, lang)} → {formatDate(tp.valid_until, lang)} · {t("lagna")}: {T(tp.lagna)} · {t("vara_lord")}: {T(tp.vara_lord)} ({T(tp.vara_nature)}) · {t("hora_lord")}: {T(tp.hora_lord)} ({T(tp.hora_nature)})</P>
        </>
      ) : null}
      {r.lal_kitab ? <Note>{t("lk_year")} ({t("year")} {r.lal_kitab.age}): {Object.entries<any>(r.lal_kitab.houses).map(([p, h]) => `${T(p)} ${h}`).join(" · ")}</Note> : null}

      <H3>{t("years_ahead")}</H3>
      <DataTable scroll rows={r.years} rowKey={(y: Json) => String(y.year)} highlight={(y: Json) => y.year === r.year} columns={[
        { key: "y", label: t("year"), width: 70, render: (y: Json) => <Chip tone="accent" label={String(y.year)} onPress={() => onYear(y.year)} /> },
        { key: "a", label: t("age"), width: 50, render: (y: Json) => String(y.age) },
        { key: "r", label: t("rating"), width: 120, render: (y: Json) => <Chip tone={rateTone(y.rating)} label={y.rating_label} /> },
        { key: "d", label: t("mahadasha"), width: 130, render: (y: Json) => y.dasha },
        { key: "j", label: t("jupiter_sign"), width: 100, render: (y: Json) => T(y.jupiter) },
        { key: "s", label: t("saturn_sign"), width: 100, render: (y: Json) => T(y.saturn) },
        { key: "x", label: t("tab_sade"), width: 90, render: (y: Json) => (y.sade_sati ? "✓" : y.dhaiya ? T(y.dhaiya) : "—") },
      ]} />
      <Note>{t("remedy_hint")}</Note>
    </>
  );
}

// ---------- Bhrigu Samhita ----------
export function BhriguReport({ r, books }: { r: Json; books: Json }) {
  const { t, T, lang } = useI18n();
  return (
    <>
      <Note>{t("ocr_note")}</Note>
      <H3>{`${t("bhrigu_lagna")}: ${T(r.lagna)}`}</H3>
      {r.readings.map((x: Json) => (
        <Block key={x.planet} tone={x.found ? "accent" : "neutral"} title={`${T(x.planet)} – ${t("house")} ${x.house}`} right={<Text variant="small">p. {x.printed_page}</Text>}>
          {x.found ? (
            <><P>{bhriguReadingText(x, lang)}</P><PageLinks kind="bhrigu" pages={[x.pdf_page]} books={books} offset={8} /></>
          ) : (
            <><Note>{t("not_split")}</Note><PageLinks kind="bhrigu" pages={x.block_pdf_pages} books={books} offset={8} /></>
          )}
        </Block>
      ))}
      <Note>{r.source}</Note>
    </>
  );
}

// ---------- Numerology ----------
function normalizeNumerologyPayload(raw: NumerologyReportData | Json, lang: "en" | "hi"): NumerologyReportData {
  if ("keyDetails" in raw && raw.keyDetails) return raw as NumerologyReportData;
  const kd = (raw.key_details ?? {}) as Json;
  const rad = (raw.radical ?? {}) as Json;
  const dest = (raw.destiny ?? {}) as Json;
  const na = (raw.name_analysis ?? {}) as Json;
  const apt = (raw.auspicious_place_time ?? {}) as Json;
  const hc = (raw.health_career ?? {}) as Json;
  const fr = (raw.fasts_remedies ?? {}) as Json;
  const toDigit = (v: unknown): NumDigit => (Math.max(1, Math.min(9, Number(v) || 1)) as NumDigit);
  const toTone = (code?: string): NumTone => (code === "friendly" ? "good" : code === "enemy" ? "bad" : "mixed");
  const splitArr = (v: unknown) =>
    Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split(/,|।|·/).map((s) => s.trim()).filter(Boolean) : [];
  const mulank = toDigit(kd.radical_number ?? rad.number ?? 1);
  const bhagyank = toDigit(kd.destiny_number ?? dest.number ?? 1);
  const namank = toDigit(kd.name_number ?? na.chaldean_number ?? 1);
  const chaldeanCompound = Number(kd.name_compound ?? na.chaldean_compound ?? 0);
  const rawPlaces = typeof apt.places === "string" ? apt.places : undefined;
  const rawTimes = typeof apt.times === "string" ? apt.times : undefined;
  const rawHealth = typeof hc.health === "string" ? hc.health : undefined;
  const rawCareer = typeof hc.career === "string" ? hc.career : undefined;
  const rawDestinyCareer = typeof hc.destiny_career === "string" ? hc.destiny_career : undefined;

  return {
    lang,
    keyDetails: {
      name: String(kd.name ?? raw.name ?? "—"),
      dob: String(kd.dob ?? raw.dob ?? "—"),
      place: String(kd.place ?? ""),
      mulank,
      bhagyank,
      namank,
      chaldeanCompound,
      pythagoreanNamank: toDigit(na.pythagorean_number ?? 1),
      pythagoreanCompound: Number(na.pythagorean_compound ?? 0),
      rulingPlanet: String(kd.ruling_planet ?? rad.planet ?? ""),
      destinyPlanet: String(kd.destiny_planet ?? dest.planet ?? ""),
      namePlanet: String(kd.name_planet ?? na.planet ?? ""),
      friendlyNumbers: Array.isArray(kd.friendly_numbers) ? kd.friendly_numbers : [],
      neutralNumbers: Array.isArray(kd.neutral_numbers) ? kd.neutral_numbers : [],
      enemyNumbers: Array.isArray(kd.enemy_numbers) ? kd.enemy_numbers : [],
      luckyColors: splitArr(kd.lucky_colors),
      avoidColors: splitArr(kd.avoid_colors),
      luckyDays: splitArr(kd.lucky_days),
      luckyDates: Array.isArray(kd.lucky_dates) ? kd.lucky_dates : [],
      luckyGem: String(kd.lucky_gem ?? fr.gem ?? "—"),
      luckyMetal: String(kd.lucky_metal ?? fr.metal ?? "—"),
      luckyDirection: String(kd.direction ?? apt.direction ?? "—"),
      deity: String(kd.deity ?? fr.deity ?? "—"),
      mantra: String(kd.mantra ?? fr.mantra ?? "—"),
    },
    radical: {
      number: mulank,
      dayCompound: mulank,
      planet: String(rad.planet ?? kd.ruling_planet ?? ""),
      summary: String(rad.summary ?? ""),
      strengths: Array.isArray(rad.points) ? rad.points : [],
      cautions: Array.isArray(rad.cautions) ? rad.cautions : [],
    },
    destiny: {
      number: bhagyank,
      dateCompound: bhagyank,
      planet: String(dest.planet ?? kd.destiny_planet ?? ""),
      summary: String(dest.summary ?? dest.synergy_with_radical ?? ""),
      synergyWithRadical: typeof dest.synergy_with_radical === "string" ? dest.synergy_with_radical : undefined,
      points: Array.isArray(dest.points) ? dest.points : [],
      mulankSynergy: String(dest.compatibility?.label ?? ""),
      mulankSynergyTone: toTone(dest.compatibility?.code),
    },
    nameAnalysis: {
      name: String(na.clean_name ?? raw.name ?? "—"),
      breakdown: Array.isArray(na.chaldean_letters)
        ? (na.chaldean_letters as Json[]).map((l) => ({
            char: String(l.char ?? ""),
            chaldean: Number(l.value ?? l.chaldean ?? 0),
            pythagorean: Number(l.value ?? l.pythagorean ?? 0),
          }))
        : [],
      chaldeanCompound,
      chaldeanSingle: namank,
      pythagoreanCompound: Number(na.pythagorean_compound ?? 0),
      pythagoreanSingle: toDigit(na.pythagorean_number ?? 1),
      planet: String(na.planet ?? kd.name_planet ?? ""),
      verdictWithRadical: String(na.vs_radical?.label ?? "—"),
      verdictWithRadicalTone: toTone(na.vs_radical?.code),
      verdictWithDestiny: String(na.vs_destiny?.label ?? "—"),
      verdictWithDestinyTone: toTone(na.vs_destiny?.code),
      overallTone: toTone(na.vs_radical?.code),
      guidance: String(na.verdict ?? na.summary ?? ""),
      summary: typeof na.summary === "string" && na.summary !== na.verdict ? na.summary : undefined,
    },
    auspiciousPlaceTime: {
      directions: String(apt.direction ?? kd.direction ?? "—"),
      destinyDirection: typeof apt.destiny_direction === "string" ? apt.destiny_direction : undefined,
      places: splitArr(apt.places),
      placesText: rawPlaces,
      bestTimeOfDay: String(apt.times ?? "—"),
      timesText: rawTimes,
      luckyDates: Array.isArray(apt.lucky_dates) ? apt.lucky_dates : [],
      favourableDays: splitArr(apt.lucky_days),
      favourableMonths: splitArr(apt.favourable_months),
    },
    healthCareer: {
      healthRisks: splitArr(hc.health),
      healthAdvice: Array.isArray(hc.health_advice) ? hc.health_advice : [],
      careerFields: splitArr(hc.career),
      workStyle: String(hc.destiny_career ?? rad.summary ?? ""),
      healthText: rawHealth,
      careerText: rawCareer,
      destinyCareerText: rawDestinyCareer && rawDestinyCareer !== rawCareer ? rawDestinyCareer : undefined,
    },
    fastsRemedies: {
      fastDay: String(fr.fast ?? "—"),
      fastPractice: String(fr.fast ?? ""),
      deity: String(fr.deity ?? kd.deity ?? "—"),
      mantra: String(fr.mantra ?? kd.mantra ?? "—"),
      gem: String(fr.gem ?? kd.lucky_gem ?? "—"),
      metal: String(fr.metal ?? kd.lucky_metal ?? "—"),
      charities: Array.isArray(fr.charities) ? fr.charities : [],
      remedies: Array.isArray(fr.remedies) ? fr.remedies : [],
    },
    source: typeof raw.source === "string" ? raw.source : undefined,
  };
}

type NumSection = "all" | "key" | "radical" | "destiny" | "name" | "place_time" | "health_career" | "remedies";

export function NumerologyReport({
  r: rawR,
  nameValue,
  onNameChange,
}: {
  r: NumerologyReportData | Json;
  nameValue: string;
  onNameChange: (v: string) => void;
}) {
  const { t, T, lang } = useI18n();
  const [section, setSection] = useState<NumSection>("all");
  const r = useMemo(() => normalizeNumerologyPayload(rawR, lang), [rawR, lang]);
  const kd = r.keyDetails;
  const na = r.nameAnalysis;
  const apt = r.auspiciousPlaceTime;
  const hc = r.healthCareer;
  const fr = r.fastsRemedies;
  const show = (sec: NumSection) => section === "all" || section === sec;
  return (
    <View testID="numerology-report">
      <SegmentedControl<NumSection>
        scroll
        testID="numerology-section-filter"
        value={section}
        onChange={setSection}
        segments={[
          { value: "all", label: t("chart_all") },
          { value: "key", label: lang === "hi" ? "मुख्य" : "Key" },
          { value: "radical", label: lang === "hi" ? "मूलांक" : "Mulank" },
          { value: "destiny", label: lang === "hi" ? "भाग्यांक" : "Bhagyank" },
          { value: "name", label: lang === "hi" ? "नामांक" : "Name" },
          { value: "place_time", label: lang === "hi" ? "स्थान/समय" : "Place & Time" },
          { value: "health_career", label: lang === "hi" ? "स्वास्थ्य/करियर" : "Health & Career" },
          { value: "remedies", label: lang === "hi" ? "उपाय" : "Remedies" },
        ]}
      />
      <StatRow>
        <Stat label={t("num_mulank")} value={`${kd.mulank} · ${kd.rulingPlanet}`} />
        <Stat label={t("num_bhagyank")} value={`${kd.bhagyank} · ${kd.destinyPlanet}`} />
        <Stat label={t("num_namank")} value={`${kd.namank} (${kd.chaldeanCompound})`}>
          {kd.namePlanet ? <Text variant="small">{kd.namePlanet}</Text> : null}
        </Stat>
        <Stat label={t("num_lucky_dates")} value={kd.luckyDates.join(", ") || "—"}>
          <Text variant="small">{kd.luckyDirection}</Text>
        </Stat>
      </StatRow>

      {show("key") && (
        <>
          <H2>{t("num_key_details")}</H2>
          <Block tone="accent" title={`${kd.name} · ${kd.dob}`}>
            {kd.place && kd.place !== "—" ? <LabelLine label={t("place")}>{kd.place}</LabelLine> : null}
            <LabelLine label={t("num_ruling_planet")}>{kd.rulingPlanet}</LabelLine>
            <LabelLine label={t("num_destiny_planet")}>{kd.destinyPlanet}</LabelLine>
            <LabelLine label={t("num_direction")}>{kd.luckyDirection}</LabelLine>
            <LabelLine label={t("num_friendly")}>{kd.friendlyNumbers.join(", ") || "—"}</LabelLine>
            <LabelLine label={t("num_neutral")}>{kd.neutralNumbers.join(", ") || "—"}</LabelLine>
            <LabelLine label={t("num_enemy")}>{kd.enemyNumbers.join(", ") || "—"}</LabelLine>
            <LabelLine label={t("num_lucky_days")}>{kd.luckyDays.join(", ") || "—"}</LabelLine>
            <LabelLine label={t("num_lucky_colors")}>{kd.luckyColors.join(", ") || "—"}</LabelLine>
            {kd.avoidColors.length > 0 ? <LabelLine label={t("num_avoid_colors")}>{kd.avoidColors.join(", ")}</LabelLine> : null}
            <LabelLine label={t("num_lucky_gem")}>
              {`${kd.luckyGem}${kd.luckyMetal && kd.luckyMetal !== "—" ? ` · ${kd.luckyMetal}` : ""}`}
            </LabelLine>
            <LabelLine label={t("num_deity")}>{kd.deity}</LabelLine>
            {kd.mantra && kd.mantra !== "—" ? <LabelLine label={t("num_mantra")}>{kd.mantra}</LabelLine> : null}
          </Block>
        </>
      )}

      {show("radical") && (
        <>
          <H2>{t("num_radical")}</H2>
          <Block
            tone="good"
            title={`${t("num_ruling_planet")}: ${r.radical.planet} · ${t("num_mulank")} ${r.radical.number}`}
            right={<Chip tone="accent" label={r.radical.planet} />}
          >
            <P>{r.radical.summary}</P>
            <Bullets items={r.radical.strengths} />
            {r.radical.cautions.length > 0 && (
              <>
                <H3>{t("num_cautions")}</H3>
                <Bullets items={r.radical.cautions} />
              </>
            )}
          </Block>
        </>
      )}

      {show("destiny") && (
        <>
          <H2>{t("num_destiny")}</H2>
          <Block
            tone={r.destiny.mulankSynergyTone === "good" ? "good" : r.destiny.mulankSynergyTone}
            title={`${t("num_bhagyank")} ${r.destiny.number} (${r.destiny.planet})`}
            right={r.destiny.mulankSynergy ? <Chip tone={r.destiny.mulankSynergyTone} label={r.destiny.mulankSynergy} /> : undefined}
          >
            <P>{r.destiny.summary}</P>
            {r.destiny.synergyWithRadical ? <Note>{r.destiny.synergyWithRadical}</Note> : null}
            {r.destiny.points && r.destiny.points.length > 0 ? <Bullets items={r.destiny.points} /> : null}
          </Block>
        </>
      )}

      {show("name") && (
        <>
          <H2>{t("num_name")}</H2>
          <Block
            tone={na.overallTone}
            title={`${na.name} · ${na.chaldeanSingle} (${na.chaldeanCompound})`}
            right={<Chip tone="accent" label={na.planet} />}
          >
            <StatRow>
              <Stat label={t("num_chaldean_sys")} value={String(na.chaldeanSingle)}>
                <Text variant="small">{`${t("num_compound_total")}: ${na.chaldeanCompound}`}</Text>
              </Stat>
              <Stat label={t("num_pythagorean_sys")} value={String(na.pythagoreanSingle)}>
                <Text variant="small">{`${t("num_compound_total")}: ${na.pythagoreanCompound}`}</Text>
              </Stat>
            </StatRow>
            <Chips>
              <Chip tone={na.verdictWithRadicalTone} label={`${t("num_synergy_radical")}: ${na.verdictWithRadical}`} />
              <Chip tone={na.verdictWithDestinyTone} label={`${t("num_synergy_destiny")}: ${na.verdictWithDestiny}`} />
            </Chips>
            <P>{na.guidance}</P>
            {na.summary ? <Note>{na.summary}</Note> : null}
            {na.breakdown.length > 0 && (
              <Chips>
                {na.breakdown.map((lv, i) => (
                  <Chip key={`${lv.char}-${i}`} tone="neutral" label={`${lv.char} = ${lv.chaldean}`} />
                ))}
              </Chips>
            )}
            <TextField
              testID="numerology-name-input"
              label={t("num_test_name")}
              value={nameValue}
              onChangeText={onNameChange}
              placeholder="Mahesh"
              autoCapitalize="words"
            />
          </Block>
        </>
      )}

      {show("place_time") && (
        <>
          <H2>{t("num_place_time")}</H2>
          <Block tone="accent" title={`${t("num_places_head")} · ${apt.directions}`}>
            {apt.placesText ? <P>{apt.placesText}</P> : <Bullets items={apt.places} />}
            <Note>
              {`${t("num_direction")}: ${apt.directions}${apt.destinyDirection ? ` (${t("num_bhagyank")}: ${apt.destinyDirection})` : ""}`}
            </Note>
          </Block>
          <Block tone="accent" title={t("num_times_head")}>
            <P>{apt.timesText || apt.bestTimeOfDay}</P>
            <Note>
              {`${t("num_lucky_days")}: ${apt.favourableDays.join(", ")} · ${t("num_lucky_dates")}: ${apt.luckyDates.join(", ")}`}
            </Note>
            {apt.favourableMonths.length > 0 && (
              <>
                <H3>{t("num_months")}</H3>
                <Bullets items={apt.favourableMonths} />
              </>
            )}
          </Block>
        </>
      )}

      {show("health_career") && (
        <>
          <H2>{t("num_health_career")}</H2>
          <Block tone="accent" title={t("num_health_head")}>
            {hc.healthText ? <P>{hc.healthText}</P> : <Bullets items={hc.healthRisks} />}
            {hc.healthAdvice.length > 0 && (
              <>
                <H3>{t("num_health_tips")}</H3>
                <Bullets items={hc.healthAdvice} />
              </>
            )}
          </Block>
          <Block tone="accent" title={t("num_career_head")}>
            {hc.careerText ? <P>{hc.careerText}</P> : <Bullets items={hc.careerFields} />}
            {hc.destinyCareerText ? <Note>{`${t("num_bhagyank")}: ${hc.destinyCareerText}`}</Note> : null}
            {!hc.careerText && hc.workStyle ? <LabelLine label={t("num_work_style")}>{hc.workStyle}</LabelLine> : null}
            <Note>{t("health_disclaimer")}</Note>
          </Block>
        </>
      )}

      {show("remedies") && (
        <>
          <H2>{t("num_fasts_remedies")}</H2>
          <Block tone="good" title={t("num_recommended_fast")}>
            <P>{fr.fastPractice || fr.fastDay}</P>
            <LabelLine label={t("num_deity")}>{fr.deity}</LabelLine>
            <LabelLine label={t("num_mantra")}>{fr.mantra}</LabelLine>
            <LabelLine label={t("num_lucky_gem")}>{fr.gem ?? kd.luckyGem}</LabelLine>
            <LabelLine label={t("num_lucky_metal")}>{fr.metal ?? kd.luckyMetal}</LabelLine>
            {fr.charities.length > 0 && (
              <>
                <H3>{t("num_charity")}</H3>
                <Bullets items={fr.charities} />
              </>
            )}
            <H3>{t("num_remedies_head")}</H3>
            <Bullets items={fr.remedies} />
          </Block>
        </>
      )}
      <Note>{r.source || t("num_source_note")}</Note>
    </View>
  );
}

// ---------- Predictions ----------
export function PredictionsReport({ r }: { r: GeneralPredictionsData }) {
  const { t, T } = useI18n();
  return (
    <View testID="predictions-report">
      <StatRow>
        <Stat label={t("lagna")} value={T(r.lagnaSign)} />
        <Stat label={t("moon_sign")} value={T(r.moonSign)} />
        <Stat label={t("nakshatra")} value={`${T(r.nakshatra)} (${r.pada})`} />
        <Stat label={t("atmakaraka")} value={T(r.atmakaraka)} />
      </StatRow>

      <H2>{t("pred_lagna")}</H2>
      <Block tone="accent" title={`${T(r.lagnaSign)} · ${t("lord")}: ${T(r.lagnaLord)}`}>
        <P>{r.lagnaPrediction}</P>
        <LabelLine label={t("pred_career")}>{r.careerOutlook}</LabelLine>
        <LabelLine label={t("num_lucky_colors")}>{r.luckySummary.colors}</LabelLine>
        <LabelLine label={t("num_lucky_days")}>{r.luckySummary.day} · {r.luckySummary.numbers}</LabelLine>
      </Block>

      <H2>{t("pred_moon")}</H2>
      <Block tone="neutral" title={`${T(r.moonSign)} · ${T(r.nakshatra)}`}>
        <P>{r.moonPrediction}</P>
      </Block>

      <H2>{t("pred_lord_dasha")}</H2>
      <Block tone="good" title={r.runningDasha.length ? r.runningDasha.map(T).join(" / ") : t("dasha_now")}>
        <Chips>
          <Chip tone="accent" label={`${t("tab_sade")}: ${r.sadeSatiLabel}`} />
        </Chips>
        <P>{r.lagnaLordPrediction}</P>
        <P>{r.dashaOutlook}</P>
        <H3>{t("pred_strengths")}</H3>
        <Bullets items={r.strengths} />
        <H3>{t("pred_cautions")}</H3>
        <Bullets items={r.cautions} />
      </Block>

      <H2>{t("pred_gem_guide")}</H2>
      <Block tone="good" title={r.lifeStone.name}>
        <LabelLine label={t("pred_life_stone")}>{r.lifeStone.name}</LabelLine>
        <LabelLine label={t("pred_sub_stone")}>{r.lifeStone.sub}</LabelLine>
        <LabelLine label={t("pred_rudraksha")}>{r.lifeStone.rudraksha}</LabelLine>
        <LabelLine label={t("pred_wearing")}>{`${r.lifeStone.metal} · ${r.lifeStone.finger} · ${r.lifeStone.day}`}</LabelLine>
        <LabelLine label={t("num_mantra")}>{r.lifeStone.mantra}</LabelLine>
        <Note>{t("rem_order_note")}</Note>
      </Block>
    </View>
  );
}

// ---------- Daily Transits ----------
function shiftIsoDay(day: string, delta: number): string {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T12:00:00Z`) : new Date();
  base.setUTCDate(base.getUTCDate() + delta);
  return base.toISOString().slice(0, 10);
}

export function DailyTransitsReport({
  r,
  chart,
  day,
  tz,
  onSelectDay,
}: {
  r: DailyReport;
  chart?: Chart | null;
  day: string;
  tz?: string;
  onSelectDay: (d: string) => void;
}) {
  const { t, T, abbr, lang } = useI18n();
  const chartStyle = usePreferences((st) => st.chartStyle);
  const s = useStyles();
  const [chartMode, setChartMode] = useState<"overlay" | "only">("overlay");
  const cb = r.chandrabala;
  const lagnaIdx = chart ? chart.lagna.sign_index - 1 : 0;
  const moonIdx = chart ? chart.planets.Moon.sign_index - 1 : Math.max(0, signIndex(cb.moon_sign));
  const signShort = (sg: string) => (lang === "en" ? sg.slice(0, 3) : T(sg));

  const transitPlanets = useMemo(
    () =>
      Object.fromEntries(
        r.transits
          .map((tr) => [tr.planet, signIndex(tr.sign)] as const)
          .filter(([, idx]) => idx >= 0),
      ),
    [r.transits],
  );
  const transitOnlyBySign = useMemo(() => labelsBySign(transitPlanets, abbr), [transitPlanets, abbr]);
  const overlay = useMemo(
    () => buildGocharOverlay(chart, r.transits, abbr),
    [chart, r.transits, abbr],
  );
  const bySign = chartMode === "overlay" ? overlay.overlayBySign : transitOnlyBySign;

  return (
    <View testID="daily-transits-report">
      <View style={s.wsActions}>
        <Button testID="transits-day-prev" size="sm" variant="secondary" label={t("transits_day_prev")} onPress={() => onSelectDay(shiftIsoDay(day, -1))} />
        <Button testID="transits-day-today" size="sm" variant="secondary" label={t("transits_day_today")} onPress={() => onSelectDay(todayIn(tz ?? "Asia/Kolkata"))} />
        <Button testID="transits-day-next" size="sm" variant="secondary" label={t("transits_day_next")} onPress={() => onSelectDay(shiftIsoDay(day, 1))} />
      </View>

      <Note>{t("transits_gochar_note")}</Note>

      <StatRow>
        <Stat label={t("date")} value={r.date} />
        <Stat label={t("rating")} value={r.rating_label} />
        <Stat label={t("transit_moon")} value={`${T(cb.moon_sign)} (${cb.house_from_moon})`} />
        <Stat label={t("chandrabala")} value={`${cb.bindus}/8 (SAV ${cb.sav})`} />
      </StatRow>

      <SegmentedControl
        testID="transits-chart-mode"
        value={chartMode}
        onChange={setChartMode}
        segments={[
          { value: "overlay", label: t("transits_mode_overlay") },
          { value: "only", label: t("transits_mode_only") },
        ]}
      />

      <ChartGrid>
        <View style={s.mini}>
          <Text variant="label" style={s.miniCap}>
            {chartMode === "overlay" ? t("transits_overlay_rashi") : t("transit_rashi_chart")}
          </Text>
          <KundliChart
            testID="report-transit-rashi"
            variant={chartStyle}
            lagna={lagnaIdx}
            ascLabel={t("asc")}
            centreLabel={t("rashi")}
            signLabel={signShort}
            bySign={bySign}
          />
        </View>
        <View style={s.mini}>
          <Text variant="label" style={s.miniCap}>
            {chartMode === "overlay" ? t("transits_overlay_moon") : t("transit_moon_chart")}
          </Text>
          <KundliChart
            testID="report-transit-moon"
            variant={chartStyle}
            lagna={moonIdx}
            ascLabel={t("chandra_short")}
            centreLabel={t("chandra_short")}
            signLabel={signShort}
            bySign={bySign}
          />
        </View>
      </ChartGrid>

      <View testID="transits-overlay-hits">
        <H3>{t("transits_natal_hits")}</H3>
        {overlay.conjunctions.length > 0 ? (
          <Block tone="accent" title={t("transits_natal_hits")}>
            <Bullets
              items={overlay.conjunctions.map((c) => {
                const targets = [
                  ...(c.onLagna ? [t("lagna")] : []),
                  ...c.natalPlanets.map(T),
                ].join(", ");
                return `${T(c.transitPlanet)} (${T(c.sign)} · H${c.houseFromLagna}) → ${targets}`;
              })}
            />
          </Block>
        ) : (
          <Note>{t("transits_no_hits")}</Note>
        )}
      </View>

      <P>{r.summary}</P>
      <TransitsTable transits={r.transits} showLagnaAndBindus />
    </View>
  );
}

// ---------- Calculators ----------
export function CalculatorsReport({
  chart,
  dasha,
  sade,
  kundli,
}: {
  chart: Chart;
  dasha?: Dasha;
  sade?: SadeSati;
  kundli: Pick<Kundli, "name" | "datetime_local">;
}) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const avakahada = useMemo(() => computeAvakahada(chart, lang), [chart, lang]);

  const [gemLagnaIdx, setGemLagnaIdx] = useState<number>(() => Math.max(0, signIndex(chart.lagna.sign)));
  const gemResult = useMemo(() => computeGemstonesForLagna(SIGNS[gemLagnaIdx], lang), [gemLagnaIdx, lang]);

  const [dashaDate, setDashaDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const dashaResult = useMemo(
    () => lookupDashaAtDate(dasha, dashaDate, kundli.datetime_local),
    [dasha, dashaDate, kundli.datetime_local],
  );

  const [partnerIdx, setPartnerIdx] = useState<number>(() => (Math.max(0, signIndex(chart.planets.Moon.sign)) + 6) % 12);
  const compat = useMemo(
    () => computeRashiCompatibility(chart.planets.Moon.sign, SIGNS[partnerIdx], lang),
    [chart.planets.Moon.sign, partnerIdx, lang],
  );

  return (
    <View testID="calculators-report">
      <H2>{t("calc_avakahada")}</H2>
      <View testID="calc-avakahada">
        <Block tone="accent" title={`${T(avakahada.moonSign)} · ${T(avakahada.nakshatra)} (${avakahada.pada})`}>
          <LabelLine label={t("calc_nama_akshara")}>{avakahada.nameAlphabet}</LabelLine>
          <LabelLine label={t("lord")}>{T(avakahada.rashiLord)}</LabelLine>
          <LabelLine label={t("calc_gana")}>{avakahada.gana}</LabelLine>
          <LabelLine label={t("calc_nadi")}>{avakahada.nadi}</LabelLine>
          <LabelLine label={t("calc_yoni")}>{avakahada.yoni}</LabelLine>
          <LabelLine label={t("calc_varna")}>{avakahada.varna}</LabelLine>
          <LabelLine label={t("calc_vashya")}>{avakahada.vashya}</LabelLine>
          <LabelLine label={t("calc_tatva")}>{avakahada.tatva}</LabelLine>
          <LabelLine label={t("calc_paya")}>{avakahada.paya}</LabelLine>
          <LabelLine label={t("num_lucky_colors")}>{avakahada.luckyColors}</LabelLine>
          <LabelLine label={t("num_lucky_days")}>{`${avakahada.luckyDay} · ${avakahada.luckyNumbers}`}</LabelLine>
        </Block>
      </View>

      <H2>{t("calc_gem_title")}</H2>
      <Block
        tone="good"
        title={`${t("lagna")}: ${T(gemResult.lagnaSign)}`}
        right={
          <View style={s.wsMoverBtns}>
            <IconButton testID="calc-gem-lagna-prev" icon="chevron-back" size={28} label="Prev Lagna" onPress={() => setGemLagnaIdx((i) => (i + 11) % 12)} />
            <IconButton testID="calc-gem-lagna-next" icon="chevron-forward" size={28} label="Next Lagna" onPress={() => setGemLagnaIdx((i) => (i + 1) % 12)} />
          </View>
        }
      >
        <LabelLine label={t("pred_life_stone")}>{`${gemResult.lifeStone.stone} (${T(gemResult.lifeStone.planet)})`}</LabelLine>
        <LabelLine label={t("pred_sub_stone")}>{gemResult.lifeStone.sub}</LabelLine>
        <LabelLine label={t("calc_benefic_stone")}>{`${gemResult.beneficStone.stone} (${T(gemResult.beneficStone.planet)})`}</LabelLine>
        <LabelLine label={t("calc_fortune_stone")}>{`${gemResult.fortuneStone.stone} (${T(gemResult.fortuneStone.planet)})`}</LabelLine>
        <LabelLine label={t("pred_rudraksha")}>{gemResult.lifeStone.rudraksha}</LabelLine>
        <LabelLine label={t("pred_wearing")}>{`${gemResult.lifeStone.metal} · ${gemResult.lifeStone.finger} · ${gemResult.lifeStone.day}`}</LabelLine>
      </Block>

      <H2>{t("calc_dasha_finder")}</H2>
      <Block tone="neutral" title={t("calc_dasha_finder")}>
        <TextField
          testID="calc-dasha-date-input"
          label={t("calc_target_date")}
          value={dashaDate}
          onChangeText={setDashaDate}
          placeholder="2030-05-15"
        />
        <LabelLine label={t("calc_dasha_active")}>
          {dashaResult.valid && dashaResult.lords.length ? dashaResult.lords.map(T).join(" / ") : "—"}
        </LabelLine>
        <LabelLine label={t("calc_age_on_date")}>
          {dashaResult.ageYears !== null ? `${dashaResult.ageYears} ${t("age")}` : "—"}
        </LabelLine>
        {dashaResult.mahadashaEnd ? <LabelLine label={t("end")}>{dashaResult.mahadashaEnd}</LabelLine> : null}
      </Block>

      <H2>{t("calc_rashi_match")}</H2>
      <Block
        tone={compat.tone}
        title={`${T(compat.signA)} ↔ ${T(compat.signB)}`}
        right={
          <View style={s.wsMoverBtns}>
            <IconButton testID="calc-match-sign-prev" icon="chevron-back" size={28} label="Prev Partner Rashi" onPress={() => setPartnerIdx((i) => (i + 11) % 12)} />
            <IconButton testID="calc-match-sign-next" icon="chevron-forward" size={28} label="Next Partner Rashi" onPress={() => setPartnerIdx((i) => (i + 1) % 12)} />
          </View>
        }
      >
        <Chips>
          <Chip tone={compat.tone} label={compat.verdict} />
          <Chip tone={chart.doshas.manglik.present ? "bad" : "good"} label={`${t("manglik")}: ${chart.doshas.manglik.present ? t("yes") : t("no")}`} />
          <Chip tone={chart.doshas.kaal_sarp.present ? "bad" : "good"} label={`${t("kaal_sarp")}: ${chart.doshas.kaal_sarp.present ? t("yes") : t("no")}`} />
        </Chips>
        <LabelLine label={t("calc_bhakoot_spacing")}>{compat.spacing}</LabelLine>
        <LabelLine label={t("lord")}>{`${T(compat.lordA)} & ${T(compat.lordB)}`}</LabelLine>
        {sade?.now ? (
          <LabelLine label={t("tab_sade")}>
            {sade.now.sade_sati ? (sade.now.phase ?? t("yes")) : sade.now.dhaiya ? sade.now.dhaiya : t("no")}
          </LabelLine>
        ) : null}
      </Block>
    </View>
  );
}

// ---------- Baby Names Suggestion ----------
function normalizeBabyNamesPayload(raw: BabyNamesReportData | Json, lang: "en" | "hi"): BabyNamesReportData & { nakshatraLord?: string; rashiLord?: string; varna?: string } {
  if ("suggestions" in raw && Array.isArray(raw.suggestions)) return raw as BabyNamesReportData;
  const toDigit = (v: unknown): NumDigit => (Math.max(1, Math.min(9, Number(v) || 1)) as NumDigit);
  const padas = Array.isArray(raw.padas) ? (raw.padas as Json[]) : [];
  const bsObj = typeof raw.birth_syllable === "object" && raw.birth_syllable ? (raw.birth_syllable as Json) : null;
  const primarySyllable = bsObj
    ? String(lang === "hi" ? (bsObj.syllable_hi ?? bsObj.syllable_en ?? "—") : (bsObj.syllable_en ?? bsObj.syllable_hi ?? "—"))
    : String(lang === "hi" ? (raw.birth_syllable_hi ?? raw.birth_syllable ?? "—") : (raw.birth_syllable ?? "—"));
  const rawSylls = padas.length > 0
    ? padas.map((p) => String(lang === "hi" ? (p.syllable_hi ?? p.syllable_en ?? p.syllable ?? "—") : (p.syllable_en ?? p.syllable ?? p.syllable_hi ?? "—")))
    : [primarySyllable, primarySyllable, primarySyllable, primarySyllable];
  const allPadaSyllables: [string, string, string, string] = [
    rawSylls[0] ?? primarySyllable,
    rawSylls[1] ?? primarySyllable,
    rawSylls[2] ?? primarySyllable,
    rawSylls[3] ?? primarySyllable,
  ];
  const rawNames = Array.isArray(raw.names) ? (raw.names as Json[]) : [];
  const suggestions = rawNames.map((n) => {
    const syl = n.syllable
      ? String(n.syllable)
      : String(lang === "hi" ? (n.syllable_hi ?? n.syllable_en ?? primarySyllable) : (n.syllable_en ?? n.syllable_hi ?? primarySyllable));
    return {
      nameEn: String(n.name_en ?? n.name ?? ""),
      nameHi: String(n.name_hi ?? n.name ?? n.name_en ?? ""),
      gender: (n.gender === "girl" ? "girl" : "boy") as "boy" | "girl",
      syllable: syl,
      meaningEn: String(n.meaning_en ?? n.meaning ?? ""),
      meaningHi: String(n.meaning_hi ?? n.meaning ?? n.meaning_en ?? ""),
      matchesBirthPada: Boolean(n.is_birth_pada ?? n.matches_birth_pada ?? (Number(n.pada ?? raw.pada) === Number(raw.pada))),
      chaldeanSingle: toDigit(n.chaldean_single ?? n.chaldean_number ?? 1),
      chaldeanCompound: Number(n.chaldean_compound ?? 1),
      harmonyTone: (n.harmony_tone === "good" ? "good" : n.harmony_tone === "bad" ? "bad" : "mixed") as NumTone,
      harmonyLabel: String(n.harmony_label ?? n.harmony ?? (n.pada ? `Pada ${n.pada}` : "—")),
    };
  });
  const avk = (raw.avakhada ?? {}) as Json;
  return {
    nakshatra: String(raw.nakshatra ?? "—"),
    pada: Number(raw.pada ?? 1),
    moonSign: String(raw.rashi ?? raw.moon_sign ?? "—"),
    gana: String(avk.gana ?? "—"),
    nadi: String(avk.nadi ?? "—"),
    yoni: String(avk.yoni ?? "—"),
    varna: String(avk.varna ?? "—"),
    paya: String(avk.paya ?? "—"),
    primarySyllable,
    allPadaSyllables,
    mulank: toDigit(raw.mulank ?? 1),
    bhagyank: toDigit(raw.bhagyank ?? 1),
    nakshatraLord: raw.nakshatra_lord ? String(raw.nakshatra_lord) : undefined,
    rashiLord: raw.rashi_lord ? String(raw.rashi_lord) : undefined,
    suggestions,
  };
}

export function BabyNamesReport({ r: rawR }: { r: BabyNamesReportData | Json }) {
  const { t, T, lang } = useI18n();
  const r = useMemo(() => normalizeBabyNamesPayload(rawR, lang), [rawR, lang]);
  const [genderFilter, setGenderFilter] = useState<"all" | "boy" | "girl">("all");
  const [padaScope, setPadaScope] = useState<string>("pada");
  const [searchQ, setSearchQ] = useState("");

  const visibleNames = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return r.suggestions.filter((n) => {
      if (genderFilter !== "all" && n.gender !== genderFilter) return false;
      if (padaScope === "pada" && !n.matchesBirthPada) return false;
      if (padaScope !== "pada" && padaScope !== "all" && n.syllable !== padaScope) return false;
      if (q) {
        const hay = `${n.nameEn} ${n.nameHi} ${n.meaningEn} ${n.meaningHi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [r.suggestions, genderFilter, padaScope, searchQ]);

  return (
    <View testID="baby-names-report">
      <StatRow>
        <Stat label={t("nakshatra")} value={`${T(r.nakshatra)} · ${lang === "hi" ? "पद" : "pada"} ${r.pada}`}>
          {r.nakshatraLord ? <Note>{`${lang === "hi" ? "नक्षत्र स्वामी" : "Nak. lord"}: ${T(r.nakshatraLord)}`}</Note> : null}
        </Stat>
        <Stat label={t("baby_primary_syllable")} value={r.primarySyllable} />
        <Stat label={t("moon_sign")} value={T(r.moonSign)}>
          {r.rashiLord ? <Note>{`${lang === "hi" ? "स्वामी" : "Lord"}: ${T(r.rashiLord)}`}</Note> : null}
        </Stat>
        <Stat label={lang === "hi" ? "गण / नाड़ी" : "Gana / Nadi"} value={`${r.gana} · ${r.nadi}`}>
          {(r.yoni || r.varna) ? <Note>{[r.yoni, r.varna].filter(Boolean).join(" · ")}</Note> : null}
        </Stat>
      </StatRow>

      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginBottom: 10 }}>
        <Text variant="small">
          {lang === "hi" ? "सभी 4 नक्षत्र पद अक्षर:" : "All 4 Nakshatra Pada Syllables:"}
        </Text>
        {r.allPadaSyllables.map((syl, i) => (
          <Chip
            key={`${syl}-${i}`}
            tone={padaScope === syl || (padaScope === "pada" && i + 1 === r.pada) ? "accent" : "neutral"}
            label={`pada ${i + 1}: ${syl}${i + 1 === r.pada ? " ★" : ""}`}
            onPress={() => setPadaScope(syl)}
          />
        ))}
      </View>

      <SegmentedControl
        testID="baby-gender-filter"
        value={genderFilter}
        onChange={setGenderFilter}
        segments={[
          { value: "all", label: `${t("baby_gender_all")} (${r.suggestions.length})` },
          { value: "boy", label: t("baby_gender_boy") },
          { value: "girl", label: t("baby_gender_girl") },
        ]}
      />
      <SegmentedControl
        testID="baby-pada-scope"
        value={padaScope === "all" ? "all" : "pada"}
        onChange={(v) => setPadaScope(v)}
        segments={[
          { value: "pada", label: `${t("baby_scope_pada")} (${r.primarySyllable})` },
          { value: "all", label: `${t("baby_scope_nak")} (${r.allPadaSyllables.join(", ")})` },
        ]}
      />
      <TextField
        testID="baby-search-input"
        label={t("search")}
        value={searchQ}
        onChangeText={setSearchQ}
        placeholder={lang === "hi" ? "नाम या अर्थ खोजें…" : "Filter by name or meaning…"}
      />

      <View testID="baby-names-list">
        <DataTable
          scroll
          rows={visibleNames}
          rowKey={(n) => `${n.nameEn}-${n.gender}-${n.syllable}`}
          columns={[
            {
              key: "name",
              label: lang === "hi" ? "नाम" : "Name",
              width: 170,
              render: (n) => (
                <Text weight="semibold">
                  {n.nameEn}
                  {n.nameHi && n.nameHi !== n.nameEn ? ` (${n.nameHi})` : ""}
                </Text>
              ),
            },
            {
              key: "syl",
              label: lang === "hi" ? "अक्षर" : "Syllable",
              width: 96,
              render: (n) => <Chip tone="accent" label={n.syllable} />,
            },
            {
              key: "pada",
              label: lang === "hi" ? "पद" : "pada",
              width: 78,
              render: (n) => (
                <Text variant="small">
                  {`pada ${r.allPadaSyllables.findIndex((s) => s === n.syllable) + 1 || r.pada}`}
                </Text>
              ),
            },
            {
              key: "gender",
              label: lang === "hi" ? "लिंग" : "Gender",
              width: 84,
              render: (n) => (
                <Chip
                  tone={n.gender === "boy" ? "good" : "mixed"}
                  label={t(`baby_gender_${n.gender}`)}
                />
              ),
            },
            {
              key: "covers",
              label: lang === "hi" ? "अर्थ" : "Covers",
              width: 220,
              render: (n) => (
                <Text variant="small">
                  {lang === "hi" ? n.meaningHi : n.meaningEn}
                </Text>
              ),
            },
          ]}
        />
      </View>
    </View>
  );
}

// ---------- Your Isht Devata ----------
export function IshtDevataReport({ r: apiR, chart }: { r?: Json; chart?: Chart }) {
  const { t, T, lang } = useI18n();
  const [selectedPlanet, setSelectedPlanet] = useState<string>("natal");
  const fallbackR = useMemo(
    () => (chart ? computeIshtDevata(chart, lang, selectedPlanet === "natal" ? undefined : selectedPlanet) : null),
    [chart, lang, selectedPlanet],
  );

  // If caller passes /report/isht-devata JSON (`apiR`) and user hasn't picked a manual planet override
  const useApi = !!apiR && selectedPlanet === "natal";
  const apiCards = useMemo(
    () => (useApi && apiR ? [apiR.ishta, apiR.dharma, apiR.palana, apiR.mantra_5th].filter(Boolean) as Json[] : []),
    [useApi, apiR],
  );
  const r = useMemo(() => {
    if (useApi && apiR) {
      const ishta = (apiR.ishta ?? {}) as Json;
      const dharma = (apiR.dharma ?? {}) as Json;
      const palana = (apiR.palana ?? {}) as Json;
      const ak = typeof apiR.atmakaraka === "string" ? apiR.atmakaraka : (apiR.atmakaraka?.planet ?? "—");
      return {
        atmakaraka: String(ak),
        karakamsaSign: String(apiR.karakamsa_sign ?? "—"),
        twelfthSign: String(ishta.house_sign ?? ishta.sign ?? apiR.twelfth_sign ?? "—"),
        primaryPlanet: String(ishta.indicator_planet ?? ishta.planet ?? apiR.primary_planet ?? ak),
        deity: String(lang === "hi" ? (ishta.deity_hi ?? ishta.deity ?? "—") : (ishta.deity ?? "—")),
        ruleBasis: String(lang === "hi" ? (ishta.rule_hi ?? ishta.rule ?? "") : (ishta.rule ?? apiR.note ?? "")),
        avatar: String(ishta.form ?? ishta.avatar ?? "—"),
        mantra: String(ishta.mantra ?? apiR.mantra_5th?.mantra ?? "—"),
        stotra: String(ishta.path ?? ishta.stotra ?? "—"),
        worshipDay: String(ishta.day ?? ishta.worship_day ?? "—"),
        offering: String(ishta.practice ?? ishta.offering ?? "—"),
        guidance: String(ishta.guidance ?? ""),
        palanPlanet: String(palana.indicator_planet ?? palana.planet ?? "—"),
        palanDeity: String(lang === "hi" ? (palana.deity_hi ?? palana.deity ?? "—") : (palana.deity ?? "—")),
        guruPlanet: String(dharma.indicator_planet ?? dharma.planet ?? "—"),
        guruDeity: String(lang === "hi" ? (dharma.deity_hi ?? dharma.deity ?? "—") : (dharma.deity ?? "—")),
      };
    }
    return fallbackR;
  }, [useApi, apiR, fallbackR, lang]);

  if (!r) return null;

  return (
    <View testID="isht-devata-report">
      <StatRow>
        <Stat label={t("atmakaraka")} value={T(r.atmakaraka)} />
        <Stat label={t("karakamsa_lagna")} value={T(r.karakamsaSign)} />
        <Stat label={t("rep_isht_devata")} value={r.deity || "—"}>
          {r.primaryPlanet ? <Note>{`${r.avatar ? `${r.avatar} ` : ""}(${T(r.primaryPlanet)})`}</Note> : null}
        </Stat>
        <Stat label={t("isht_12th_sign")} value={T(r.twelfthSign)} />
      </StatRow>

      {apiCards.length > 0 ? (
        <>
          {apiCards.map((dv: Json, idx: number) => (
            <Block
              key={dv.key ?? idx}
              tone={dv.key === "ishta" || idx === 0 ? "accent" : "neutral"}
              title={`${dv.title ? `${dv.title} — ` : ""}${dv.deity ?? "—"}`}
              right={dv.avatar ? <Chip tone="accent" label={String(dv.avatar)} /> : dv.planet ? <Chip tone="neutral" label={T(dv.planet)} /> : undefined}
            >
              {dv.subtitle ? <Note>{dv.subtitle}</Note> : null}
              {dv.house_sign ? (
                <LabelLine label={t("determining_house") || "House"}>
                  {`${dv.chart_source ?? ""} ${T(dv.house_sign)}${dv.house_lord ? ` (${t("lord")}: ${T(dv.house_lord)})` : ""}`}
                </LabelLine>
              ) : null}
              {dv.indicator_planet ? (
                <LabelLine label={t("determined_by") || "Indicator"}>
                  {dv.occupants?.length
                    ? `${dv.occupants.map(T).join(", ")} (${T(dv.indicator_planet)})`
                    : T(dv.indicator_planet)}
                </LabelLine>
              ) : null}
              {dv.mantra ? <LabelLine label={t("num_mantra")}>{dv.mantra}</LabelLine> : null}
              {dv.path ? <LabelLine label={t("isht_stotra")}>{dv.path}</LabelLine> : null}
              {dv.day ? <LabelLine label={t("isht_day")}>{dv.day}</LabelLine> : null}
              {dv.practice ? <Note>{dv.practice}</Note> : null}
              {dv.shloka ? <Note>{dv.shloka}</Note> : null}
            </Block>
          ))}
          {Array.isArray(apiR?.swamsa_houses) && apiR.swamsa_houses.length > 0 && (
            <>
              <H3>{t("swamsa_houses")}</H3>
              <DataTable
                scroll
                rows={apiR.swamsa_houses}
                rowKey={(h: Json) => String(h.house)}
                highlight={(h: Json) => h.house === 12 || h.house === 9}
                columns={[
                  {
                    key: "h",
                    label: t("house"),
                    width: 120,
                    render: (h: Json) => (
                      <Text weight="semibold">
                        {h.house}{h.house === 12 ? ` (${t("ishta_house") || "Ishta"})` : h.house === 9 ? ` (${t("dharma_house") || "Dharma"})` : ""}
                      </Text>
                    ),
                  },
                  { key: "s", label: t("sign"), width: 108, render: (h: Json) => T(h.sign) },
                  { key: "l", label: t("lord"), width: 100, render: (h: Json) => T(h.lord) },
                  { key: "o", label: `${t("occupants")} (D9)`, width: 160, render: (h: Json) => (h.planets ?? []).map(T).join(", ") || "—" },
                ]}
              />
            </>
          )}
          {apiR?.source ? <Note>{apiR.source}</Note> : null}
        </>
      ) : (
        <>
          <Block tone="accent" title={r.deity} right={<Chip tone="accent" label={T(r.primaryPlanet)} />}>
            {r.ruleBasis ? <P>{r.ruleBasis}</P> : null}
            <LabelLine label={t("isht_form")}>{r.avatar}</LabelLine>
            <LabelLine label={t("num_mantra")}>{r.mantra}</LabelLine>
            <LabelLine label={t("isht_stotra")}>{r.stotra}</LabelLine>
            <LabelLine label={t("isht_day")}>{r.worshipDay}</LabelLine>
            <LabelLine label={t("isht_offering")}>{r.offering}</LabelLine>
            {r.guidance ? <P>{r.guidance}</P> : null}
          </Block>

          <Block tone="neutral" title={t("isht_palan")} right={<Chip tone="neutral" label={T(r.palanPlanet)} />}>
            <P>{r.palanDeity}</P>
          </Block>
          <Block tone="neutral" title={t("isht_guru")} right={<Chip tone="neutral" label={T(r.guruPlanet)} />}>
            <P>{r.guruDeity}</P>
          </Block>
        </>
      )}

      {chart && (
        <>
          <H3>{t("isht_explore_planet")}</H3>
          <SegmentedControl
            scroll
            testID="isht-planet-selector"
            value={selectedPlanet}
            onChange={setSelectedPlanet}
            segments={[
              { value: "natal", label: t("natal") },
              ...PLANETS.map((p) => ({ value: p, label: T(p) })),
            ]}
          />
        </>
      )}
    </View>
  );
}

// ---------- Health Index ----------
type NormalizedHealthPillar = {
  id: string;
  label: string;
  score: number;
  weight?: number;
  tone: "good" | "mixed" | "bad";
  detail: string;
};

type NormalizedHealthWatchRow = {
  point: string;
  nakshatra: string;
  parts: string;
  watch: string;
};

type NormalizedHealthData = {
  score: number;
  grade: string;
  tone: "good" | "mixed" | "bad";
  prakriti: string;
  vata?: number;
  pitta?: number;
  kapha?: number;
  balanceNote: string;
  lagnaSign: string;
  lagnaDetail: string;
  supportivePlanet: string;
  supportiveDetail: string;
  runningDashaTitle: string;
  dashaNote: string;
  pillars: NormalizedHealthPillar[];
  sensitiveIndicators: string[];
  nakshatraWatch: NormalizedHealthWatchRow[];
  dailyHabits: string[];
};

const SIGN_LORD_SHORT: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon",
  Leo: "Sun", Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars",
  Sagittarius: "Jupiter", Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

function normalizeHealthPayload(raw: HealthIndexResult | Json, lang: "en" | "hi", chart?: Chart): NormalizedHealthData {
  const isLocal = "score" in raw && "grade" in raw;
  const r = raw as Json;
  const toTone = (st?: string, sc = 70): "good" | "mixed" | "bad" =>
    st === "strong" || st === "good" || sc >= 72 ? "good" : st === "weak" || st === "afflicted" || sc < 55 ? "bad" : "mixed";

  const score = isLocal ? Number((raw as HealthIndexResult).score) : Number(r.overall_score ?? 70);
  const grade = isLocal
    ? String((raw as HealthIndexResult).grade)
    : String(lang === "hi" ? (r.tier_label_hi ?? r.tier_label ?? r.tier ?? "Good") : (r.tier_label ?? r.tier ?? "Good"));
  const tone = isLocal
    ? (raw as HealthIndexResult).tone
    : toTone(r.tier_chip, score);

  const tridosha = (r.tridosha ?? {}) as Json;
  const prakriti = isLocal
    ? String((raw as HealthIndexResult).prakriti)
    : String(tridosha.dominant ?? r.prakriti ?? "—");
  const vata = typeof tridosha.vata === "number" ? Math.round(tridosha.vata) : undefined;
  const pitta = typeof tridosha.pitta === "number" ? Math.round(tridosha.pitta) : undefined;
  const kapha = typeof tridosha.kapha === "number" ? Math.round(tridosha.kapha) : undefined;
  const defaultDoshaTip = (dom: string): string => {
    const d = dom.toLowerCase();
    if (d.includes("pitta") || d.includes("पित्त")) {
      return lang === "hi"
        ? "पर्याप्त जल पिएं, शीतल फल व हरी सब्ज़ियाँ लें तथा दोपहर की तेज़ गर्मी व अधिक मिर्च-मसाले से बचें।"
        : "Stay hydrated, favour cooling fruits/greens and avoid excessive midday heat or spicy excess.";
    }
    if (d.includes("vata") || d.includes("वात")) {
      return lang === "hi"
        ? "गर्म, सुपाच्य व नियमित भोजन लें, पर्याप्त विश्राम करें और शरीर की नमी व जोड़ों की सुरक्षा रखें।"
        : "Favour warm, grounding meals on a regular schedule, gentle routines, and adequate rest to calm Vata.";
    }
    if (d.includes("kapha") || d.includes("कफ")) {
      return lang === "hi"
        ? "हल्का व सुपाच्य आहार लें, नियमित व्यायाम करें और प्रातः सक्रिय दिनचर्या अपनाएं।"
        : "Favour light, warming foods, daily physical activity, and an energetic morning routine to balance Kapha.";
    }
    return "";
  };

  const rawBalanceNote = String(
    lang === "hi"
      ? (tridosha.balance_note_hi ?? tridosha.balance_note ?? r.summary ?? "")
      : (tridosha.balance_note ?? r.summary ?? ""),
  ).trim();
  const balanceNote = rawBalanceNote || defaultDoshaTip(prakriti);

  const lagnaSign = String(r.lagna?.sign ?? r.lagna_sign ?? chart?.lagna?.sign ?? "—");
  const lagnaLord = String(r.lagna?.lord ?? r.lagna_lord ?? SIGN_LORD_SHORT[lagnaSign] ?? "");
  const h1Sav = r.lagna?.sav ?? r.h1_sav;
  const lagnaDetail = [
    lagnaLord ? `${lang === "hi" ? "स्वामी" : "Lord"}: ${lagnaLord}` : "",
    h1Sav != null ? `SAV ${h1Sav}` : "",
  ].filter(Boolean).join(" · ");

  const supportivePlanet = String(
    r.most_supportive_planet ?? r.strongest_planet ?? r.supportive_planet ?? r.supportive?.planet ?? "",
  );
  const supportiveDetail = String(r.most_supportive_note ?? r.supportive?.note ?? "");

  const FALLBACK_PILLAR_META: { en: string; hi: string; weight: number }[] = [
    { en: "Physical Vitality (Lagna)", hi: "शारीरिक जीवनी शक्ति (लग्न)", weight: 25 },
    { en: "Immunity & Prana (Sun)", hi: "प्रतिरक्षा और प्राण (सूर्य)", weight: 20 },
    { en: "Mental Resilience (Moon)", hi: "मानसिक लचीलापन (चन्द्र)", weight: 15 },
    { en: "Disease Resistance (6th House)", hi: "रोग प्रतिरोध (षष्ठ भाव)", weight: 15 },
    { en: "Longevity Shield (8th & Saturn)", hi: "दीर्घायु कवच (अष्टम व शनि)", weight: 15 },
    { en: "Shashtamsa (D6) Constitution", hi: "षष्टांश (D6) संविधान", weight: 10 },
  ];

  const parseWeight = (rawW: unknown, idx: number, total: number): number | undefined => {
    if (typeof rawW === "number" && Number.isFinite(rawW)) {
      return rawW > 0 && rawW <= 1 ? Math.round(rawW * 100) : Math.round(rawW);
    }
    if (typeof rawW === "string") {
      const cleaned = parseFloat(rawW.replace("%", "").trim());
      if (Number.isFinite(cleaned)) {
        return cleaned > 0 && cleaned <= 1 ? Math.round(cleaned * 100) : Math.round(cleaned);
      }
    }
    return total === 6 ? FALLBACK_PILLAR_META[idx]?.weight : undefined;
  };

  const pillars: NormalizedHealthPillar[] = Array.isArray(r.pillars)
    ? (r.pillars as Json[]).map((p, idx, arr) => {
        const sc = Number(p.score ?? 70);
        const mx = Number(p.max_score ?? 100);
        const pct = mx > 0 ? Math.round((sc / mx) * 100) : sc;
        const rawWeight = p.weight ?? p.weight_pct ?? p.weightPct ?? p.percentage ?? p.pct;
        const weight = parseWeight(rawWeight, idx, arr.length);
        const fallbackMeta = arr.length === 6 ? FALLBACK_PILLAR_META[idx] : undefined;
        const labelCandidate =
          lang === "hi"
            ? (p.name_hi ?? p.label_hi ?? p.title_hi ?? p.name ?? p.label ?? p.title ?? "")
            : (p.name ?? p.label ?? p.title ?? "");
        const label = String(labelCandidate).trim() || (fallbackMeta ? (lang === "hi" ? fallbackMeta.hi : fallbackMeta.en) : `Pillar ${idx + 1}`);
        const detailCandidate =
          lang === "hi"
            ? (p.note_hi ?? p.detail_hi ?? p.subtitle_hi ?? p.description_hi ?? p.note ?? p.detail ?? p.subtitle ?? p.description ?? "")
            : (p.note ?? p.detail ?? p.subtitle ?? p.description ?? "");
        return {
          id: String(p.id ?? p.key ?? p.name ?? p.label ?? p.title ?? idx),
          label,
          score: pct,
          weight,
          tone: toTone(p.status ?? p.tone, pct),
          detail: String(detailCandidate).trim(),
        };
      })
    : [];

  const dashaLabel = String(r.running_dasha ?? r.dasha_label ?? "");
  const runningDashaTitle = dashaLabel
    ? (lang === "hi" ? `वर्तमान दशा (${dashaLabel})` : `Running now (MD / AD / PD / SD) (${dashaLabel})`)
    : (lang === "hi" ? "वर्तमान दशा (MD / AD / PD / SD)" : "Running now (MD / AD / PD / SD)");
  const dashaNote = String(
    lang === "hi"
      ? (r.dasha_health_note_hi ?? r.dasha_health_note ?? "")
      : (r.dasha_health_note ?? ""),
  );

  const rawIndicators = r.sensitive_indicators ?? r.risk_flags ?? r.afflictions ?? r.watchAreas;
  const sensitiveIndicators: string[] = Array.isArray(rawIndicators)
    ? (rawIndicators as Json[]).map((item) =>
        typeof item === "string"
          ? item
          : String(lang === "hi" ? (item.text_hi ?? item.note_hi ?? item.text ?? item.note ?? item.label ?? "") : (item.text ?? item.note ?? item.label ?? "")),
      ).filter(Boolean)
    : [];

  const nakshatraWatch: NormalizedHealthWatchRow[] = Array.isArray(r.health_watch)
    ? (r.health_watch as Json[]).map((w) => {
        if (typeof w === "string") {
          return { point: "—", nakshatra: "—", parts: "—", watch: w };
        }
        return {
          point: String(w.point ?? w.planet ?? w.label ?? "—"),
          nakshatra: String(w.nakshatra ?? "—"),
          parts: String(lang === "hi" ? (w.parts_hi ?? w.body_parts ?? w.parts ?? "—") : (w.body_parts ?? w.parts ?? "—")),
          watch: String(lang === "hi" ? (w.watch_hi ?? w.watch ?? w.tendencies ?? "—") : (w.watch ?? w.tendencies ?? "—")),
        };
      })
    : [];

  const dailyHabits = Array.isArray(r.daily_habits)
    ? (r.daily_habits as string[])
    : Array.isArray(r.dailyHabits)
      ? (r.dailyHabits as string[])
      : [];

  return {
    score,
    grade,
    tone,
    prakriti,
    vata,
    pitta,
    kapha,
    balanceNote,
    lagnaSign,
    lagnaDetail,
    supportivePlanet,
    supportiveDetail,
    runningDashaTitle,
    dashaNote,
    pillars,
    sensitiveIndicators,
    nakshatraWatch,
    dailyHabits,
  };
}

export function HealthIndexReport({ r: rawR, chart }: { r: HealthIndexResult | Json; chart?: Chart }) {
  const { t, T, lang } = useI18n();
  const r = useMemo(() => normalizeHealthPayload(rawR, lang, chart), [rawR, lang, chart]);
  const hasDoshaPct = r.vata != null && r.pitta != null && r.kapha != null;
  const prakritiSub = hasDoshaPct ? `V:${r.vata}% · P:${r.pitta}% · K:${r.kapha}%` : undefined;

  return (
    <View testID="health-index-report">
      <StatRow>
        <Stat highlight label={lang === "hi" ? "समग्र स्वास्थ्य सूचकांक" : "Overall Health Index"} value={`${r.score}/100`}>
          <Chip tone={r.tone} label={r.grade} />
        </Stat>
        <Stat label={t("lagna")} value={r.lagnaSign !== "—" ? T(r.lagnaSign) : "—"}>
          {r.lagnaDetail ? <Note>{r.lagnaDetail}</Note> : null}
        </Stat>
        {r.supportivePlanet ? (
          <Stat label={lang === "hi" ? "सर्वाधिक सहायक ग्रह" : "Most supportive planets"} value={T(r.supportivePlanet)}>
            {r.supportiveDetail ? <Note>{r.supportiveDetail}</Note> : null}
          </Stat>
        ) : null}
        <Stat label={lang === "hi" ? "आयुर्वेदिक प्रकृति" : "Ayurvedic Prakruti"} value={r.prakriti}>
          {prakritiSub ? <Note>{prakritiSub}</Note> : null}
        </Stat>
      </StatRow>

      <H2>{lang === "hi" ? "प्रतिरक्षा और जीवनी शक्ति स्कोर (6 स्तंभ)" : "Immunity & Vitality Score Breakdown (6 Pillars)"}</H2>
      {r.pillars.map((pItem) => {
        const badgeLabel = pItem.weight != null ? `${pItem.score} / 100 (${pItem.weight}%)` : `${pItem.score} / 100`;
        return (
          <Block
            key={pItem.id || pItem.label}
            tone={pItem.tone}
            title={pItem.label}
            right={<Chip tone={pItem.tone} label={badgeLabel} />}
          >
            <ScoreBar ratio={pItem.score / 100} tone={pItem.tone} />
            {pItem.detail ? <Note>{pItem.detail}</Note> : null}
          </Block>
        );
      })}

      <Block tone="mixed" title={lang === "hi" ? `आयुर्वेदिक त्रिदोष संतुलन — ${r.prakriti}` : `Ayurvedic Tridosha Balance — ${r.prakriti}`}>
        {hasDoshaPct ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            <Chip tone="neutral" label={`Vata: ${r.vata}%`} />
            <Chip tone="mixed" label={`Pitta: ${r.pitta}%`} />
            <Chip tone="good" label={`Kapha: ${r.kapha}%`} />
          </View>
        ) : null}
        {r.balanceNote ? <P>{r.balanceNote}</P> : null}
      </Block>

      {r.dashaNote ? (
        <Block tone="neutral" title={r.runningDashaTitle}>
          <P>{r.dashaNote}</P>
        </Block>
      ) : null}

      {r.sensitiveIndicators.length > 0 ? (
        <>
          <H2>{lang === "hi" ? "संवेदनशील स्वास्थ्य संकेतक (भाव 1 / 6 / 8 / 12)" : "Sensitive Health Indicators (Houses 1 / 6 / 8 / 12)"}</H2>
          {r.sensitiveIndicators.map((ind, idx) => (
            <Block key={`${idx}-${ind.slice(0, 12)}`} tone="mixed" title={ind}>
              {null}
            </Block>
          ))}
        </>
      ) : null}

      {r.nakshatraWatch.length > 0 ? (
        <>
          <H2>{lang === "hi" ? "नक्षत्रों से स्वास्थ्य संकेत (शरीर के अंग व प्रवृत्तियाँ)" : "Health watch from nakshatras (body parts & tendencies)"}</H2>
          <DataTable
            rowKey={(row, i) => `${row.point}-${i}`}
            scroll
            columns={[
              { key: "point", label: lang === "hi" ? "बिंदु" : "Point", width: 88, render: (row) => <Text variant="label">{row.point}</Text> },
              { key: "nakshatra", label: lang === "hi" ? "नक्षत्र" : "Nakshatra", width: 120, render: (row) => <Text variant="small">{row.nakshatra}</Text> },
              { key: "parts", label: lang === "hi" ? "शरीर के अंग" : "Body parts", width: 190, render: (row) => <Text variant="small">{row.parts}</Text> },
              { key: "watch", label: lang === "hi" ? "ध्यान देने योग्य" : "Watch for", width: 220, render: (row) => <Text variant="small">{row.watch}</Text> },
            ]}
            rows={r.nakshatraWatch}
          />
          <Note>
            {lang === "hi"
              ? "केवल पारंपरिक संदर्भ — यह चिकित्सा निदान नहीं है। किसी भी स्वास्थ्य समस्या के लिए डॉक्टर से परामर्श लें। · R. P. Gaur, Nakshatra Jyotish, ch. 9 (pp. 184–196)"
              : "Traditional correspondences only — not a diagnosis. See a doctor for any health concern. · R. P. Gaur, Nakshatra Jyotish, ch. 9 (pp. 184–196)"}
          </Note>
        </>
      ) : null}

      {r.dailyHabits.length > 0 ? (
        <>
          <H2>{t("health_daily_habits")}</H2>
          <Block tone="good" title={t("health_daily_habits")}>
            <Bullets items={r.dailyHabits} />
          </Block>
        </>
      ) : null}

      <Note>
        {lang === "hi"
          ? "अस्वीकरण: यह वैदिक स्वास्थ्य सूचकांक पारंपरिक ग्रह बल संकेतकों को दर्शाता है, यह चिकित्सा निदान नहीं है। चिकित्सा सलाह के लिए हमेशा योग्य चिकित्सक से परामर्श लें। · BPHS (Lagna, Roga/Ayus Bhava, Shad Bala, D6 Shashtamsa, SAV) & R. P. Gaur (Nakshatra health watch)"
          : "Disclaimer: This Vedic Health Index reflects classical planetary strength indicators, not medical diagnosis. Always consult a qualified physician for medical advice. · BPHS (Lagna, Roga/Ayus Bhava, Shad Bala, D6 Shashtamsa, SAV) & R. P. Gaur (Nakshatra health watch)"}
      </Note>
    </View>
  );
}


const useStyles = makeStyles((t) => ({
  sav: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: spacing.sm },
  savCell: { width: 52, alignItems: "center", paddingVertical: 6, borderRadius: radius.sm, backgroundColor: t.colors.card, borderWidth: 0.5, borderColor: t.colors.line },
  savTotal: { backgroundColor: t.colors.accentSoft },
  timelineTrack: { flexDirection: "row", height: 6, borderRadius: radius.pill, overflow: "hidden", gap: 2, marginBottom: spacing.sm },
  timelineSlice: { height: "100%" },
  timeline: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: spacing.md },
  seg: { flexBasis: "23%", flexGrow: 1, minWidth: 74, borderRadius: radius.sm, paddingVertical: 8, paddingHorizontal: 6, alignItems: "center", gap: 2, borderWidth: 1, borderColor: "transparent" },
  segThreeCol: { flexBasis: "31%" },
  para: { marginBottom: spacing.sm },
  yearHead: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.sm },
  months: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.sm },
  month: { flexBasis: "47%", flexGrow: 1, padding: spacing.md, borderRadius: radius.md, backgroundColor: t.colors.card, borderWidth: 0.5, borderColor: t.colors.line, gap: 4 },
  wsActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginVertical: spacing.xs },
  wsGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.md },
  wsMover: { flexBasis: "47%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: t.colors.card, borderWidth: 0.5, borderColor: t.colors.line },
  wsMoverBtns: { flexDirection: "row", alignItems: "center" },
  mini: { flexGrow: 1, flexBasis: 300, maxWidth: 420, marginBottom: spacing.md },
  miniCap: { marginBottom: 6 },
  flex: { flex: 1 },
}));
