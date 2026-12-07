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
import { memo, useState } from "react";
import { View } from "react-native";
import { DateField } from "@/components/form/DateField";
import { Block, Chips, H2, H3, LabelLine, Note, rateTone, type Json } from "@/components/reports/parts";
import {
  Button, Chip, DataTable, FadeSwitch, InlineError, QueryView, SegmentedControl, SkeletonCards, Stat, StatRow, Text,
} from "@/components/ui";
import { todayIn } from "@/domain/birth";
import { isValidDate } from "@/domain/birthForm";
import { humanize } from "@/domain/format";
import type { Tone } from "@/domain/tone";
import { useKpReport, useKpToday } from "@/hooks/useAstro";
import { useReportExport } from "@/hooks/useReportExport";
import { useI18n } from "@/i18n/I18nProvider";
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
  const { t, T } = useI18n();
  const s = useStyles();
  const asc = r.ascendant ?? {};
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");

  return (
    <View testID="kp-section-planets">
      <StatRow>
        <Stat label={t("ayanamsa")} value={`${humanize(r.ayanamsa?.name ?? "krishnamurti")} (${r.ayanamsa?.dms ?? ""})`} />
        <Stat label={t("lagna")} value={`${T(asc.sign)} ${asc.degree_in_sign ?? ""}`.trim()} />
        <Stat label={t("kp_star_lord")} value={T(asc.star_lord)} />
        <Stat label={t("kp_sub_lord")} value={T(asc.sub_lord)} />
        <Stat label={t("kp_sub_sub_lord")} value={T(asc.sub_sub_lord)} />
      </StatRow>

      <H3>{t("kp_planets")}</H3>
      <DataTable
        scroll
        rows={r.planets ?? []}
        rowKey={(x: Json) => x.planet}
        columns={[
          {
            key: "p",
            label: t("graha"),
            width: 112,
            render: (x: Json) => (
              <View style={s.cellStack}>
                <Text weight="semibold">{T(x.planet)}{x.retrograde ? " (R)" : ""}</Text>
                {x.untenanted ? <Chip tone="mixed" label={t("kp_untenanted")} /> : null}
              </View>
            ),
          },
          { key: "h", label: t("house"), width: 56, render: (x: Json) => `${x.house} (${fmtHouses(x.owned_houses)})` },
          { key: "s", label: t("sign"), width: 92, render: (x: Json) => T(x.sign) },
          { key: "d", label: t("degree"), width: 88, render: (x: Json) => x.degree_in_sign },
          { key: "n", label: t("nakshatra"), width: 120, render: (x: Json) => `${T(x.nakshatra)} (${x.pada})` },
          { key: "sl", label: t("kp_sign_lord"), width: 84, render: (x: Json) => T(x.sign_lord) },
          { key: "nl", label: t("kp_star_lord"), width: 84, render: (x: Json) => T(x.star_lord) },
          { key: "sub", label: t("kp_sub_lord"), width: 84, render: (x: Json) => T(x.sub_lord) },
          { key: "ssl", label: t("kp_sub_sub_lord"), width: 92, render: (x: Json) => T(x.sub_sub_lord) },
        ]}
      />

      <H3>{t("kp_cusps")}</H3>
      <DataTable
        scroll
        rows={r.cusps ?? []}
        rowKey={(c: Json) => String(c.house)}
        columns={[
          { key: "h", label: t("house"), width: 56, render: (c: Json) => <Text weight="semibold">{c.house}</Text> },
          { key: "s", label: t("sign"), width: 92, render: (c: Json) => T(c.sign) },
          { key: "d", label: t("degree"), width: 88, render: (c: Json) => c.degree_in_sign },
          { key: "n", label: t("nakshatra"), width: 120, render: (c: Json) => `${T(c.nakshatra)} (${c.pada})` },
          { key: "sl", label: t("kp_sign_lord"), width: 84, render: (c: Json) => T(c.sign_lord) },
          { key: "nl", label: t("kp_star_lord"), width: 84, render: (c: Json) => T(c.star_lord) },
          { key: "sub", label: t("kp_sub_lord"), width: 84, render: (c: Json) => T(c.sub_lord) },
          { key: "ssl", label: t("kp_sub_sub_lord"), width: 92, render: (c: Json) => T(c.sub_sub_lord) },
          { key: "o", label: t("occupants"), width: 112, render: (c: Json) => fmtPlanets(c.planets) },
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
          { key: "p", label: t("graha"), width: 92, render: (x: Json) => <Text weight="semibold">{T(x.planet)}</Text> },
          { key: "h", label: t("house"), width: 64, render: (x: Json) => String(x.house) },
          { key: "nl", label: t("kp_star_lord"), width: 120, render: (x: Json) => `${T(x.star_lord)} (${fmtHouses(x.star_lord_houses)})` },
          { key: "sl", label: t("kp_sub_lord"), width: 84, render: (x: Json) => T(x.sub_lord) },
          { key: "sig", label: t("kp_focus_houses"), width: 140, render: (x: Json) => fmtHouses(x.signified_houses) },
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
  return (
    <View testID="kp-section-interlinks">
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
    </View>
  );
}

function KpNadiSection({ r }: { r: Json }) {
  const { t, T } = useI18n();
  const nadi = r.nadi ?? {};
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");
  return (
    <View testID="kp-section-nadi">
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
    </View>
  );
}

export const KpAspectsSection = memo(function KpAspectsSection({ r, testID = "kp-section-aspects" }: { r: Json; testID?: string }) {
  const { t, T } = useI18n();
  const aspects = r.cusp_aspects ?? {};
  return (
    <View testID={testID}>
      <H3>{t("kp_notable_hits")}</H3>
      <DataTable
        scroll
        rows={aspects.hits ?? []}
        rowKey={(h: Json, i: number) => `${h.cusp}-${h.planet}-${i}`}
        columns={[
          { key: "c", label: t("house"), width: 96, render: (h: Json) => `${h.cusp} (${T(h.cusp_sign)})` },
          { key: "p", label: t("graha"), width: 100, render: (h: Json) => `${T(h.planet)} (H${h.planet_house})` },
          { key: "a", label: t("kp_orb_aspects"), width: 112, render: (h: Json) => `${h.aspect} (${h.angle}°)` },
          { key: "o", label: "Orb", width: 84, render: (h: Json) => h.orb_dms },
          { key: "n", label: t("severity"), width: 96, render: (h: Json) => <Chip tone={rateTone(h.nature)} label={humanize(h.nature)} /> },
        ]}
      />

      <H3>{t("kp_cusp_aspects")}</H3>
      {(aspects.by_cusp ?? []).map((c: Json) => (
        <Block key={c.house} tone="neutral" title={`${t("house")} ${c.house} · ${T(c.sign)} (${c.degree})`} right={<Text variant="small">{T(c.sub_lord)}</Text>}>
          {(c.orb_aspects ?? []).length > 0 ? (
            <Chips>
              {c.orb_aspects.map((a: Json, i: number) => (
                <Chip key={i} tone={rateTone(a.nature)} label={`${T(a.planet)} ${a.aspect} (${a.orb_dms})`} />
              ))}
            </Chips>
          ) : null}
          {(c.vedic_drishti ?? []).length > 0 ? (
            <LabelLine label={t("kp_vedic_drishti")}>
              {c.vedic_drishti.map((v: Json) => `${T(v.planet)} (H${v.from_house})`).join(", ")}
            </LabelLine>
          ) : null}
          {!(c.orb_aspects?.length || c.vedic_drishti?.length) ? <Note>{t("none")}</Note> : null}
        </Block>
      ))}
    </View>
  );
});

function KpTodaySnapshot({ data }: { data: Json }) {
  const { t, T } = useI18n();
  const s = useStyles();
  const dasha = data?.dasha ?? {};
  const summary = data?.summary ?? {};
  const moon = summary.moon_transit;
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map(T).join(", ") : "—");
  return (
    <>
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
          {
            key: "sync",
            label: "RP / Dasha",
            width: 170,
            render: (x: Json) => (
              <View style={s.chipsInline}>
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

function KpTodaySection({ kundli, defaultToday, active }: { kundli: Kundli; defaultToday: Json; active: boolean }) {
  const { t, lang } = useI18n();
  const baseDay = todayIn(kundli.tz);
  const [day, setDay] = useState(baseDay);
  const validDay = isValidDate(day);
  const useRemote = day !== baseDay && validDay;
  const remote = useKpToday<Json>(kundli, lang, day, active && useRemote);

  return (
    <View testID="kp-section-today">
      <DateField
        testID="kp-today-date"
        label={t("date")}
        value={day}
        onChange={setDay}
        error={validDay ? null : t("err_date_format")}
      />
      {useRemote ? (
        <QueryView query={remote} skeleton={<SkeletonCards count={3} lines={4} />}>
          {(d) => <KpTodaySnapshot data={d} />}
        </QueryView>
      ) : (
        <KpTodaySnapshot data={defaultToday} />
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
              {sub === "today" && <KpTodaySection kundli={kundli} defaultToday={r.today} active={sub === "today"} />}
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
  chipsInline: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
}));
