import { useMemo, useState } from "react";
import { View } from "react-native";
import { KundliChart } from "@/components/kundli/KundliChart";
import { DashaTreeView } from "@/components/tabs/DashaTab";
import { SadeSatiTab } from "@/components/tabs/SadeSatiTab";
import { Chip, DataTable, IconButton, Stat, StatRow, Text } from "@/components/ui";
import { labelsBySign, placementsFor, signIndex, SIGNS } from "@/domain/chart";
import {
  evaluateKaalSarpParihara, evaluateMangalDoshaParihara, evaluateMatchParihara, type DoshaStatus,
} from "@/domain/doshaCancellations";
import {
  computeMoonSignReport, type AscendantReportData, type BrihatKundliData, type CareerHoroscopeData,
  type KeyPointsData, type LoveHoroscopeData, type NatureHoroscopeData, type PlanetConsiderationItem,
} from "@/domain/standaloneReports";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences } from "@/state/preferences";
import { makeStyles } from "@/theme";
import type { Chart } from "@/types/api";
import { Block, Bullets, Chips, Fold, H2, H3, LabelLine, Note, P, PlacementCard, RemedySet, verdictTone, type Json } from "./parts";
import { FullReport, HealthIndexReport, IshtDevataReport, LalKitabReport, YearlyReport } from "./ReportViews";

const NAK_LIST = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

const doshaStatusTone = (st: DoshaStatus): "good" | "mixed" | "bad" | "neutral" =>
  st === "none" || st === "cancelled" ? "good" : st === "reduced" ? "mixed" : "bad";

function ChartMini({ chart, kind, title, centre }: { chart?: Chart; kind: "D1" | "Chandra" | "D9" | "D10"; title: string; centre: string }) {
  const { t, T, abbr, lang } = useI18n();
  const chartStyle = usePreferences((s) => s.chartStyle);
  if (!chart) return null;
  if (kind === "D9" && !chart.vargas?.D9) return null;
  if (kind === "D10" && !chart.vargas?.D10) return null;
  const pl = placementsFor(chart, kind);
  const bySign = labelsBySign(pl.planets, abbr);
  const signShort = (s: string) => (lang === "en" ? s.slice(0, 3) : T(s));
  return (
    <Block title={title}>
      <KundliChart variant={chartStyle} lagna={pl.lagna} ascLabel={t("asc")} centreLabel={centre} signLabel={signShort} bySign={bySign} />
    </Block>
  );
}

function LifeAreaSummaryCard({ a }: { a: Json }) {
  const { t, T } = useI18n();
  if (!a) return null;
  const tone = verdictTone(a.verdict_key);
  return (
    <Block tone={tone} title={a.title ?? ""} right={a.verdict ? <Chip tone={tone} label={a.verdict} /> : undefined}>
      {a.house != null ? (
        <Note>
          {t("house")} {a.house} ({T(a.sign)}, {T(a.lord)}){a.varga ? ` · ${a.varga}` : ""}{a.karaka ? ` · ${T(a.karaka)}` : ""}
        </Note>
      ) : null}
      {a.summary ? <P>{a.summary}</P> : null}
      {Array.isArray(a.points) && a.points.length > 0 && (
        <Bullets items={a.points.map((p: Json) => (typeof p === "string" ? p : p.text))} />
      )}
      {Array.isArray(a.reasons) && a.reasons.length > 0 && <Bullets items={a.reasons} />}
      {a.lord_placement ? <PlacementCard pl={a.lord_placement} compact /> : null}
      {Array.isArray(a.periods) && a.periods.length > 0 && (
        <LabelLine label={t("periods")}>
          {a.periods.map((w: Json) => `${T(w.md)}–${T(w.ad)} (${String(w.start).slice(0, 7)} → ${String(w.end).slice(0, 7)})`).join(" · ")}
        </LabelLine>
      )}
      {a.remedy ? <Fold summary={`${t("remedies")} – ${T(a.lord)}`}><RemedySet fs={a.remedy} /></Fold> : null}
    </Block>
  );
}

// ---------- 1. Your Ascendant ----------
export function AscendantReport({ r: rawR, chart }: { r: AscendantReportData | Json; chart?: Chart }) {
  const { t, T } = useI18n();
  if (!("lagnaSign" in rawR && rawR.lagnaSign)) {
    const api = rawR as Json;
    const nak = api.nakshatra;
    const nakLabel = typeof nak === "object" && nak?.name ? `${T(nak.name)} (${nak.pada ?? 1})` : nak ? T(String(nak)) : "—";
    return (
      <View testID="ascendant-report">
        <StatRow>
          <Stat label={t("lagna")} value={`${T(api.sign ?? "—")} ${api.degree ?? ""}`.trim()}>
            <Text variant="small">{nakLabel}</Text>
          </Stat>
          <Stat label={t("lord")} value={T(api.lord ?? "—")}>
            {api.element ? <Text variant="small">{`${api.element} · ${api.quality ?? ""}`}</Text> : null}
          </Stat>
          <Stat label="D9 / D10 Lagna" value={`${T(api.d9_lagna ?? "—")} / ${T(api.d10_lagna ?? "—")}`} />
          <Stat label={t("lucky_colour_no")} value={String(api.lucky_colour ?? "—")}>
            {Array.isArray(api.lucky_numbers) ? <Text variant="small">{api.lucky_numbers.join(", ")}</Text> : null}
          </Stat>
        </StatRow>

        <Block tone="good" title={`${T(api.sign ?? "—")} ${t("lagna")}`}>
          <P>{api.summary ?? ""}</P>
        </Block>

        <ChartMini chart={chart} kind="D1" title={t("d1")} centre={T(api.sign ?? "D1")} />

        <H3>{`${t("asc_lord_placement")} (${T(api.lord ?? "—")})`}</H3>
        {api.lord_placement ? <PlacementCard pl={api.lord_placement} /> : null}

        {Array.isArray(api.first_house_occupants) && api.first_house_occupants.length > 0 && (
          <>
            <H3>{t("planets_in_1st")}</H3>
            {api.first_house_occupants.map((pl: Json) => (
              <PlacementCard key={pl.planet} pl={pl} compact />
            ))}
          </>
        )}

        {api.remedy ? (
          <Fold summary={`${t("remedies")} – ${T(api.lord ?? "")}`} open>
            <RemedySet fs={api.remedy} />
          </Fold>
        ) : null}
        {api.source ? <Note>{api.source}</Note> : null}
      </View>
    );
  }

  const r = rawR as AscendantReportData;
  return (
    <View testID="ascendant-report">
      <StatRow>
        <Stat label={t("lagna")} value={`${T(r.lagnaSign)} ${r.degree}`} />
        <Stat label={t("lord")} value={T(r.lord)} />
        <Stat label={t("nakshatra")} value={`${T(r.nakshatra)} (${r.pada})`} />
        <Stat label={t("av_sav")} value={`${r.savBindus} bindus`} />
      </StatRow>

      <H2>{t("rep_ascendant")}</H2>
      <Block tone="accent" title={`${T(r.lagnaSign)} · ${r.element} (${r.quality})`} right={<Chip tone="good" label={r.lifeStone} />}>
        <P>{r.description}</P>
        <LabelLine label={t("calc_varna")}>{`${r.varna} · ${t("calc_vashya")}: ${r.vashya}`}</LabelLine>
        <LabelLine label={t("career_sectors")}>{r.careerHints}</LabelLine>
        <LabelLine label={t("num_lucky_colors")}>{r.luckyColors}</LabelLine>
        <LabelLine label={t("num_lucky_days")}>{`${r.luckyDay} · ${r.luckyNumbers}`}</LabelLine>
        <LabelLine label={t("num_mantra")}>{r.mantra}</LabelLine>
      </Block>

      <H3>{t("asc_lord_placement")}</H3>
      <Block tone="neutral" title={`${T(r.lord)} · ${t("house")} ${r.lordHouse} (${T(r.lordSign)})`}>
        <P>{r.lordPlacementText}</P>
      </Block>
    </View>
  );
}

