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
import { TimeField12 } from "@/components/form/TimeField12";
import { KundliChart } from "@/components/kundli/KundliChart";
import { Chips, H2, H3, rateTone, type Json } from "@/components/reports/parts";
import {
  Button, Card, Chip, DataTable, FadeSwitch, InlineError, QueryView, SegmentedControl, SkeletonCards, Stat, StatRow,
  Text,
} from "@/components/ui";
import { nowIn } from "@/domain/birth";
import { isValidDate } from "@/domain/birthForm";
import { to12h, to24h, type Meridiem } from "@/domain/time12";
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

const ROMAN_HOUSES = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

const fmtHouses = (hs?: number[]) => (hs?.length ? hs.join(", ") : "—");
const interlinkTone = (verdict?: string): Tone =>
  verdict === "favorable" || verdict === "good"
    ? "good"
    : verdict === "challenging" || verdict === "bad"
      ? "bad"
      : verdict
        ? "mixed"
        : "neutral";

function KpPlanetsCuspsSection({ r }: { r: Json }) {
  const { t, T, abbr, lang } = useI18n();
  const s = useStyles();
  const chartStyle = usePreferences((st) => st.chartStyle);
  const setChartStyle = usePreferences((st) => st.setChartStyle);
  const asc = r.ascendant ?? {};
  const cusps = (r.cusps ?? []) as Json[];
  const cuspByHouse = (h: number) => cusps.find((c) => Number(c.house) === h);
  const fmtCuspSub = (c?: Json) => (c?.sub_lord ? `${T(c.sub_lord)} → ${T(c.sub_sub_lord)}` : "—");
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

  const ascLords = [asc.sign_lord ?? asc.rashi_lord, asc.star_lord, asc.sub_lord]
    .filter(Boolean)
    .map((x: string) => T(x))
    .join(" / ");
  const ayanDeg = r.ayanamsa?.value != null ? `${Number(r.ayanamsa.value).toFixed(6)}°` : "";

  return (
    <View testID="kp-section-planets">
      <StatRow>
        <Stat label={t("kp_lagna_card")} value={`${T(asc.sign)} ${asc.degree_in_sign ?? ""}`.trim()}>
          {ascLords ? <Text variant="small">{ascLords}</Text> : null}
        </Stat>
        <Stat label={t("kp_ayanamsa_card")} value={r.ayanamsa?.dms ?? "—"}>
          {ayanDeg ? <Text variant="small">{ayanDeg}</Text> : null}
        </Stat>
        <Stat label={t("kp_cusp1_card")} value={fmtCuspSub(cuspByHouse(1))} />
        <Stat label={t("kp_cusp7_card")} value={fmtCuspSub(cuspByHouse(7))} />
        <Stat label={t("kp_cusp10_card")} value={fmtCuspSub(cuspByHouse(10))} />
      </StatRow>

      <SegmentedControl
        testID="kp-planets-chart-style"
        value={chartStyle}
        onChange={setChartStyle}
        segments={[
          { value: "north", label: t("north") },
          { value: "south", label: t("south") },
          { value: "east", label: t("east") },
        ]}
      />

      {(r.cusps?.length > 0 || r.planets?.length > 0) && (
        <>
          <Card title={t("kp_cusp_chart_title")}>
            <KundliChart
              testID="kp-cusp-chart"
              variant={chartStyle}
              lagna={lagnaIdx}
              ascLabel={t("asc")}
              centreLabel="KP"
              signLabel={signShort}
              bySign={cuspBySign}
            />
          </Card>

          <Card title={t("kp_rashi_chart_title")}>
            <KundliChart
              testID="kp-rashi-chart"
              variant={chartStyle}
              lagna={lagnaIdx}
              ascLabel={t("asc")}
              centreLabel="D1"
              signLabel={signShort}
              bySign={rashiBySign}
            />
          </Card>

          {shifts.length > 0 && (
            <View style={[s.chipsInline, { marginBottom: spacing.md }]} testID="kp-cusp-shifts">
              <Text variant="small" weight="semibold">{t("kp_cusp_shifts")}</Text>
              {shifts.map((sh) => (
                <Chip key={sh.planet} tone="mixed" label={`${T(sh.planet)}: H${sh.rashiH} → Cusp ${sh.cuspH}`} />
              ))}
            </View>
          )}
        </>
      )}

      <H3>{t("kp_planets")}</H3>
      <View testID="kp-planets-table">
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
                <View style={s.chipsInline}>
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
      </View>

      <H3>{t("kp_cusps")}</H3>
      <View testID="kp-cusps-table">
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
      </View>
    </View>
  );
}

