/**
 * Classical Dosha Cancellations (Parihara) & Full Ashtakoota Scoring:
 * - Mangal (Kuja) Dosha Parihara (own/exalted sign, sign-house exemptions, benefic aspect/conjunction, partner parity)
 * - Kaal Sarp Dosha & Parihara (type, longitudinal enclosure check, Lagna break, benefic Kendra relief)
 * - Match Dosha Parihara: Bhakoot cancellation (same lord / friendly lords), Nadi cancellation,
 *   full 14-animal Yoni matrix (4 pts), and Vashya scoring (2 pts).
 */
import type { Chart, Lang } from "@/types/api";
import { signIndex, SIGNS } from "./chart";

const SIGN_LORDS = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
] as const;

const NATURAL_FRIENDS: Record<string, readonly string[]> = {
  Sun: ["Moon", "Mars", "Jupiter"],
  Moon: ["Sun", "Mercury"],
  Mars: ["Sun", "Moon", "Jupiter"],
  Mercury: ["Sun", "Venus"],
  Jupiter: ["Sun", "Moon", "Mars"],
  Venus: ["Mercury", "Saturn"],
  Saturn: ["Mercury", "Venus"],
};

const MANGAL_HOUSES = new Set([1, 2, 4, 7, 8, 12]);

const KAAL_SARP_TYPES: Record<number, { name: string; nameHi: string }> = {
  1: { name: "Anant Kaal Sarp", nameHi: "अनंत कालसर्प" },
  2: { name: "Kulik Kaal Sarp", nameHi: "कुलिक कालसर्प" },
  3: { name: "Vasuki Kaal Sarp", nameHi: "वासुकि कालसर्प" },
  4: { name: "Shankhpal Kaal Sarp", nameHi: "शंखपाल कालसर्प" },
  5: { name: "Padma Kaal Sarp", nameHi: "पद्म कालसर्प" },
  6: { name: "Mahapadma Kaal Sarp", nameHi: "महापद्म कालसर्प" },
  7: { name: "Takshak Kaal Sarp", nameHi: "तक्षक कालसर्प" },
  8: { name: "Karkotak Kaal Sarp", nameHi: "कर्कोटक कालसर्प" },
  9: { name: "Shankhachud Kaal Sarp", nameHi: "शंखचूड़ कालसर्प" },
  10: { name: "Ghatak Kaal Sarp", nameHi: "घातक कालसर्प" },
  11: { name: "Vishdhar Kaal Sarp", nameHi: "विषधर कालसर्प" },
  12: { name: "Sheshnag Kaal Sarp", nameHi: "शेषनाग कालसर्प" },
};

export type DoshaStatus = "none" | "cancelled" | "reduced" | "active";

export type MangalPariharaResult = {
  marsSign: string;
  fromLagnaHouse: number;
  fromMoonHouse: number;
  fromVenusHouse: number;
  rawPresent: boolean;
  status: DoshaStatus;
  reasons: string[];
  summary: string;
};