// ---------- 2. Your Moon Sign / Rasi Calculator ----------
export function MoonSignReport({ r: apiR, chart }: { r?: Json; chart?: Chart }) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const initialSignIdx = useMemo(() => {
    const signName = apiR?.sign ?? chart?.planets?.Moon?.sign ?? "Aries";
    return Math.max(0, signIndex(String(signName)));
  }, [apiR?.sign, chart?.planets?.Moon?.sign]);
  const [signIdx, setSignIdx] = useState<number>(initialSignIdx);
  const [userStepped, setUserStepped] = useState(false);

  const fallback = useMemo(
    () => (chart ? computeMoonSignReport(chart, lang, SIGNS[signIdx]) : null),
    [chart, lang, signIdx],
  );

  if (apiR && !userStepped) {
    const avk = (apiR.avakhada ?? {}) as Json;
    return (
      <View testID="moonsign-report">
        <StatRow>
          <Stat label={t("moon_sign")} value={`${T(apiR.sign ?? "—")} ${apiR.degree ?? ""}`.trim()}>
            <Text variant="small">{`${t("lord")}: ${T(apiR.lord ?? "—")}`}</Text>
          </Stat>
          <Stat label={t("nakshatra")} value={avk.nakshatra ? `${T(avk.nakshatra)} (${t("pada")} ${avk.pada ?? 1})` : "—"}>
            {avk.syllable_hi || avk.syllable_en ? <Text variant="small">{`${avk.syllable_hi ?? ""} (${avk.syllable_en ?? ""})`}</Text> : null}
          </Stat>
          <Stat label={t("paksha_element")} value={String(apiR.paksha ?? avk.moon_element ?? "—")}>
            <Text variant="small">{`${apiR.element ?? avk.moon_element ?? "—"} · ${apiR.quality ?? "—"}`}</Text>
          </Stat>
          <Stat label={t("avakhada")} value={`${avk.gana ?? "—"} · ${avk.nadi ?? "—"}`}>
            <Text variant="small">{`${avk.yoni ?? "—"} · ${avk.varna ?? "—"} · ${avk.vashya ?? "—"}`}</Text>
          </Stat>
        </StatRow>

        <Block
          tone="good"
          title={`${T(apiR.sign ?? "—")} ${t("moon_sign")}`}
          right={
            chart ? (
              <View style={s.rowBtns}>
                <IconButton testID="moon-rashi-prev" icon="chevron-back" size={28} label="Prev Rashi" onPress={() => { setUserStepped(true); setSignIdx((i) => (i + 11) % 12); }} />
                <IconButton testID="moon-rashi-next" icon="chevron-forward" size={28} label="Next Rashi" onPress={() => { setUserStepped(true); setSignIdx((i) => (i + 1) % 12); }} />
              </View>
            ) : undefined
          }
        >
          <P>{apiR.summary ?? ""}</P>
        </Block>

        <ChartMini chart={chart} kind="Chandra" title={`${t("chandra_chart")} (${T(apiR.sign ?? "")})`} centre={t("chandra_short")} />

        {apiR.sade_sati ? (
          <Chips>
            <Chip
              tone={apiR.sade_sati.sade_sati ? "bad" : "good"}
              label={`${t("sade_now")}: ${apiR.sade_sati.sade_sati ? `${t("yes")} · ${T(apiR.sade_sati.phase)}` : t("no")}`}
            />
          </Chips>
        ) : null}

        {apiR.moon_placement ? <PlacementCard pl={apiR.moon_placement} /> : null}
        {apiR.remedy ? (
          <Fold summary={`${t("remedies")} – ${T("Moon")}`}>
            <RemedySet fs={apiR.remedy} />
          </Fold>
        ) : null}
        {apiR.source ? <Note>{apiR.source}</Note> : null}
      </View>
    );
  }

  const r = fallback;
  if (!r) return null;

  return (
    <View testID="moonsign-report">
      <StatRow>
        <Stat label={t("moon_sign")} value={T(r.moonSign)} />
        <Stat label={t("lord")} value={T(r.lord)} />
        <Stat label={t("nakshatra")} value={r.nakshatra !== "—" ? `${T(r.nakshatra)} (${r.pada})` : "—"} />
        <Stat label={t("calc_tatva")} value={r.tatva} />
      </StatRow>

      <H2>{t("moon_rashi_calc")}</H2>
      <Block
        tone="accent"
        title={T(r.moonSign)}
        right={
          chart ? (
            <View style={s.rowBtns}>
              <IconButton testID="moon-rashi-prev" icon="chevron-back" size={28} label="Prev Rashi" onPress={() => { setUserStepped(true); setSignIdx((i) => (i + 11) % 12); }} />
              <IconButton testID="moon-rashi-next" icon="chevron-forward" size={28} label="Next Rashi" onPress={() => { setUserStepped(true); setSignIdx((i) => (i + 1) % 12); }} />
            </View>
          ) : undefined
        }
      >
        <P>{r.emotionalTraits}</P>
        <LabelLine label={t("calc_nama_akshara")}>{r.nameAlphabet}</LabelLine>
        <LabelLine label={t("calc_gana")}>{`${r.gana} · ${t("calc_nadi")}: ${r.nadi} · ${t("calc_yoni")}: ${r.yoni}`}</LabelLine>
        <LabelLine label={t("calc_varna")}>{`${r.varna} · ${t("calc_vashya")}: ${r.vashya} · ${t("calc_paya")}: ${r.paya}`}</LabelLine>
        <LabelLine label={t("career_sectors")}>{r.careerHints}</LabelLine>
        <LabelLine label={t("num_lucky_colors")}>{r.luckyColors}</LabelLine>
        <LabelLine label={t("num_lucky_days")}>{`${r.luckyDay} · ${r.luckyNumbers}`}</LabelLine>
        <Note>{r.pearlAdvice}</Note>
      </Block>
    </View>
  );
}