function RulingPlanetsCard({ rps }: { rps: Json }) {
  const { t, T } = useI18n();
  const s = useStyles();
  if (!rps) return null;
  const strongSet = new Set<string>(rps.strong_rps ?? []);
  const fmtTriplet = (pt: Json) =>
    pt ? [pt.sign_lord ?? pt.rashi_lord, pt.star_lord, pt.sub_lord].filter(Boolean).map(T).join(" / ") : "—";
  const calcAt = String(rps.at ?? "").replace("T", " ").slice(0, 16) || "—";

  return (
    <View testID="kp-ruling-planets-card">
      <H3>{t("kp_ruling_planets")}</H3>
      <StatRow>
        <Stat label={t("kp_rp_day_lord")} value={T(rps.day_lord)} />
        <Stat label={t("kp_rp_moon")} value={fmtTriplet(rps.moon)} />
        <Stat label={t("kp_rp_asc")} value={fmtTriplet(rps.ascendant)} />
        <Stat label={t("kp_rp_calc_at")} value={calcAt} />
      </StatRow>
      <View style={[s.chipsInline, { marginBottom: spacing.md }]}>
        <Text variant="small">{t("kp_rp_combined")}</Text>
        {(rps.ruling_planets ?? []).map((rp: Json) => (
          <Chip
            key={rp.planet}
            tone={rp.retrograde ? "mixed" : strongSet.has(rp.planet) ? "good" : "accent"}
            label={`${T(rp.planet)} ×${rp.weight}${rp.retrograde ? " (R)" : ""}`}
          />
        ))}
      </View>
    </View>
  );
}

function KpSignificatorsSection({ r }: { r: Json }) {
  const { t, T } = useI18n();
  const s = useStyles();
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");
  return (
    <View testID="kp-section-significators">
      <RulingPlanetsCard rps={r.ruling_planets} />

      <H3>{t("kp_house_sig_grades")}</H3>
      <View testID="kp-house-significators-table">
        <DataTable
          scroll
          rows={r.house_significators ?? []}
          rowKey={(h: Json) => String(h.house)}
          columns={[
            { key: "h", label: t("house"), width: 120, render: (h: Json) => <Text weight="semibold">{`${h.house} (${T(h.sign)})`}</Text> },
            { key: "a", label: t("kp_sig_a"), width: 165, render: (h: Json) => fmtPlanets(h.level_a) },
            { key: "b", label: t("kp_sig_b"), width: 140, render: (h: Json) => fmtPlanets(h.level_b) },
            { key: "c", label: t("kp_sig_c"), width: 150, render: (h: Json) => fmtPlanets(h.level_c) },
            { key: "d", label: t("kp_sig_d"), width: 130, render: (h: Json) => fmtPlanets(h.level_d) },
            { key: "all", label: t("kp_sig_combined"), width: 220, render: (h: Json) => <Text weight="semibold">{fmtPlanets(h.significators)}</Text> },
          ]}
        />
      </View>

      <H3>{t("kp_planet_sig_agents")}</H3>
      <View testID="kp-planet-significators-table">
        <DataTable
          scroll
          rows={r.planet_significators ?? []}
          rowKey={(x: Json) => x.planet}
          columns={[
            {
              key: "p",
              label: t("graha"),
              width: 155,
              render: (x: Json) => (
                <View style={s.chipsInline}>
                  <Text weight="semibold">{T(x.planet)}</Text>
                  {x.untenanted ? <Chip tone="mixed" label={t("kp_untenanted")} /> : null}
                </View>
              ),
            },
            { key: "nl", label: t("kp_star_lord"), width: 96, render: (x: Json) => T(x.star_lord) },
            { key: "slh", label: "Star Lord Houses", width: 132, render: (x: Json) => fmtHouses(x.star_lord_houses) },
            { key: "own", label: "Own + Occupied", width: 132, render: (x: Json) => fmtHouses(x.own_occupied ?? x.own_plus_occupied ?? x.own_houses ?? x.owned_houses) },
            { key: "sig", label: "Signified Houses (A–D)", width: 165, render: (x: Json) => <Text weight="semibold">{fmtHouses(x.signified_houses)}</Text> },
          ]}
        />
      </View>

      {r.node_agents ? (
        <View testID="kp-node-agents-cards">
          <StatRow>
            {Object.entries<any>(r.node_agents).map(([node, ag]) => (
              <Stat
                key={node}
                label={`${T(node)} Agents`}
                value={fmtHouses(ag.represented_houses)}
              >
                <Text variant="small">
                  {`RL: ${T(ag.sign_lord)} · NL: ${T(ag.star_lord)} · Conjunct: ${fmtPlanets(ag.conjunct)} · Aspected: ${fmtPlanets(ag.aspected_by)}`}
                </Text>
              </Stat>
            ))}
          </StatRow>
        </View>
      ) : null}
    </View>
  );
}