export function evaluateMangalDoshaParihara(chart: Chart, lang: Lang = "en"): MangalPariharaResult {
  const mars = chart.planets.Mars;
  const moon = chart.planets.Moon;
  const venus = chart.planets.Venus;
  const jupiter = chart.planets.Jupiter;
  const saturn = chart.planets.Saturn;

  const fromLagnaHouse = mars.house;
  const fromMoonHouse = ((mars.sign_index - moon.sign_index + 12) % 12) + 1;
  const fromVenusHouse = ((mars.sign_index - venus.sign_index + 12) % 12) + 1;

  const rawPresent =
    chart.doshas.manglik.present ||
    MANGAL_HOUSES.has(fromLagnaHouse) ||
    MANGAL_HOUSES.has(fromMoonHouse);

  const reasons: string[] = [];

  if (!rawPresent) {
    return {
      marsSign: mars.sign,
      fromLagnaHouse,
      fromMoonHouse,
      fromVenusHouse,
      rawPresent: false,
      status: "none",
      reasons: [
        lang === "hi"
          ? `मंगल लग्न से भाव ${fromLagnaHouse} व चंद्र से भाव ${fromMoonHouse} में है — मांगलिक दोष नहीं बनता।`
          : `Mars is in H${fromLagnaHouse} from Lagna and H${fromMoonHouse} from Moon — outside 1/2/4/7/8/12.`,
      ],
      summary: lang === "hi" ? "मांगलिक दोष नहीं" : "Not Manglik",
    };
  }

  let strongCancel = false;
  let partialMitigation = false;

  // 1. Own or Exalted Sign
  if (mars.sign === "Aries" || mars.sign === "Scorpio" || mars.sign === "Capricorn") {
    strongCancel = true;
    reasons.push(
      lang === "hi"
        ? `मंगल अपनी ही (${mars.sign}) स्वराशि या उच्च राशि (मकर) में स्थित होने से मांगलिक दोष भंग होता है।`
        : `Mars in ${mars.sign} (own/exalted sign) triggers classical BPHS cancellation.`,
    );
  }

  // 2. Specific House + Sign Exceptions
  if (
    (fromLagnaHouse === 1 && (mars.sign === "Aries" || mars.sign === "Leo" || mars.sign === "Aquarius")) ||
    (fromLagnaHouse === 2 && (mars.sign === "Gemini" || mars.sign === "Virgo")) ||
    (fromLagnaHouse === 4 && (mars.sign === "Taurus" || mars.sign === "Libra")) ||
    (fromLagnaHouse === 7 && (mars.sign === "Capricorn" || mars.sign === "Cancer")) ||
    (fromLagnaHouse === 8 && (mars.sign === "Sagittarius" || mars.sign === "Pisces")) ||
    (fromLagnaHouse === 12 && (mars.sign === "Taurus" || mars.sign === "Libra" || mars.sign === "Sagittarius" || mars.sign === "Pisces"))
  ) {
    strongCancel = true;
    reasons.push(
      lang === "hi"
        ? `भाव ${fromLagnaHouse} में ${mars.sign} राशि का मंगल शास्त्रानुसार परिहार (अपवाद) श्रेणी में आता है।`
        : `Mars in H${fromLagnaHouse} in ${mars.sign} qualifies under classical sign-house exemption.`,
    );
  }

  // 3. Leo / Aquarius Lagna exemption (Mars Yogakaraka / non-dosha for Leo)
  if (chart.lagna.sign === "Leo" || chart.lagna.sign === "Aquarius") {
    partialMitigation = true;
    reasons.push(
      lang === "hi"
        ? `${chart.lagna.sign} लग्न के लिए मंगल योगकारक / विशेष शुभ प्रभाव में रहने से दोष न्यून होता है।`
        : `For ${chart.lagna.sign} Ascendant, Mars acts with reduced maleficence.`,
    );
  }

  // 4. Jupiter conjunction or aspect (5th, 7th, 9th aspect from Jupiter)
  const jupAspectDiffs = new Set([0, 4, 6, 8]);
  const jupToMars = (mars.sign_index - jupiter.sign_index + 12) % 12;
  if (jupAspectDiffs.has(jupToMars)) {
    strongCancel = true;
    reasons.push(
      lang === "hi"
        ? "शुभ बृहस्पति की मंगल पर युति/दृष्टि होने से मांगलिक दोष शांत (परिहार) होता है।"
        : `Benefic Jupiter (${jupiter.sign}) conjuncts/aspects Mars, neutralizing aggression.`,
    );
  }

  // 5. Moon or Venus conjunction
  if (moon.sign === mars.sign || venus.sign === mars.sign) {
    partialMitigation = true;
    reasons.push(
      lang === "hi"
        ? "चंद्र या शुक्र के साथ युति होने से मंगल दोष की तीव्रता कम होती है।"
        : "Conjunction with Moon/Venus softens Mars.",
    );
  }

  // 6. Saturn aspecting or occupying Manglik house reduces single-sided Dosha
  if (MANGAL_HOUSES.has(saturn.house)) {
    partialMitigation = true;
    reasons.push(
      lang === "hi"
        ? `शनि भाव ${saturn.house} में स्थित है (कुंडली मिलान में पारस्परिक परिहार में सहायक)।`
        : `Saturn in H${saturn.house} aids mutual cancellation when matching charts.`,
    );
  }

  const status: DoshaStatus = strongCancel ? "cancelled" : partialMitigation ? "reduced" : "active";
  const summary =
    status === "cancelled"
      ? lang === "hi" ? "मांगलिक दोष भंग (परिहार पूर्ण)" : "Mangal Dosha Cancelled (Parihara)"
      : status === "reduced"
        ? lang === "hi" ? "आंशिक / न्यून मांगलिक" : "Mild / Mitigated Manglik"
        : lang === "hi" ? "सक्रिय मांगलिक (मिलान आवश्यक)" : "Active Manglik (Match Recommended)";

  if (reasons.length === 0) {
    reasons.push(
      lang === "hi"
        ? "किसी प्रमुख शास्त्रीय अपवाद से पूर्ण परिहार नहीं मिला; गुण व समान मांगलिक मिलान देखें।"
        : "No automatic natal exemption triggered; mutual Manglik or Saturn parity in matching advised.",
    );
  }

  return {
    marsSign: mars.sign,
    fromLagnaHouse,
    fromMoonHouse,
    fromVenusHouse,
    rawPresent,
    status,
    reasons,
    summary,
  };
}