// ---------- 3. Love Horoscope ----------
export function LoveHoroscopeReport({ r: rawR, chart }: { r: LoveHoroscopeData | Json; chart?: Chart }) {
  const { t, T, lang } = useI18n();
  if (!("venusHouse" in rawR && rawR.venusSign)) {
    const api = rawR as Json;
    const m = api.manglik ?? {};
    return (
      <View testID="love-horoscope-report">
        {api.note ? <Note>{api.note}</Note> : null}
        <StatRow>
          <Stat label={t("upapada_lagna")} value={`${T(api.upapada?.sign ?? "—")}${api.upapada?.house ? ` (${t("house")} ${api.upapada.house})` : ""}`} />
          <Stat label={t("darakaraka_label")} value={T(api.darakaraka?.planet ?? "—")} />
          <Stat label={`D9 7th ${t("sign")}`} value={T(api.d9_7th_sign ?? "—")} />
          <Stat
            label={t("manglik")}
            value={m.present ? t("yes") : m.cancelled ? t("cancelled") : t("no")}
          />
        </StatRow>

        {m.cancelled && Array.isArray(m.cancellations) && m.cancellations.length > 0 && (
          <Block tone="good" title={`${t("manglik")} — ${t("parihara_title")}`}>
            <Bullets
              items={m.cancellations.map((c: Json) => {
                if (typeof c === "string") return c;
                const ck = `cancel_${c.id}`;
                return t(ck) !== ck ? t(ck) : (lang === "hi" ? c.hi : c.en);
              })}
            />
          </Block>
        )}

        {api.area ? <LifeAreaSummaryCard a={api.area} /> : null}
        <ChartMini chart={chart} kind="D9" title={t("d9")} centre="D9" />

        <H3>{t("romance_marriage_venus")}</H3>
        {api.lord5 ? <PlacementCard pl={api.lord5} compact /> : null}
        {api.lord7 ? <PlacementCard pl={api.lord7} compact /> : null}
        {api.venus ? <PlacementCard pl={api.venus} compact /> : null}
        {api.darakaraka?.placement ? <PlacementCard pl={api.darakaraka.placement} compact /> : null}
        {api.remedy ? (
          <Fold summary={`${t("remedies")} – ${T(api.lord7?.planet ?? "")}`}>
            <RemedySet fs={api.remedy} />
          </Fold>
        ) : null}
        {api.venus_remedy ? (
          <Fold summary={`${t("remedies")} – ${T("Venus")}`}>
            <RemedySet fs={api.venus_remedy} />
          </Fold>
        ) : null}
      </View>
    );
  }

  const r = rawR as LoveHoroscopeData;
  return (
    <View testID="love-horoscope-report">
      <StatRow>
        <Stat label={t("graha")} value={`${T("Venus")} H${r.venusHouse} (${T(r.venusSign)})`} />
        <Stat label="D9 Venus" value={T(r.d9VenusSign)} />
        <Stat label={t("upapada_lagna")} value={T(r.upapadaSign)} />
        <Stat label="DK" value={T(r.darakaraka)} />
      </StatRow>

      <H2>{t("love_romance")}</H2>
      <Block tone="accent" title={`${T(r.fifthSign)} · ${T(r.venusSign)}`}>
        <P>{r.romanceSummary}</P>
      </Block>

      <H2>{t("love_marriage")}</H2>
      <Block tone="good" title={`${T(r.seventhSign)} · ${t("lord")}: ${T(r.seventhLord)}`} right={<Chip tone="neutral" label={r.manglikSummary} />}>
        <P>{r.marriageSummary}</P>
        <Bullets items={r.tips} />
      </Block>

      <H3>{t("remedies")}</H3>
      <Block tone="neutral" title={t("remedies")}>
        <Bullets items={r.remedies} />
      </Block>
    </View>
  );
}

// ---------- 4. Career Horoscope ----------
export function CareerHoroscopeReport({ r: rawR, chart }: { r: CareerHoroscopeData | Json; chart?: Chart }) {
  const { t, T } = useI18n();
  if (!("tenthSign" in rawR && rawR.tenthLord)) {
    const api = rawR as Json;
    return (
      <View testID="career-horoscope-report">
        <StatRow>
          <Stat label={t("tenth_house_karma")} value={`${T(api.tenth_sign ?? "—")} (${T(api.lord10?.planet ?? "—")})`} />
          <Stat label={t("amatyakaraka_label")} value={T(api.amatyakaraka?.planet ?? "—")} />
          <Stat label={t("rajyapada_a10")} value={`${T(api.a10?.sign ?? "—")}${api.a10?.house ? ` (${t("house")} ${api.a10.house})` : ""}`} />
          <Stat label="D10 Lagna / 10th" value={`${T(api.d10?.lagna ?? api.d10_lagna ?? "—")} / ${T(api.d10?.tenth_sign ?? "—")}`} />
        </StatRow>

        {api.suggested_fields ? (
          <Block tone="good" title={t("suitable_career")}>
            <P>{api.suggested_fields}</P>
          </Block>
        ) : null}

        {api.area ? <LifeAreaSummaryCard a={api.area} /> : null}
        <ChartMini chart={chart} kind="D10" title="D10 · Dashamsa" centre="D10" />

        {api.lord10 ? <PlacementCard pl={api.lord10} compact /> : null}
        {api.amatyakaraka?.placement ? <PlacementCard pl={api.amatyakaraka.placement} compact /> : null}
        {api.saturn ? <PlacementCard pl={api.saturn} compact /> : null}

        {api.remedy ? (
          <Fold summary={`${t("remedies")} – ${T(api.lord10?.planet ?? "")}`}>
            <RemedySet fs={api.remedy} />
          </Fold>
        ) : null}
        {api.source ? <Note>{api.source}</Note> : null}
      </View>
    );
  }

  const r = rawR as CareerHoroscopeData;
  return (
    <View testID="career-horoscope-report">
      <StatRow>
        <Stat label="10th Sign" value={T(r.tenthSign)} />
        <Stat label="10th Lord" value={`${T(r.tenthLord)} (H${r.tenthLordHouse})`} />
        <Stat label="D10 Lagna" value={T(r.d10Lagna)} />
        <Stat label="AmK" value={T(r.amatyakaraka)} />
      </StatRow>

      <H2>{t("career_karma")}</H2>
      <Block tone="accent" title={`${T(r.tenthLord)} → H${r.tenthLordHouse} (${T(r.tenthLordSign)})`}>
        <P>{r.workStyleSummary}</P>
      </Block>

      <H2>{t("career_wealth")}</H2>
      <Block tone="good" title={`${T(r.secondLord)} & ${T(r.eleventhLord)}`}>
        <P>{r.wealthOutlook}</P>
        <H3>{t("career_sectors")}</H3>
        <Bullets items={r.sectors} />
        <Bullets items={r.actionAdvice} />
      </Block>
    </View>
  );
}

