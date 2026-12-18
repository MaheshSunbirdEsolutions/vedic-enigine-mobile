/**
 * KP System (Krishnamurti Paddhati) tab:
 *   1. Planets & Cusps (Placidus house cusps, sign/star/sub/sub-sub lords, node agents)
 *   2. Significators & Ruling Planets (RPs)
 *   3. 4-Step Significator
 *   4. Cuspal Interlink (SUB) & Cuspal Interlink (SUB - SUB)
 *   5. Planet Signification (Nakshatra Nadi View 1 & View 2)
 *   6. Aspect on KP Cusp
 *   7. My KP Today (date-selectable snapshot)
 *   + Print / Download KP Report (PDF)
 */
import { memo, useMemo, useState } from "react";
import { View } from "react-native";
import { DateField } from "@/components/form/DateField";
import { KundliChart } from "@/components/kundli/KundliChart";
import { Block, Chips, H2, H3, LabelLine, Note, rateTone, type Json } from "@/components/reports/parts";
import {
  Button, Card, Chip, DataTable, FadeSwitch, InlineError, QueryView, SegmentedControl, SkeletonCards, Stat, StatRow,
  Text, TextField,
} from "@/components/ui";
import { nowIn, todayIn } from "@/domain/birth";
import { isValidDate } from "@/domain/birthForm";
import { humanize } from "@/domain/format";
import type { Tone } from "@/domain/tone";
import { useKpReport, useKpToday } from "@/hooks/useAstro";
import { useReportExport } from "@/hooks/useReportExport";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences } from "@/state/preferences";
import { makeStyles, spacing } from "@/theme";
import type { Chart, Kundli } from "@/types/api";

export const KP_SECTIONS = [
  { key: "planets", label: "kp_planets_cusps" },
  { key: "significators", label: "kp_significators_rps" },
  { key: "four_step", label: "kp_four_step" },
  { key: "interlinks", label: "kp_cuspal_interlinks" },
  { key: "nadi", label: "kp_nadi" },
  { key: "aspects", label: "kp_cusp_aspects" },
  { key: "today", label: "kp_today" },
] as const;

export type KpSectionKey = (typeof KP_SECTIONS)[number]["key"];

const fmtHouses = (hs?: number[]) => (hs?.length ? hs.join(", ") : "—");
const interlinkTone = (verdict?: string): Tone =>
  verdict === "favorable" ? "good" : verdict === "challenging" ? "bad" : verdict ? "mixed" : "neutral";