export type KaalSarpPariharaResult = {
  rawPresent: boolean;
  typeName: string;
  rahuHouse: number;
  ketuHouse: number;
  status: DoshaStatus;
  reasons: string[];
  summary: string;
};

export function evaluateKaalSarpParihara(chart: Chart, lang: Lang = "en"): KaalSarpPariharaResult {
  const rahu = chart.planets.Rahu;
  const ketu = chart.planets.Ketu;
  const rawPresent = chart.doshas.kaal_sarp.present;
  const ksType = KAAL_SARP_TYPES[rahu.house] ?? KAAL_SARP_TYPES[1];
  const typeName = lang === "hi" ? ksType.nameHi : ksType.name;

  if (!rawPresent) {
    return {
      rawPresent: false,
      typeName: "—",
      rahuHouse: rahu.house,
      ketuHouse: ketu.house,
      status: "none",
      reasons: [
        lang === "hi"
          ? "सभी ग्रह राहु–केतु अक्ष के एक ओर सीमित नहीं हैं — कालसर्प दोष नहीं है।"
          : "Not all seven planets are enclosed between Rahu and Ketu — no Kaal Sarp Dosha.",
      ],
      summary: lang === "hi" ? "कालसर्प दोष नहीं" : "No Kaal Sarp Dosha",
    };
  }

  const reasons: string[] = [];
  let mitigations = 0;

  // 1. Lagna outside Rahu-Ketu longitudinal arc reduces strict bondage
  const norm = (deg: number) => ((deg % 360) + 360) % 360;
  const rLon = norm(rahu.longitude);
  const kLon = norm(ketu.longitude);
  const lagLon = norm(chart.lagna.longitude);
  const inArc = (x: number, start: number, end: number) => ((x - start + 360) % 360) < ((end - start + 360) % 360);
  const others = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
  const allRahuToKetu = others.every((p) => inArc(norm(chart.planets[p].longitude), rLon, kLon));
  const lagInSame = allRahuToKetu
    ? inArc(lagLon, rLon, kLon)
    : inArc(lagLon, kLon, rLon);

  if (!lagInSame) {
    mitigations += 2;
    reasons.push(
      lang === "hi"
        ? "लग्न बिंदु (Lagna) राहु–केतु अक्ष के बाहर होने से आंशिक / भंग कालसर्प माना जाता है।"
        : "Ascendant cusp falls outside the Rahu–Ketu enclosure (breaks full Kaal Sarp Dosha).",
    );
  }

  // 2. Exalted or Kendra benefics (Jupiter / Venus)
  const jup = chart.planets.Jupiter;
  const ven = chart.planets.Venus;
  if ([1, 4, 7, 10].includes(jup.house) || jup.dignity === "exalted" || jup.dignity === "own") {
    mitigations++;
    reasons.push(
      lang === "hi"
        ? `केंद्र या स्व/उच्च राशि में बृहस्पति (भाव ${jup.house}) कालसर्प की बाधा को शांत करता है।`
        : `Strong benefic Jupiter in H${jup.house} softens Kaal Sarp turbulence into upward drive.`,
    );
  }
  if ([1, 4, 7, 10].includes(ven.house) || ven.dignity === "exalted") {
    mitigations++;
    reasons.push(
      lang === "hi"
        ? `शुक्र भाव ${ven.house} में होने से शुभ संतुलन प्राप्त होता है।`
        : `Benefic Venus in H${ven.house} lends stability and social support.`,
    );
  }

  // 3. Rahu/Ketu in 3, 6, 11 (Upachaya houses thrive in Sarpa axis)
  if ([3, 6, 11].includes(rahu.house) || [3, 6, 11].includes(ketu.house)) {
    mitigations++;
    reasons.push(
      lang === "hi"
        ? "उपचय भाव (3, 6, 11) में राहु/केतु दीर्घकालीन सफलता व संघर्ष-विजय में सहायक होते हैं।"
        : "Rahu/Ketu occupying Upachaya houses (3/6/11) converts strain into competitive success.",
    );
  }

  const status: DoshaStatus = mitigations >= 2 ? "cancelled" : mitigations === 1 ? "reduced" : "active";
  const summary =
    status === "cancelled"
      ? lang === "hi" ? `${typeName} (भंग / न्यून प्रभाव)` : `${typeName} (Cancelled / Partial)`
      : status === "reduced"
        ? lang === "hi" ? `${typeName} (मध्यम)` : `${typeName} (Mitigated)`
        : typeName;

  if (reasons.length === 0) {
    reasons.push(
      lang === "hi"
        ? "नियमित महामृत्युंजय जप या नागपंचमी/त्र्यंबकेश्वर दर्शन लाभकारी रहते हैं।"
        : "Full enclosure noted; steady discipline, Rudrabhishek, and Ganesha/Durga prayers assist.",
    );
  }

  return {
    rawPresent: true,
    typeName,
    rahuHouse: rahu.house,
    ketuHouse: ketu.house,
    status,
    reasons,
    summary,
  };
}

