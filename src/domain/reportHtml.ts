/**
 * Builds self-contained printable/PDF HTML for each of the 12 report sub-tabs.
 * Pure functions, no React — tested directly in unit tests.
 */
import type { Translator } from "@/i18n/translate";
import type { ChartStyle } from "@/state/preferences";
import type { Chart, Kundli, Lang, SimpleReport } from "@/types/api";
import { labelsBySign, SHODASHVARGA_CHARTS, SIGNS } from "./chart";
import { EAST_CELLS, labelPositions, NORTH_LINES, NORTH_PLANET_ANCHOR, NORTH_SIGN_ANCHOR, SOUTH_CELL } from "./chartGeometry";
import { describeBirth } from "./birth";
import { formatDate, humanize } from "./format";
import type { BabyNamesReportData } from "./babyNames";
import type { HealthIndexResult, IshtDevataResult } from "./ishtHealth";
import { computeLalKitabMonths } from "./lalKitabMonths";
import { analyzeLalKitabTeva } from "./lalKitabTeva";
import type { NumerologyReportData } from "./numerology";
import type { GeneralPredictionsData } from "./predictionsCalculators";
import { createStandaloneFormatters } from "./standaloneReportHtml";

export type ReportExportKey =
  | "simple" | "daily" | "transits" | "predictions" | "lifepred" | "yearpred" | "issues" | "wrong" | "full"
  | "life" | "varsh" | "lk" | "nak" | "tirtha" | "bhrigu" | "kp" | "numerology" | "babynames"
  | "ishtdevata" | "healthindex" | "calculators" | "ascendant" | "moonsign" | "love" | "career"
  | "nature" | "keypoints" | "planets" | "parihara" | "brihat";

type Json = any;

export type BuildReportHtmlParams = {
  key: ReportExportKey;
  title: string;
  kundli: Kundli;
  data: unknown;
  translator: Translator;
  chart?: Chart;
  year?: number;
  chartStyle?: ChartStyle;
};

const esc = (v: unknown): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const ym = (s: string) => (s ? s.slice(0, 7) : "");

const tag = (label: string, tone: "good" | "bad" | "mixed" | "accent" | "neutral" = "neutral") =>
  `<span class="badge badge-${tone}">${esc(label)}</span>`;

const toneOfRating = (r?: string): "good" | "bad" | "mixed" | "neutral" =>
  r === "excellent" || r === "good" ? "good" : r === "mixed" || r === "average" ? "mixed" : r ? "bad" : "neutral";

const toneOfVerdict = (v?: string): "good" | "bad" | "mixed" | "neutral" =>
  v === "strong" ? "good" : v === "weak" ? "bad" : v ? "mixed" : "neutral";

const toneOfSeverity = (n: number): "bad" | "mixed" | "neutral" =>
  n >= 3 ? "bad" : n === 2 ? "mixed" : "neutral";

const h2 = (s: string) => `<h2>${esc(s)}</h2>`;
const h3 = (s: string) => `<h3>${esc(s)}</h3>`;
const p = (s: string, cls = "") => `<p${cls ? ` class="${cls}"` : ""}>${esc(s)}</p>`;
const note = (s: string) => (s ? `<p class="note">${esc(s)}</p>` : "");
const labelLine = (label: string, val: string) => `<p><strong>${esc(label)}:</strong> ${esc(val)}</p>`;

const bullets = (items: string[], ordered = false) => {
  if (!items.length) return "";
  const el = ordered ? "ol" : "ul";
  return `<${el}>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</${el}>`;
};