// ---------- 5. Nature Horoscope ----------
export function NatureHoroscopeReport({ r: rawR }: { r: NatureHoroscopeData | Json }) {
  const { t, T } = useI18n();
  if (!("lagnaSign" in rawR && !Array.isArray(rawR.elements) && rawR.elements && "Fire" in rawR.elements)) {
    const api = rawR as Json;
    const elemList: { element: string; count: number }[] = Array.isArray(api.elements)
      ? api.elements
      : Object.entries<number>(api.elements ?? {}).map(([element, count]) => ({ element, count }));
    const modList: { quality: string; count: number }[] = Array.isArray(api.modalities)
      ? api.modalities
      : Object.entries<number>(api.modalities ?? {}).map(([quality, count]) => ({ quality, count }));
    return (
      <View testID="nature-horoscope-report">
        <StatRow>
          <Stat label={t("lagna")} value={T(api.lagna_sign ?? api.lagna ?? "—")} />
          <Stat label={t("moon_sign")} value={T(api.moon_sign ?? "—")} />
          <Stat label={t("dominant_element_mode")} value={String(api.dominant_element ?? api.ruling_element ?? "—")}>
            {api.dominant_modality ? <Text variant="small">{api.dominant_modality}</Text> : null}
          </Stat>
          <Stat label={t("gana_ak")} value={String(api.gana ?? "—")}>
            {api.atmakaraka ? <Text variant="small">{`AK: ${T(api.atmakaraka)}`}</Text> : null}
          </Stat>
        </StatRow>

        {api.lagna_nature ? (
          <Block tone="good" title={t("outer_personality")}>
            <P>{api.lagna_nature}</P>
          </Block>
        ) : null}
        {api.moon_nature ? (
          <Block tone="neutral" title={t("emotional_nature")}>
            <P>{api.moon_nature}</P>
          </Block>
        ) : null}
        {!api.lagna_nature && api.summary ? (
          <Block tone="accent" title={t("nature_elements")}>
            <P>{api.summary}</P>
          </Block>
        ) : null}

        {elemList.length > 0 && (
          <>
            <H3>{t("element_balance")}</H3>
            <Chips>{elemList.map((e) => <Chip key={e.element} tone="neutral" label={`${e.element}: ${e.count}`} />)}</Chips>
          </>
        )}
        {modList.length > 0 && (
          <>
            <H3>{t("modality_balance")}</H3>
            <Chips>{modList.map((m) => <Chip key={m.quality} tone="neutral" label={`${m.quality}: ${m.count}`} />)}</Chips>
          </>
        )}

        {api.lagna_lord_placement ? <PlacementCard pl={api.lagna_lord_placement} compact /> : null}
        {api.moon_placement ? <PlacementCard pl={api.moon_placement} compact /> : null}
        {api.ak_placement ? <PlacementCard pl={api.ak_placement} compact /> : null}
      </View>
    );
  }

  const r = rawR as NatureHoroscopeData;
  return (
    <View testID="nature-horoscope-report">
      <StatRow>
        <Stat label={t("lagna")} value={T(r.lagnaSign)} />
        <Stat label={T("Sun")} value={T(r.sunSign)} />
        <Stat label={T("Moon")} value={T(r.moonSign)} />
        <Stat label={t("calc_gana")} value={r.gana} />
      </StatRow>

      <H2>{t("nature_elements")}</H2>
      <Block tone="accent" title={`${r.dominantElement} Dominant`}>
        <Chips>
          <Chip tone="accent" label={`Fire: ${r.elements.Fire}`} />
          <Chip tone="good" label={`Earth: ${r.elements.Earth}`} />
          <Chip tone="neutral" label={`Air: ${r.elements.Air}`} />
          <Chip tone="mixed" label={`Water: ${r.elements.Water}`} />
        </Chips>
        <Chips>
          <Chip tone="neutral" label={`Movable: ${r.modalities.Movable}`} />
          <Chip tone="neutral" label={`Fixed: ${r.modalities.Fixed}`} />
          <Chip tone="neutral" label={`Dual: ${r.modalities.Dual}`} />
        </Chips>
        <P>{r.summary}</P>
      </Block>

      <H2>{t("nature_traits")}</H2>
      <Block tone="neutral" title={t("nature_traits")}>
        <Bullets items={r.coreTraits} />
        <H3>{t("nature_growth")}</H3>
        <Bullets items={r.innerGrowth} />
      </Block>
    </View>
  );
}