function KpPlanetsCuspsSection({ r }: { r: Json }) {
  const { t, T, abbr, lang } = useI18n();
  const s = useStyles();
  const chartStyle = usePreferences((st) => st.chartStyle);
  const asc = r.ascendant ?? {};
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");
  const mark = lang === "en" ? "ᴿ" : "(व)";
  const signShort = (name: string) => (lang === "en" ? name.slice(0, 3) : T(name));
  const lagnaIdx = Math.max(0, ((Number(asc.sign_index ?? 1) - 1) + 12) % 12);

  const cuspBySign = useMemo(() => {
    const out: string[][] = Array.from({ length: 12 }, () => []);
    const retroSet = new Set((r.planets ?? []).filter((p: Json) => p.retrograde).map((p: Json) => p.planet));
    for (const c of (r.cusps ?? []) as Json[]) {
      const idx = (lagnaIdx + Number(c.house ?? 1) - 1 + 12) % 12;
      for (const pname of (c.planets ?? []) as string[]) {
        out[idx].push(`${abbr(pname)}${retroSet.has(pname) ? mark : ""}`);
      }
    }
    return out;
  }, [r.cusps, r.planets, lagnaIdx, abbr, mark]);

  const rashiBySign = useMemo(() => {
    const out: string[][] = Array.from({ length: 12 }, () => []);
    for (const p of (r.planets ?? []) as Json[]) {
      const idx = Math.max(0, ((Number(p.sign_index ?? 1) - 1) + 12) % 12);
      out[idx].push(`${abbr(p.planet)}${p.retrograde ? mark : ""}`);
    }
    return out;
  }, [r.planets, abbr, mark]);

  const shifts = useMemo(() => {
    return ((r.planets ?? []) as Json[])
      .map((p) => {
        const rashiH = ((Number(p.sign_index ?? 1) - Number(asc.sign_index ?? 1) + 12) % 12) + 1;
        const cuspH = Number(p.house ?? rashiH);
        return rashiH !== cuspH ? { planet: p.planet, rashiH, cuspH } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [r.planets, asc.sign_index]);

  return (
    <View testID="kp-section-planets">
      <StatRow>
        <Stat label={t("ayanamsa")} value={`${humanize(r.ayanamsa?.name ?? "krishnamurti")} (${r.ayanamsa?.dms ?? ""})`} />
        <Stat label={t("lagna")} value={`${T(asc.sign)} ${asc.degree_in_sign ?? ""}`.trim()} />
        <Stat label={t("kp_star_lord")} value={T(asc.star_lord)} />
        <Stat label={t("kp_sub_lord")} value={T(asc.sub_lord)} />
        <Stat label={t("kp_sub_sub_lord")} value={T(asc.sub_sub_lord)} />
      </StatRow>

      {(r.cusps?.length > 0 || r.planets?.length > 0) && (
        <Card title={t("kp_planets_cusps")}>
          <KundliChart
            testID="kp-cusp-chart"
            variant={chartStyle}
            lagna={lagnaIdx}
            ascLabel={t("asc")}
            centreLabel="KP"
            signLabel={signShort}
            bySign={cuspBySign}
          />
          <View style={s.chartGap} />
          <KundliChart
            testID="kp-rashi-chart"
            variant={chartStyle}
            lagna={lagnaIdx}
            ascLabel={t("asc")}
            centreLabel="D1"
            signLabel={signShort}
            bySign={rashiBySign}
          />
          {shifts.length > 0 && (
            <View style={[s.chipsInline, { marginTop: 8 }]}>
              <Text variant="small" weight="semibold">{t("chalit_shifts") || "Shifts"}:</Text>
              {shifts.map((sh) => (
                <Chip key={sh.planet} tone="mixed" label={`${T(sh.planet)} (${sh.rashiH} → ${sh.cuspH})`} />
              ))}
            </View>
          )}
        </Card>
      )}

      <H3>{t("kp_planets")}</H3>
      <DataTable
        scroll
        rows={r.planets ?? []}
        rowKey={(x: Json) => x.planet}
        columns={[
          {
            key: "p",
            label: t("graha"),
            width: 145,
            render: (x: Json) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <Text weight="semibold">{T(x.planet)}</Text>
                {x.retrograde ? <Chip tone="neutral" label="R" /> : null}
                {x.untenanted ? <Chip tone="mixed" label={t("kp_untenanted")} /> : null}
              </View>
            ),
          },
          { key: "h", label: "KP House", width: 82, render: (x: Json) => <Text weight="semibold">{String(x.house)}</Text> },
          { key: "sd", label: "Sign & Degree", width: 145, render: (x: Json) => `${T(x.sign)} ${x.degree_in_sign ?? x.degree ?? ""}` },
          { key: "lon", label: "Longitude", width: 88, render: (x: Json) => (x.longitude != null ? `${Number(x.longitude).toFixed(2)}°` : "—") },
          { key: "nak", label: t("nakshatra"), width: 145, render: (x: Json) => `${T(x.nakshatra)} (${x.pada})` },
          { key: "rl", label: "RL", width: 82, render: (x: Json) => (x.sign_lord ?? x.rashi_lord) ? T(x.sign_lord ?? x.rashi_lord) : "—" },
          { key: "nl", label: "NL", width: 82, render: (x: Json) => T(x.star_lord) },
          { key: "sl", label: "SL", width: 82, render: (x: Json) => <Text weight="semibold">{T(x.sub_lord)}</Text> },
          { key: "ssl", label: "SSL", width: 82, render: (x: Json) => T(x.sub_sub_lord) },
          {
            key: "own",
            label: "Owned",
            width: 84,
            render: (x: Json) => {
              const owned = x.owned_houses ?? x.owned ?? [];
              return Array.isArray(owned) && owned.length > 0 ? owned.join(", ") : "—";
            },
          },
        ]}
      />

      <H3>Krishnamurti Paddhati Cusps (Placidus I–XII)</H3>
      <DataTable
        scroll
        rows={r.cusps ?? []}
        rowKey={(c: Json) => String(c.house)}
        columns={[
          { key: "h", label: t("house"), width: 76, render: (c: Json) => <Text weight="semibold">{`${ROMAN_HOUSES[(Number(c.house) || 1) - 1] ?? c.house} (${c.house})`}</Text> },
          { key: "sd", label: "Sign & Degree", width: 145, render: (c: Json) => `${T(c.sign)} ${c.degree_in_sign ?? c.degree ?? ""}` },
          { key: "lon", label: "Longitude", width: 88, render: (c: Json) => (c.longitude != null ? `${Number(c.longitude).toFixed(2)}°` : "—") },
          { key: "n", label: t("nakshatra"), width: 145, render: (c: Json) => `${T(c.nakshatra)} (${c.pada})` },
          { key: "rl", label: "RL", width: 82, render: (c: Json) => T(c.sign_lord ?? c.rashi_lord) },
          { key: "nl", label: "NL", width: 82, render: (c: Json) => T(c.star_lord) },
          { key: "sl", label: "SL", width: 82, render: (c: Json) => <Text weight="semibold">{T(c.sub_lord)}</Text> },
          { key: "ssl", label: "SSL", width: 82, render: (c: Json) => T(c.sub_sub_lord) },
          { key: "o", label: "Planets in it", width: 140, render: (c: Json) => fmtPlanets(c.planets) },
        ]}
      />

      {r.node_agents ? (
        <>
          <H3>{t("kp_node_agents")}</H3>
          {Object.entries<any>(r.node_agents).map(([node, ag]) => (
            <Block key={node} tone="neutral" title={T(node)} right={<Text variant="small">{T(ag.sign_lord)} / {T(ag.star_lord)}</Text>}>
              <LabelLine label={t("planets")}>{fmtPlanets(ag.represented_planets)}</LabelLine>
              <LabelLine label={t("house")}>{fmtHouses(ag.represented_houses)}</LabelLine>
            </Block>
          ))}
        </>
      ) : null}
    </View>
  );
}

function RulingPlanetsCard({ rps }: { rps: Json }) {
  const { t, T } = useI18n();
  if (!rps) return null;
  const strongSet = new Set<string>(rps.strong_rps ?? []);
  return (
    <Block tone="accent" title={t("kp_ruling_planets")} right={<Text variant="small">{rps.at ?? ""}</Text>}>
      <LabelLine label={t("vara_lord")}>{T(rps.day_lord)}</LabelLine>
      {rps.ascendant ? (
        <LabelLine label={t("lagna")}>
          {`${T(rps.ascendant.sign)} · ${T(rps.ascendant.sign_lord)} / ${T(rps.ascendant.star_lord)} / ${T(rps.ascendant.sub_lord)}`}
        </LabelLine>
      ) : null}
      {rps.moon ? (
        <LabelLine label={t("moon_sign")}>
          {`${T(rps.moon.sign)} · ${T(rps.moon.sign_lord)} / ${T(rps.moon.star_lord)} / ${T(rps.moon.sub_lord)}`}
        </LabelLine>
      ) : null}
      <Chips>
        {(rps.ruling_planets ?? []).map((rp: Json) => (
          <Chip
            key={rp.planet}
            tone={rp.retrograde ? "mixed" : strongSet.has(rp.planet) ? "good" : "accent"}
            label={`${T(rp.planet)} ×${rp.weight}${rp.retrograde ? " (R)" : ""}`}
          />
        ))}
      </Chips>
    </Block>
  );
}

function KpSignificatorsSection({ r }: { r: Json }) {
  const { t, T } = useI18n();
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");
  return (
    <View testID="kp-section-significators">
      <RulingPlanetsCard rps={r.ruling_planets} />

      <H3>{t("kp_house_significators")}</H3>
      <DataTable
        scroll
        rows={r.house_significators ?? []}
        rowKey={(h: Json) => String(h.house)}
        columns={[
          { key: "h", label: t("house"), width: 56, render: (h: Json) => <Text weight="semibold">{h.house}</Text> },
          { key: "s", label: t("sign"), width: 108, render: (h: Json) => `${T(h.sign)} (${T(h.owner)})` },
          { key: "a", label: "A", width: 100, render: (h: Json) => fmtPlanets(h.level_a) },
          { key: "b", label: "B", width: 100, render: (h: Json) => fmtPlanets(h.level_b) },
          { key: "c", label: "C", width: 100, render: (h: Json) => fmtPlanets(h.level_c) },
          { key: "d", label: "D", width: 84, render: (h: Json) => fmtPlanets(h.level_d) },
          { key: "all", label: t("all"), width: 140, render: (h: Json) => fmtPlanets(h.significators) },
        ]}
      />

      <H3>{t("kp_planet_significators")}</H3>
      <DataTable
        scroll
        rows={r.planet_significators ?? []}
        rowKey={(x: Json) => x.planet}
        columns={[
          {
            key: "p",
            label: t("graha"),
            width: 145,
            render: (x: Json) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <Text weight="semibold">{T(x.planet)}</Text>
                {x.untenanted ? <Chip tone="mixed" label={t("kp_untenanted")} /> : null}
              </View>
            ),
          },
          { key: "nl", label: "Star Lord", width: 96, render: (x: Json) => T(x.star_lord) },
          { key: "slh", label: "Star Lord Houses", width: 128, render: (x: Json) => fmtHouses(x.star_lord_houses) },
          { key: "own", label: "Own + Occupied", width: 128, render: (x: Json) => fmtHouses(x.own_occupied ?? x.own_plus_occupied ?? x.owned_houses) },
          { key: "sig", label: "Signified Houses (A–D)", width: 155, render: (x: Json) => <Text weight="semibold">{fmtHouses(x.signified_houses)}</Text> },
        ]}
      />
    </View>
  );
}

function KpFourStepSection({ r }: { r: Json }) {
  const { t, T } = useI18n();
  const fmtStep = (step: Json) => (step ? `${T(step.lord)}: ${fmtHouses(step.houses)}` : "—");
  return (
    <View testID="kp-section-four_step">
      <H3>{t("kp_four_step")}</H3>
      {(r.four_step ?? []).map((f: Json) => (
        <Block
          key={f.planet}
          tone={f.untenanted ? "mixed" : "accent"}
          title={T(f.planet)}
          right={f.untenanted ? <Chip tone="mixed" label={t("kp_untenanted")} /> : undefined}
        >
          <LabelLine label="Step 1">{fmtStep(f.step_1)}</LabelLine>
          <LabelLine label="Step 2">{fmtStep(f.step_2)}</LabelLine>
          <LabelLine label="Step 3">{fmtStep(f.step_3)}</LabelLine>
          <LabelLine label="Step 4">{fmtStep(f.step_4)}</LabelLine>
          <Note>{t("all")}: {fmtHouses(f.all_houses)}</Note>
        </Block>
      ))}
    </View>
  );
}

function KpInterlinksSection({ r }: { r: Json }) {
  const { t, T } = useI18n();
  const [mode, setMode] = useState<"both" | "sub" | "subsub">("both");
  return (
    <View testID="kp-section-interlinks">
      <SegmentedControl
        testID="kp-interlink-mode"
        value={mode}
        onChange={setMode}
        segments={[
          { value: "both", label: t("chart_all") || "Both" },
          { value: "sub", label: t("kp_sub_lord") || "SUB" },
          { value: "subsub", label: t("kp_sub_sub_lord") || "SUB-SUB" },
        ]}
      />
      {(mode === "both" || mode === "sub") && (
        <>
          <H3>{t("kp_interlink_sub")}</H3>
          {(r.cuspal_interlink_sub ?? []).map((x: Json) => (
            <Block
              key={`sub-${x.house}`}
              tone={interlinkTone(x.verdict)}
              title={`${t("house")} ${x.house} · ${T(x.sign)}`}
              right={x.verdict ? <Chip tone={interlinkTone(x.verdict)} label={humanize(x.verdict)} /> : undefined}
            >
              <LabelLine label={t("kp_sub_lord")}>{`${T(x.sub_lord)} → ${T(x.sub_star_lord)} (${fmtHouses(x.involvement)})`}</LabelLine>
              <LabelLine label={t("kp_sub_sub_lord")}>{`${T(x.sub_sub_lord)} (${fmtHouses(x.commitment)})`}</LabelLine>
              <Note>{t("all")}: {fmtHouses(x.combined)}</Note>
            </Block>
          ))}
        </>
      )}

      {(mode === "both" || mode === "subsub") && (
        <>
          <H3>{t("kp_interlink_sub_sub")}</H3>
          {(r.cuspal_interlink_sub_sub ?? []).map((x: Json) => (
            <Block
              key={`subsub-${x.house}`}
              tone={interlinkTone(x.verdict)}
              title={`${t("house")} ${x.house}`}
              right={x.verdict ? <Chip tone={interlinkTone(x.verdict)} label={humanize(x.verdict)} /> : undefined}
            >
              <LabelLine label={t("kp_sub_lord")}>{`${T(x.sub_lord)} (${fmtHouses(x.sub_houses)})`}</LabelLine>
              <LabelLine label={t("kp_sub_sub_lord")}>{`${T(x.sub_sub_lord)} (${fmtHouses(x.sub_sub_houses)})`}</LabelLine>
              <LabelLine label={`${t("kp_sub_sub_lord")} ${t("kp_star_lord")}`}>{`${T(x.cssl_star_lord)} (${fmtHouses(x.cssl_star_houses)})`}</LabelLine>
              <Note>{t("all")}: {fmtHouses(x.final_houses)}</Note>
            </Block>
          ))}
        </>
      )}
    </View>
  );
}

function KpNadiSection({ r }: { r: Json }) {
  const { t, T } = useI18n();
  const [viewMode, setViewMode] = useState<"both" | "view1" | "view2">("both");
  const nadi = r.nadi ?? {};
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");
  return (
    <View testID="kp-section-nadi">
      <SegmentedControl
        testID="kp-nadi-mode"
        value={viewMode}
        onChange={setViewMode}
        segments={[
          { value: "both", label: t("chart_all") || "Both" },
          { value: "view1", label: "View 1" },
          { value: "view2", label: "View 2" },
        ]}
      />
      {(viewMode === "both" || viewMode === "view1") && (
        <>
          <H3>{t("kp_nadi_view1")}</H3>
          {(nadi.view1 ?? []).map((x: Json) => (
            <Block
              key={x.planet}
              tone={x.untenanted ? "mixed" : "neutral"}
              title={`${T(x.planet)}${x.retrograde ? " (R)" : ""}`}
              right={x.untenanted ? <Chip tone="mixed" label={t("kp_untenanted")} /> : undefined}
            >
              <LabelLine label="PL">{`${T(x.line_pl?.lord)} (${fmtHouses(x.line_pl?.houses)})`}</LabelLine>
              <LabelLine label="NL">{`${T(x.line_nl?.lord)} (${fmtHouses(x.line_nl?.houses)})`}</LabelLine>
              <LabelLine label="SL">{`${T(x.line_sl?.lord)} (${fmtHouses(x.line_sl?.houses)})`}</LabelLine>
              <Note>Strong: {fmtHouses(x.strong_houses)} · Supporting: {fmtHouses(x.supporting_houses)}</Note>
            </Block>
          ))}
        </>
      )}

      {(viewMode === "both" || viewMode === "view2") && (
        <>
          <H3>{t("kp_nadi_view2")}</H3>
          <DataTable
            scroll
            rows={nadi.view2_houses ?? []}
            rowKey={(x: Json) => String(x.house)}
            columns={[
              { key: "h", label: t("house"), width: 56, render: (x: Json) => <Text weight="semibold">{x.house}</Text> },
              { key: "sl", label: t("kp_sub_lord"), width: 84, render: (x: Json) => T(x.cusp_sub_lord) },
              { key: "st", label: "Strong", width: 150, render: (x: Json) => fmtPlanets(x.strong_planets) },
              { key: "sb", label: "Sub", width: 150, render: (x: Json) => fmtPlanets(x.sub_level_planets) },
              { key: "all", label: t("all"), width: 180, render: (x: Json) => fmtPlanets(x.all_planets) },
            ]}
          />
        </>
      )}
    </View>
  );
}

const ROMAN_HOUSES = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export const KpAspectsSection = memo(function KpAspectsSection({ r, testID = "kp-section-aspects" }: { r: Json; testID?: string }) {
  const { t, T } = useI18n();
  const aspects = r.cusp_aspects ?? {};
  return (
    <View testID={testID}>
      <DataTable
        scroll
        rows={aspects.by_cusp ?? []}
        rowKey={(c: Json) => String(c.house)}
        columns={[
          { key: "h", label: t("house"), width: 76, render: (c: Json) => `${ROMAN_HOUSES[(Number(c.house) || 1) - 1] ?? c.house} (${c.house})` },
          { key: "sd", label: "Sign & Degree", width: 145, render: (c: Json) => `${T(c.sign)} ${c.degree}` },
          { key: "sl", label: "Sub Lord", width: 88, render: (c: Json) => T(c.sub_lord) },
          {
            key: "orb",
            label: "Krishnamurti Paddhati Orb Aspects (0°/60°/90°/120°/180°)",
            width: 320,
            render: (c: Json) =>
              (c.orb_aspects ?? []).length > 0 ? (
                <Chips>
                  {c.orb_aspects.map((a: Json, i: number) => (
                    <Chip key={i} tone={rateTone(a.nature)} label={`${T(a.planet)} ${a.aspect} ${a.angle != null ? `${a.angle}° ` : ""}(${a.orb_dms})`} />
                  ))}
                </Chips>
              ) : "—",
          },
          {
            key: "vd",
            label: "Vedic Graha Drishti",
            width: 180,
            render: (c: Json) =>
              (c.vedic_drishti ?? []).length > 0
                ? c.vedic_drishti.map((v: Json) => `${T(v.planet)} (${v.aspect_house ?? v.from_house}th)`).join(", ")
                : "—",
          },
        ]}
      />
    </View>
  );
});

function KpTodaySnapshot({ data, natalKp }: { data: Json; natalKp?: Json }) {
  const { t, T, abbr, lang } = useI18n();
  const s = useStyles();
  const chartStyle = usePreferences((st) => st.chartStyle);
  const [chartMode, setChartMode] = useState<"today_cusp" | "natal_transit" | "today_rashi">("today_cusp");
  const dasha = data?.dasha ?? {};
  const summary = data?.summary ?? {};
  const moon = summary.moon_transit;
  const rp = data?.ruling_planets ?? {};
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");
  const mark = lang === "en" ? "ᴿ" : "(व)";
  const signShort = (name: string) => (lang === "en" ? name.slice(0, 3) : T(name));

  const todayAscIdx = Math.max(0, ((Number(rp.ascendant?.sign_index ?? 1) - 1) + 12) % 12);
  const natalAscIdx = Math.max(0, ((Number(natalKp?.ascendant?.sign_index ?? rp.ascendant?.sign_index ?? 1) - 1) + 12) % 12);

  const comparisonChart = useMemo(() => {
    const transits = (data?.transits ?? []) as Json[];
    if (transits.length === 0) return null;
    if (chartMode === "today_rashi" || chartMode === "today_cusp") {
      const bySign: string[][] = Array.from({ length: 12 }, () => []);
      for (const tr of transits) {
        const idx = chartMode === "today_cusp"
          ? (todayAscIdx + Number(tr.today_house ?? tr.house ?? tr.natal_house ?? 1) - 1 + 12) % 12
          : Math.max(0, ((Number(tr.sign_index ?? 1) - 1) + 12) % 12);
        bySign[idx].push(`${abbr(tr.planet)}${tr.retrograde ? mark : ""}`);
      }
      return { lagna: todayAscIdx, bySign, centre: chartMode === "today_cusp" ? "KP" : "D1" };
    }
    const bySign: string[][] = Array.from({ length: 12 }, () => []);
    for (const p of (natalKp?.planets ?? []) as Json[]) {
      const idx = (natalAscIdx + Number(p.house ?? 1) - 1 + 12) % 12;
      bySign[idx].push(abbr(p.planet));
    }
    for (const tr of transits) {
      const idx = (natalAscIdx + Number(tr.natal_house ?? 1) - 1 + 12) % 12;
      bySign[idx].push(`•${abbr(tr.planet)}`);
    }
    return { lagna: natalAscIdx, bySign, centre: "N+T" };
  }, [data?.transits, chartMode, todayAscIdx, natalAscIdx, natalKp?.planets, abbr, mark]);

  return (
    <>
      {comparisonChart && (
        <Card title={t("kp_today")}>
          <SegmentedControl
            testID="kp-today-chart-mode"
            value={chartMode}
            onChange={setChartMode}
            scroll
            segments={[
              { value: "today_cusp", label: lang === "hi" ? "आज का KP चक्र" : "Today KP Cusp" },
              { value: "natal_transit", label: lang === "hi" ? "जन्म + गोचर" : "Natal + Transit" },
              { value: "today_rashi", label: lang === "hi" ? "आज की राशि" : "Today Rashi" },
            ]}
          />
          <View style={s.chartGap} />
          <KundliChart
            testID="kp-today-chart"
            variant={chartStyle}
            lagna={comparisonChart.lagna}
            ascLabel={t("asc")}
            centreLabel={comparisonChart.centre}
            signLabel={signShort}
            bySign={comparisonChart.bySign}
          />
        </Card>
      )}
      {dasha.current ? (
        <Block tone="accent" title={t("running_now")} right={<Text variant="small">{data.at ?? ""}</Text>}>
          <Text weight="semibold">
            {dasha.current.map(T).join(" / ")}{dasha.sookshma ? ` / ${T(dasha.sookshma)}` : ""}
          </Text>
          {(dasha.lords_detail ?? []).map((l: Json) => (
            <LabelLine key={l.level} label={l.level}>{`${T(l.planet)} → ${fmtHouses(l.houses)}`}</LabelLine>
          ))}
          <Note>{t("kp_focus_houses")}: {fmtHouses(dasha.active_houses)}</Note>
        </Block>
      ) : null}

      <StatRow>
        <Stat label={t("kp_dasha_rp_sync")} value={fmtPlanets(summary.dasha_rp_matches)} />
        <Stat label={t("kp_focus_houses")} value={fmtHouses(summary.focus_houses)} />
        {moon ? (
          <Stat
            label={t("transit_moon")}
            value={`${T(moon.sign)} · H${moon.natal_house}`}
          >
            <Text variant="small">{`${T(moon.nakshatra)} (${T(moon.star_lord)} / ${T(moon.sub_lord)})`}</Text>
          </Stat>
        ) : null}
      </StatRow>

      <RulingPlanetsCard rps={data?.ruling_planets} />

      <H3>{t("transits_today")}</H3>
      <DataTable
        scroll
        rows={data?.transits ?? []}
        rowKey={(x: Json) => x.planet}
        columns={[
          { key: "p", label: t("graha"), width: 96, render: (x: Json) => <Text weight="semibold">{T(x.planet)}{x.retrograde ? " (R)" : ""}</Text> },
          { key: "h", label: t("house"), width: 56, render: (x: Json) => String(x.natal_house) },
          { key: "s", label: t("sign"), width: 120, render: (x: Json) => `${T(x.sign)} ${x.degree_in_sign}` },
          { key: "n", label: t("nakshatra"), width: 120, render: (x: Json) => `${T(x.nakshatra)} (${x.pada})` },
          { key: "nl", label: t("kp_star_lord"), width: 84, render: (x: Json) => T(x.star_lord) },
          { key: "sl", label: t("kp_sub_lord"), width: 84, render: (x: Json) => T(x.sub_lord) },
          { key: "ssl", label: t("kp_sub_sub_lord") || "Sub-Sub Lord", width: 92, render: (x: Json) => T(x.sub_sub_lord) },
          {
            key: "sync",
            label: "RP / Dasha",
            width: 170,
            render: (x: Json) => (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                {x.nl_in_rp ? <Chip tone="accent" label="NL∈RP" /> : null}
                {x.sl_in_rp ? <Chip tone="good" label="SL∈RP" /> : null}
                {x.dasha_sync ? <Chip tone="mixed" label="Dasha" /> : null}
              </View>
            ),
          },
        ]}
      />
    </>
  );
}

function KpTodaySection({ kundli, defaultToday, natalKp, active }: { kundli: Kundli; defaultToday: Json; natalKp?: Json; active: boolean }) {
  const { t, lang } = useI18n();
  const s = useStyles();
  const baseDay = todayIn(kundli.tz);
  const [day, setDay] = useState(baseDay);
  const [timeText, setTimeText] = useState("");
  const validDay = isValidDate(day);
  const validTime = !timeText || /^\d{2}:\d{2}$/.test(timeText);
  const useRemote = (day !== baseDay || !!timeText) && validDay && validTime;
  const customAt = timeText && validTime ? `${day}T${timeText}:00` : undefined;
  const remote = useKpToday<Json>(kundli, lang, day, active && useRemote, customAt);

  return (
    <View testID="kp-section-today">
      <View style={s.todayPickers}>
        <View style={{ flex: 1 }}>
          <DateField
            testID="kp-today-date"
            label={t("date")}
            value={day}
            onChange={setDay}
            error={validDay ? null : t("err_date_format")}
          />
        </View>
        <View style={{ width: 96 }}>
          <TextField
            testID="kp-today-time"
            label={t("time") || "Time"}
            value={timeText}
            onChangeText={setTimeText}
            placeholder="HH:MM"
            maxLength={5}
            error={validTime ? null : "HH:MM"}
          />
        </View>
        <View style={s.nowBtn}>
          <Button
            testID="kp-today-now"
            variant="secondary"
            label={t("now") || "Now"}
            onPress={() => {
              const nowStr = nowIn(kundli.tz);
              setDay(nowStr.slice(0, 10));
              setTimeText(nowStr.slice(11, 16));
            }}
          />
        </View>
      </View>
      {useRemote ? (
        <QueryView query={remote} skeleton={<SkeletonCards count={3} lines={4} />}>
          {(d) => <KpTodaySnapshot data={d} natalKp={natalKp} />}
        </QueryView>
      ) : (
        <KpTodaySnapshot data={defaultToday} natalKp={natalKp} />
      )}
    </View>
  );
}

export function KpTab({ kundli, chart: chartProp }: { kundli: Kundli; chart?: Chart }) {
  const { t, lang } = useI18n();
  const s = useStyles();
  const [sub, setSub] = useState<KpSectionKey>("planets");
  const kp = useKpReport<Json>(kundli, lang, true);
  const { busyAction, exportError, printReport, downloadPdf } = useReportExport(`kp:${lang}`);

  const canExport = kp.isSuccess && !kp.isPending && !kp.isError && !kp.isPlaceholderData && !!kp.data;
  const exportInput = {
    key: "kp" as const,
    title: t("tab_kp"),
    kundli,
    data: kp.data,
    chart: chartProp,
    year: new Date().getFullYear(),
  };

  return (
    <View testID="kp-tab">
      <View style={s.head}>
        <H2>{t("tab_kp")}</H2>
        {canExport ? (
          <View style={s.exportRow} testID="kp-export-actions">
            <Button
              size="sm"
              variant="secondary"
              icon="print-outline"
              label={t("kp_print_pdf")}
              loading={busyAction === "print"}
              disabled={busyAction !== null}
              onPress={() => void printReport(exportInput)}
              testID="kp-print"
            />
            <Button
              size="sm"
              variant="secondary"
              icon="download-outline"
              label={t("report_download_pdf")}
              loading={busyAction === "pdf"}
              disabled={busyAction !== null}
              onPress={() => void downloadPdf(exportInput)}
              testID="kp-download-pdf"
            />
          </View>
        ) : null}
      </View>
      <InlineError message={exportError} />

      <QueryView query={kp} skeleton={<SkeletonCards count={4} lines={4} />}>
        {(r) => (
          <>
            <SegmentedControl<KpSectionKey>
              scroll
              testID="kp-sub"
              value={sub}
              onChange={setSub}
              segments={KP_SECTIONS.map((sec) => ({ value: sec.key, label: t(sec.label) }))}
            />
            <FadeSwitch id={sub}>
              {sub === "planets" && <KpPlanetsCuspsSection r={r} />}
              {sub === "significators" && <KpSignificatorsSection r={r} />}
              {sub === "four_step" && <KpFourStepSection r={r} />}
              {sub === "interlinks" && <KpInterlinksSection r={r} />}
              {sub === "nadi" && <KpNadiSection r={r} />}
              {sub === "aspects" && <KpAspectsSection r={r} />}
              {sub === "today" && <KpTodaySection kundli={kundli} defaultToday={r.today} natalKp={r} active={sub === "today"} />}
            </FadeSwitch>
          </>
        )}
      </QueryView>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  head: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, marginBottom: spacing.xs },
  exportRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  cellStack: { gap: 4 },
  chipsInline: { flexDirection: "row", flexWrap: "wrap", gap: 4, alignItems: "center" },
  chartGap: { height: 10 },
  todayPickers: { flexDirection: "row", alignItems: "flex-start", gap: spacing.xs },
  nowBtn: { marginTop: 22 },
}));