function KpFourStepSection({ r }: { r: Json }) {
  const { t, T } = useI18n();
  const s = useStyles();
  const renderStep = (step: Json, boldHouses?: boolean) => {
    if (!step?.lord) return "—";
    return (
      <Text>
        {`${T(step.lord)}: `}
        <Text weight={boldHouses ? "semibold" : "regular"}>{fmtHouses(step.houses)}</Text>
      </Text>
    );
  };

  return (
    <View testID="kp-section-four_step">
      <H3>{t("kp_four_step")}</H3>
      <View testID="kp-four-step-table">
        <DataTable
          scroll
          rows={r.four_step ?? []}
          rowKey={(f: Json) => f.planet}
          columns={[
            {
              key: "p",
              label: t("graha"),
              width: 155,
              render: (f: Json) => (
                <View style={s.chipsInline}>
                  <Text weight="semibold">{T(f.planet)}</Text>
                  {f.untenanted ? <Chip tone="mixed" label={t("kp_untenanted")} /> : null}
                </View>
              ),
            },
            { key: "s1", label: t("kp_step_1"), width: 155, render: (f: Json) => renderStep(f.step_1, true) },
            { key: "s2", label: t("kp_step_2"), width: 165, render: (f: Json) => renderStep(f.step_2, true) },
            { key: "s3", label: t("kp_step_3"), width: 165, render: (f: Json) => renderStep(f.step_3, false) },
            { key: "s4", label: t("kp_step_4"), width: 165, render: (f: Json) => renderStep(f.step_4, false) },
            {
              key: "all",
              label: t("kp_step_all"),
              width: 165,
              render: (f: Json) => <Text weight="semibold">{fmtHouses(f.all_houses)}</Text>,
            },
          ]}
        />
      </View>
    </View>
  );
}