// ---------- 6. Key Points ----------
export function KeyPointsReport({ r: rawR }: { r: KeyPointsData | Json }) {
  const { t, T } = useI18n();
  if (!("lagna" in rawR && typeof rawR.lagna === "string")) {
    const api = rawR as Json;
    const avk = (api.avakhada ?? {}) as Json;
    const lag = (api.lagna ?? {}) as Json;
    const gems = (api.gems ?? []) as Json[];
    const strengths = (api.strengths ?? []) as Json[];
    const cautions = (api.cautions ?? []) as Json[];
    return (
      <View testID="key-points-report">
        <StatRow>
          <Stat label={t("lagna")} value={`${T(lag.sign ?? "—")} ${lag.degree ?? ""}`.trim()}>
            {lag.lord ? <Text variant="small">{`${t("lord")}: ${T(lag.lord)}`}</Text> : null}
          </Stat>
          <Stat label={t("moon_sign")} value={T(avk.rashi ?? "—")}>
            <Text variant="small">{`${T(avk.nakshatra ?? "—")} (${avk.pada ?? 1})${avk.syllable_hi ? ` · ${avk.syllable_hi}` : ""}`}</Text>
          </Stat>
          <Stat label={t("strongest")} value={T(api.strongest_planet ?? "—")}>
            {api.strongest_house ? <Text variant="small">{`${t("top_house")}: ${api.strongest_house}`}</Text> : null}
          </Stat>
          <Stat label={t("running_now")} value={Array.isArray(api.dasha_current) ? api.dasha_current.map(T).join(" / ") : "—"} />
          {api.lucky_day || api.lucky_colour ? (
            <Stat label={t("lucky_day_colour_no")} value={`${api.lucky_day ?? "—"} · ${api.lucky_colour ?? "—"}`}>
              {Array.isArray(api.lucky_numbers) ? <Text variant="small">{api.lucky_numbers.join(", ")}</Text> : null}
            </Stat>
          ) : null}
        </StatRow>

        <H3>{t("avakhada_chakra")}</H3>
        <DataTable
          rows={[
            { k: t("nakshatra"), v: `${T(avk.nakshatra ?? "—")} · ${t("pada")} ${avk.pada ?? 1}${avk.syllable_hi ? ` (${avk.syllable_hi} / ${avk.syllable_en ?? ""})` : ""}` },
            { k: t("gana_nadi"), v: `${avk.gana ?? "—"} · ${avk.nadi ?? "—"}` },
            { k: t("yoni_varna_vashya"), v: `${avk.yoni ?? "—"} · ${avk.varna ?? "—"} · ${avk.vashya ?? "—"}` },
            { k: t("sade_now"), v: api.sade_sati?.sade_sati ? `${t("yes")} (${T(api.sade_sati.phase)})` : t("no") },
          ]}
          rowKey={(x) => x.k}
          columns={[
            { key: "k", label: "", flex: 0.9, render: (x) => <Text weight="semibold">{x.k}</Text> },
            { key: "v", label: "", flex: 1.4, render: (x) => x.v },
          ]}
        />

        {gems.length > 0 && (
          <>
            <H3>{t("fav_stones_gem")}</H3>
            {gems.map((g, idx) => (
              <Block
                key={g.role ?? idx}
                tone={g.verdict === "suitable" ? "good" : g.verdict === "avoid" ? "bad" : "mixed"}
                title={`${g.role}: ${g.gem}`}
                right={<Chip tone={g.verdict === "suitable" ? "good" : g.verdict === "avoid" ? "bad" : "mixed"} label={String(g.verdict ?? "")} />}
              >
                <Note>{`${T(g.planet)} · ${g.metal} · ${g.finger} — ${g.reason}`}</Note>
              </Block>
            ))}
          </>
        )}

        {strengths.length > 0 && (
          <>
            <H3>{t("key_strengths_yogas")}</H3>
            {strengths.map((f, idx) => (
              <Block key={f.id ?? idx} tone="good" title={f.name}>
                <P>{f.text}</P>
              </Block>
            ))}
          </>
        )}

        <H3>{t("key_cautions_affl")}</H3>
        {cautions.length === 0 ? (
          <Note>{t("no_afflictions")}</Note>
        ) : (
          cautions.map((c, idx) => (
            <Block key={idx} tone="mixed" title="">
              <P>{c.text}</P>
            </Block>
          ))
        )}
      </View>
    );
  }

  const r = rawR as KeyPointsData;
  return (
    <View testID="key-points-report">
      <H2>{t("rep_key_points")}</H2>
      <Block tone="accent" title={`${r.name} · ${r.datetime}`}>
        <LabelLine label={t("place")}>{r.place}</LabelLine>
        <LabelLine label={t("ayanamsa")}>{r.ayanamsa}</LabelLine>
        <LabelLine label={t("lagna")}>{r.lagna}</LabelLine>
        <LabelLine label={t("moon_sign")}>{r.moonSign}</LabelLine>
        <LabelLine label="Sun Sign">{r.sunSign}</LabelLine>
        <LabelLine label={t("nakshatra")}>{r.nakshatra}</LabelLine>
        <LabelLine label={t("atmakaraka")}>{r.atmakaraka}</LabelLine>
        <LabelLine label="Amatyakaraka">{r.amatyakaraka}</LabelLine>
        <LabelLine label="Strongest Planet">{r.strongestPlanet}</LabelLine>
        <LabelLine label="Weakest Planet">{r.weakestPlanet}</LabelLine>
        <LabelLine label="Highest SAV House">{r.highestSavHouse}</LabelLine>
        <LabelLine label="Lowest SAV House">{r.lowestSavHouse}</LabelLine>
        <LabelLine label={t("manglik")}>{r.manglikStatus}</LabelLine>
        <LabelLine label={t("kaal_sarp")}>{r.kaalSarpStatus}</LabelLine>
        <LabelLine label={t("running_now")}>{r.runningDasha}</LabelLine>
        <LabelLine label={t("tab_sade")}>{r.sadeSatiStatus}</LabelLine>
      </Block>
    </View>
  );
}

// ---------- 7. Planets Consideration ----------
export function PlanetsConsiderationReport({ rows: directRows, r: apiR }: { rows?: PlanetConsiderationItem[]; r?: Json }) {
  const { t, T } = useI18n();
  if (!directRows && Array.isArray(apiR?.planets)) {
    const list = apiR.planets as Json[];
    return (
      <View testID="planets-consideration-report">
        <H2>{t("rep_planets_consideration")}</H2>
        <DataTable
          scroll
          rows={list}
          rowKey={(p: Json) => String(p.planet)}
          columns={[
            {
              key: "g",
              label: t("graha"),
              width: 112,
              render: (p: Json) => (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                  <Text weight="semibold">{T(p.planet)}</Text>
                  {p.retrograde ? <Chip tone="neutral" label="R" /> : null}
                  {p.combust ? <Chip tone="bad" label="C" /> : null}
                </View>
              ),
            },
            { key: "s", label: t("sign"), width: 135, render: (p: Json) => `${T(p.sign)} ${p.degree ?? p.degree_in_sign ?? ""}` },
            { key: "h", label: `${t("house")} / Chalit`, width: 100, render: (p: Json) => `${p.house} / ${p.chalit_house ?? p.house}` },
            { key: "d", label: t("dignity"), width: 96, render: (p: Json) => (p.dignity === "n/a" ? "—" : T(p.dignity)) },
            { key: "sb", label: "Shad Bala", width: 104, render: (p: Json) => (p.shadbala?.rupas != null ? `${p.shadbala.rupas.toFixed(2)} (#${p.shadbala.rank})` : "—") },
            { key: "bav", label: "BAV", width: 62, render: (p: Json) => String(p.bav_bindus ?? "—") },
            { key: "v", label: "D9 / D10", width: 140, render: (p: Json) => `${p.d9 ? T(p.d9) : "—"} / ${p.d10 ? T(p.d10) : "—"}` },
            { key: "lk", label: `LK ${t("house")}`, width: 90, render: (p: Json) => (p.lk_natal_house != null ? `${p.lk_natal_house} → ${p.lk_annual_house ?? p.lk_natal_house}` : "—") },
          ]}
        />
        {list.map((pl) =>
          pl.text || pl.placement_text || pl.meaning ? (
            <PlacementCard key={pl.planet} pl={pl} />
          ) : (
            <Block key={pl.planet} tone="neutral" title={`${T(pl.planet)} · ${t("house")} ${pl.house} · ${T(pl.sign)}`}>
              <P>{pl.consideration ?? ""}</P>
            </Block>
          ),
        )}
      </View>
    );
  }

  const rows = directRows ?? [];
  return (
    <View testID="planets-consideration-report">
      <H2>{t("rep_planets_consideration")}</H2>
      {rows.map((pItem) => (
        <Block
          key={pItem.planet}
          tone={pItem.tone}
          title={`${T(pItem.planet)} · ${t("house")} ${pItem.house} · ${T(pItem.sign)} ${pItem.degree}`}
          right={<Chip tone={pItem.tone} label={pItem.dignity === "n/a" ? "—" : T(pItem.dignity)} />}
        >
          <Chips>
            <Chip tone="neutral" label={`${t("nakshatra")}: ${T(pItem.nakshatra)} (${pItem.pada})`} />
            <Chip tone="accent" label={`D9: ${T(pItem.d9Sign)} · D10: ${T(pItem.d10Sign)}`} />
            {pItem.shadBalaRupas !== "—" ? <Chip tone="neutral" label={`ShadBala: ${pItem.shadBalaRupas}`} /> : null}
          </Chips>
          <P>{pItem.consideration}</P>
        </Block>
      ))}
    </View>
  );
}

