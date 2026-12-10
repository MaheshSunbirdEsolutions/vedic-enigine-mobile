/**
 * Full 250+ page printable/PDF HTML builder for the Brihat Kundli master compendium.
 * Uses explicit `.page-break` sections aligned 1-to-1 with `BrihatKundliData.details.toc`
 * and reuses existing report section formatters so nothing is duplicated.
 */
import type { Translator } from "@/i18n/translate";
import type { ChartStyle } from "@/state/preferences";
import { AV_CONTRIBUTORS, BAV_PLANETS } from "./ashtakavarga";
import { placementsFor, PLANET_ORDER, SIGNS } from "./chart";
import { formatDate } from "./format";
import { FRIENDSHIP_PLANETS } from "./friendship";
import type { ReportHtmlKit } from "./standaloneReportHtml";
import type { BrihatKundliData } from "./standaloneReports";

type Json = any;

export type BrihatEmbeddedSections = {
  ascendantHtml: string;
  moonSignHtml: string;
  natureHtml: string;
  loveHtml: string;
  careerHtml: string;
  keyPointsHtml: string;
  pariharaHtml: string;
};

function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const pb = (content: string) => `<section class="page-break">${content}</section>`;

const compactTable = (headers: string[], rows: string[][]): string => {
  if (!rows.length) return "";
  const esc = (v: unknown) =>
    String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return `<table class="compact-tbl"><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
};

const MAITRI_LABEL_EN: Record<string, string> = {
  self: "Self",
  best_friend: "Best Fr",
  friend: "Friend",
  neutral: "Neutral",
  enemy: "Enemy",
  bitter_enemy: "Bitter En",
};

const MAITRI_LABEL_HI: Record<string, string> = {
  self: "स्व",
  best_friend: "अधिमित्र",
  friend: "मित्र",
  neutral: "सम",
  enemy: "शत्रु",
  bitter_enemy: "अधिशत्रु",
};

/** Generates all 256+ pages of the Brihat Kundli compendium in printable HTML. */
export function buildBrihatBodyHtml(
  r: BrihatKundliData,
  tr: Translator,
  k: ReportHtmlKit,
  embedded: BrihatEmbeddedSections,
  style: ChartStyle = "north",
): string {
  const { esc, tag, h2, h3, p, note, labelLine, bullets, table, statsGrid, northChartSvg, chartSvg, renderSection } = k;
  const drawChart = (cap: string, lag: number, pl: Record<string, number>) =>
    chartSvg ? chartSvg(cap, lag, pl, tr, style) : northChartSvg(cap, lag, pl, tr);
  const d = r.details;
  const hi = tr.lang === "hi";
  const d1 = placementsFor(r.chart, "D1");
  const d9 = placementsFor(r.chart, "D9");
  const pages: string[] = [];

  // ---------- PAGE 1: COVER PAGE (no leading page-break) ----------
  pages.push(`<div class="cover-card">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      ${tag(hi ? "संपूर्ण बृहत कुंडली संस्करण" : "Master Brihat Kundli Edition", "accent")}
      ${tag(`${r.estimatedPages}+ pp`, "good")}
    </div>
    ${statsGrid([
      { label: tr.t("name"), value: r.keyPoints.name },
      { label: tr.t("dob"), value: r.keyPoints.datetime },
      { label: tr.t("place"), value: r.keyPoints.place },
      { label: tr.t("ayanamsa"), value: r.keyPoints.ayanamsa },
    ])}
    ${statsGrid([
      { label: tr.t("lagna"), value: tr.T(r.chart.lagna.sign) },
      { label: tr.t("moon_sign"), value: tr.T(r.chart.planets.Moon.sign) },
      { label: tr.t("nakshatra"), value: `${tr.T(r.chart.planets.Moon.nakshatra.name)} (${r.chart.planets.Moon.nakshatra.pada})` },
      { label: tr.t("running_now"), value: r.keyPoints.runningDasha },
    ])}
    <div class="charts">
      ${drawChart(`${tr.t("rashi_chart")} (D1)`, d1.lagna, d1.planets)}
      ${drawChart(`${tr.t("navamsa_chart")} (D9)`, d9.lagna, d9.planets)}
    </div>
    ${p(hi
      ? `यह बृहत कुंडली संहिता (${r.estimatedPages}+ पृष्ठ) आपकी जन्म कुंडली के षोडशवर्ग, द्वादश भाव फल, नवग्रह विचार, जैमिनी, षड्बल, अष्टकवर्ग, संपूर्ण 120-वर्षीय विंशोत्तरी (MD·AD·PD), चर/योगिनी दशा, 90-वर्षीय वार्षिक वर्षफल, लाल किताब, अंक ज्योतिष, स्वास्थ्य एवं इष्ट देव को समाहित करती है।`
      : `This comprehensive ${r.estimatedPages}+ page Brihat Kundli compendium integrates Shodashvarga D1–D60 charts, 12-house Bhava Phala, Graha Vichar, Jaimini, ShadBala, complete Ashtakavarga, 120-year Vimshottari MD·AD·PD, Char & Yogini Dashas, 90-year Annual Varshphal & Mudda Dasha, Lal Kitab, Numerology, Health Index, and Remedies.`)}
  </div>`);

  // ---------- PAGE 2: TABLE OF CONTENTS ----------
  pages.push(pb(`${h2(hi ? "बृहत कुंडली विषय-सूची (अनुक्रमणिका)" : "Brihat Kundli Table of Contents")}
    ${table(
      ["#", hi ? "अध्याय / खंड" : "Chapter / Section", hi ? "पृष्ठ आरंभ" : "Start Page", hi ? "पृष्ठ संख्या" : "Pages"],
      d.toc.map((entry) => [
        String(entry.number),
        entry.title,
        `p. ${entry.startPage}`,
        String(entry.pageCount),
      ]),
    )}
    ${h3(hi ? "अध्याय सारांश" : "Included Compendium Modules")}
    ${bullets(r.chapters.map((c) => `${c.title} — ${c.highlights[0] ?? ""}`))}`));

  // ---------- PAGE 3: KEY POINTS & AVAKAHADA CHAKRA ----------
  pages.push(pb(`${embedded.keyPointsHtml}
    ${h2(tr.t("calc_avakahada"))}
    <div class="card">
      ${labelLine(tr.t("calc_nama_akshara"), r.avakahada.nameAlphabet)}
      ${labelLine(tr.t("lord"), tr.T(r.avakahada.rashiLord))}
      ${labelLine(tr.t("calc_gana"), r.avakahada.gana)}
      ${labelLine(tr.t("calc_nadi"), r.avakahada.nadi)}
      ${labelLine(tr.t("calc_yoni"), r.avakahada.yoni)}
      ${labelLine(tr.t("calc_varna"), r.avakahada.varna)}
      ${labelLine(tr.t("calc_vashya"), r.avakahada.vashya)}
      ${labelLine(tr.t("calc_tatva"), r.avakahada.tatva)}
      ${labelLine(tr.t("calc_paya"), r.avakahada.paya)}
    </div>`));

  // ---------- PAGE 4: COMPLETE PLANETARY DEGREES TABLE ----------
  const planetDegreeRows: string[][] = [
    [
      tr.t("lagna"),
      tr.T(r.chart.lagna.sign),
      "1",
      r.chart.lagna.degree_in_sign,
      tr.T(r.chart.lagna.nakshatra.name),
      String(r.chart.lagna.nakshatra.pada),
      tr.T(r.chart.lagna.nakshatra.lord),
      "—",
      tr.T(r.chart.vargas?.D9?.lagna ?? r.chart.lagna.sign),
      tr.T(r.chart.vargas?.D10?.lagna ?? r.chart.lagna.sign),
    ],
    ...PLANET_ORDER.filter((pl) => Boolean(r.chart.planets[pl])).map((pl) => {
      const pos = r.chart.planets[pl];
      const d9s = r.chart.vargas?.D9?.planets?.[pl] ?? pos.vargas?.D9 ?? pos.sign;
      const d10s = r.chart.vargas?.D10?.planets?.[pl] ?? pos.vargas?.D10 ?? pos.sign;
      return [
        `${tr.T(pl)}${pos.retrograde ? " (R)" : ""}`,
        tr.T(pos.sign),
        `H${pos.house}`,
        pos.degree_in_sign,
        tr.T(pos.nakshatra.name),
        String(pos.nakshatra.pada),
        tr.T(pos.nakshatra.lord),
        pos.dignity,
        tr.T(d9s),
        tr.T(d10s),
      ];
    }),
  ];
  pages.push(pb(`${h2(hi ? "ग्रह स्पष्ट व नवांश/दशमांश सारणी" : "Planetary Longitudes, Nakshatra & Varga Table")}
    ${compactTable(
      [tr.t("graha"), tr.t("sign"), tr.t("house"), tr.t("degree"), tr.t("nakshatra"), tr.t("pada"), tr.t("lord"), tr.t("dignity"), "D9", "D10"],
      planetDegreeRows,
    )}`));

  // ---------- PAGE 5: CHALIT CHART & TABLE ----------
  pages.push(pb(`${h2(hi ? "भाव चलित कुंडली व चलित सारणी" : "Nirayana Bhava Chalit Chart & Cusp Table")}
    <div class="charts">${drawChart(hi ? "चलित कुंडली" : "Chalit Chart", d1.lagna, d.chalit.chartPlacements)}</div>
    ${d.chalit.shifts.length
      ? labelLine(hi ? "चलित में परिवर्तित ग्रह" : "Shifted Planets in Chalit", d.chalit.shifts.map((s) => `${tr.T(s.planet)}: H${s.rashiHouse} → H${s.chalitHouse}`).join(" · "))
      : note(hi ? "सभी ग्रह राशि व चलित भाव में समान हैं।" : "All planets occupy identical Rashi and Chalit houses.")}
    ${compactTable(
      [tr.t("house"), hi ? "प्रारंभ संधि" : "Start Sandhi", hi ? "भाव मध्य" : "Bhav Madhya", hi ? "अंत संधि" : "End Sandhi", tr.t("planets")],
      d.chalit.rows.map((row) => [
        `H${row.house}`,
        `${tr.T(row.startSign)} ${row.startDeg}`,
        `${tr.T(row.midSign)} ${row.midDeg}`,
        `${tr.T(row.endSign)} ${row.endDeg}`,
        row.planets.map((x) => tr.T(x)).join(", ") || "—",
      ]),
    )}`));

  // ---------- PAGE 6: BHAVA MADHYA ASPECTS MATRIX ----------
  pages.push(pb(`${h2(hi ? "भाव मध्य पर ग्रह दृष्टि सारणी" : "Aspects on Bhav Madhya (House Cusps)")}
    ${compactTable(
      [tr.t("house"), tr.t("sign"), tr.t("degree"), hi ? "ताजिक कोण दृष्टि" : "Orb Aspects", hi ? "पराशरी वैदिक दृष्टि" : "Vedic Drishti"],
      d.bhavAspects.map((row) => [
        `H${row.house}`,
        tr.T(row.sign),
        row.degreeInSign,
        row.orbAspects.map((a) => `${tr.T(a.planet)} ${a.angle}° (${a.orbText})`).join(" · ") || "—",
        row.vedicDrishti.map((v) => `${tr.T(v.planet)} (H${v.fromHouse}→${v.aspectHouse}th)`).join(" · ") || "—",
      ]),
    )}`));

  // ---------- PAGES 7-14 (8 PAGES): SHODASHVARGA D1-D60 (2 PER PAGE) ----------
  for (const pair of chunk(d.vargas, 2)) {
    const body = pair
      .map((v) => `<div class="card">
        <div class="card-head"><strong>${esc(v.code)} · ${esc(v.name)}</strong>${tag(`${tr.t("lagna")}: ${tr.T(v.lagnaSign)}`, "accent")}</div>
        ${note(v.signification)}
        <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;">
          ${drawChart(`${v.code}`, v.lagnaIdx, v.placements)}
          <div style="flex:1;min-width:260px;">
            ${compactTable(
              [tr.t("graha"), tr.t("sign"), tr.t("house")],
              v.rows.map((row) => [tr.T(row.planet), tr.T(row.sign), `H${row.house}`]),
            )}
          </div>
        </div>
      </div>`)
      .join("");
    pages.push(pb(`${h2(hi ? "षोडशवर्ग विश्लेषण (D1–D60)" : "Shodashvarga Divisional Analysis (D1–D60)")}${body}`));
  }

  // ---------- PAGES 15-20 (6 PAGES): ALL 12 HOUSES BHAVA PHALA (2 HOUSES PER PAGE) ----------
  for (const pair of chunk(d.bhavaPhalas, 2)) {
    const cards = pair
      .map((bh) => `<div class="card">
        <div class="card-head"><strong>${esc(bh.title)}</strong>${tag(`SAV ${bh.savBindus} · #${bh.bhavRank}`, bh.savBindus >= 28 ? "good" : "mixed")}</div>
        ${statsGrid([
          { label: tr.t("sign"), value: tr.T(bh.sign) },
          { label: tr.t("lord"), value: `${tr.T(bh.lord)} (H${bh.lordHouse} · ${tr.T(bh.lordSign)})` },
          { label: tr.t("occupants"), value: bh.occupants.length ? bh.occupants.map((x) => tr.T(x)).join(", ") : "—" },
          { label: "BhavBala", value: `${bh.bhavRupas} Rupas` },
        ])}
        ${p(bh.reading)}
      </div>`)
      .join("");
    pages.push(pb(`${h2(hi ? "द्वादश भाव फल (Bhava Phala)" : "Twelve Houses Analysis (Bhava Phala)")}${cards}`));
  }

  // ---------- PAGES 21-29 (9 PAGES): NINE PLANETS GRAHA VICHAR (1 PLANET PER PAGE) ----------
  for (const pl of r.planets) {
    const pos = r.chart.planets[pl.planet];
    const bRow = d.bala.planets.find((b) => b.planet === pl.planet);
    pages.push(pb(`${h2(`${tr.T(pl.planet)} · ${hi ? "नवग्रह विचार (Graha Vichar)" : "Detailed Planet Consideration"}`)}
      ${statsGrid([
        { label: tr.t("sign"), value: `${tr.T(pl.sign)} ${pl.degree}` },
        { label: tr.t("house"), value: `H${pl.house}` },
        { label: tr.t("nakshatra"), value: `${tr.T(pl.nakshatra)} (${pl.pada})` },
        { label: tr.t("dignity"), value: pl.dignity },
        { label: "ShadBala", value: pl.shadBalaRupas },
        { label: "D9 / D10", value: `${tr.T(pl.d9Sign)} / ${tr.T(pl.d10Sign)}` },
      ])}
      <div class="card">
        <div class="card-head"><strong>${esc(tr.T(pl.planet))} · ${esc(pl.role)}</strong>${tag(pl.dignity, pl.tone)}</div>
        ${labelLine(hi ? "स्वामित्व भाव" : "Owned Houses", pl.owns.length ? pl.owns.map((x) => `H${x}`).join(", ") : hi ? "छाया / अनिर्दिष्ट" : "None (shadow / node)")}
        ${labelLine(hi ? "युति" : "Conjunctions", pl.conjuncts.length ? pl.conjuncts.map((x) => tr.T(x)).join(", ") : "—")}
        ${labelLine(hi ? "षड्बल अनुपात व स्थान" : "ShadBala Rank", bRow ? `#${bRow.rank} (${bRow.totalRupas.toFixed(2)} Rupas · ${bRow.ratio.toFixed(2)}× min)` : "—")}
        ${p(pl.consideration)}
      </div>
      <div class="card">
        <strong>${esc(hi ? "नक्षत्र-पाद एवं फल-समन्वय" : "Nakshatra-Pada & Practical Synthesis")}</strong>
        ${p(hi
          ? `${tr.T(pl.planet)} ${tr.T(pl.nakshatra)} नक्षत्र के पाद ${pl.pada} (स्वामी: ${tr.T(pos?.nakshatra.lord ?? pl.planet)}) में स्थित होकर दशा व अंतर्दशा के समय विशेष रूप से ${pl.owns.length ? `भाव ${pl.owns.join(", ")} व ` : ""}भाव ${pl.house} के फल प्रकट करता है।`
          : `Placed in ${pl.nakshatra} Pada ${pl.pada} (Star Lord: ${pos?.nakshatra.lord ?? pl.planet}), ${pl.planet} channels results across H${pl.house}${pl.owns.length ? ` and owned houses H${pl.owns.join(", H")}` : ""} especially during its Dasha and transit activations.`)}
      </div>`));
  }

  // ---------- PAGES 30-35 (6 PAGES): ASCENDANT, MOON SIGN, NATURE, LOVE, CAREER, PREDICTIONS ----------
  pages.push(pb(embedded.ascendantHtml));
  pages.push(pb(embedded.moonSignHtml));
  pages.push(pb(embedded.natureHtml));
  pages.push(pb(embedded.loveHtml));
  pages.push(pb(embedded.careerHtml));
  pages.push(pb(`${h2(hi ? "सामान्य फलादेश, शक्तियाँ व जीवन रत्न मार्गदर्शन" : "General Life Predictions & Remedial Gemstone Guide")}
    <div class="card"><strong>${esc(tr.T(r.predictions.lagnaSign))} · ${esc(tr.T(r.predictions.lagnaLord))}</strong>${p(r.predictions.lagnaPrediction)}${p(r.predictions.moonPrediction)}${p(r.predictions.dashaOutlook)}</div>
    ${h3(tr.t("pred_strengths"))}${bullets(r.predictions.strengths)}
    ${h3(tr.t("pred_cautions"))}${bullets(r.predictions.cautions)}
    ${h3(tr.t("pred_gem_guide"))}<div class="card">${labelLine(tr.t("pred_life_stone"), r.predictions.lifeStone.name)}${labelLine(tr.t("pred_sub_stone"), r.predictions.lifeStone.sub)}${labelLine(tr.t("pred_rudraksha"), r.predictions.lifeStone.rudraksha)}${labelLine(tr.t("pred_wearing"), `${r.predictions.lifeStone.metal} · ${r.predictions.lifeStone.finger} · ${r.predictions.lifeStone.day}`)}${labelLine(tr.t("num_mantra"), r.predictions.lifeStone.mantra)}</div>`));

  // ---------- PAGES 36-38 (3 PAGES): JAIMINI SYSTEM ----------
  pages.push(pb(`${h2(hi ? "जैमिनी कारकांश व स्वांश कुंडलियाँ व चर कारक" : "Jaimini Karakamsa, Swamsa & 8-Karaka Scheme")}
    <div class="charts">
      ${drawChart(tr.t("karakamsa_chart"), d.jaimini.karakamsa.lagna, d.jaimini.karakamsa.planets)}
      ${drawChart(tr.t("swamsa_chart"), d.jaimini.swamsa.lagna, d.jaimini.swamsa.planets)}
    </div>
    ${table(
      [tr.t("karaka_role"), tr.t("graha"), tr.t("degree"), "D1", tr.t("d9_sign")],
      d.jaimini.karakas.map((kr) => [
        `${kr.code} (${hi ? kr.labelHi : kr.labelEn})`,
        tr.T(kr.planet),
        `${kr.jaiminiDeg.toFixed(2)}°`,
        tr.T(kr.d1Sign),
        tr.T(kr.d9Sign),
      ]),
    )}`));

  const arudhaSignMap: Record<string, number> = {};
  d.jaimini.arudhas.forEach((a) => {
    arudhaSignMap[a.pada] = a.arudhaSignIndex;
  });
  pages.push(pb(`${h2(hi ? "जैमिनी आरूढ़ लग्न व उपपद चक्र" : "Jaimini Dedicated Arudha Chart & Lagna Analysis")}
    ${statsGrid([
      { label: tr.t("atmakaraka"), value: tr.T(d.jaimini.atmakaraka.planet) },
      { label: tr.t("karakamsa_lagna"), value: tr.T(d.jaimini.karakamsaSign) },
      { label: tr.t("arudha_lagna"), value: tr.T(d.jaimini.alSign) },
      { label: tr.t("upapada_lagna"), value: tr.T(d.jaimini.ulSign) },
    ])}
    <div class="charts">${drawChart(tr.t("arudha_chart"), d.jaimini.d1Lagna, arudhaSignMap)}</div>
    <div class="card">${p(hi
      ? `आरूढ़ लग्न (AL) ${tr.T(d.jaimini.alSign)} में तथा उपपद लग्न (UL) ${tr.T(d.jaimini.ulSign)} में स्थित हैं, जो क्रमशः आपकी सामाजिक छवि और वैवाहिक/साझेदारी आधार को दर्शाते हैं।`
      : `Arudha Lagna (AL) falls in ${d.jaimini.alSign} reflecting public image and status, while Upapada Lagna (UL) in ${d.jaimini.ulSign} illuminates marriage and long-term partnership alignment.`)}</div>`));

  pages.push(pb(`${h2(hi ? "संपूर्ण द्वादश आरूढ़ पद (AL, A2–A11, UL)" : "Complete 12 Arudha Padas Table")}
    ${table(
      [tr.t("pada"), tr.t("house"), tr.t("sign"), tr.t("lord"), hi ? "आरूढ़ राशि" : "Arudha Sign", tr.t("house_from_lagna"), tr.t("house_from_al")],
      d.jaimini.arudhas.map((a) => [
        a.pada,
        `H${a.house}`,
        tr.T(a.houseSign),
        tr.T(a.lord),
        tr.T(a.arudhaSign),
        `H${a.houseFromLagna}`,
        `H${a.houseFromAL}`,
      ]),
    )}`));

  // ---------- PAGES 39-46 (8 PAGES): SHADBALA, BHAVBALA, MAITRI & ASHTAKAVARGA ----------
  pages.push(pb(`${h2(hi ? "षड्बल विस्तार सारणी (ShadBala Components)" : "Complete Six-Fold Planetary Strength (ShadBala)")}
    ${compactTable(
      [tr.t("graha"), "Sthana", "Dig", "Kala", "Cheshta", "Naisarg", "Drig", "Total", "Rupas", "Min", "Ratio", "Rank"],
      d.bala.planets.map((b) => [
        tr.T(b.planet),
        b.sthana.toFixed(1),
        b.dig.toFixed(1),
        b.kala.toFixed(1),
        b.cheshta.toFixed(1),
        b.naisargika.toFixed(1),
        b.drik.toFixed(1),
        b.totalVirupas.toFixed(1),
        b.totalRupas.toFixed(2),
        b.requiredRupas.toFixed(1),
        `${b.ratio.toFixed(2)}×`,
        `#${b.rank}`,
      ]),
    )}`));

  pages.push(pb(`${h2(hi ? "द्वादश भावबल सारणी (BhavBala)" : "12-House Strength (BhavBala)")}
    ${compactTable(
      [tr.t("house"), tr.t("sign"), tr.t("lord"), "Adhipati", "Dig", "Drishti", "Total Virupas", "Rupas", "Rank"],
      d.bala.houses.map((bh) => [
        `H${bh.house}`,
        tr.T(bh.sign),
        tr.T(bh.lord),
        bh.adhipati.toFixed(1),
        bh.dig.toFixed(1),
        bh.drishti.toFixed(1),
        bh.totalVirupas.toFixed(1),
        bh.totalRupas.toFixed(2),
        `#${bh.rank}`,
      ]),
    )}`));

  const maitriMap = hi ? MAITRI_LABEL_HI : MAITRI_LABEL_EN;
  pages.push(pb(`${h2(hi ? "पंचधा ग्रह मैत्री चक्र (5-Fold Compound Friendship)" : "Five-Fold Planetary Friendship Matrix (Panchadha Maitri)")}
    ${compactTable(
      [tr.t("graha"), ...FRIENDSHIP_PLANETS.map((pName) => tr.T(pName))],
      d.friendship.map((row) => [
        tr.T(row.planet),
        ...FRIENDSHIP_PLANETS.map((other) => maitriMap[row.cells[other].compound] ?? row.cells[other].compound),
      ]),
    )}
    ${h3(hi ? "नैसर्गिक मैत्री (Natural Friendship)" : "Natural Friendship Reference")}
    ${compactTable(
      [tr.t("graha"), ...FRIENDSHIP_PLANETS.map((pName) => tr.T(pName))],
      d.friendship.map((row) => [
        tr.T(row.planet),
        ...FRIENDSHIP_PLANETS.map((other) => maitriMap[row.cells[other].natural] ?? row.cells[other].natural),
      ]),
    )}`));

  const signHeaders = SIGNS.map((s) => tr.T(s).slice(0, 3));
  pages.push(pb(`${h2(hi ? "सर्वाष्टकवर्ग (SAV) एवं सप्तग्रह बिंदु तालिका" : "Sarvashtakavarga (SAV) & 7-Planet Bindu Totals")}
    ${compactTable(
      [tr.t("graha"), ...signHeaders, "Total"],
      d.ashtakavarga.summary.map((row) => [
        row.contributor === "SAV" ? "SAV Total" : tr.T(row.contributor),
        ...row.cells.map(String),
        String(row.total),
      ]),
    )}`));

  for (const bavPair of chunk(BAV_PLANETS, 2)) {
    const grids = bavPair
      .map((pl) => `${h3(`${tr.T(pl)} ${hi ? "भिन्नाष्टकवर्ग (BAV प्रस्तार)" : "Bhinnashtakavarga (BAV Prasthara Matrix)"}`)}
        ${compactTable(
          [hi ? "योगदानकर्ता" : "Contributor", ...signHeaders, "Total"],
          (d.ashtakavarga.prasthara[pl] ?? []).map((row) => [
            AV_CONTRIBUTORS.includes(row.contributor as Json) ? tr.T(row.contributor) : String(row.contributor),
            ...row.cells.map(String),
            String(row.total),
          ]),
        )}`)
      .join("");
    pages.push(pb(`${h2(hi ? "भिन्नाष्टकवर्ग प्रस्तार सारणियाँ" : "Bhinnashtakavarga (BAV) Contributor Tables")}${grids}`));
  }

  // ---------- PAGES 47-51 (5 PAGES): DOSHA PARIHARA, 12-RASHI MATCH, SADE SATI TIMELINE ----------
  pages.push(pb(embedded.pariharaHtml));

  for (const matchChunk of chunk(d.matchMatrix, 6)) {
    pages.push(pb(`${h2(hi ? "द्वादश राशि अष्टकूट मिलान व परिहार तालिका" : "12-Rashi Marriage Match & Parihara Matrix")}
      ${table(
        [tr.t("calc_partner_rashi"), tr.t("calc_bhakoot_spacing"), tr.t("bhakoot_dosha"), tr.t("parihara_yoni"), tr.t("parihara_vashya")],
        matchChunk.map((m) => [tr.T(m.partnerSign), m.spacing, m.bhakootVerdict, m.yoniSummary, m.vashyaSummary]),
      )}`));
  }

  for (const sadeChunk of chunk(d.sadeCycles, Math.ceil(d.sadeCycles.length / 2) || 1)) {
    pages.push(pb(`${h2(hi ? "शनि साढ़ेसाती एवं ढैया जीवन-काल चक्र (95 वर्ष)" : "95-Year Saturn Sade Sati & Dhaiya Lifecycle")}
      ${table(
        [hi ? "चक्र" : "Cycle", hi ? "चरण" : "Phase", tr.t("sign"), tr.t("start"), tr.t("end"), hi ? "मार्गदर्शन" : "Guidance"],
        sadeChunk.map((c) => [c.cycleLabel, c.phase, tr.T(c.sign), String(c.startYear), String(c.endYear), c.guidance]),
      )}`));
  }

  // ---------- PAGES 52-141 (90 PAGES): VIMSHOTTARI 9 MD OVERVIEWS + 81 MD-AD-PD PAGES ----------
  for (const md of d.vimshottariDetails) {
    pages.push(pb(`${h2(`${tr.T(md.mdLord)} ${tr.t("mahadasha")} (${md.start} – ${md.end})`)}
      ${statsGrid([
        { label: tr.t("mahadasha"), value: tr.T(md.mdLord) },
        { label: hi ? "अवधि" : "Duration", value: md.duration },
        { label: tr.t("house"), value: `H${md.lordHouse} (${tr.T(md.lordSign)})` },
        { label: "ShadBala", value: md.shadBalaRupas },
      ])}
      <div class="card">
        <div class="card-head"><strong>${esc(tr.T(md.mdLord))} ${esc(tr.t("mahadasha"))}</strong>${tag(md.lordDignity, "accent")}</div>
        ${p(md.overview)}
        ${labelLine(tr.t("remedies"), md.remedy)}
      </div>
      ${h3(`${tr.T(md.mdLord)} – ${tr.t("antardashas")}`)}
      ${table(
        [tr.t("antardashas"), tr.t("start"), tr.t("end"), hi ? "अवधि" : "Duration", hi ? "सक्रिय भाव" : "Activated Houses"],
        md.ads.map((ad) => [`${tr.T(ad.mdLord)} / ${tr.T(ad.adLord)}`, ad.start, ad.end, ad.duration, ad.activatedHouses]),
      )}`));

    for (const ad of md.ads) {
      pages.push(pb(`${h2(`${tr.T(ad.mdLord)} ${tr.t("mahadasha")} · ${tr.T(ad.adLord)} ${tr.t("antardashas")}`)}
        ${statsGrid([
          { label: tr.t("mahadasha"), value: tr.T(ad.mdLord) },
          { label: tr.t("antardashas"), value: tr.T(ad.adLord) },
          { label: tr.t("start"), value: ad.start },
          { label: tr.t("end"), value: ad.end },
          { label: hi ? "अवधि" : "Duration", value: ad.duration },
          { label: hi ? "सक्रिय भाव" : "Active Houses", value: ad.activatedHouses },
        ])}
        <div class="card">
          <div class="card-head"><strong>${esc(ad.relationship)}</strong>${tag(`${tr.T(ad.mdLord)}/${tr.T(ad.adLord)}`, "accent")}</div>
          ${p(ad.overview)}
          ${labelLine(tr.t("career_wealth"), ad.careerFinance)}
          ${labelLine(hi ? "स्वास्थ्य व संबंध" : "Health & Relationships", ad.healthRelations)}
          ${labelLine(tr.t("remedies"), ad.remedy)}
        </div>
        ${h3(hi ? "प्रत्यंतरदशा (PD) समय सारणी" : "Pratyantardasha (PD) Sub-Periods")}
        ${compactTable(
          [tr.t("mahadasha"), tr.t("antardashas"), tr.t("pratyantardasha"), tr.t("start"), tr.t("end"), hi ? "अवधि" : "Duration"],
          ad.pds.map((pd) => [tr.T(ad.mdLord), tr.T(ad.adLord), tr.T(pd.pdLord), pd.start, pd.end, pd.duration]),
        )}`));
    }
  }

  // ---------- PAGES 142-155 (14 PAGES): CHAR, YOGINI & LAL KITAB DASHAS ----------
  for (const charChunk of chunk(d.charDasha.mahadashas, 2)) {
    const html = charChunk
      .map((md) => `<div class="card"><strong>${esc(tr.T(md.lord))} ${esc(tr.t("mahadasha"))}</strong> (${formatDate(md.start, tr.lang)} – ${formatDate(md.end, tr.lang)})
        ${compactTable(
          [tr.t("antardashas"), tr.t("start"), tr.t("end")],
          (md.sub ?? []).map((ad) => [tr.T(ad.lord), formatDate(ad.start, tr.lang), formatDate(ad.end, tr.lang)]),
        )}</div>`)
      .join("");
    pages.push(pb(`${h2(hi ? "जैमिनी चर दशा एवं अंतर्दशा सारणी" : "Jaimini Char Dasha & Antardasha Tables")}${html}`));
  }

  for (const yogChunk of chunk(d.yoginiDasha.mahadashas, 4)) {
    const html = yogChunk
      .map((md) => `<div class="card"><strong>${esc(md.lord)}</strong> (${formatDate(md.start, tr.lang)} – ${formatDate(md.end, tr.lang)})
        ${compactTable(
          [tr.t("antardashas"), tr.t("start"), tr.t("end")],
          (md.sub ?? []).map((ad) => [ad.lord, formatDate(ad.start, tr.lang), formatDate(ad.end, tr.lang)]),
        )}</div>`)
      .join("");
    pages.push(pb(`${h2(hi ? "योगिनी दशा एवं अंतर्दशा चक्र (108 वर्ष)" : "Yogini Dasha Cycles & Sub-Periods")}${html}`));
  }

  for (const lkChunk of chunk(d.lkDasha.mahadashas, Math.ceil(d.lkDasha.mahadashas.length / 2) || 1)) {
    const html = lkChunk
      .map((md) => `<div class="card"><strong>${esc(tr.T(md.lord))}</strong> (${formatDate(md.start, tr.lang)} – ${formatDate(md.end, tr.lang)})
        ${compactTable(
          [tr.t("antardashas"), tr.t("start"), tr.t("end")],
          (md.sub ?? []).map((ad) => [tr.T(ad.lord), formatDate(ad.start, tr.lang), formatDate(ad.end, tr.lang)]),
        )}</div>`)
      .join("");
    pages.push(pb(`${h2(hi ? "लाल किताब महादशा एवं अंतर्दशा चक्र" : "Lal Kitab Planetary Dasha & Sub-Periods")}${html}`));
  }

  // ---------- PAGES 156-245 (90 PAGES): 90-YEAR ANNUAL VARSHPHAL & MUDDA DASHA ----------
  for (const yr of d.annualVarshphals) {
    pages.push(pb(`${h2(`${hi ? "वार्षिक वर्षफल एवं मुद्दा दशा" : "Annual Varshphal & Mudda Dasha"} · ${hi ? "आयु" : "Age"} ${yr.age} (${yr.year})`)}
      ${statsGrid([
        { label: hi ? "वर्ष" : "Solar Year", value: `${yr.year}–${yr.year + 1}` },
        { label: hi ? "मुंथा" : "Muntha", value: `${tr.T(yr.munthaSign)} (H${yr.munthaHouse})` },
        { label: hi ? "मुंथा स्वामी" : "Muntha Lord", value: `${tr.T(yr.munthaLord)} (H${yr.munthaLordHouse})` },
        { label: hi ? "वर्ष लग्न" : "Varsha Lagna", value: tr.T(yr.varshaLagnaSign) },
        { label: hi ? "व्यक्तिगत वर्ष" : "Personal Year", value: String(yr.personalYear) },
        { label: tr.t("running_now"), value: `${tr.T(yr.activeMd)} / ${tr.T(yr.activeAd)}` },
      ])}
      <div class="card">
        <div class="card-head"><strong>${esc(yr.spanLabel)}</strong>${tag(`${hi ? "लाल किताब चक्र" : "LK Cycle"} H${yr.lkCycleHouse}`, "accent")}</div>
        ${p(yr.summary)}
        ${labelLine(tr.t("career_wealth"), yr.careerFinance)}
        ${labelLine(hi ? "स्वास्थ्य व परिवार" : "Health & Family", yr.healthFamily)}
        ${labelLine(tr.t("remedies"), yr.remedy)}
      </div>
      ${h3(hi ? "वार्षिक मुद्दा दशा सारणी (365 दिन)" : "Annual Mudda Dasha Schedule (365 Days)")}
      ${compactTable(
        [tr.t("graha"), tr.t("start"), tr.t("end"), hi ? "दिन" : "Days"],
        yr.muddaDashas.map((m) => [tr.T(m.lord), m.start, m.end, String(m.days)]),
      )}`));
  }

  // ---------- PAGES 246-256 (11 PAGES): LAL KITAB, NUMEROLOGY, HEALTH, ISHT DEVATA, BABY NAMES ----------
  pages.push(pb(`${h2(hi ? "लाल किताब कुंडली व पक्का घर सारणी" : "Lal Kitab Fixed-House Chart & Pakka Ghar")}
    <div class="charts">${northChartSvg(tr.t("lk_chart"), 0, d.lkChart.chartPlacements, tr)}</div>
    ${labelLine(tr.t("empty_houses"), d.lkChart.emptyHouses.map((h) => `H${h}`).join(", ") || "—")}
    ${table(
      [tr.t("graha"), tr.t("house"), tr.t("lk_fixed_sign"), tr.t("sign"), tr.t("pakka"), tr.t("dignity")],
      d.lkChart.rows.map((row) => [
        tr.T(row.planet),
        `H${row.house}`,
        tr.T(row.fixedSign),
        `${tr.T(row.vedicSign)} ${row.degreeInSign}`,
        row.isPakkaGhar ? tr.t("pakka") : row.pakkaHouses.map((x) => `H${x}`).join(","),
        row.dignity,
      ]),
    )}`));

  pages.push(pb(`${h2(tr.t("lk_teva"))}
    ${statsGrid([
      { label: tr.t("lk_awakened_houses"), value: `${d.lkTeva.awakenedHouses.length}/12` },
      { label: tr.t("lk_sleeping_houses"), value: d.lkTeva.sleepingHouses.join(", ") || "0" },
      { label: tr.t("pakka"), value: `${d.lkTeva.pakkaCount}/9` },
      { label: tr.t("lk_sleeping_planets"), value: d.lkTeva.sleepingPlanets.map((x) => tr.T(x)).join(", ") || "0" },
    ])}
    ${d.lkTeva.flags.map((f) => `<div class="card"><strong>${esc(f.title)}</strong>${p(f.detail)}</div>`).join("")}
    ${compactTable(
      ["#", tr.t("lk_fixed_sign"), tr.t("pakka"), tr.t("occupants"), tr.t("lk_state"), tr.t("lk_awaken_tip")],
      d.lkTeva.houseRows.map((x) => [
        `H${x.house}`,
        tr.T(x.fixedSign),
        x.pakkaLords.map((pName) => tr.T(pName)).join(", "),
        x.occupants.map((pName) => tr.T(pName)).join(", ") || "—",
        tr.t(`lk_${x.state}`),
        x.awakeningTip,
      ]),
    )}`));

  for (const lkHouseChunk of chunk(d.lkTeva.houseRows, 4)) {
    pages.push(pb(`${h2(hi ? "लाल किताब द्वादश खाना (भाव 1–12) एवं जागृति उपाय" : "Lal Kitab 12 Khanas Deep Analysis & Awakening Remedies")}
      ${lkHouseChunk
        .map((x) => `<div class="card">
          <div class="card-head"><strong>H${x.house} (${esc(tr.T(x.fixedSign))})</strong>${tag(tr.t(`lk_${x.state}`), x.state === "sleeping" ? "mixed" : "good")}</div>
          ${labelLine(tr.t("pakka"), x.pakkaLords.map((pName) => tr.T(pName)).join(", "))}
          ${labelLine(tr.t("occupants"), x.occupants.map((pName) => tr.T(pName)).join(", ") || "—")}
          ${labelLine(tr.t("lk_awaken_tip"), x.awakeningTip)}
        </div>`)
        .join("")}`));
  }

  for (const monthChunk of chunk(d.lkMonths, 6)) {
    pages.push(pb(`${h2(tr.t("lk_12_months"))}
      ${monthChunk
        .map((m) => `<div class="card">
          <div class="card-head"><strong>${esc(tr.t("lk_month"))} ${m.month}</strong>${tag(m.focusPlanets.length ? m.focusPlanets.map((x) => tr.T(x)).join(", ") : "—", "accent")}</div>
          ${note(Object.entries(m.houses).map(([pName, h]) => `${tr.T(pName)}→H${h}`).join(" · "))}
        </div>`)
        .join("")}`));
  }

  const numHtml = renderSection ? renderSection("numerology", r.numerology, tr) : "";
  const [numFirst, ...numRest] = numHtml.split(h2(tr.t("num_place_time")));
  pages.push(pb(`${h2(tr.t("rep_numerology"))} (1/2)${numFirst ?? ""}`));
  pages.push(pb(`${h2(tr.t("num_place_time"))}${numRest.join("")}`));
  pages.push(pb(renderSection ? renderSection("healthindex", r.healthIndex, tr) : ""));
  pages.push(pb(`${renderSection ? renderSection("ishtdevata", r.ishtDevata, tr) : ""}
    ${renderSection ? renderSection("babynames", d.babyNames, tr) : ""}`));

  return pages.join("");
}