// ---------- Full Ashtakoota Parihara + Accurate Yoni (14-animal matrix) & Vashya Scoring ----------

export type YoniAnimal =
  | "Horse" | "Elephant" | "Sheep" | "Serpent" | "Dog" | "Cat" | "Rat"
  | "Cow" | "Buffalo" | "Tiger" | "Deer" | "Monkey" | "Mongoose" | "Lion";

const NAK_YONI: Record<string, YoniAnimal> = {
  Ashwini: "Horse", Shatabhisha: "Horse",
  Bharani: "Elephant", Revati: "Elephant",
  Krittika: "Sheep", Pushya: "Sheep",
  Rohini: "Serpent", Mrigashira: "Serpent",
  Ardra: "Dog", Mula: "Dog",
  Punarvasu: "Cat", Ashlesha: "Cat",
  Magha: "Rat", "Purva Phalguni": "Rat",
  "Uttara Phalguni": "Cow", "Uttara Bhadrapada": "Cow",
  Hasta: "Buffalo", Swati: "Buffalo",
  Chitra: "Tiger", Vishakha: "Tiger",
  Anuradha: "Deer", Jyeshtha: "Deer",
  "Purva Ashadha": "Monkey", Shravana: "Monkey",
  "Uttara Ashadha": "Mongoose",
  Dhanishta: "Lion", "Purva Bhadrapada": "Lion",
};

const YONI_SWORN_ENEMY: [YoniAnimal, YoniAnimal][] = [
  ["Cow", "Tiger"],
  ["Elephant", "Lion"],
  ["Horse", "Buffalo"],
  ["Dog", "Deer"],
  ["Serpent", "Mongoose"],
  ["Monkey", "Sheep"],
  ["Cat", "Rat"],
];

const YONI_FRIEND_PAIR: [YoniAnimal, YoniAnimal][] = [
  ["Horse", "Elephant"], ["Horse", "Sheep"], ["Horse", "Deer"],
  ["Elephant", "Cow"], ["Elephant", "Monkey"], ["Elephant", "Deer"],
  ["Sheep", "Cow"], ["Sheep", "Deer"],
  ["Cow", "Deer"], ["Cow", "Buffalo"],
  ["Monkey", "Dog"],
];

export function scoreYoniKoota(nakA: string, nakB: string): { yoniA: YoniAnimal; yoniB: YoniAnimal; score: number; max: 4 } {
  const yoniA = NAK_YONI[nakA] ?? "Horse";
  const yoniB = NAK_YONI[nakB] ?? "Horse";
  if (yoniA === yoniB) return { yoniA, yoniB, score: 4, max: 4 };

  const matchPair = (pairs: [YoniAnimal, YoniAnimal][]) =>
    pairs.some(([a, b]) => (a === yoniA && b === yoniB) || (b === yoniA && a === yoniB));

  if (matchPair(YONI_SWORN_ENEMY)) return { yoniA, yoniB, score: 0, max: 4 };
  if (matchPair(YONI_FRIEND_PAIR)) return { yoniA, yoniB, score: 3, max: 4 };
  // Hostile natural groups without Maha-Vaira -> 1, else Neutral -> 2
  const predators = new Set<YoniAnimal>(["Tiger", "Lion", "Serpent", "Dog", "Cat"]);
  if (predators.has(yoniA) !== predators.has(yoniB)) return { yoniA, yoniB, score: 1, max: 4 };
  return { yoniA, yoniB, score: 2, max: 4 };
}

export type VashyaGroup = "Chatushpada" | "Manava" | "Jalachara" | "Vanachara" | "Keeta";