const table = (headers: string[], rows: string[][]) => {
  if (!rows.length) return "";
  return `<table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
};

const statsGrid = (items: { label: string; value: string }[]) =>
  `<div class="stats">${items
    .filter((i) => i.value)
    .map((i) => `<div class="stat"><div class="stat-label">${esc(i.label)}</div><div class="stat-val">${esc(i.value)}</div></div>`)
    .join("")}</div>`;

function northChartSvg(caption: string, lagna: number, planets: Record<string, number>, tr: Translator): string {
  const bySign = labelsBySign(planets, tr.abbr);
  const items = NORTH_PLANET_ANCHOR.map((anchor, house) => {
    const sign = (lagna + house) % 12;
    const labels = bySign[sign] ?? [];
    const [sx, sy] = NORTH_SIGN_ANCHOR[house];
    const pts = labelPositions(anchor, labels.length);
    return `<text x="${sx}" y="${sy}" font-size="11" fill="#8b735b" text-anchor="middle">${sign + 1}</text>${pts
      .map(([x, y], k) => `<text x="${x}" y="${y + 4}" font-size="13" font-weight="600" fill="#2b2420" text-anchor="middle">${esc(labels[k])}</text>`)
      .join("")}`;
  }).join("");

  return `<div class="chart-card"><div class="chart-cap">${esc(caption)}</div><svg viewBox="-2 -2 404 404" width="220" height="220" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="400" height="400" fill="#fffdf9" stroke="#c9b9a6" stroke-width="2" />
    <path d="${NORTH_LINES}" fill="none" stroke="#c9b9a6" stroke-width="1.5" />
    <text x="200" y="62" font-size="11" font-weight="700" fill="#c2571a" text-anchor="middle">${esc(tr.t("asc"))}</text>
    ${items}
  </svg></div>`;
}

function southChartSvg(caption: string, lagna: number, planets: Record<string, number>, tr: Translator): string {
  const bySign = labelsBySign(planets, tr.abbr);
  const items = Object.entries(SOUTH_CELL)
    .map(([sg, [c, r]]) => {
      const s = Number(sg), x = c * 100, y = r * 100, labels = bySign[s] ?? [];
      const signText = tr.T(SIGNS[s]).slice(0, 3);
      return `<rect x="${x}" y="${y}" width="100" height="100" fill="${s === lagna ? "#fbeadf" : "none"}" stroke="#c9b9a6" />
        <text x="${x + 6}" y="${y + 14}" font-size="10.5" fill="#8b735b">${esc(signText)}</text>
        ${s === lagna ? `<text x="${x + 94}" y="${y + 14}" font-size="10.5" font-weight="700" fill="#c2571a" text-anchor="end">${esc(tr.t("asc"))}</text>` : ""}
        ${labels
          .map((l, k) => `<text x="${x + 50 + (labels.length > 1 ? (k % 2 ? 22 : -22) : 0)}" y="${y + 42 + Math.floor(k / 2) * 17}" font-size="13" font-weight="600" fill="#2b2420" text-anchor="middle">${esc(l)}</text>`)
          .join("")}`;
    })
    .join("");

  return `<div class="chart-card"><div class="chart-cap">${esc(caption)}</div><svg viewBox="-2 -2 404 404" width="220" height="220" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="400" height="400" fill="#fffdf9" stroke="#c9b9a6" stroke-width="2" />
    ${items}
  </svg></div>`;
}

function eastChartSvg(caption: string, lagna: number, planets: Record<string, number>, tr: Translator): string {
  const bySign = labelsBySign(planets, tr.abbr);
  const items = Object.entries(EAST_CELLS)
    .map(([sg, cell]) => {
      const s = Number(sg), labels = bySign[s] ?? [];
      const signText = tr.T(SIGNS[s]).slice(0, 3);
      const pts = labelPositions(cell.planetAnchor, labels.length, cell.triangle ? 13 : 15, cell.triangle ? 15 : 18);
      return `<path d="${cell.path}" fill="${s === lagna ? "#fbeadf" : "none"}" stroke="#c9b9a6" />
        <text x="${cell.signAnchor[0]}" y="${cell.signAnchor[1]}" font-size="10" fill="#8b735b" text-anchor="${cell.signAlign}">${esc(signText)}</text>
        ${s === lagna ? `<text x="${cell.ascAnchor[0]}" y="${cell.ascAnchor[1]}" font-size="10" font-weight="700" fill="#c2571a" text-anchor="${cell.ascAlign}">${esc(tr.t("asc"))}</text>` : ""}
        ${pts.map(([px, py], k) => `<text x="${px}" y="${py + 4}" font-size="${cell.triangle ? 12 : 13}" font-weight="600" fill="#2b2420" text-anchor="middle">${esc(labels[k])}</text>`).join("")}`;
    })
    .join("");

  return `<div class="chart-card"><div class="chart-cap">${esc(caption)}</div><svg viewBox="-2 -2 404 404" width="220" height="220" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="400" height="400" fill="#fffdf9" stroke="#c9b9a6" stroke-width="2" />
    ${items}
  </svg></div>`;
}

function chartSvg(
  caption: string,
  lagna: number,
  planets: Record<string, number>,
  tr: Translator,
  style: ChartStyle = "north",
): string {
  if (style === "south") return southChartSvg(caption, lagna, planets, tr);
  if (style === "east") return eastChartSvg(caption, lagna, planets, tr);
  return northChartSvg(caption, lagna, planets, tr);
}

function placementHtml(pl: Json, tr: Translator): string {
  if (!pl) return "";
  const house = tr.lang === "hi" ? `${pl.house}वाँ भाव (${pl.bhav})` : `${pl.house} house (${pl.bhav})`;
  return `<div class="card">
    <div class="card-head"><strong>${esc(tr.T(pl.planet))} · ${esc(house)} · ${esc(tr.T(pl.sign))} ${esc(pl.degree ?? "")}</strong>
    ${tag(tr.t(`strength_${pl.strength}`), pl.strength === "strong" ? "good" : pl.strength === "weak" ? "bad" : "neutral")}</div>
    ${p(pl.text)}
  </div>`;
}

function remedySetHtml(fs: Json, tr: Translator): string {
  if (!fs) return "";
  return `<div class="remedies">
    ${tag(tr.t(`approach_${fs.approach}`), fs.approach === "strengthen" ? "good" : "mixed")}
    ${fs.approach_text ? p(fs.approach_text) : ""}
    ${(fs.systems ?? [])
      .map(
        (sys: Json) => `<div class="subcard">
          <strong>${esc(tr.t(`sys_${sys.id}`))}</strong>
          ${sys.items?.length ? bullets(sys.items) : ""}
          ${note(sys.note ?? "")}${note(sys.source ?? "")}
        </div>`,
      )
      .join("")}
  </div>`;
}

function nakDoshasHtml(list: Json[], tr: Translator, showEmpty = false): string {
  if (!list?.length) return showEmpty ? `${h3(tr.t("nak_doshas"))}${note(tr.t("no_nak_doshas"))}` : "";
  return `${h3(tr.t("nak_doshas"))}${list
    .map(
      (x) => `<div class="card">
        <div class="card-head"><strong>${esc(x.text)}</strong>${tag(`${tr.t("severity")} ${x.severity}`, toneOfSeverity(x.severity))}</div>
        ${bullets(x.remedies ?? [])}${note(x.source ?? "")}
      </div>`,
    )
    .join("")}`;
}

function healthWatchHtml(rows: Json[], tr: Translator): string {
  if (!rows?.length) return "";
  return `${h3(tr.t("health_watch"))}${table(
    [tr.t("point"), tr.t("nakshatra"), tr.t("body_parts"), tr.t("watch_for")],
    rows.map((r) => [tr.T(r.point), tr.T(r.nakshatra), r.parts ?? "", r.watch ?? ""]),
  )}${note(`${tr.t("health_disclaimer")} · ${rows[0].source ?? ""}`)}`;
}

function remedyDaysHtml(days: Json[], noteText: string | undefined, tr: Translator): string {
  if (!days?.length) return "";
  return `${h2(tr.t("remedy_days"))}${note(noteText ?? "")}${table(
    [tr.t("date"), tr.t("weekday"), tr.t("nakshatra"), tr.t("yogas"), tr.t("tara"), tr.t("for_planet")],
    days.map((d) => [
      formatDate(d.date, tr.lang),
      d.weekday ?? "",
      `${tr.T(d.nakshatra)} (${tr.T(d.tithi)})`,
      (d.yogas ?? []).join(", "),
      d.tara ?? "",
      (d.for_planets ?? []).map(tr.T).join(", ") || "—",
    ]),
  )}`;
}

function afflHtml(list: Json[], tr: Translator): string {
  if (!list?.length) return note(tr.t("no_afflictions"));
  return ["dosha", "yuti", "position"]
    .map((cat) => {
      const xs = list.filter((a) => a.category === cat);
      if (!xs.length) return "";
      return `${h3(`${tr.t(`cat_${cat}`)} (${xs.length})`)}${xs
        .map(
          (a) => `<div class="card">
            <div class="card-head"><strong>${esc(a.text)}</strong>${tag(`${tr.t("severity")} ${a.severity}`, toneOfSeverity(a.severity))}</div>
            ${note(`${tr.t("house")}: ${(a.houses ?? []).join(", ")} · ${tr.t("affects")}: ${(a.areas ?? []).map(humanize).join(", ")}`)}
          </div>`,
        )
        .join("")}`;
    })
    .join("");
}

function rinHtml(rin: Json[], rules: Json[] | undefined, tr: Translator): string {
  const rows = rin?.length
    ? rin
        .map(
          (x) => `<div class="card">
            <strong>${esc(x.name)}</strong>
            ${labelLine(tr.t("rin_trigger"), `${(x.trigger ?? []).map(tr.T).join(", ")} → ${tr.t("house")} ${(x.houses ?? []).join("/")}`)}
            ${labelLine(tr.t("rin_sign"), x.sign ?? "")}
            ${labelLine(tr.t("family_upay"), x.upay ?? "")}
            ${note(x.source ?? "")}
          </div>`,
        )
        .join("")
    : note(tr.t("no_rin"));
  const rulesHtml = rules?.length ? `${h3(tr.t("upay_rules"))}${bullets(rules.map((r) => `${r.text} (${r.source})`))}` : "";
  return `${h2(tr.t("rin"))}${rows}${rulesHtml}`;
}

function remedyPlanHtml(plan: Json[], tr: Translator): string {
  if (!plan?.length) return "";
  return `${h2(tr.t("remedy_plan"))}${plan
    .map(
      (fs) => `<div class="card">
        <div class="card-head"><strong>${esc(tr.T(fs.planet))}</strong>${tag(`${tr.t("severity")} ${fs.severity}`, toneOfSeverity(fs.severity))}</div>
        ${labelLine(tr.t("why_afflicted"), (fs.reasons ?? []).join("; "))}
        ${placementHtml(fs.placement, tr)}
        ${remedySetHtml(fs, tr)}
      </div>`,
    )
    .join("")}`;
}

function lkRowsHtml(list: Json[], annual: boolean, tr: Translator): string {
  return (list ?? [])
    .map((e) => {
      const x = annual ? e.annual : e;
      return `<div class="card">
        <div class="card-head"><strong>${esc(tr.T(e.planet))} – ${esc(tr.t("house"))} ${esc(x.house)}${x.house_info ? ` (${esc(x.house_info.name)})` : ""}</strong>
        ${x.pakka_ghar ? tag(tr.t("pakka"), "good") : ""}</div>
        ${x.title_hi ? note(`“${x.title_hi}”`) : ""}
        ${x.house_info ? note(`${tr.t("meaning")}: ${x.house_info.meaning}`) : ""}
        ${x.theme ? p(x.theme) : ""}
        ${x.upay?.length ? `<p><strong>${esc(tr.t("lk_upay"))}:</strong></p>${bullets(x.upay)}` : note(tr.t("upay_pending"))}
      </div>`;
    })
    .join("");
}

function simpleBody(r: SimpleReport, tr: Translator): string {
  const badge = r.rating_label ? `<p>${tag(`${tr.t("simple_now")}: ${r.rating_label}`, toneOfRating(r.rating))}</p>` : "";
  const secs = (r.sections ?? [])
    .map(
      (s) => `${h2(s.title)}
        ${(s.paras ?? []).map((t) => p(t)).join("")}
        ${s.months?.length ? `<div class="chips">${s.months.map((m) => tag(`${m.label}: ${m.rating_label}`, toneOfRating(m.rating))).join(" ")}</div>` : ""}
        ${s.items?.length ? s.items.map((it) => `<div class="card">${tag(it.priority_label, it.priority === "high" ? "bad" : "mixed")} ${p(it.text)}</div>`).join("") : ""}
        ${s.plans?.length ? s.plans.map((pl) => `<div class="card"><strong>${esc(tr.T(pl.planet))} · ${esc(tr.T(pl.day))}</strong>${p(pl.why)}${bullets(pl.steps, true)}</div>`).join("") : ""}`,
    )
    .join("");
  return `${badge}${secs}${note(r.closing ?? "")}`;
}

function dailyBody(r: Json, tr: Translator): string {
  const p0 = r.panchang ?? {};
  const cb = r.chandrabala ?? {};
  const tb = r.tarabala;
  const tip = r.daily_tip;
  const tm = (s?: string) => (s ? s.slice(11, 16) : "");
  const stats = statsGrid([
    { label: `${tr.t("vara")} / ${tr.t("tithi")}`, value: `${tr.T(p0.vara)} · ${tr.T(p0.tithi?.paksha)} ${tr.T(p0.tithi?.name)}` },
    { label: tr.t("nakshatra"), value: `${tr.T(p0.nakshatra?.name)} (${tr.t("ends")} ${tm(p0.nakshatra?.ends)})` },
    { label: tr.t("chandrabala"), value: `${tr.T(cb.moon_sign)} (${cb.house_from_moon}) · ${cb.label} (${tr.t("bindus")}: ${cb.bindus})` },
    ...(tb ? [{ label: tr.t("tarabala"), value: `${tb.name} · ${tb.meaning}` }] : []),
    ...(r.dasha_now?.length ? [{ label: tr.t("running_now"), value: r.dasha_now.map(tr.T).join(" / ") }] : []),
    { label: tr.t("rahu_kaal"), value: `${tm(p0.rahu_kaal?.start)}–${tm(p0.rahu_kaal?.end)}` },
  ]);
  const tipHtml = tip
    ? `<div class="card"><strong>${esc(tr.t("daily_tip"))} · ${esc(tr.T(tip.planet))}</strong>
        ${labelLine(tr.t("lucky_colour"), tip.colour ?? "")}
        ${p(tip.practice ?? "")}
        ${note(`${tr.t("sys_mantra")}: ${tip.mantra ?? ""} · ${tr.t("daana")}: ${tip.daana ?? ""}`)}
      </div>`
    : "";
  const areasHtml = (r.areas ?? [])
    .map((a: Json) => `<div class="card"><div class="card-head"><strong>${esc(a.title)}</strong>${tag(a.rating_label, toneOfRating(a.rating))}</div>${bullets(a.reasons ?? [])}</div>`)
    .join("");
  const transitsHtml = table(
    [tr.t("graha"), tr.t("sign"), tr.t("nakshatra"), tr.t("house"), tr.t("bindus"), ""],
    (r.transits ?? []).map((x: Json) => [
      tr.T(x.planet), tr.T(x.sign), tr.T(x.nakshatra), `${x.house_from_moon}/${x.house_from_lagna ?? ""}`, String(x.bindus ?? "—"), x.text ?? "",
    ]),
  );
  return `<p>${tag(`${formatDate(r.date, tr.lang)} · ${r.rating_label}`, toneOfRating(r.rating))}</p>
    ${p(r.summary ?? "")}
    ${stats}
    <div class="card"><strong>${esc(tr.t("daily_favour"))}</strong>${bullets(r.guidance?.favour ?? [])}</div>
    <div class="card"><strong>${esc(tr.t("daily_avoid"))}</strong>${bullets(r.guidance?.avoid ?? [])}</div>
    ${tipHtml}
    ${h3(tr.t("area_outlook"))}${areasHtml}
    ${h3(tr.t("transits_today"))}${transitsHtml}
    ${note(`${tr.t("method")}: ${r.method ?? ""}`)}
    ${note(r.disclaimer ?? "")}`;
}

function lifelongBody(r: Json, tr: Translator): string {
  const st = r.story, o = r.overview;
  const storyHtml = st
    ? `${h2(tr.t("life_story"))}
      <div class="grid-4">${(st.chapters ?? [])
        .map(
          (c: Json) => `<div class="tile${c.status === "present" ? " tile-active" : ""}">
            <div class="tile-title">${esc(tr.T(c.lord))}</div>
            <div class="tile-sub">${Math.round(c.age_from)}–${Math.round(c.age_to)}</div>
          </div>`,
        )
        .join("")}</div>
      ${(st.prologue ?? []).map((x: string) => p(x)).join("")}
      ${(st.chapters ?? [])
        .map(
          (c: Json) => `<div class="card">
            <div class="card-head"><strong>${esc(c.title)}</strong>${tag(c.rating_label, toneOfRating(c.rating))}</div>
            ${note(`${tr.t("chapter")} ${c.n} · ${String(c.start).slice(0, 4)}–${String(c.end).slice(0, 4)} · ${tr.t("age")} ${Math.round(c.age_from)}–${Math.round(c.age_to)}`)}
            ${(c.paragraphs ?? []).map((x: string) => p(x)).join("")}
          </div>`,
        )
        .join("")}
      ${(st.epilogue ?? []).map((x: string) => p(x)).join("")}`
    : "";

  const overviewHtml = o
    ? `${h2(tr.t("overview"))}${p(o.text)}
      ${statsGrid([
        { label: tr.t("strongest"), value: (o.strongest ?? []).map(tr.T).join(", ") },
        { label: tr.t("weakest"), value: (o.weakest ?? []).map(tr.T).join(", ") },
      ])}
      ${o.yogas?.length ? labelLine(tr.t("yogas_present"), o.yogas.join(", ")) : ""}`
    : "";

  const journeyHtml = r.journey?.length
    ? `${h2(tr.t("dasha_journey"))}${r.journey
        .map(
          (m: Json) => `<div class="card">
            <div class="card-head"><strong>${esc(tr.T(m.lord))} ${esc(tr.t("mahadasha"))}</strong>${tag(m.rating_label, toneOfRating(m.rating))}</div>
            ${note(`${formatDate(m.start, tr.lang)} → ${formatDate(m.end, tr.lang)} · ${tr.t("age")} ${m.age_from}–${m.age_to}`)}
            ${p(m.text)}
          </div>`,
        )
        .join("")}`
    : "";

  const milesHtml = r.milestones?.length
    ? `${h2(tr.t("milestones"))}${table(
        [tr.t("age"), `${tr.t("start")} – ${tr.t("end")}`, ""],
        r.milestones.map((m: Json) => [String(m.age), `${m.start} – ${m.end || "—"}`, m.text ?? ""]),
      )}`
    : "";

  return `${storyHtml}${overviewHtml}${journeyHtml}${milesHtml}${note(r.method ?? "")}${note(r.disclaimer ?? "")}`;
}

function yearlyBody(r: Json, tr: Translator): string {
  const tp = r.tithi_pravesha;
  return `${statsGrid([
    { label: tr.t("year"), value: String(r.year) },
    { label: tr.t("rating"), value: r.rating_label ?? "" },
    { label: tr.t("age"), value: r.age != null ? String(r.age) : "" },
  ])}${p(r.summary ?? "")}
  ${h3(tr.t("area_outlook"))}${(r.areas ?? [])
    .map((a: Json) => `<div class="card"><div class="card-head"><strong>${esc(a.title)}</strong>${tag(a.rating_label, toneOfRating(a.rating))}</div>${bullets(a.reasons ?? [])}</div>`)
    .join("")}
  ${h3(tr.t("dasha_periods_year"))}${(r.periods ?? [])
    .map((x: Json) => `<div class="card"><div class="card-head"><strong>${esc(tr.T(x.md))} / ${esc(tr.T(x.ad))}</strong>${tag(x.rating_label, toneOfRating(x.rating))}</div>${note(`${formatDate(x.start, tr.lang)} → ${formatDate(x.end, tr.lang)}`)}${p((x.themes ?? []).join("; "))}</div>`)
    .join("")}
  ${h3(tr.t("transits_year"))}${table(
    [tr.t("graha"), tr.t("sign"), tr.t("start"), tr.t("end"), tr.t("house")],
    (r.transits ?? []).map((x: Json) => [tr.T(x.planet), tr.T(x.sign), x.from, x.to, `${x.house_from_moon} · ${x.text}`]),
  )}
  ${h3(tr.t("month_by_month"))}${table(
    [tr.lang === "hi" ? "माह" : "Month", tr.t("rating"), tr.t("notes")],
    (r.months ?? []).map((m: Json) => [m.month, m.rating_label, (m.notes ?? []).join(" · ")]),
  )}
  ${tp ? `${h3(tr.t("tp_year"))}${p(`${formatDate(tp.moment, tr.lang)} → ${formatDate(tp.valid_until, tr.lang)} · ${tr.t("lagna")}: ${tr.T(tp.lagna)}`)}` : ""}
  ${h3(tr.t("years_ahead"))}${table(
    [tr.t("year"), tr.t("age"), tr.t("rating"), tr.t("mahadasha"), tr.t("jupiter_sign"), tr.t("saturn_sign")],
    (r.years ?? []).map((y: Json) => [String(y.year), String(y.age), y.rating_label, y.dasha, tr.T(y.jupiter), tr.T(y.saturn)]),
  )}`;
}

function issuesBody(r: Json, tr: Translator): string {
  const tp = r.tithi_pravesha, ss = r.sade_sati;
  return `${statsGrid([
    { label: tr.t("as_of"), value: formatDate(r.as_of, tr.lang) },
    { label: tr.t("running_now"), value: (r.dasha_now ?? []).map(tr.T).join(" / ") },
    { label: tr.t("age_running"), value: String(r.age_running ?? "") },
    { label: tr.t("tab_sade"), value: ss?.sade_sati ? tr.T(ss.phase) : ss?.dhaiya ? tr.T(ss.dhaiya) : tr.t("no") },
    ...(tp ? [{ label: tr.t("tp"), value: `${formatDate(tp.moment, tr.lang)} → ${formatDate(tp.valid_until, tr.lang)}` }] : []),
  ])}${(r.issues ?? [])
    .map(
      (i: Json) => `<div class="card">
        <div class="card-head"><strong>${i.rank}. ${esc(i.area_name)}</strong>${tag(tr.t(i.priority), i.priority === "high" ? "bad" : i.priority === "medium" ? "mixed" : "neutral")}</div>
        ${note(`${tr.t("key_planet")}: ${tr.T(i.key_planet)} · ${i.score}`)}
        ${bullets((i.evidence ?? []).map((e: Json) => `${e.text} (${e.source})`))}
        ${remedySetHtml(i.remedies?.full, tr)}
      </div>`,
    )
    .join("")}
  ${remedyDaysHtml(r.remedy_days, r.remedy_days_note, tr)}
  ${nakDoshasHtml(r.nakshatra_doshas, tr)}
  ${healthWatchHtml(r.health_watch, tr)}
  ${rinHtml(r.rin, r.upay_rules, tr)}
  ${h2(tr.t("natal_afflictions"))}${afflHtml(r.natal_afflictions, tr)}
  ${note(r.disclaimer ?? "")}`;
}

function doshaBody(r: Json, tr: Translator): string {
  const bad = (r.interpretation ?? []).filter((f: Json) => f.nature === "challenging" || f.category === "dosha");
  return `${h2(tr.t("natal_afflictions"))}${afflHtml(r.afflictions, tr)}
    ${nakDoshasHtml(r.nakshatra_doshas, tr)}
    ${remedyPlanHtml(r.remedy_plan, tr)}
    ${bad.length ? `${h2(`${tr.t("cat_dosha")} / ${tr.t("cat_yoga")}`)}${bad.map((f: Json) => `<div class="card"><strong>${esc(f.name)}</strong>${p(f.text)}${note(`${tr.t("source")}: ${f.source}`)}</div>`).join("")}` : ""}`;
}

function fullBody(r: Json, tr: Translator, style: ChartStyle = "north"): string {
  const c = r.chart, j = r.jaimini, av = r.ashtakavarga;
  const vmap = (D: string) => Object.fromEntries(Object.entries<Json>(c.vargas[D].planets).map(([k, s]) => [k, SIGNS.indexOf(s)]));
  const d1 = Object.fromEntries(Object.entries<Json>(c.planets).map(([k, v]) => [k, v.sign_index - 1]));
  const chartsHtml = `<div class="charts">${SHODASHVARGA_CHARTS
    .filter((D) => D === "D1" || c.vargas?.[D])
    .map((D) => {
      const key = `varga_${D.toLowerCase()}`;
      const name = tr.t(key);
      const caption = name !== key ? `${D} · ${name}` : D;
      return chartSvg(caption, D === "D1" ? c.lagna.sign_index - 1 : SIGNS.indexOf(c.vargas[D].lagna), D === "D1" ? d1 : vmap(D), tr, style);
    })
    .join("")}</div>`;
  const planetRows = Object.entries<Json>(c.planets).map(([k, v]) => [
    tr.T(k), tr.T(v.sign), v.degree_in_sign, `${tr.T(v.nakshatra.name)} (${v.nakshatra.pada})`, String(v.house), v.dignity === "n/a" ? "—" : tr.T(v.dignity),
  ]);
  const bhavRows = (r.bhavas ?? []).map((b: Json) => [
    String(b.house), b.name ?? "", b.meaning ?? "", tr.T(b.sign), `${tr.T(b.lord)} → ${b.lord_in}`, (b.occupants ?? []).map(tr.T).join(", ") || "—",
  ]);
  const savTotal = (av?.sav ?? []).reduce((a: number, b: number) => a + b, 0);

  return `${chartsHtml}
    ${h3(tr.t("positions"))}${table([tr.t("graha"), tr.t("sign"), tr.t("degree"), tr.t("nakshatra"), tr.t("house"), tr.t("dignity")], planetRows)}
    ${h3(tr.t("bhav_table"))}${table(["#", tr.t("bhav"), tr.t("meaning"), tr.t("sign"), tr.t("lord_in"), tr.t("occupants")], bhavRows)}
    ${h3(tr.t("planets_explained"))}${(r.placements ?? []).map((pl: Json) => placementHtml(pl, tr)).join("")}
    ${j?.karakas ? `${h3(tr.t("karakas"))}${table([tr.t("karaka_role"), tr.t("graha"), tr.t("meaning")], Object.entries<Json>(j.karakas).map(([k, v]) => [k, tr.T(v.planet), v.meaning]))}` : ""}
    ${av?.sav ? `${h3(tr.t("sav"))}${table([...(av.signs ?? []).map(tr.T), "Σ"], [[...(av.sav ?? []).map(String), String(savTotal)]])}` : ""}
    ${r.dasha?.mahadashas ? `${h3(tr.t("dasha_ad"))}${r.dasha.mahadashas.map((md: Json) => `<div class="card"><strong>${esc(tr.T(md.lord))} · ${esc(formatDate(md.start, tr.lang))} → ${esc(formatDate(md.end, tr.lang))}</strong>${note((md.sub ?? []).map((a: Json) => `${tr.T(a.lord)} ${ym(a.start)}`).join(" · "))}</div>`).join("")}` : ""}
    ${h2(tr.t("tab_interp"))}${(r.interpretation ?? []).map((f: Json) => `<div class="card"><strong>${esc(f.name)}</strong>${p(f.text)}${note(`${tr.t("source")}: ${f.source}`)}</div>`).join("")}
    ${h2(tr.t("natal_afflictions"))}${afflHtml(r.afflictions, tr)}
    ${remedyPlanHtml(r.remedy_plan, tr)}`;
}

function lifeAreasBody(r: Json, tr: Translator): string {
  return `${(r.areas ?? [])
    .map(
      (a: Json) => `<div class="card">
        <div class="card-head"><strong>${esc(a.title)}</strong>${tag(a.verdict, toneOfVerdict(a.verdict_key))}</div>
        ${note(`${tr.t("house")} ${a.house} (${tr.T(a.sign)}, ${tr.T(a.lord)}) · ${a.varga} · ${tr.T(a.karaka)}`)}
        ${bullets((a.points ?? []).map((x: Json) => x.text))}
        ${a.periods?.length ? labelLine(tr.t("periods"), a.periods.map((w: Json) => `${tr.T(w.md)}–${tr.T(w.ad)} (${ym(w.start)} → ${ym(w.end)})`).join(" · ")) : ""}
      </div>`,
    )
    .join("")}${note(r.areas?.[0]?.source ?? "")}`;
}

function varshphalBody(r: Json, tr: Translator, style: ChartStyle = "north"): string {
  const tp = r.tithi_pravesha, tc = tp.chart;
  const d1 = Object.fromEntries(Object.entries<Json>(tc.planets).map(([k, v]) => [k, v.sign_index - 1]));
  const annualHouses = Object.fromEntries(Object.entries<number>(r.lal_kitab.varshphal.annual_houses).map(([k, h]) => [k, h - 1]));
  const rows = Object.entries<Json>(tc.planets).map(([k, v]) => [
    tr.T(k), String(v.house), r.bhav_names?.[v.house]?.name ?? "", tr.T(v.sign), v.dignity === "n/a" ? "—" : tr.T(v.dignity), r.bhav_names?.[v.house]?.meaning ?? "",
  ]);
  return `${h3(tr.t("tp"))}${statsGrid([
    { label: tr.t("start"), value: tp.moment.replace("T", " ").slice(0, 16) },
    { label: tr.t("valid_until"), value: tp.valid_until.replace("T", " ").slice(0, 16) },
    { label: tr.t("vara_lord"), value: tr.T(tp.vara_lord) },
    { label: tr.t("hora_lord"), value: tr.T(tp.hora_lord) },
    { label: tr.t("lagna"), value: tr.T(tc.lagna.sign) },
  ])}
  <div class="charts">${chartSvg(tr.t("tp"), tc.lagna.sign_index - 1, d1, tr, style)}${northChartSvg(`${tr.t("lk_annual")} (${tr.t("year")} ${r.age})`, 0, annualHouses, tr)}</div>
  ${table([tr.t("graha"), `${tr.t("house")} (TP)`, tr.t("bhav"), tr.t("sign"), tr.t("dignity"), tr.t("meaning")], rows)}
  ${r.tajika ? `${h3("Tajika Varsha")}${statsGrid([
    { label: "Varshesha", value: tr.T(r.tajika.varshesha ?? "—") },
    ...(r.tajika.muntha ? [{ label: tr.t("muntha"), value: `${tr.T(r.tajika.muntha.sign)} (H${r.tajika.muntha.house ?? ""})` }] : []),
  ])}` : ""}
  ${h3(tr.t("lk_annual"))}${lkRowsHtml(r.lal_kitab.planets, true, tr)}`;
}

function lalKitabBody(r: Json, tr: Translator): string {
  const natal = Object.fromEntries(Object.entries<number>(r.varshphal.natal_houses).map(([k, h]) => [k, h - 1]));
  const annual = Object.fromEntries(Object.entries<number>(r.varshphal.annual_houses).map(([k, h]) => [k, h - 1]));
  const months = computeLalKitabMonths(r.varshphal?.annual_houses);
  const teva = analyzeLalKitabTeva(r.varshphal?.natal_houses, tr.lang);
  const tevaHtml = `${h2(tr.t("lk_teva"))}${note(tr.t("lk_teva_note"))}
    ${statsGrid([
      { label: tr.t("lk_awakened_houses"), value: `${teva.awakenedHouses.length}/12` },
      { label: tr.t("lk_sleeping_houses"), value: teva.sleepingHouses.join(", ") || "0" },
      { label: tr.t("pakka"), value: `${teva.pakkaCount}/9` },
      { label: tr.t("lk_sleeping_planets"), value: teva.sleepingPlanets.map(tr.T).join(", ") || "0" },
    ])}
    ${teva.flags.map((f) => `<div class="card"><strong>${esc(f.title)}</strong>${p(f.detail)}</div>`).join("")}
    ${h3(tr.t("lk_teva_houses"))}
    ${table(
      ["#", tr.t("lk_fixed_sign"), tr.t("pakka"), tr.t("occupants"), tr.t("lk_drishti_from"), tr.t("lk_state"), tr.t("lk_awaken_tip")],
      teva.houseRows.map((x) => [
        `H${x.house}`,
        tr.T(x.fixedSign),
        x.pakkaLords.map(tr.T).join(", "),
        x.occupants.map(tr.T).join(", ") || "—",
        x.aspectedByHouses.map((n) => `H${n}`).join(", ") || "—",
        tr.t(`lk_${x.state}`),
        x.awakeningTip,
      ]),
    )}
    ${h3(tr.t("lk_teva_planets"))}
    ${table(
      [tr.t("graha"), tr.t("house"), tr.t("dignity"), tr.t("lk_aspects_to"), tr.t("lk_state")],
      teva.planetRows.map((x) => [
        tr.T(x.planet),
        `H${x.house}`,
        tr.t(x.dignity === "neutral" ? "lk_status_neutral" : `lk_status_${x.dignity}`),
        x.aspectsToHouses.map((n) => `H${n}`).join(", ") || "—",
        x.isSleepingPlanet ? tr.t("lk_sleeping_planet") : tr.t("lk_awakened"),
      ]),
    )}`;
  const monthChartsHtml = months.length
    ? `${h3(tr.t("lk_12_months"))}<div class="charts">${months
        .map((m) => {
          const placed = Object.fromEntries(Object.entries(m.houses).map(([k, h]) => [k, h - 1]));
          return northChartSvg(`${tr.t("lk_month")} ${m.month}`, 0, placed, tr);
        })
        .join("")}</div>`
    : "";
  return `${note(tr.t("lk_note"))}
    <div class="charts">${northChartSvg(tr.t("lk_chart"), 0, natal, tr)}${northChartSvg(`${tr.t("lk_annual")} (${tr.t("age_running")} ${r.age})`, 0, annual, tr)}</div>
    ${tevaHtml}
    ${monthChartsHtml}
    ${labelLine(tr.t("empty_houses"), (r.empty_houses ?? []).join(", "))}
    ${lkRowsHtml(r.planets, false, tr)}
    ${r.quick?.length ? `${h3(tr.t("lk_quick"))}${bullets(r.quick.filter(Boolean).map((q: Json) => `${tr.T(q.planet)}: ${q.text}`))}` : ""}
    ${rinHtml(r.rin, r.rules, tr)}`;
}

function nakshatraBody(r: Json, tr: Translator): string {
  return `${statsGrid([
    { label: tr.t("janma_nak"), value: `${tr.T(r.janma_nakshatra)} (${r.pada}) · ${tr.T(r.lord)}` },
    { label: tr.t("anujanma"), value: tr.T(r.anujanma) },
    { label: tr.t("trijanma"), value: tr.T(r.trijanma) },
    { label: tr.t("ghat_nak"), value: tr.T(r.ghat_nakshatra) },
  ])}
  ${nakDoshasHtml(r.birth_doshas, tr, true)}
  ${remedyDaysHtml(r.remedy_days, r.remedy_days_note, tr)}
  ${h3(tr.t("taras"))}${(r.taras ?? [])
    .map((x: Json, i: number) => `<div class="card"><strong>${i + 1}. ${esc(x.tara)}</strong>${note(x.meaning ?? "")}${p((x.nakshatras ?? []).map(tr.T).join(", "))}</div>`)
    .join("")}
  ${healthWatchHtml(r.health, tr)}
  ${note(r.source ?? "")}`;
}

function tirthaBody(r: Json, tr: Translator): string {
  const tn = r.tantra;
  const templeCard = (x: Json) => `<div class="card">
    <strong>${esc(x.name)}</strong>${note(`${x.place}, ${x.state}`)}
    ${p(x.what ?? "")}${note(`${tr.t("when_to_go")}: ${x.when} · ${tr.t("deity_label")}: ${x.deity}`)}
  </div>`;
  return `${note(r.note ?? "")}
    ${h2(tr.t("temples_for_you"))}${(r.suggested ?? []).map(templeCard).join("")}
    ${h2(tr.t("tantra_layer"))}${(tn?.for_you ?? []).map((m: Json) => `<div class="card"><strong>${esc(tr.T(m.planet))} → ${esc(m.mahavidya)}</strong>${bullets(m.items ?? [])}</div>`).join("")}
    ${tn?.principles?.length ? `${h3(tr.t("tantra_principles"))}${bullets(tn.principles.map((x: Json) => `${x.text} (${tr.t("book_page")} ${x.page})`), true)}` : ""}
    ${tn?.ten_flowers ? `${h3(tr.t("ten_flowers"))}${p(tn.ten_flowers.verse ?? "")}${note((tn.ten_flowers.flowers ?? []).map((f: Json) => f.name).join(" · "))}` : ""}
    ${h2(tr.t("temple_directory"))}${(r.directory ?? []).map(templeCard).join("")}`;
}

/** Picks the Bhrigu Samhita reading text for the selected language, falling back to `text_hi`. */
export function bhriguReadingText(reading: Json, lang: Lang): string {
  if (lang === "hi") return reading?.text_hi ?? reading?.text ?? "";
  return reading?.text_en ?? reading?.text ?? reading?.text_hi ?? "";
}

function kpBody(r: Json, tr: Translator): string {
  const fmtHouses = (hs?: number[]) => (hs?.length ? hs.join(", ") : "—");
  const fmtPlanets = (ps?: string[]) => (ps?.length ? ps.map((x) => tr.T(x)).join(", ") : "—");
  const ayan = r.ayanamsa ? `${humanize(r.ayanamsa.name ?? "krishnamurti")} (${r.ayanamsa.dms ?? ""})` : "";
  const asc = r.ascendant ?? {};
  const rps = r.ruling_planets ?? {};
  const today = r.today ?? {};
  const todayRps = today.ruling_planets ?? rps;
  const nadi = r.nadi ?? {};
  const aspects = r.cusp_aspects ?? {};

  const summaryStats = statsGrid([
    { label: tr.t("ayanamsa"), value: ayan },
    { label: tr.t("lagna"), value: `${tr.T(asc.sign)} ${asc.degree_in_sign ?? ""}`.trim() },
    { label: tr.t("kp_star_lord"), value: tr.T(asc.star_lord) },
    { label: tr.t("kp_sub_lord"), value: tr.T(asc.sub_lord) },
    { label: tr.t("kp_sub_sub_lord"), value: tr.T(asc.sub_sub_lord) },
  ]);

  const planetsTbl = table(
    [tr.t("graha"), tr.t("house"), tr.t("sign"), tr.t("degree"), tr.t("nakshatra"), tr.t("kp_sign_lord"), tr.t("kp_star_lord"), tr.t("kp_sub_lord"), tr.t("kp_sub_sub_lord")],
    (r.planets ?? []).map((x: Json) => [
      `${tr.T(x.planet)}${x.retrograde ? " (R)" : ""}${x.untenanted ? ` · ${tr.t("kp_untenanted")}` : ""}`,
      String(x.house ?? ""),
      tr.T(x.sign),
      x.degree_in_sign ?? "",
      `${tr.T(x.nakshatra)} (${x.pada ?? ""})`,
      tr.T(x.sign_lord),
      tr.T(x.star_lord),
      tr.T(x.sub_lord),
      tr.T(x.sub_sub_lord),
    ]),
  );

  const cuspsTbl = table(
    [tr.t("house"), tr.t("sign"), tr.t("degree"), tr.t("nakshatra"), tr.t("kp_sign_lord"), tr.t("kp_star_lord"), tr.t("kp_sub_lord"), tr.t("kp_sub_sub_lord"), tr.t("occupants")],
    (r.cusps ?? []).map((c: Json) => [
      String(c.house ?? ""),
      tr.T(c.sign),
      c.degree_in_sign ?? "",
      `${tr.T(c.nakshatra)} (${c.pada ?? ""})`,
      tr.T(c.sign_lord),
      tr.T(c.star_lord),
      tr.T(c.sub_lord),
      tr.T(c.sub_sub_lord),
      fmtPlanets(c.planets),
    ]),
  );

  const nodeCards = Object.entries<any>(r.node_agents ?? {})
    .map(
      ([node, ag]) => `<div class="card">
        <div class="card-head"><strong>${esc(tr.T(node))}</strong>${note(`${tr.t("kp_sign_lord")}: ${tr.T(ag.sign_lord)} · ${tr.t("kp_star_lord")}: ${tr.T(ag.star_lord)}`)}</div>
        ${labelLine(tr.t("planets"), fmtPlanets(ag.represented_planets))}
        ${labelLine(tr.t("house"), fmtHouses(ag.represented_houses))}
      </div>`,
    )
    .join("");

  const rpCard = `<div class="card">
    <div class="card-head"><strong>${esc(tr.t("kp_ruling_planets"))}</strong>${note(rps.at ?? "")}</div>
    ${labelLine(tr.t("vara_lord"), tr.T(rps.day_lord))}
    ${labelLine(tr.t("lagna"), `${tr.T(rps.ascendant?.sign)} · ${tr.T(rps.ascendant?.sign_lord)} / ${tr.T(rps.ascendant?.star_lord)} / ${tr.T(rps.ascendant?.sub_lord)}`)}
    ${labelLine(tr.t("moon_sign"), `${tr.T(rps.moon?.sign)} · ${tr.T(rps.moon?.sign_lord)} / ${tr.T(rps.moon?.star_lord)} / ${tr.T(rps.moon?.sub_lord)}`)}
    <div class="chips">${(rps.ruling_planets ?? []).map((rp: Json) => tag(`${tr.T(rp.planet)} ×${rp.weight}${rp.retrograde ? " (R)" : ""}`, rp.retrograde ? "mixed" : "accent")).join("")}</div>
  </div>`;

  const houseSigTbl = table(
    [tr.t("house"), tr.t("sign"), "A", "B", "C", "D", tr.t("kp_significators_rps")],
    (r.house_significators ?? []).map((h: Json) => [
      String(h.house ?? ""),
      `${tr.T(h.sign)} (${tr.T(h.owner)})`,
      fmtPlanets(h.level_a),
      fmtPlanets(h.level_b),
      fmtPlanets(h.level_c),
      fmtPlanets(h.level_d),
      fmtPlanets(h.significators),
    ]),
  );

  const planetSigTbl = table(
    [tr.t("graha"), tr.t("house"), tr.t("kp_star_lord"), tr.t("kp_sub_lord"), tr.t("kp_focus_houses")],
    (r.planet_significators ?? []).map((x: Json) => [
      tr.T(x.planet),
      String(x.house ?? ""),
      `${tr.T(x.star_lord)} (${fmtHouses(x.star_lord_houses)})`,
      tr.T(x.sub_lord),
      fmtHouses(x.signified_houses),
    ]),
  );

  const fourStepTbl = table(
    [tr.t("graha"), "1", "2", "3", "4", tr.t("all")],
    (r.four_step ?? []).map((f: Json) => [
      `${tr.T(f.planet)}${f.untenanted ? ` (${tr.t("kp_untenanted")})` : ""}`,
      `${tr.T(f.step_1?.lord)}: ${fmtHouses(f.step_1?.houses)}`,
      `${tr.T(f.step_2?.lord)}: ${fmtHouses(f.step_2?.houses)}`,
      `${tr.T(f.step_3?.lord)}: ${fmtHouses(f.step_3?.houses)}`,
      `${tr.T(f.step_4?.lord)}: ${fmtHouses(f.step_4?.houses)}`,
      fmtHouses(f.all_houses),
    ]),
  );

  const interlinkSubTbl = table(
    [tr.t("house"), tr.t("kp_sub_lord"), "Involvement", tr.t("kp_sub_sub_lord"), "Commitment", tr.t("verdict")],
    (r.cuspal_interlink_sub ?? []).map((x: Json) => [
      `${x.house} (${tr.T(x.sign)})`,
      `${tr.T(x.sub_lord)} → ${tr.T(x.sub_star_lord)}`,
      fmtHouses(x.involvement),
      tr.T(x.sub_sub_lord),
      fmtHouses(x.commitment),
      x.verdict ?? "",
    ]),
  );

  const interlinkSubSubTbl = table(
    [tr.t("house"), tr.t("kp_sub_lord"), tr.t("kp_sub_sub_lord"), "CSSL Star", tr.t("all"), tr.t("verdict")],
    (r.cuspal_interlink_sub_sub ?? []).map((x: Json) => [
      String(x.house ?? ""),
      `${tr.T(x.sub_lord)} (${fmtHouses(x.sub_houses)})`,
      `${tr.T(x.sub_sub_lord)} (${fmtHouses(x.sub_sub_houses)})`,
      `${tr.T(x.cssl_star_lord)} (${fmtHouses(x.cssl_star_houses)})`,
      fmtHouses(x.final_houses),
      x.verdict ?? "",
    ]),
  );

  const nadiV1Tbl = table(
    [tr.t("graha"), "PL", "NL", "SL", "Strong", "Supporting"],
    (nadi.view1 ?? []).map((x: Json) => [
      tr.T(x.planet),
      `${tr.T(x.line_pl?.lord)} (${fmtHouses(x.line_pl?.houses)})`,
      `${tr.T(x.line_nl?.lord)} (${fmtHouses(x.line_nl?.houses)})`,
      `${tr.T(x.line_sl?.lord)} (${fmtHouses(x.line_sl?.houses)})`,
      fmtHouses(x.strong_houses),
      fmtHouses(x.supporting_houses),
    ]),
  );

  const nadiV2Tbl = table(
    [tr.t("house"), tr.t("kp_sub_lord"), "Strong", "Sub-level", tr.t("all")],
    (nadi.view2_houses ?? []).map((x: Json) => [
      String(x.house ?? ""),
      tr.T(x.cusp_sub_lord),
      fmtPlanets(x.strong_planets),
      fmtPlanets(x.sub_level_planets),
      fmtPlanets(x.all_planets),
    ]),
  );

  const aspectHitsTbl = table(
    [tr.t("house"), tr.t("graha"), "Aspect", "Orb", "Nature"],
    (aspects.hits ?? []).map((h: Json) => [
      `${h.cusp} (${tr.T(h.cusp_sign)})`,
      `${tr.T(h.planet)} (H${h.planet_house})`,
      `${h.aspect ?? ""} (${h.angle ?? ""}°)`,
      h.orb_dms ?? "",
      h.nature ?? "",
    ]),
  );

  const todayDasha = today.dasha ?? {};
  const todayTransitsTbl = table(
    [tr.t("graha"), tr.t("house"), tr.t("sign"), tr.t("nakshatra"), tr.t("kp_star_lord"), tr.t("kp_sub_lord"), "RP / Dasha"],
    (today.transits ?? []).map((x: Json) => [
      `${tr.T(x.planet)}${x.retrograde ? " (R)" : ""}`,
      String(x.natal_house ?? ""),
      `${tr.T(x.sign)} ${x.degree_in_sign ?? ""}`,
      tr.T(x.nakshatra),
      tr.T(x.star_lord),
      tr.T(x.sub_lord),
      [x.nl_in_rp && "NL∈RP", x.sl_in_rp && "SL∈RP", x.dasha_sync && "Dasha"].filter(Boolean).join(" · ") || "—",
    ]),
  );

  return `${summaryStats}
    ${h2(tr.t("kp_planets"))}${planetsTbl}
    ${h2(tr.t("kp_cusps"))}${cuspsTbl}
    ${nodeCards ? `${h3(tr.t("kp_node_agents"))}${nodeCards}` : ""}
    ${h2(tr.t("kp_significators_rps"))}${rpCard}
    ${h3(tr.t("kp_house_significators"))}${houseSigTbl}
    ${h3(tr.t("kp_planet_significators"))}${planetSigTbl}
    ${h2(tr.t("kp_four_step"))}${fourStepTbl}
    ${h2(tr.t("kp_cuspal_interlinks"))}
    ${h3(tr.t("kp_interlink_sub"))}${interlinkSubTbl}
    ${h3(tr.t("kp_interlink_sub_sub"))}${interlinkSubSubTbl}
    ${h2(tr.t("kp_nadi"))}
    ${h3(tr.t("kp_nadi_view1"))}${nadiV1Tbl}
    ${h3(tr.t("kp_nadi_view2"))}${nadiV2Tbl}
    ${h2(tr.t("kp_cusp_aspects"))}${aspectHitsTbl}
    ${h2(tr.t("kp_today"))}
    ${note(today.at ?? "")}
    ${todayDasha.current ? labelLine(tr.t("running_now"), `${todayDasha.current.map((p: string) => tr.T(p)).join(" / ")}${todayDasha.sookshma ? ` / ${tr.T(todayDasha.sookshma)}` : ""}`) : ""}
    ${today.summary?.focus_houses?.length ? labelLine(tr.t("kp_focus_houses"), fmtHouses(today.summary.focus_houses)) : ""}
    ${today.summary?.dasha_rp_matches?.length ? labelLine(tr.t("kp_dasha_rp_sync"), fmtPlanets(today.summary.dasha_rp_matches)) : ""}
    ${todayRps.ruling_planets ? `<div class="chips">${todayRps.ruling_planets.map((rp: Json) => tag(`${tr.T(rp.planet)} ×${rp.weight}`, "accent")).join("")}</div>` : ""}
    ${todayTransitsTbl}`;
}

function bhriguBody(r: Json, tr: Translator): string {
  return `${note(tr.t("ocr_note"))}${h3(`${tr.t("bhrigu_lagna")}: ${tr.T(r.lagna)}`)}
    ${(r.readings ?? [])
      .map(
        (x: Json) => `<div class="card">
          <div class="card-head"><strong>${esc(tr.T(x.planet))} – ${esc(tr.t("house"))} ${esc(x.house)}</strong>${note(`p. ${x.printed_page}`)}</div>
          ${x.found ? p(bhriguReadingText(x, tr.lang)) : note(tr.t("not_split"))}
        </div>`,
      )
      .join("")}${note(r.source ?? "")}`;
}

function numerologyBody(data: Json, tr: Translator): string {
  const splitArr = (v: unknown) =>
    Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split(/,|।|·/).map((s) => s.trim()).filter(Boolean) : [];
  const toDigit = (v: unknown): 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 =>
    (Math.max(1, Math.min(9, Number(v) || 1)) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9);
  const r: NumerologyReportData = "keyDetails" in data && data.keyDetails
    ? (data as NumerologyReportData)
    : (() => {
        const kd0 = (data.key_details ?? {}) as Json;
        const rad = (data.radical ?? {}) as Json;
        const dest = (data.destiny ?? {}) as Json;
        const na0 = (data.name_analysis ?? {}) as Json;
        const apt0 = (data.auspicious_place_time ?? {}) as Json;
        const hc0 = (data.health_career ?? {}) as Json;
        const fr0 = (data.fasts_remedies ?? {}) as Json;
        return {
          lang: tr.lang,
          keyDetails: {
            name: String(kd0.name ?? data.name ?? "—"),
            dob: String(kd0.dob ?? data.dob ?? "—"),
            place: String(kd0.place ?? ""),
            mulank: toDigit(kd0.radical_number ?? 1),
            bhagyank: toDigit(kd0.destiny_number ?? 1),
            namank: toDigit(kd0.name_number ?? na0.chaldean_number ?? 1),
            chaldeanCompound: Number(kd0.name_compound ?? na0.chaldean_compound ?? 0),
            pythagoreanNamank: toDigit(na0.pythagorean_number ?? 1),
            pythagoreanCompound: Number(na0.pythagorean_compound ?? 0),
            rulingPlanet: String(kd0.ruling_planet ?? ""),
            destinyPlanet: String(kd0.destiny_planet ?? ""),
            namePlanet: String(kd0.name_planet ?? na0.planet ?? ""),
            friendlyNumbers: Array.isArray(kd0.friendly_numbers) ? kd0.friendly_numbers : [],
            neutralNumbers: Array.isArray(kd0.neutral_numbers) ? kd0.neutral_numbers : [],
            enemyNumbers: Array.isArray(kd0.enemy_numbers) ? kd0.enemy_numbers : [],
            luckyColors: splitArr(kd0.lucky_colors),
            avoidColors: splitArr(kd0.avoid_colors),
            luckyDays: splitArr(kd0.lucky_days),
            luckyDates: Array.isArray(kd0.lucky_dates) ? kd0.lucky_dates : [],
            luckyGem: String(kd0.lucky_gem ?? fr0.gem ?? "—"),
            luckyMetal: String(kd0.lucky_metal ?? fr0.metal ?? "—"),
            luckyDirection: String(kd0.direction ?? apt0.direction ?? "—"),
            deity: String(kd0.deity ?? fr0.deity ?? "—"),
            mantra: String(kd0.mantra ?? fr0.mantra ?? "—"),
          },
          radical: {
            number: toDigit(rad.number ?? kd0.radical_number ?? 1),
            dayCompound: Number(rad.number ?? 1),
            planet: String(rad.planet ?? ""),
            summary: String(rad.summary ?? ""),
            strengths: Array.isArray(rad.points) ? rad.points : [],
            cautions: [],
          },
          destiny: {
            number: toDigit(dest.number ?? kd0.destiny_number ?? 1),
            dateCompound: Number(dest.number ?? 1),
            planet: String(dest.planet ?? ""),
            summary: String(dest.summary ?? dest.synergy_with_radical ?? ""),
            synergyWithRadical: typeof dest.synergy_with_radical === "string" ? dest.synergy_with_radical : undefined,
            points: Array.isArray(dest.points) ? dest.points : [],
            mulankSynergy: String(dest.compatibility?.label ?? ""),
            mulankSynergyTone: "mixed",
          },
          nameAnalysis: {
            name: String(na0.clean_name ?? data.name ?? "—"),
            breakdown: Array.isArray(na0.chaldean_letters)
              ? (na0.chaldean_letters as Json[]).map((l) => ({
                  char: String(l.char ?? ""),
                  chaldean: Number(l.value ?? l.chaldean ?? 0),
                  pythagorean: Number(l.value ?? l.pythagorean ?? 0),
                }))
              : [],
            chaldeanCompound: Number(na0.chaldean_compound ?? 0),
            chaldeanSingle: toDigit(na0.chaldean_number ?? 1),
            pythagoreanCompound: Number(na0.pythagorean_compound ?? 0),
            pythagoreanSingle: toDigit(na0.pythagorean_number ?? 1),
            planet: String(na0.planet ?? ""),
            verdictWithRadical: String(na0.vs_radical?.label ?? "—"),
            verdictWithRadicalTone: "mixed",
            verdictWithDestiny: String(na0.vs_destiny?.label ?? "—"),
            verdictWithDestinyTone: "mixed",
            overallTone: "mixed",
            guidance: String(na0.verdict ?? ""),
            summary: typeof na0.summary === "string" && na0.summary !== na0.verdict ? na0.summary : undefined,
          },
          auspiciousPlaceTime: {
            directions: String(apt0.direction ?? "—"),
            destinyDirection: typeof apt0.destiny_direction === "string" ? apt0.destiny_direction : undefined,
            places: splitArr(apt0.places),
            placesText: typeof apt0.places === "string" ? apt0.places : undefined,
            bestTimeOfDay: String(apt0.times ?? "—"),
            timesText: typeof apt0.times === "string" ? apt0.times : undefined,
            luckyDates: Array.isArray(apt0.lucky_dates) ? apt0.lucky_dates : [],
            favourableDays: splitArr(apt0.lucky_days),
            favourableMonths: [],
          },
          healthCareer: {
            healthRisks: splitArr(hc0.health),
            healthAdvice: [],
            careerFields: splitArr(hc0.career),
            workStyle: String(hc0.destiny_career ?? ""),
            healthText: typeof hc0.health === "string" ? hc0.health : undefined,
            careerText: typeof hc0.career === "string" ? hc0.career : undefined,
            destinyCareerText: typeof hc0.destiny_career === "string" && hc0.destiny_career !== hc0.career ? hc0.destiny_career : undefined,
          },
          fastsRemedies: {
            fastDay: String(fr0.fast ?? "—"),
            fastPractice: String(fr0.fast ?? ""),
            deity: String(fr0.deity ?? "—"),
            mantra: String(fr0.mantra ?? "—"),
            gem: String(fr0.gem ?? kd0.lucky_gem ?? "—"),
            metal: String(fr0.metal ?? kd0.lucky_metal ?? "—"),
            charities: Array.isArray(fr0.charities) ? fr0.charities : [],
            remedies: Array.isArray(fr0.remedies) ? fr0.remedies : [],
          },
          source: typeof data.source === "string" ? data.source : undefined,
        };
      })();
  const kd = r.keyDetails;
  const na = r.nameAnalysis;
  const apt = r.auspiciousPlaceTime;
  const hc = r.healthCareer;
  const fr = r.fastsRemedies;

  const stats = statsGrid([
    { label: tr.t("num_mulank"), value: `${kd.mulank} · ${kd.rulingPlanet}` },
    { label: tr.t("num_bhagyank"), value: `${kd.bhagyank} · ${kd.destinyPlanet}` },
    { label: tr.t("num_namank"), value: `${kd.namank} (${kd.chaldeanCompound})` },
    { label: tr.t("num_lucky_dates"), value: `${kd.luckyDates.join(", ")} · ${kd.luckyDirection}` },
  ]);

  const keyDetailsCard = `<div class="card">
    <div class="card-head"><strong>${esc(kd.name)} · ${esc(kd.dob)}</strong>${tag(kd.rulingPlanet, "accent")}</div>
    ${kd.place && kd.place !== "—" ? labelLine(tr.t("place"), kd.place) : ""}
    ${labelLine(tr.t("num_ruling_planet"), kd.rulingPlanet)}
    ${labelLine(tr.t("num_destiny_planet"), kd.destinyPlanet)}
    ${labelLine(tr.t("num_friendly"), kd.friendlyNumbers.join(", "))}
    ${labelLine(tr.t("num_neutral"), kd.neutralNumbers.join(", "))}
    ${labelLine(tr.t("num_enemy"), kd.enemyNumbers.join(", "))}
    ${labelLine(tr.t("num_lucky_colors"), kd.luckyColors.join(", "))}
    ${kd.avoidColors.length ? labelLine(tr.t("num_avoid_colors"), kd.avoidColors.join(", ")) : ""}
    ${labelLine(tr.t("num_lucky_days"), kd.luckyDays.join(", "))}
    ${labelLine(tr.t("num_lucky_dates"), kd.luckyDates.join(", "))}
    ${labelLine(tr.t("num_lucky_gem"), `${kd.luckyGem}${kd.luckyMetal && kd.luckyMetal !== "—" ? ` · ${kd.luckyMetal}` : ""}`)}
    ${labelLine(tr.t("num_direction"), kd.luckyDirection)}
    ${labelLine(tr.t("num_deity"), kd.deity)}
    ${kd.mantra && kd.mantra !== "—" ? labelLine(tr.t("num_mantra"), kd.mantra) : ""}
  </div>`;

  const radicalCard = `<div class="card">
    <div class="card-head"><strong>${esc(tr.t("num_ruling_planet"))}: ${esc(r.radical.planet)} · ${esc(tr.t("num_mulank"))} ${r.radical.number}</strong>${tag(r.radical.planet, "accent")}</div>
    ${p(r.radical.summary)}
    ${bullets(r.radical.strengths)}
    ${r.radical.cautions.length ? `${h3(tr.t("num_cautions"))}${bullets(r.radical.cautions)}` : ""}
  </div>`;

  const destinyCard = `<div class="card">
    <div class="card-head"><strong>${esc(tr.t("num_bhagyank"))}: ${r.destiny.number} (${esc(r.destiny.planet)})</strong>${tag(r.destiny.mulankSynergy, r.destiny.mulankSynergyTone)}</div>
    ${p(r.destiny.summary)}
    ${r.destiny.synergyWithRadical ? note(r.destiny.synergyWithRadical) : ""}
    ${r.destiny.points?.length ? bullets(r.destiny.points) : ""}
  </div>`;

  const nameCard = `<div class="card">
    <div class="card-head"><strong>${esc(na.name)} · ${esc(tr.t("num_namank"))}: ${na.chaldeanSingle} (${na.chaldeanCompound})</strong>${tag(na.planet, na.overallTone)}</div>
    ${labelLine(tr.t("num_chaldean_sys"), `${na.chaldeanSingle} (${tr.t("num_compound_total")}: ${na.chaldeanCompound})`)}
    ${labelLine(tr.t("num_pythagorean_sys"), `${na.pythagoreanSingle} (${tr.t("num_compound_total")}: ${na.pythagoreanCompound})`)}
    ${labelLine(tr.t("num_synergy_radical"), na.verdictWithRadical)}
    ${labelLine(tr.t("num_synergy_destiny"), na.verdictWithDestiny)}
    ${p(na.guidance)}
    ${na.summary ? note(na.summary) : ""}
    ${na.breakdown.length ? `<div class="chips">${na.breakdown.map((lv) => tag(`${lv.char}=${lv.chaldean}`, "neutral")).join("")}</div>` : ""}
  </div>`;

  const placeTimeCard = `<div class="card">
    ${h3(`${tr.t("num_places_head")} · ${apt.directions}`)}
    ${apt.placesText ? p(apt.placesText) : bullets(apt.places)}
    ${note(`${tr.t("num_direction")}: ${apt.directions}${apt.destinyDirection ? ` (${tr.t("num_bhagyank")}: ${apt.destinyDirection})` : ""}`)}
    ${h3(tr.t("num_times_head"))}
    ${p(apt.timesText || apt.bestTimeOfDay)}
    ${note(`${tr.t("num_lucky_days")}: ${apt.favourableDays.join(", ")} · ${tr.t("num_lucky_dates")}: ${apt.luckyDates.join(", ")}`)}
    ${apt.favourableMonths.length ? `${h3(tr.t("num_months"))}${bullets(apt.favourableMonths)}` : ""}
  </div>`;

  const healthCareerCard = `<div class="card">
    ${h3(tr.t("num_health_head"))}
    ${hc.healthText ? p(hc.healthText) : bullets(hc.healthRisks)}
    ${hc.healthAdvice.length ? `${h3(tr.t("num_health_tips"))}${bullets(hc.healthAdvice)}` : ""}
    ${h3(tr.t("num_career_head"))}
    ${hc.careerText ? p(hc.careerText) : bullets(hc.careerFields)}
    ${hc.destinyCareerText ? note(`${tr.t("num_bhagyank")}: ${hc.destinyCareerText}`) : ""}
    ${note(tr.t("health_disclaimer"))}
  </div>`;

  const fastsRemediesCard = `<div class="card">
    <div class="card-head"><strong>${esc(tr.t("num_recommended_fast"))}</strong>${tag(fr.deity, "accent")}</div>
    ${p(fr.fastPractice || fr.fastDay)}
    ${labelLine(tr.t("num_deity"), fr.deity)}
    ${labelLine(tr.t("num_mantra"), fr.mantra)}
    ${labelLine(tr.t("num_lucky_gem"), fr.gem ?? kd.luckyGem)}
    ${labelLine(tr.t("num_lucky_metal"), fr.metal ?? kd.luckyMetal)}
    ${fr.charities.length ? `${h3(tr.t("num_charity"))}${bullets(fr.charities)}` : ""}
    ${h3(tr.t("num_remedies_head"))}${bullets(fr.remedies)}
  </div>`;

  return `${stats}
    ${h2(tr.t("num_key_details"))}${keyDetailsCard}
    ${h2(tr.t("num_radical"))}${radicalCard}
    ${h2(tr.t("num_destiny"))}${destinyCard}
    ${h2(tr.t("num_name"))}${nameCard}
    ${h2(tr.t("num_place_time"))}${placeTimeCard}
    ${h2(tr.t("num_health_career"))}${healthCareerCard}
    ${h2(tr.t("num_fasts_remedies"))}${fastsRemediesCard}
    ${note(r.source || tr.t("num_source_note"))}`;
}

function predictionsBody(data: Json, tr: Translator): string {
  const r = data as GeneralPredictionsData;
  return `${statsGrid([
    { label: tr.t("lagna"), value: tr.T(r.lagnaSign) },
    { label: tr.t("moon_sign"), value: tr.T(r.moonSign) },
    { label: tr.t("nakshatra"), value: `${tr.T(r.nakshatra)} (${r.pada})` },
    { label: tr.t("atmakaraka"), value: tr.T(r.atmakaraka) },
  ])}
  ${h2(tr.t("pred_lagna"))}<div class="card"><strong>${esc(tr.T(r.lagnaSign))} · ${esc(tr.t("lord"))}: ${esc(tr.T(r.lagnaLord))}</strong>${p(r.lagnaPrediction)}${labelLine(tr.t("pred_career"), r.careerOutlook)}</div>
  ${h2(tr.t("pred_moon"))}<div class="card"><strong>${esc(tr.T(r.moonSign))} · ${esc(tr.T(r.nakshatra))}</strong>${p(r.moonPrediction)}</div>
  ${h2(tr.t("pred_lord_dasha"))}<div class="card">${labelLine(tr.t("tab_sade"), r.sadeSatiLabel)}${p(r.lagnaLordPrediction)}${p(r.dashaOutlook)}${h3(tr.t("pred_strengths"))}${bullets(r.strengths)}${h3(tr.t("pred_cautions"))}${bullets(r.cautions)}</div>
  ${h2(tr.t("pred_gem_guide"))}<div class="card">${labelLine(tr.t("pred_life_stone"), r.lifeStone.name)}${labelLine(tr.t("pred_sub_stone"), r.lifeStone.sub)}${labelLine(tr.t("pred_rudraksha"), r.lifeStone.rudraksha)}${labelLine(tr.t("pred_wearing"), `${r.lifeStone.metal} · ${r.lifeStone.finger} · ${r.lifeStone.day}`)}${labelLine(tr.t("num_mantra"), r.lifeStone.mantra)}</div>`;
}

function transitsBody(r: Json, tr: Translator, style: ChartStyle = "north"): string {
  const planets = Object.fromEntries(
    ((r.transits ?? []) as Json[])
      .map((x) => [x.planet, SIGNS.indexOf(x.sign)] as const)
      .filter(([, i]) => i >= 0),
  );
  const moonIdx = Math.max(0, SIGNS.indexOf(r.chandrabala?.moon_sign ?? "Aries"));
  const chartsHtml = `<div class="charts">${chartSvg(tr.t("transit_rashi_chart"), 0, planets, tr, style)}${chartSvg(tr.t("transit_moon_chart"), moonIdx, planets, tr, style)}</div>`;
  return `${chartsHtml}${dailyBody(r, tr)}`;
}

function calculatorsBody(r: Json, tr: Translator): string {
  const av = r.avakahada;
  const g = r.gemstones;
  const dl = r.dashaLookup;
  const rc = r.rashiCompat;
  return `${h2(tr.t("calc_avakahada"))}<div class="card">
    ${labelLine(tr.t("calc_nama_akshara"), av.nameAlphabet)}
    ${labelLine(tr.t("lord"), tr.T(av.rashiLord))}
    ${labelLine(tr.t("calc_gana"), av.gana)}${labelLine(tr.t("calc_nadi"), av.nadi)}${labelLine(tr.t("calc_yoni"), av.yoni)}
    ${labelLine(tr.t("calc_varna"), av.varna)}${labelLine(tr.t("calc_vashya"), av.vashya)}${labelLine(tr.t("calc_tatva"), av.tatva)}${labelLine(tr.t("calc_paya"), av.paya)}
  </div>
  ${h2(tr.t("calc_gem_title"))}<div class="card">
    ${labelLine(tr.t("pred_life_stone"), `${g.lifeStone.stone} (${tr.T(g.lifeStone.planet)})`)}
    ${labelLine(tr.t("calc_benefic_stone"), `${g.beneficStone.stone} (${tr.T(g.beneficStone.planet)})`)}
    ${labelLine(tr.t("calc_fortune_stone"), `${g.fortuneStone.stone} (${tr.T(g.fortuneStone.planet)})`)}
    ${labelLine(tr.t("pred_rudraksha"), g.lifeStone.rudraksha)}
  </div>
  ${h2(tr.t("calc_dasha_finder"))}<div class="card">
    ${labelLine(tr.t("calc_target_date"), dl.targetDate)}
    ${labelLine(tr.t("calc_dasha_active"), (dl.lords ?? []).map(tr.T).join(" / ") || "—")}
  </div>
  ${h2(tr.t("calc_rashi_match"))}<div class="card">
    <strong>${esc(tr.T(rc.signA))} ↔ ${esc(tr.T(rc.signB))}</strong>
    ${labelLine(tr.t("calc_bhakoot_spacing"), `${rc.spacing} · ${rc.verdict}`)}
  </div>`;
}

function babyNamesBody(data: Json, tr: Translator): string {
  const toDigit = (v: unknown): 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 =>
    (Math.max(1, Math.min(9, Number(v) || 1)) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9);
  const padas = Array.isArray(data.padas) ? (data.padas as Json[]).map((pRow: Json) => String(pRow.syllable ?? "")) : [];
  const p0 = String(data.birth_syllable ?? "—");
  const allPadaSyllables: [string, string, string, string] = [padas[0] ?? p0, padas[1] ?? p0, padas[2] ?? p0, padas[3] ?? p0];
  const avk = (data.avakhada ?? {}) as Json;
  const r: BabyNamesReportData = "suggestions" in data && Array.isArray(data.suggestions)
    ? (data as BabyNamesReportData)
    : {
        nakshatra: String(data.nakshatra ?? "—"),
        pada: Number(data.pada ?? 1),
        moonSign: String(data.rashi ?? "—"),
        gana: String(avk.gana ?? "—"),
        nadi: String(avk.nadi ?? "—"),
        yoni: String(avk.yoni ?? "—"),
        varna: String(avk.varna ?? "—"),
        paya: String(avk.paya ?? "—"),
        primarySyllable: p0,
        allPadaSyllables,
        mulank: toDigit(data.mulank ?? 1),
        bhagyank: toDigit(data.bhagyank ?? 1),
        suggestions: Array.isArray(data.names)
          ? data.names.map((n: Json) => ({
              nameEn: String(n.name ?? ""),
              nameHi: String(n.name_hi ?? n.name ?? ""),
              gender: (n.gender === "girl" ? "girl" : "boy") as "boy" | "girl",
              syllable: String(n.syllable ?? ""),
              meaningEn: String(n.meaning ?? ""),
              meaningHi: String(n.meaning_hi ?? n.meaning ?? ""),
              matchesBirthPada: !!n.matches_birth_pada,
              chaldeanSingle: toDigit(n.chaldean_single ?? 1),
              chaldeanCompound: Number(n.chaldean_compound ?? 1),
              harmonyTone: "mixed" as const,
              harmonyLabel: String(n.harmony_label ?? "—"),
            }))
          : [],
      };
  return `${statsGrid([
    { label: tr.t("baby_birth_pada"), value: `${tr.T(r.nakshatra)} (${r.pada})` },
    { label: tr.t("baby_primary_syllable"), value: r.primarySyllable },
    { label: tr.t("moon_sign"), value: tr.T(r.moonSign) },
    { label: tr.t("num_mulank"), value: `${r.mulank} · ${r.bhagyank}` },
  ])}
  ${labelLine(tr.t("baby_all_padas"), r.allPadaSyllables.join(", "))}
  ${table(
    [tr.t("baby_primary_syllable"), tr.t("name"), tr.t("baby_meaning"), tr.t("baby_numerology")],
    r.suggestions.map((n) => [
      n.syllable,
      `${tr.lang === "hi" ? n.nameHi : n.nameEn} (${tr.t(`baby_gender_${n.gender}`)})`,
      tr.lang === "hi" ? n.meaningHi : n.meaningEn,
      `${n.chaldeanSingle} (${n.chaldeanCompound}) · ${n.harmonyLabel}`,
    ]),
  )}`;
}

function ishtDevataBody(data: Json, tr: Translator): string {
  const r: IshtDevataResult = "deity" in data
    ? (data as IshtDevataResult)
    : {
        atmakaraka: String(typeof data.atmakaraka === "string" ? data.atmakaraka : data.atmakaraka?.planet ?? "—"),
        karakamsaSign: String(data.karakamsa_sign ?? "—"),
        twelfthSign: String(data.ishta?.sign ?? "—"),
        twelfthOccupantsD9: [],
        twelfthLord: String(data.ishta?.planet ?? "—"),
        primaryPlanet: String(data.ishta?.planet ?? "—"),
        deity: String(tr.lang === "hi" ? (data.ishta?.deity_hi ?? data.ishta?.deity ?? "—") : (data.ishta?.deity ?? "—")),
        ruleBasis: String(data.ishta?.rule ?? ""),
        avatar: String(data.ishta?.form ?? "—"),
        mantra: String(data.ishta?.mantra ?? "—"),
        stotra: String(data.ishta?.stotra ?? "—"),
        worshipDay: String(data.ishta?.day ?? "—"),
        offering: String(data.ishta?.offering ?? "—"),
        guidance: String(data.ishta?.guidance ?? ""),
        palanPlanet: String(data.palana?.planet ?? "—"),
        palanDeity: String(data.palana?.deity ?? "—"),
        guruPlanet: String(data.dharma?.planet ?? "—"),
        guruDeity: String(data.dharma?.deity ?? "—"),
      };
  return `${statsGrid([
    { label: tr.t("atmakaraka"), value: tr.T(r.atmakaraka) },
    { label: tr.t("karakamsa_lagna"), value: tr.T(r.karakamsaSign) },
    { label: tr.t("isht_12th_sign"), value: tr.T(r.twelfthSign) },
    { label: tr.t("isht_governor"), value: tr.T(r.primaryPlanet) },
  ])}
  ${h2(tr.t("isht_title"))}<div class="card">
    <div class="card-head"><strong>${esc(r.deity)}</strong>${tag(tr.T(r.primaryPlanet), "accent")}</div>
    ${p(r.ruleBasis)}
    ${labelLine(tr.t("isht_form"), r.avatar)}
    ${labelLine(tr.t("num_mantra"), r.mantra)}
    ${labelLine(tr.t("isht_stotra"), r.stotra)}
    ${labelLine(tr.t("isht_day"), r.worshipDay)}
    ${labelLine(tr.t("isht_offering"), r.offering)}
    ${p(r.guidance)}
  </div>
  <div class="card"><strong>${esc(tr.t("isht_palan"))}: ${esc(tr.T(r.palanPlanet))}</strong>${p(r.palanDeity)}</div>
  <div class="card"><strong>${esc(tr.t("isht_guru"))}: ${esc(tr.T(r.guruPlanet))}</strong>${p(r.guruDeity)}</div>`;
}

function healthIndexBody(data: Json, tr: Translator): string {
  const r: HealthIndexResult = "score" in data
    ? (data as HealthIndexResult)
    : {
        score: Number(data.overall_score ?? 70),
        grade: String(data.tier_label ?? data.tier ?? "Good"),
        tone: "good",
        prakriti: String(data.tridosha?.dominant ?? "—"),
        summary: String(data.dasha_health_note ?? ""),
        pillars: Array.isArray(data.pillars)
          ? data.pillars.map((pl: Json) => ({
              id: String(pl.id ?? pl.name ?? ""),
              label: String(pl.name ?? ""),
              score: Number(pl.score ?? 70),
              tone: "neutral" as const,
              detail: String(pl.note ?? ""),
            }))
          : [],
        watchAreas: Array.isArray(data.health_watch)
          ? data.health_watch.map((w: Json) => (typeof w === "string" ? w : `${w.nakshatra ?? ""}: ${w.watch ?? w.parts ?? ""}`))
          : [],
        dailyHabits: data.dasha_health_note ? [String(data.dasha_health_note)] : [],
      };
  return `${statsGrid([
    { label: tr.t("health_vitality_score"), value: `${r.score}/100` },
    { label: tr.t("rating"), value: r.grade },
    { label: tr.t("health_prakriti"), value: r.prakriti },
  ])}
  ${p(r.summary)}
  ${h2(tr.t("health_pillars"))}
  ${r.pillars.map((pl) => `<div class="card"><div class="card-head"><strong>${esc(pl.label)}</strong>${tag(`${pl.score}/100`, pl.tone)}</div>${note(pl.detail)}</div>`).join("")}
  ${h2(tr.t("health_watch_areas"))}${bullets(r.watchAreas)}
  ${h2(tr.t("health_daily_habits"))}${bullets(r.dailyHabits)}${note(tr.t("health_disclaimer"))}`;
}

const FORMATTERS: Record<ReportExportKey, (data: Json, tr: Translator, style?: ChartStyle) => string> = {
  simple: simpleBody,
  daily: dailyBody,
  transits: transitsBody,
  predictions: predictionsBody,
  lifepred: lifelongBody,
  yearpred: yearlyBody,
  issues: issuesBody,
  wrong: doshaBody,
  full: fullBody,
  life: lifeAreasBody,
  varsh: varshphalBody,
  lk: lalKitabBody,
  nak: nakshatraBody,
  tirtha: tirthaBody,
  bhrigu: bhriguBody,
  kp: kpBody,
  numerology: numerologyBody,
  babynames: babyNamesBody,
  ishtdevata: ishtDevataBody,
  healthindex: healthIndexBody,
  calculators: calculatorsBody,
  ...createStandaloneFormatters({
    esc, tag, h2, h3, p, note, labelLine, bullets, table, statsGrid, northChartSvg, chartSvg,
    renderSection: (subKey, subData, subTr) => FORMATTERS[subKey](subData, subTr),
  }),
};

export const reportHtmlKit = {
  esc, tag, h2, h3, p, note, labelLine, bullets, table, statsGrid, northChartSvg, chartSvg,
};

/** Wraps an HTML body fragment in the standard Jyotish Lab printable document shell. */
export function wrapPrintableHtml({
  docTitle,
  heading,
  kundli,
  chart,
  translator: tr,
  body,
}: {
  docTitle: string;
  heading: string;
  kundli?: Kundli;
  chart?: Chart;
  translator: Translator;
  body: string;
}): string {
  const chartMeta = chart
    ? `${tr.t("lagna")}: ${tr.T(chart.lagna.sign)} · ${tr.t("moon_sign")}: ${tr.T(chart.planets.Moon.sign)} · ${tr.t("nakshatra")}: ${tr.T(chart.planets.Moon.nakshatra.name)}`
    : "";
  const birthMeta = kundli
    ? `<div class="meta"><strong>${esc(kundli.name)}</strong> · ${esc(describeBirth(kundli))}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="${esc(tr.lang)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(docTitle)}</title>
  <style>
    @page { margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Devanagari", sans-serif; color: #2b2420; background: #ffffff; font-size: 13px; line-height: 1.5; }
    .header { background: #faf7f2; border: 1px solid #e8e0d6; border-left: 4px solid #c2571a; border-radius: 8px; padding: 14px 16px; margin-bottom: 16px; }
    .brand { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: #c2571a; margin-bottom: 4px; }
    h1 { margin: 0 0 4px 0; font-size: 20px; color: #2b2420; }
    h2 { margin: 18px 0 8px 0; font-size: 16px; color: #a4431a; border-bottom: 1px solid #e8e0d6; padding-bottom: 4px; page-break-after: avoid; }
    h3 { margin: 14px 0 6px 0; font-size: 14px; color: #2b2420; page-break-after: avoid; }
    p { margin: 4px 0 8px 0; }
    .meta { font-size: 12px; color: #7a6f66; margin: 2px 0; }
    .note { font-size: 11.5px; color: #7a6f66; margin: 4px 0 8px 0; }
    ul, ol { margin: 4px 0 10px 0; padding-left: 18px; }
    li { margin-bottom: 3px; }
    .card { border: 1px solid #e8e0d6; border-radius: 8px; padding: 10px 12px; margin-bottom: 10px; background: #fffdfb; break-inside: avoid; }
    .subcard { border: 1px solid #f1ebe4; border-radius: 6px; padding: 8px 10px; margin-top: 6px; background: #faf7f2; break-inside: avoid; }
    .card-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 4px; }
    .badge { display: inline-block; font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
    .badge-good { background: #e3f2e8; color: #2f7d4f; }
    .badge-bad { background: #f8e3e3; color: #b23b3b; }
    .badge-mixed { background: #fbf0d6; color: #9a6b00; }
    .badge-accent { background: #fbeadf; color: #c2571a; }
    .badge-neutral { background: #f0ece6; color: #7a6f66; }
    .stats { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
    .stat { flex: 1 1 130px; border: 1px solid #e8e0d6; border-radius: 6px; padding: 8px 10px; background: #faf7f2; }
    .stat-label { font-size: 11px; color: #7a6f66; font-weight: 600; }
    .stat-val { font-size: 13px; font-weight: 600; margin-top: 2px; }
    .grid-4 { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
    .tile { flex: 1 1 22%; border: 1px solid #e8e0d6; border-radius: 6px; padding: 6px 8px; text-align: center; background: #faf7f2; }
    .tile-active { border: 1.5px solid #c2571a; background: #fbeadf; }
    .tile-title { font-size: 12px; font-weight: 600; color: #2b2420; }
    .tile-sub { font-size: 11px; color: #7a6f66; }
    .charts { display: flex; flex-wrap: wrap; gap: 12px; margin: 10px 0 14px 0; }
    .chart-card { border: 1px solid #e8e0d6; border-radius: 8px; padding: 8px; background: #ffffff; text-align: center; break-inside: avoid; }
    .chart-cap { font-size: 11.5px; font-weight: 600; color: #7a6f66; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin: 6px 0 12px 0; font-size: 12px; }
    th, td { border: 1px solid #e8e0d6; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #faf7f2; font-weight: 600; color: #7a6f66; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }
    .page-break { page-break-before: always; break-before: page; }
    .cover-card { border: 2px solid #c2571a; border-radius: 10px; padding: 14px 16px; background: #fffaf3; margin-bottom: 12px; }
    .compact-tbl { font-size: 10.5px; }
    .compact-tbl th, .compact-tbl td { padding: 3.5px 5px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">Jyotish Lab</div>
    <h1>${esc(heading)}</h1>
    ${birthMeta}
    ${chartMeta ? `<div class="meta">${esc(chartMeta)}</div>` : ""}
  </div>
  ${body}
</body>
</html>`;
}

/** Generates a complete HTML document for printing or PDF export of one report sub-tab. */
export function buildReportHtml({ key, title, kundli, data, translator: tr, chart, year, chartStyle = "north" }: BuildReportHtmlParams): string {
  const fullTitle = key === "varsh" && (data as Json)?.year ? `${title} ${(data as Json).year}` : key === "yearpred" && year ? `${title} ${year}` : title;
  const body = FORMATTERS[key](data, tr, chartStyle);
  return wrapPrintableHtml({
    docTitle: `${kundli.name} – ${fullTitle}`,
    heading: fullTitle,
    kundli,
    chart,
    translator: tr,
    body,
  });
}