function KpInterlinksSection({ r }: { r: Json }) {
  const { t, T } = useI18n();
  const [mode, setMode] = useState<"both" | "sub" | "subsub">("both");
  const renderHouse = (house: number) => (
    <Text weight="semibold">{`${ROMAN_HOUSES[(Number(house) || 1) - 1] ?? house} (${house})`}</Text>
  );
  const renderPromise = (verdict?: string) =>
    verdict ? <Chip tone={interlinkTone(verdict)} label={verdict} /> : "—";

  return (
    <View testID="kp-section-interlinks">
      <H3>{t("kp_cuspal_interlinks")}</H3>
      <SegmentedControl
        testID="kp-interlink-mode"
        value={mode}
        onChange={setMode}
        scroll
        segments={[
          { value: "both", label: t("kp_nadi_both") },
          { value: "sub", label: "SUB" },
          { value: "subsub", label: "SUB - SUB" },
        ]}
      />
      {(mode === "both" || mode === "sub") && (
        <View testID="kp-interlink-sub-table">
          <H3>{t("kp_interlink_sub")}</H3>
          <DataTable
            scroll
            rows={r.cuspal_interlink_sub ?? []}
            rowKey={(x: Json) => `sub-${x.house}`}
            columns={[
              { key: "h", label: t("house"), width: 82, render: (x: Json) => renderHouse(x.house) },
              {
                key: "rnc",
                label: t("kp_interlink_rl_nl_csl"),
                width: 195,
                render: (x: Json) => (
                  <Text>
                    {`${T(x.sign_lord)} / ${T(x.star_lord)} / `}
                    <Text weight="semibold">{T(x.sub_lord)}</Text>
                  </Text>
                ),
              },
              {
                key: "inv",
                label: t("kp_interlink_involvement"),
                width: 195,
                render: (x: Json) => `${T(x.sub_star_lord)} → ${fmtHouses(x.involvement)}`,
              },
              { key: "sl", label: t("kp_interlink_sl_csl"), width: 96, render: (x: Json) => T(x.sub_sub_lord) },
              { key: "com", label: t("kp_interlink_commitment"), width: 145, render: (x: Json) => fmtHouses(x.commitment) },
              {
                key: "comb",
                label: t("kp_interlink_combined"),
                width: 175,
                render: (x: Json) => <Text weight="semibold">{fmtHouses(x.combined)}</Text>,
              },
              { key: "pr", label: t("kp_interlink_promise"), width: 118, render: (x: Json) => renderPromise(x.verdict) },
            ]}
          />
        </View>
      )}

      {(mode === "both" || mode === "subsub") && (
        <View testID="kp-interlink-subsub-table">
          <H3>{t("kp_interlink_sub_sub")}</H3>
          <DataTable
            scroll
            rows={r.cuspal_interlink_sub_sub ?? []}
            rowKey={(x: Json) => `subsub-${x.house}`}
            columns={[
              { key: "h", label: t("house"), width: 82, render: (x: Json) => renderHouse(x.house) },
              {
                key: "cc",
                label: t("kp_interlink_csl_cssl"),
                width: 155,
                render: (x: Json) => <Text weight="semibold">{`${T(x.sub_lord)} → ${T(x.sub_sub_lord)}`}</Text>,
              },
              { key: "nl", label: t("kp_interlink_nl_cssl"), width: 96, render: (x: Json) => T(x.cssl_star_lord) },
              { key: "ch", label: t("kp_interlink_csl_houses"), width: 125, render: (x: Json) => fmtHouses(x.sub_houses) },
              { key: "csh", label: t("kp_interlink_cssl_houses"), width: 125, render: (x: Json) => fmtHouses(x.sub_sub_houses) },
              { key: "nlh", label: t("kp_interlink_nl_cssl_houses"), width: 135, render: (x: Json) => fmtHouses(x.cssl_star_houses) },
              {
                key: "fin",
                label: t("kp_interlink_final"),
                width: 175,
                render: (x: Json) => <Text weight="semibold">{fmtHouses(x.final_houses)}</Text>,
              },
              { key: "pr", label: t("kp_interlink_promise"), width: 118, render: (x: Json) => renderPromise(x.verdict) },
            ]}
          />
        </View>
      )}
    </View>
  );
}