const SIGN_VASHYA: Record<string, VashyaGroup> = {
  Aries: "Chatushpada", Taurus: "Chatushpada",
  Gemini: "Manava", Virgo: "Manava", Libra: "Manava", Aquarius: "Manava",
  Cancer: "Jalachara", Pisces: "Jalachara",
  Leo: "Vanachara",
  Scorpio: "Keeta",
  Sagittarius: "Manava", // 1st half Manava; dual sign
  Capricorn: "Jalachara", // 2nd half Jalachara / Chatushpada
};

export function scoreVashyaKoota(signA: string, signB: string): { groupA: VashyaGroup; groupB: VashyaGroup; score: number; max: 2 } {
  const groupA = SIGN_VASHYA[signA] ?? "Manava";
  const groupB = SIGN_VASHYA[signB] ?? "Manava";
  if (groupA === groupB) return { groupA, groupB, score: 2, max: 2 };
  // Manava/Jalachara/Chatushpada partial harmony; Vanachara (Leo) and Keeta (Scorpio) friction
  if ((groupA === "Vanachara" && groupB !== "Chatushpada") || (groupB === "Vanachara" && groupA !== "Chatushpada")) {
    return { groupA, groupB, score: 0, max: 2 };
  }
  if ((groupA === "Manava" && groupB === "Jalachara") || (groupB === "Manava" && groupA === "Jalachara")) {
    return { groupA, groupB, score: 0.5, max: 2 };
  }
  return { groupA, groupB, score: 1, max: 2 };
}

const NAK_NADI: Record<string, "Adi" | "Madhya" | "Antya"> = {
  Ashwini: "Adi", Ardra: "Adi", Punarvasu: "Adi", "Uttara Phalguni": "Adi", Hasta: "Adi", Jyeshtha: "Adi", Mula: "Adi", Shatabhisha: "Adi", "Purva Bhadrapada": "Adi",
  Bharani: "Madhya", Mrigashira: "Madhya", Pushya: "Madhya", "Purva Phalguni": "Madhya", Chitra: "Madhya", Anuradha: "Madhya", "Purva Ashadha": "Madhya", Dhanishta: "Madhya", "Uttara Bhadrapada": "Madhya",
  Krittika: "Antya", Rohini: "Antya", Ashlesha: "Antya", Magha: "Antya", Swati: "Antya", Vishakha: "Antya", "Uttara Ashadha": "Antya", Shravana: "Antya", Revati: "Antya",
};

export type MatchPariharaResult = {
  signA: string;
  signB: string;
  nakA: string;
  nakB: string;
  bhakootSpacing: string;
  bhakootDoshaRaw: boolean;
  bhakootStatus: DoshaStatus;
  bhakootReason: string;
  nadiA: string;
  nadiB: string;
  nadiDoshaRaw: boolean;
  nadiStatus: DoshaStatus;
  nadiReason: string;
  yoni: { yoniA: YoniAnimal; yoniB: YoniAnimal; score: number; max: 4 };
  vashya: { groupA: VashyaGroup; groupB: VashyaGroup; score: number; max: 2 };
};