// ---------- 8. Dosha Cancellations (Parihara) ----------
export function DoshaPariharaReport({ r: apiR, chart: directChart }: { r?: Json; chart?: Chart }) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const chart = directChart ?? (apiR?.chart as Chart | undefined);
  const apiManglik = chart?.doshas?.manglik;
  const apiKs = chart?.doshas?.kaal_sarp;

  const mangal = useMemo(() => (chart ? evaluateMangalDoshaParihara(chart, lang) : null), [chart, lang]);
  const ks = useMemo(() => (chart ? evaluateKaalSarpParihara(chart, lang) : null), [chart, lang]);

  const [partnerSignIdx, setPartnerSignIdx] = useState<number>(() => ((chart?.planets?.Moon?.sign_index ?? 1) % 12));
  const [partnerNakIdx, setPartnerNakIdx] = useState<number>(0);

  const matchParihara = useMemo(
    () =>
      chart
        ? evaluateMatchParihara(
            chart.planets.Moon.sign,
            chart.planets.Moon.nakshatra.name,
            chart.planets.Moon.nakshatra.pada,
            SIGNS[partnerSignIdx],
            NAK_LIST[partnerNakIdx],
            1,
            lang,
          )
        : null,
    [chart, partnerSignIdx, partnerNakIdx, lang],
  );

  if (!mangal || !ks || !matchParihara) return null;

  const mangalReasons = apiManglik?.cancellations?.length ? apiManglik.cancellations : mangal.reasons;
  const ksReasons = apiKs?.cancellations?.length ? apiKs.cancellations : ks.reasons;

  const statusLabel = (st: string) => {
    if (lang !== "hi") return st.toUpperCase();
    if (st === "cancelled") return "परिहार";
    if (st === "active") return "सक्रिय";
    if (st === "reduced") return "न्यून";
    if (st === "none") return "नहीं";
    return st;
  };

  return (
    <View testID="dosha-parihara-report">
      <H2>{t("parihara_mangal")}</H2>
      <Block
        tone={apiManglik?.cancelled ? "good" : doshaStatusTone(mangal.status)}
        title={apiManglik?.cancelled ? `${mangal.summary} (${t("cancelled") || "Cancelled"})` : mangal.summary}
        right={<Chip tone={apiManglik?.cancelled ? "good" : doshaStatusTone(mangal.status)} label={statusLabel(apiManglik?.cancelled ? "cancelled" : mangal.status)} />}
      >
        <LabelLine label={lang === "hi" ? "मंगल की स्थिति" : "Mars Position"}>
          {`${T(mangal.marsSign)} · H${mangal.fromLagnaHouse} (${t("lagna")}) · H${mangal.fromMoonHouse} (${T("Moon")}) · H${mangal.fromVenusHouse} (${T("Venus")})`}
        </LabelLine>
        <Bullets items={mangalReasons} />
      </Block>

      <H2>{t("parihara_kaalsarp")}</H2>
      <Block
        tone={apiKs?.cancelled ? "good" : doshaStatusTone(ks.status)}
        title={apiKs?.type ? `${apiKs.type}${apiKs.direction ? ` · ${apiKs.direction}` : ""}` : ks.summary}
        right={<Chip tone={apiKs?.cancelled ? "good" : doshaStatusTone(ks.status)} label={statusLabel(apiKs?.cancelled ? "cancelled" : ks.status)} />}
      >
        <LabelLine label={lang === "hi" ? "राहु / केतु अक्ष" : "Rahu / Ketu Axis"}>{`H${ks.rahuHouse} / H${ks.ketuHouse}`}</LabelLine>
        <Bullets items={ksReasons} />
      </Block>

      <H2>{t("parihara_match")}</H2>
      <Block
        tone={doshaStatusTone(matchParihara.bhakootStatus === "active" || matchParihara.nadiStatus === "active" ? "active" : "cancelled")}
        title={`${T(matchParihara.signA)} (${T(matchParihara.nakA)}) ↔ ${T(matchParihara.signB)} (${T(matchParihara.nakB)})`}
        right={
          <View style={s.rowBtns}>
            <IconButton testID="parihara-partner-sign-prev" icon="chevron-back" size={26} label="Prev Sign" onPress={() => setPartnerSignIdx((i) => (i + 11) % 12)} />
            <IconButton testID="parihara-partner-sign-next" icon="chevron-forward" size={26} label="Next Sign" onPress={() => setPartnerSignIdx((i) => (i + 1) % 12)} />
            <IconButton testID="parihara-partner-nak-next" icon="sync-outline" size={26} label="Next Nakshatra" onPress={() => setPartnerNakIdx((i) => (i + 1) % 27)} />
          </View>
        }
      >
        <LabelLine label={`${t("bhakoot_dosha")} (${matchParihara.bhakootSpacing})`}>{matchParihara.bhakootReason}</LabelLine>
        <LabelLine label={`${t("nadi_dosha")} (${matchParihara.nadiA} / ${matchParihara.nadiB})`}>{matchParihara.nadiReason}</LabelLine>
        <LabelLine label={t("parihara_yoni")}>{`${matchParihara.yoni.yoniA} ↔ ${matchParihara.yoni.yoniB}: ${matchParihara.yoni.score}/${matchParihara.yoni.max}`}</LabelLine>
        <LabelLine label={t("parihara_vashya")}>{`${matchParihara.vashya.groupA} ↔ ${matchParihara.vashya.groupB}: ${matchParihara.vashya.score}/${matchParihara.vashya.max}`}</LabelLine>
      </Block>
    </View>
  );
}