function KpNadiSection({ r }: { r: Json }) {
  const { t, T } = useI18n();
  const s = useStyles();
  const [viewMode, setViewMode] = useState<"both" | "view1" | "view2">("both");
  const nadi = r.nadi ?? {};
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");
  const renderLine = (line: Json, boldHouses?: boolean) => {
    if (!line?.lord) return "—";
    return (
      <Text>
        {`${T(line.lord)}: `}
        <Text weight={boldHouses ? "semibold" : "regular"}>{fmtHouses(line.houses)}</Text>
      </Text>
    );
  };

  return (
    <View testID="kp-section-nadi">
      <H3>{t("kp_nadi_title")}</H3>
      <SegmentedControl
        testID="kp-nadi-mode"
        value={viewMode}
        onChange={setViewMode}
        scroll
        segments={[
          { value: "view1", label: t("kp_nadi_view1") },
          { value: "view2", label: t("kp_nadi_view2") },
          { value: "both", label: t("kp_nadi_both") },
        ]}
      />
      {(viewMode === "both" || viewMode === "view1") && (
        <View testID="kp-nadi-view1-table">
          <H3>{t("kp_nadi_view1")}</H3>
          <DataTable
            scroll
            rows={nadi.view1 ?? []}
            rowKey={(x: Json) => x.planet}
            columns={[
              {
                key: "p",
                label: t("graha"),
                width: 165,
                render: (x: Json) => (
                  <View style={s.chipsInline}>
                    <Text weight="semibold">{T(x.planet)}</Text>
                    {x.retrograde ? <Chip tone="neutral" label="R" /> : null}
                    {x.untenanted ? <Chip tone="mixed" label={t("kp_untenanted")} /> : null}
                  </View>
                ),
              },
              { key: "pl", label: t("kp_nadi_line1"), width: 145, render: (x: Json) => renderLine(x.line_pl, true) },
              { key: "nl", label: t("kp_nadi_line2"), width: 165, render: (x: Json) => renderLine(x.line_nl, true) },
              { key: "sl", label: t("kp_nadi_line3"), width: 165, render: (x: Json) => renderLine(x.line_sl, false) },
              { key: "st", label: t("kp_nadi_strong_pl_nl"), width: 135, render: (x: Json) => fmtHouses(x.strong_houses) },
              {
                key: "comb",
                label: t("kp_nadi_combined"),
                width: 165,
                render: (x: Json) => (
                  <Text weight="semibold">{fmtHouses(x.combined ?? x.strong_houses)}</Text>
                ),
              },
            ]}
          />
        </View>
      )}

      {(viewMode === "both" || viewMode === "view2") && (
        <View testID="kp-nadi-view2-table">
          <H3>{t("kp_nadi_view2")}</H3>
          <DataTable
            scroll
            rows={nadi.view2_houses ?? []}
            rowKey={(x: Json) => String(x.house)}
            columns={[
              {
                key: "h",
                label: t("house"),
                width: 82,
                render: (x: Json) => (
                  <Text weight="semibold">{`${ROMAN_HOUSES[(Number(x.house) || 1) - 1] ?? x.house} (${x.house})`}</Text>
                ),
              },
              { key: "sl", label: t("kp_sub_lord"), width: 92, render: (x: Json) => <Text weight="semibold">{T(x.cusp_sub_lord)}</Text> },
              { key: "st", label: t("kp_nadi_strong_hit"), width: 220, render: (x: Json) => <Text weight="semibold">{fmtPlanets(x.strong_planets)}</Text> },
              { key: "sb", label: t("kp_nadi_sub_level"), width: 160, render: (x: Json) => fmtPlanets(x.sub_level_planets) },
              { key: "all", label: t("kp_nadi_all_planets"), width: 260, render: (x: Json) => fmtPlanets(x.all_planets) },
            ]}
          />
        </View>
      )}
    </View>
  );
}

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
  const setChartStyle = usePreferences((st) => st.setChartStyle);
  const [chartMode, setChartMode] = useState<"today_cusp" | "natal_transit" | "today_rashi">("today_cusp");
  const dasha = data?.dasha ?? {};
  const summary = data?.summary ?? {};
  const rp = data?.ruling_planets ?? {};
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");
  const mark = lang === "en" ? "ᴿ" : "(व)";
  const signShort = (name: string) => (lang === "en" ? name.slice(0, 3) : T(name));

  const natalAsc = natalKp?.ascendant ?? {};
  const rpAsc = rp.ascendant ?? {};
  const natalAscIdx = Math.max(0, ((Number(natalAsc.sign_index ?? rpAsc.sign_index ?? 1) - 1) + 12) % 12);
  const todayAscIdx = Math.max(0, ((Number(rpAsc.sign_index ?? 1) - 1) + 12) % 12);

  const formatAscSub = (ascObj: Json) => {
    if (!ascObj?.sign) return "";
    const lords = [ascObj.sign_lord ?? ascObj.rashi_lord, ascObj.star_lord, ascObj.sub_lord]
      .filter(Boolean)
      .map((x: string) => T(x))
      .join(" / ");
    return `${T(ascObj.sign)} ${ascObj.degree_in_sign ?? ""}${lords ? ` (${lords})` : ""}`.trim();
  };

  const natalCuspBySign = useMemo(() => {
    const bySign: string[][] = Array.from({ length: 12 }, () => []);
    for (const p of (natalKp?.planets ?? []) as Json[]) {
      const idx = (natalAscIdx + Number(p.house ?? 1) - 1 + 12) % 12;
      bySign[idx].push(`${abbr(p.planet)}${p.retrograde ? mark : ""}`);
    }
    return bySign;
  }, [natalKp?.planets, natalAscIdx, abbr, mark]);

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
    for (const tr of transits) {
      const idx = (natalAscIdx + Number(tr.natal_house ?? 1) - 1 + 12) % 12;
      bySign[idx].push(`${abbr(tr.planet)}${tr.retrograde ? mark : ""}`);
    }
    return { lagna: natalAscIdx, bySign, centre: "KP" };
  }, [data?.transits, chartMode, todayAscIdx, natalAscIdx, abbr, mark]);

  const runningLevels = [...(dasha.current ?? [])];
  if (dasha.sookshma && runningLevels[runningLevels.length - 1] !== dasha.sookshma) {
    runningLevels.push(dasha.sookshma);
  }

  const atText = String(data?.at ?? "").replace("T", " ").slice(0, 16);
  const rightChartTitle = chartMode === "today_cusp"
    ? `${t("kp_todays_chart_title")}${atText ? ` (${atText})` : ""}`
    : chartMode === "natal_transit"
      ? `${t("kp_transits_on_natal_cusps")}${atText ? ` (${atText})` : ""}`
      : `${t("kp_todays_rashi")}${atText ? ` (${atText})` : ""}`;
  const rightChartSub = chartMode === "natal_transit" ? formatAscSub(natalAsc) : formatAscSub(rpAsc);

  const renderLordCell = (lord?: string, inRp?: boolean, bold?: boolean) => (
    <View style={s.chipsInline}>
      <Text weight={bold ? "semibold" : "regular"}>{lord ? T(lord) : "—"}</Text>
      {inRp ? <Chip tone="good" label="RP" /> : null}
    </View>
  );

  return (
    <>
      <StatRow>
        <Stat label={t("kp_running_now")} value={runningLevels.length > 0 ? runningLevels.map(T).join(" / ") : "—"} />
        <Stat label={t("kp_active_dasha_houses")} value={fmtHouses(dasha.active_houses)} />
        <Stat label={t("kp_dasha_plus_rp_sync")} value={fmtPlanets(summary.dasha_rp_matches)} />
        <Stat label={t("kp_key_focus_houses")} value={fmtHouses(summary.focus_houses)} />
      </StatRow>

      <SegmentedControl
        testID="kp-today-chart-style"
        value={chartStyle}
        onChange={setChartStyle}
        segments={[
          { value: "north", label: t("north") },
          { value: "south", label: t("south") },
          { value: "east", label: t("east") },
        ]}
      />

      {comparisonChart && (
        <>
          <SegmentedControl
            testID="kp-today-chart-mode"
            value={chartMode}
            onChange={setChartMode}
            scroll
            segments={[
              { value: "today_cusp", label: t("kp_todays_kp_cusp") },
              { value: "natal_transit", label: t("kp_transits_on_natal_cusps") },
              { value: "today_rashi", label: t("kp_todays_rashi") },
            ]}
          />

          {(natalKp?.planets?.length > 0) && (
            <Card title={t("kp_cusp_chart_title")}>
              {formatAscSub(natalAsc) ? <Text variant="small" style={s.chartSub}>{formatAscSub(natalAsc)}</Text> : null}
              <KundliChart
                testID="kp-natal-cusp-chart"
                variant={chartStyle}
                lagna={natalAscIdx}
                ascLabel={t("asc")}
                centreLabel="KP"
                signLabel={signShort}
                bySign={natalCuspBySign}
              />
            </Card>
          )}

          <Card title={rightChartTitle}>
            {rightChartSub ? <Text variant="small" style={s.chartSub}>{rightChartSub}</Text> : null}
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
        </>
      )}

      {(dasha.lords_detail ?? []).length > 0 && (
        <View testID="kp-today-dasha-breakdown">
          <H3>{t("kp_dasha_breakdown")}</H3>
          <StatRow>
            {(dasha.lords_detail as Json[]).map((l) => (
              <Stat key={l.level} label={l.level} value={T(l.planet)}>
                <Text variant="small">{t("house")}: {fmtHouses(l.houses)}</Text>
              </Stat>
            ))}
          </StatRow>
        </View>
      )}

      <H3>{t("kp_transits_table_title")}</H3>
      <View testID="kp-today-transits-table">
        <DataTable
          scroll
          rows={data?.transits ?? []}
          rowKey={(x: Json) => x.planet}
          columns={[
            {
              key: "p",
              label: t("graha"),
              width: 112,
              render: (x: Json) => (
                <View style={s.chipsInline}>
                  <Text weight="semibold">{T(x.planet)}</Text>
                  {x.retrograde ? <Chip tone="neutral" label="R" /> : null}
                </View>
              ),
            },
            {
              key: "nh",
              label: t("kp_natal_house"),
              width: 155,
              render: (x: Json) => <Text weight="semibold">{String(x.natal_house)}</Text>,
            },
            {
              key: "th",
              label: t("kp_today_house"),
              width: 96,
              render: (x: Json) => <Text weight="semibold">{String(x.today_house ?? x.house ?? "—")}</Text>,
            },
            { key: "s", label: "Sign & Degree", width: 145, render: (x: Json) => `${T(x.sign)} ${x.degree_in_sign}` },
            { key: "n", label: t("nakshatra"), width: 145, render: (x: Json) => `${T(x.nakshatra)} (${x.pada})` },
            { key: "nl", label: t("kp_star_lord"), width: 120, render: (x: Json) => renderLordCell(x.star_lord, Boolean(x.nl_in_rp)) },
            { key: "sl", label: t("kp_sub_lord"), width: 120, render: (x: Json) => renderLordCell(x.sub_lord, Boolean(x.sl_in_rp), true) },
            { key: "ssl", label: t("kp_sub_sub_lord"), width: 112, render: (x: Json) => renderLordCell(x.sub_sub_lord, Boolean(x.ssl_in_rp)) },
            {
              key: "sync",
              label: "RP / Dasha Sync",
              width: 125,
              render: (x: Json) => (x.dasha_sync ? <Chip tone="accent" label="Active" /> : "—"),
            },
          ]}
        />
      </View>
    </>
  );
}