export function evaluateMatchParihara(
  signA: string,
  nakA: string,
  padaA: number,
  signB: string,
  nakB: string,
  padaB: number,
  lang: Lang = "en",
): MatchPariharaResult {
  const idxA = Math.max(0, signIndex(signA));
  const idxB = Math.max(0, signIndex(signB));
  const a = SIGNS[idxA];
  const b = SIGNS[idxB];
  const lordA = SIGN_LORDS[idxA];
  const lordB = SIGN_LORDS[idxB];

  const stepAB = ((idxB - idxA + 12) % 12) + 1;
  const stepBA = ((idxA - idxB + 12) % 12) + 1;
  const minS = Math.min(stepAB, stepBA);
  const maxS = Math.max(stepAB, stepBA);
  const bhakootSpacing = stepAB === 1 ? "1-1" : `${minS}-${maxS}`;

  const bhakootDoshaRaw = bhakootSpacing === "6-8" || bhakootSpacing === "2-12" || bhakootSpacing === "5-9";
  const sameLord = lordA === lordB;
  const mutualFriends =
    Boolean(NATURAL_FRIENDS[lordA]?.includes(lordB) && NATURAL_FRIENDS[lordB]?.includes(lordA));
  const beneficLords = ["Jupiter", "Venus", "Mercury"].includes(lordA) && ["Jupiter", "Venus", "Mercury"].includes(lordB);

  let bhakootStatus: DoshaStatus = "none";
  let bhakootReason =
    lang === "hi" ? `भकूट (${bhakootSpacing}) शुभ — भकूट दोष नहीं।` : `Bhakoot spacing ${bhakootSpacing} is auspicious (7/7).`;
  if (bhakootDoshaRaw) {
    if (sameLord) {
      bhakootStatus = "cancelled";
      bhakootReason =
        lang === "hi"
          ? `${bhakootSpacing} भकूट में दोनों राशियों के स्वामी एक (${lordA}) होने से भकूट दोष भंग होता है।`
          : `${bhakootSpacing} Bhakoot cancelled because both signs share the same lord (${lordA}).`;
    } else if (mutualFriends) {
      bhakootStatus = "cancelled";
      bhakootReason =
        lang === "hi"
          ? `राशि स्वामी (${lordA} व ${lordB}) नैसर्गिक मित्र होने से भकूट दोष भंग (परिहार) होता है।`
          : `${bhakootSpacing} Bhakoot cancelled due to mutual natural friendship between lords (${lordA} & ${lordB}).`;
    } else if (beneficLords) {
      bhakootStatus = "reduced";
      bhakootReason =
        lang === "hi"
          ? `दोनों राशियों के स्वामी शुभ ग्रह होने से दोष की तीव्रता घटती है।`
          : `Benefic lords (${lordA}, ${lordB}) partially soften Bhakoot friction.`;
    } else {
      bhakootStatus = "active";
      bhakootReason =
        lang === "hi"
          ? `${bhakootSpacing} भकूट दोष सक्रिय — नवांश व तारा बल की भी जाँच करें।`
          : `${bhakootSpacing} Bhakoot Dosha active without direct Rashi-lord cancellation.`;
    }
  }

  const nadiA = NAK_NADI[nakA] ?? "Adi";
  const nadiB = NAK_NADI[nakB] ?? "Madhya";
  const nadiDoshaRaw = nadiA === nadiB;

  let nadiStatus: DoshaStatus = "none";
  let nadiReason =
    lang === "hi" ? `नाड़ी भिन्न (${nadiA} / ${nadiB}) — 8/8 अंक, कोई नाड़ी दोष नहीं।` : `Distinct Nadis (${nadiA} vs ${nadiB}) — full 8/8 Nadi Koota.`;
  if (nadiDoshaRaw) {
    if (a === b && nakA !== nakB) {
      nadiStatus = "cancelled";
      nadiReason =
        lang === "hi"
          ? `राशि एक (${a}) किंतु नक्षत्र भिन्न (${nakA} / ${nakB}) होने से नाड़ी दोष भंग होता है।`
          : `Same Moon Sign (${a}) with different Nakshatras (${nakA} vs ${nakB}) cancels Nadi Dosha.`;
    } else if (a !== b && nakA === nakB) {
      nadiStatus = "cancelled";
      nadiReason =
        lang === "hi"
          ? `नक्षत्र एक (${nakA}) किंतु चंद्र राशियाँ भिन्न (${a} vs ${b}) होने से नाड़ी दोष भंग होता है।`
          : `Same Nakshatra (${nakA}) in different Moon Signs (${a} vs ${b}) cancels Nadi Dosha.`;
    } else if (nakA === nakB && padaA !== padaB) {
      nadiStatus = "reduced";
      nadiReason =
        lang === "hi"
          ? `समान नक्षत्र (${nakA}) में पाद भिन्न (${padaA} vs ${padaB}) होने से मध्यम परिहार मिलता है।`
          : `Different Padas (${padaA} vs ${padaB}) within ${nakA} mitigate Nadi Dosha.`;
    } else {
      nadiStatus = "active";
      nadiReason =
        lang === "hi"
          ? `समान ${nadiA} नाड़ी — महामृत्युंजय जप व सुवर्ण/अन्न दान (नाड़ी परिहार) अनुशंसित।`
          : `Same ${nadiA} Nadi Dosha active — Swarna Daana & Vedic peace prayers recommended.`;
    }
  }

  const yoni = scoreYoniKoota(nakA, nakB);
  const vashya = scoreVashyaKoota(a, b);

  return {
    signA: a,
    signB: b,
    nakA,
    nakB,
    bhakootSpacing,
    bhakootDoshaRaw,
    bhakootStatus,
    bhakootReason,
    nadiA,
    nadiB,
    nadiDoshaRaw,
    nadiStatus,
    nadiReason,
    yoni,
    vashya,
  };
}