// ---------- 9. Brihat Kundli ----------
export function BrihatKundliReport({
  r: rawR,
  chart: propChart,
  books = { lalkitab: 0, bhrigu: 0 },
  onYear,
}: {
  r: BrihatKundliData | Json;
  chart?: Chart;
  books?: Json;
  onYear?: (y: number) => void;
}) {
  const { t, T, lang } = useI18n();
  const s = useStyles();
  const hi = lang === "hi";
  const isClientShape = "details" in rawR && !!rawR.details;
  const r = rawR as BrihatKundliData;
  const d = isClientShape ? r.details : undefined;
  const [mdIdx, setMdIdx] = useState(0);
  const [adIdx, setAdIdx] = useState(0);
  const [yrIdx, setYrIdx] = useState(() => {
    if (!d) return 0;
    const birthYr = Number(r.keyPoints.datetime.slice(0, 4)) || 1990;
    const curAgeIdx = new Date().getFullYear() - birthYr;
    return Math.max(0, Math.min(d.annualVarshphals.length - 1, curAgeIdx));
  });

  if (!d) {
    const api = rawR as Json;
    const activeChart = (api.chart ?? propChart) as Chart | undefined;
    const lag = activeChart?.lagna?.sign ?? "—";
    const placements = (api.placements ?? []) as Json[];
    const bhavas = (api.bhavas ?? []) as Json[];
    const interp = (api.interpretation ?? []) as Json[];
    const hasWebChapters = !!(api.key_points || api.ascendant || api.moon_sign || api.nature || api.love || api.career || api.lal_kitab);

    if (hasWebChapters) {
      return (
        <View testID="brihat-kundli-report">
          <H2>{t("brihat_title")}</H2>
          <Note>{t("brihat_desc")}</Note>
          <StatRow>
            <Stat label={t("lagna")} value={T(lag)} />
            {api.sade_sati?.moon_sign ? <Stat label={t("moon_sign")} value={T(api.sade_sati.moon_sign)} /> : null}
            {api.dasha?.current?.length ? <Stat label={t("running_now")} value={api.dasha.current.map(T).join(" / ")} /> : null}
          </StatRow>
          {api.key_points ? <Fold summary={`1. ${t("rep_key_points")}`} open><KeyPointsReport r={api.key_points} /></Fold> : null}
          {api.chart && api.ashtakavarga && api.jaimini ? <Fold summary={`2. ${t("rep_full")}`}><FullReport r={api} /></Fold> : null}
          {api.ascendant ? <Fold summary={`3. ${t("rep_ascendant")}`}><AscendantReport r={api.ascendant} chart={activeChart} /></Fold> : null}
          {api.moon_sign ? <Fold summary={`4. ${t("rep_moon_sign")}`}><MoonSignReport r={api.moon_sign} chart={activeChart} /></Fold> : null}
          {api.nature ? <Fold summary={`5. ${t("rep_nature_horoscope")}`}><NatureHoroscopeReport r={api.nature} /></Fold> : null}
          {(api.love || api.career) ? (
            <Fold summary={`6. ${t("rep_love_horoscope")} & ${t("rep_career_horoscope")}`}>
              {api.love ? <><H3>{t("rep_love_horoscope")}</H3><LoveHoroscopeReport r={api.love} chart={activeChart} /></> : null}
              {api.career ? <><H3>{t("rep_career_horoscope")}</H3><CareerHoroscopeReport r={api.career} chart={activeChart} /></> : null}
            </Fold>
          ) : null}
          {api.planets_consider ? <Fold summary={`7. ${t("rep_planets_consideration")}`}><PlanetsConsiderationReport r={api.planets_consider} /></Fold> : null}
          {api.health_index ? <Fold summary={`8. ${t("rep_health_index")}`}><HealthIndexReport r={api.health_index} /></Fold> : null}
          {api.isht_devata ? <Fold summary={`9. ${t("rep_isht_devata")}`}><IshtDevataReport r={api.isht_devata} /></Fold> : null}
          {api.dasha_systems ? (
            <Fold summary={`10. ${t("dasha_char")} & ${t("dasha_yogini")}`}>
              {api.dasha_systems.chara ? <><H3>{t("dasha_char")}</H3><DashaTreeView dasha={api.dasha_systems.chara} testIDPrefix="brihat-chara" /></> : null}
              {api.dasha_systems.yogini ? <><H3>{t("dasha_yogini")}</H3><DashaTreeView dasha={api.dasha_systems.yogini} testIDPrefix="brihat-yogini" /></> : null}
            </Fold>
          ) : null}
          {(api.sade_sati || api.yearly) ? (
            <Fold summary={`11. ${t("tab_sade")} & ${t("rep_year_pred")}`}>
              {api.sade_sati ? <SadeSatiTab data={api.sade_sati} /> : null}
              {api.yearly ? <YearlyReport r={api.yearly} onYear={onYear ?? (() => {})} /> : null}
            </Fold>
          ) : null}
          {api.lal_kitab ? <Fold summary={`12. ${t("rep_lk")}`}><LalKitabReport r={api.lal_kitab} books={books} /></Fold> : null}
        </View>
      );
    }

    return (
      <View testID="brihat-kundli-report">
        <StatRow>
          <Stat label={t("lagna")} value={T(lag)} />
          <Stat label={t("brihat_chapters")} value={String(bhavas.length || placements.length || 9)} />
          {api.sade_sati?.moon_sign ? <Stat label={t("moon_sign")} value={T(api.sade_sati.moon_sign)} /> : null}
          {api.dasha?.current?.length ? <Stat label={t("running_now")} value={api.dasha.current.map(T).join(" / ")} /> : null}
        </StatRow>
        <Note>{t("brihat_pdf_hint")}</Note>
        {placements.length > 0 && (
          <Fold summary={t("rep_planets_consideration")} open>
            {placements.map((p) => (
              <Block key={p.planet} tone="neutral" title={`${T(p.planet)} · ${T(p.sign)} (H${p.house})`}>
                {p.text ? <P>{p.text}</P> : null}
              </Block>
            ))}
          </Fold>
        )}
        {bhavas.length > 0 && (
          <Fold summary={t("houses_title")}>
            {bhavas.map((b) => (
              <Block key={b.house} tone="neutral" title={`${t("house")} ${b.house} · ${T(b.sign)}`}>
                {b.summary || b.text ? <P>{b.summary ?? b.text}</P> : null}
              </Block>
            ))}
          </Fold>
        )}
        {interp.length > 0 && (
          <Fold summary={t("tab_interp")}>
            {interp.map((f, idx) => (
              <Block key={`${f.id ?? idx}`} tone={f.nature === "benefic" ? "good" : f.nature === "challenging" ? "bad" : "neutral"} title={f.name}>
                <P>{f.text}</P>
              </Block>
            ))}
          </Fold>
        )}
      </View>
    );
  }

  const md = d.vimshottariDetails[mdIdx % Math.max(1, d.vimshottariDetails.length)];
  const ad = md?.ads[adIdx % Math.max(1, md?.ads.length ?? 1)];
  const yr = d.annualVarshphals[yrIdx % Math.max(1, d.annualVarshphals.length)];

  return (
    <View testID="brihat-kundli-report">
      <StatRow>
        <Stat label={t("brihat_pages_est")} value={`${r.estimatedPages}+ pp`} />
        <Stat label={t("brihat_chapters")} value={String(r.chapters.length)} />
        <Stat label={t("health_vitality_score")} value={`${r.healthIndex.score}/100`} />
        <Stat label={t("num_mulank")} value={`${r.numerology.keyDetails.mulank} · ${r.numerology.keyDetails.bhagyank}`} />
      </StatRow>
      <Note>{t("brihat_pdf_hint")}</Note>

      <H2>{t("brihat_compendium")}</H2>
      {r.chapters.map((ch) => (
        <Fold key={ch.id} summary={ch.title} open={ch.number <= 2}>
          <Block tone="neutral" title={ch.title}>
            <Bullets items={ch.highlights} />
            <Bullets items={ch.details} />
          </Block>
        </Fold>
      ))}

      <H2>{t("brihat_toc")}</H2>
      <Fold summary={`${t("brihat_toc")} (${r.estimatedPages} pp)`} open>
        <Block tone="accent" title={`${r.keyPoints.name} · ${T(r.chart.lagna.sign)} · ${r.estimatedPages} pp`}>
          <Bullets items={d.toc.map((sec) => `pp. ${sec.startPage}–${sec.startPage + sec.pageCount - 1} (${sec.pageCount} pp) · ${sec.title}`)} />
        </Block>
      </Fold>

      <H2>{t("brihat_bhava_phala")}</H2>
      <Fold summary={`${t("brihat_bhava_phala")} (H1–H12)`}>
        {d.bhavaPhalas.map((bh) => (
          <Block key={bh.house} tone={bh.savBindus >= 28 ? "good" : "neutral"} title={bh.title}
            right={<Chip tone={bh.savBindus >= 28 ? "good" : "mixed"} label={`SAV ${bh.savBindus}`} />}>
            <LabelLine label={t("lord")}>{`${T(bh.lord)} → H${bh.lordHouse} (${T(bh.lordSign)}) · BhavBala: ${bh.bhavRupas}`}</LabelLine>
            <P>{bh.reading}</P>
          </Block>
        ))}
      </Fold>

      <H2>{t("brihat_vimshottari_pd")}</H2>
      <Fold summary={`${t("brihat_vimshottari_pd")} (${d.vimshottariDetails.length} MDs)`} open>
        {md ? (
          <Block tone="accent" title={`${T(md.mdLord)} ${t("mahadasha")} (${md.start} – ${md.end})`}>
            <View style={s.rowBtns}>
              <IconButton icon="chevron-back" size={32} label="Previous Mahadasha" testID="brihat-md-prev"
                onPress={() => { setMdIdx((i) => (i + d.vimshottariDetails.length - 1) % d.vimshottariDetails.length); setAdIdx(0); }} />
              <Chip tone="accent" label={`${mdIdx + 1}/${d.vimshottariDetails.length}: ${T(md.mdLord)}`} />
              <IconButton icon="chevron-forward" size={32} label="Next Mahadasha" testID="brihat-md-next"
                onPress={() => { setMdIdx((i) => (i + 1) % d.vimshottariDetails.length); setAdIdx(0); }} />
            </View>
            <P>{md.overview}</P>
            <LabelLine label={t("remedies")}>{md.remedy}</LabelLine>
            {ad ? (
              <Block tone="neutral" title={`${T(ad.mdLord)} / ${T(ad.adLord)} (${ad.start} – ${ad.end})`}>
                <View style={s.rowBtns}>
                  <IconButton icon="chevron-back" size={30} label="Previous Antardasha" testID="brihat-ad-prev"
                    onPress={() => setAdIdx((j) => (j + md.ads.length - 1) % md.ads.length)} />
                  <Chip tone="good" label={`AD ${adIdx + 1}/${md.ads.length}: ${T(ad.adLord)}`} />
                  <IconButton icon="chevron-forward" size={30} label="Next Antardasha" testID="brihat-ad-next"
                    onPress={() => setAdIdx((j) => (j + 1) % md.ads.length)} />
                </View>
                <LabelLine label={hi ? "संबंध" : "Relation"}>{`${ad.relationship} · ${ad.activatedHouses}`}</LabelLine>
                <P>{ad.overview}</P>
                <P>{ad.careerFinance}</P>
                <P>{ad.healthRelations}</P>
                <LabelLine label={t("remedies")}>{ad.remedy}</LabelLine>
                <Bullets items={ad.pds.map((pd) => `${T(pd.pdLord)} PD: ${pd.start} – ${pd.end} (${pd.duration})`)} />
              </Block>
            ) : null}
          </Block>
        ) : null}
      </Fold>

      <H2>{t("brihat_varshphal_90")}</H2>
      <Fold summary={`${t("brihat_varshphal_90")} (Ages 1–${d.annualVarshphals.length})`} open>
        {yr ? (
          <Block tone="neutral" title={`${hi ? "आयु" : "Age"} ${yr.age} · ${yr.year}–${yr.year + 1}`}>
            <View style={s.rowBtns}>
              <IconButton icon="chevron-back" size={32} label="Previous Year" testID="brihat-yr-prev"
                onPress={() => setYrIdx((k) => (k + d.annualVarshphals.length - 1) % d.annualVarshphals.length)} />
              <Chip tone="accent" label={`${hi ? "आयु" : "Age"} ${yr.age} (${yr.year})`} />
              <IconButton icon="chevron-forward" size={32} label="Next Year" testID="brihat-yr-next"
                onPress={() => setYrIdx((k) => (k + 1) % d.annualVarshphals.length)} />
            </View>
            <LabelLine label={hi ? "मुंथा / वर्ष लग्न" : "Muntha / Varsha Lagna"}>
              {`${T(yr.munthaSign)} (H${yr.munthaHouse}) · ${T(yr.varshaLagnaSign)} · PY ${yr.personalYear}`}
            </LabelLine>
            <LabelLine label={t("running_now")}>{`${T(yr.activeMd)} / ${T(yr.activeAd)}`}</LabelLine>
            <P>{yr.summary}</P>
            <P>{yr.careerFinance}</P>
            <P>{yr.healthFamily}</P>
            <LabelLine label={t("remedies")}>{yr.remedy}</LabelLine>
            <Bullets items={yr.muddaDashas.map((m) => `${T(m.lord)}: ${m.start} – ${m.end} (${m.days}d)`)} />
          </Block>
        ) : null}
      </Fold>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  rowBtns: { flexDirection: "row", alignItems: "center" },
}));