function KpTodaySection({ kundli, defaultToday, natalKp, active }: { kundli: Kundli; defaultToday: Json; natalKp?: Json; active: boolean }) {
  const { t, lang } = useI18n();
  const s = useStyles();
  const initNow = nowIn(kundli.tz);
  const initDay = initNow.slice(0, 10);
  const initTime12 = to12h(initNow.slice(11, 19));

  const [draftDay, setDraftDay] = useState(initDay);
  const [draftTime, setDraftTime] = useState(initTime12.time);
  const [draftMeridiem, setDraftMeridiem] = useState<Meridiem>(initTime12.meridiem);
  const [appliedDay, setAppliedDay] = useState(initDay);
  const [appliedTime24, setAppliedTime24] = useState<string | undefined>(undefined);

  const validDay = isValidDate(draftDay);
  const parsedTime24 = to24h(draftTime, draftMeridiem);
  const validTime = parsedTime24 !== null;
  const useRemote = appliedTime24 !== undefined || appliedDay !== initDay;
  const customAt = appliedTime24 ? `${appliedDay}T${appliedTime24.slice(0, 5)}:00` : undefined;
  const remote = useKpToday<Json>(kundli, lang, appliedDay, active && useRemote, customAt);

  const onUpdate = () => {
    if (!validDay || !parsedTime24) return;
    setAppliedDay(draftDay);
    setAppliedTime24(parsedTime24);
  };

  const onResetNow = () => {
    const nowStr = nowIn(kundli.tz);
    const d = nowStr.slice(0, 10);
    const t12 = to12h(nowStr.slice(11, 19));
    setDraftDay(d);
    setDraftTime(t12.time);
    setDraftMeridiem(t12.meridiem);
    setAppliedDay(d);
    setAppliedTime24(nowStr.slice(11, 19));
  };

  return (
    <View testID="kp-section-today">
      <H3>{t("kp_today_title")}</H3>
      <DateField
        testID="kp-today-date"
        label={t("date")}
        value={draftDay}
        onChange={setDraftDay}
        error={validDay ? null : t("err_date_format")}
      />
      <TimeField12
        testID="kp-today-time"
        label={t("time") || "Time"}
        time={draftTime}
        meridiem={draftMeridiem}
        onChange={(tm, mer) => {
          setDraftTime(tm);
          setDraftMeridiem(mer);
        }}
        error={validTime ? null : t("err_time_format") || "hh:mm"}
      />
      <View style={s.todayActions}>
        <Button
          testID="kp-today-update"
          variant="secondary"
          label={t("kp_update_today")}
          disabled={!validDay || !validTime}
          onPress={onUpdate}
        />
        <Button
          testID="kp-today-now"
          variant="ghost"
          label={t("now") || "Now"}
          onPress={onResetNow}
        />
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
  chartSub: { marginTop: -8, marginBottom: spacing.sm, opacity: 0.78 },
  todayActions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md },
}));
