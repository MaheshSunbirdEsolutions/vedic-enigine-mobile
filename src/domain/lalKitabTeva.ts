/**
 * Lal Kitab Teva (Birth Chart Diagnostic Sheet) and Interactive Worksheet engine.
 * Implements Arun Sanhita / classical Lal Kitab fixed-house Pakka Ghar lords,
 * house-to-house 100% Drishti aspects, Sleeping House / Sleeping Planet detection,
 * planet dignity/enemy-house analysis, and special Teva yoga checks.
 */
import type { Lang } from "@/types/api";
import { PLANET_ORDER, SIGNS } from "./chart";

export type HouseState = "awakened" | "aspected" | "sleeping";
export type PlanetHouseDignity = "exalted" | "pakka" | "friend_house" | "neutral" | "enemy_house" | "debilitated";
export type TevaVerdict = "good" | "mixed" | "bad";

export const LK_EXALTED_HOUSE: Record<string, number> = {
  Sun: 1,
  Moon: 2,
  Mars: 10,
  Mercury: 6,
  Jupiter: 4,
  Venus: 12,
  Saturn: 7,
  Rahu: 3,
  Ketu: 9,
};

export const LK_DEBILITATED_HOUSE: Record<string, number> = {
  Sun: 7,
  Moon: 8,
  Mars: 4,
  Mercury: 12,
  Jupiter: 10,
  Venus: 6,
  Saturn: 1,
  Rahu: 9,
  Ketu: 3,
};

export const LK_HOUSE_PAKKA_LORDS: Record<number, readonly string[]> = {
  1: ["Sun"],
  2: ["Jupiter"],
  3: ["Mars"],
  4: ["Moon"],
  5: ["Jupiter"],
  6: ["Mercury", "Ketu"],
  7: ["Venus", "Mercury"],
  8: ["Saturn", "Mars"],
  9: ["Jupiter"],
  10: ["Saturn"],
  11: ["Jupiter"],
  12: ["Rahu", "Jupiter"],
};

export const LK_PLANET_PAKKA_HOUSES: Record<string, readonly number[]> = {
  Sun: [1],
  Moon: [4],
  Mars: [3, 8],
  Mercury: [7],
  Jupiter: [2, 5, 9, 12],
  Venus: [7],
  Saturn: [8, 10],
  Rahu: [12],
  Ketu: [6],
};

export const LK_FRIENDS: Record<string, readonly string[]> = {
  Sun: ["Moon", "Mars", "Jupiter"],
  Moon: ["Sun", "Mercury"],
  Mars: ["Sun", "Moon", "Jupiter"],
  Mercury: ["Sun", "Venus", "Rahu"],
  Jupiter: ["Sun", "Moon", "Mars"],
  Venus: ["Mercury", "Saturn", "Rahu", "Ketu"],
  Saturn: ["Mercury", "Venus", "Rahu"],
  Rahu: ["Mercury", "Venus", "Saturn"],
  Ketu: ["Venus", "Rahu", "Mars"],
};

export const LK_ENEMIES: Record<string, readonly string[]> = {
  Sun: ["Venus", "Saturn", "Rahu", "Ketu"],
  Moon: ["Rahu", "Ketu"],
  Mars: ["Mercury", "Ketu"],
  Mercury: ["Moon"],
  Jupiter: ["Mercury", "Venus"],
  Venus: ["Sun", "Moon"],
  Saturn: ["Sun", "Moon", "Mars"],
  Rahu: ["Sun", "Moon", "Mars"],
  Ketu: ["Sun", "Moon"],
};

/** Classical Lal Kitab 100% House-to-House Drishti map (House -> Target Houses). */
export const LK_ASPECTS: Record<number, readonly number[]> = {
  1: [7],
  2: [6],
  3: [9, 11],
  4: [10],
  5: [9],
  6: [12],
  7: [],
  8: [2],
  9: [3, 5],
  10: [],
  11: [],
  12: [],
};

const AWAKEN_TIPS: Record<number, { en: string; hi: string }> = {
  1: { en: "Offer Surya Arghya at sunrise & keep a copper coin.", hi: "सूर्योदय पर अर्घ्य दें और ताँबे का सिक्का पास रखें।" },
  2: { en: "Apply saffron/turmeric tilak & visit a temple regularly.", hi: "माथे पर केसर/हल्दी तिलक लगाएँ व नियमित मंदिर जाएँ।" },
  3: { en: "Serve younger siblings; offer sweet jaggery/revadi on Tuesdays.", hi: "छोटे भाई-बहनों की सहायता करें व मंगलवार को गुड़/रेवड़ी बाँटें।" },
  4: { en: "Respect mother; keep silver or drink water in a silver vessel.", hi: "माता का सम्मान करें व चाँदी के पात्र में जल पिएँ।" },
  5: { en: "Keep fresh flowers at home & serve children/students.", hi: "घर में ताज़े फूल रखें व बच्चों/विद्यार्थियों की सेवा करें।" },
  6: { en: "Feed stray dogs & keep green moong/copper near kitchen.", hi: "श्वान को रोटी खिलाएँ व हरी मूँग का दान करें।" },
  7: { en: "Keep bedroom clean/fragrant & serve cows green fodder.", hi: "शयनकक्ष स्वच्छ-सुगंधित रखें व गौसेवा करें।" },
  8: { en: "Donate chana dal or mustard oil at a temple on Saturdays.", hi: "शनिवार को मंदिर में चने की दाल या सरसों का तेल अर्पित करें।" },
  9: { en: "Honour elders/teachers & keep sandalwood or gold touch.", hi: "बड़ों व गुरुजनों का आदर करें व चंदन/स्वर्ण स्पर्श रखें।" },
  10: { en: "Maintain strict honesty & offer mustard-oil lamp on Saturdays.", hi: "कर्म में ईमानदारी रखें व शनिवार को सरसों तेल का दीपक जलाएँ।" },
  11: { en: "Feed yellow sweets/chana on Thursdays & maintain harmony with peers.", hi: "गुरुवार को पीली मिठाई/चना बाँटें व मित्रों से सद्भाव रखें।" },
  12: { en: "Keep fennel seeds (saunf) under pillow & maintain peaceful sleep.", hi: "तकिए के नीचे थोड़ी सौंफ़ रखें व शांत निद्रा का अभ्यास करें।" },
};

export type TevaHouseRow = {
  house: number;
  fixedSign: string;
  pakkaLords: readonly string[];
  occupants: string[];
  aspectedByHouses: number[];
  aspectedByPlanets: string[];
  state: HouseState;
  awakeningTip: string;
};

export type TevaPlanetRow = {
  planet: string;
  house: number;
  isPakkaGhar: boolean;
  dignity: PlanetHouseDignity;
  verdict: TevaVerdict;
  companions: string[];
  aspectsToHouses: readonly number[];
  receivedAspectFromHouses: number[];
  isSleepingPlanet: boolean;
};

export type TevaFlag = {
  id: string;
  title: string;
  detail: string;
  tone: TevaVerdict;
};

export type LalKitabTevaResult = {
  houses: Record<string, number>;
  houseRows: TevaHouseRow[];
  planetRows: TevaPlanetRow[];
  awakenedHouses: number[];
  aspectedHouses: number[];
  sleepingHouses: number[];
  sleepingPlanets: string[];
  pakkaCount: number;
  exaltedCount: number;
  debilitatedCount: number;
  flags: TevaFlag[];
};

function evaluatePlanetHouse(planet: string, house: number, companions: string[]): {
  isPakkaGhar: boolean;
  dignity: PlanetHouseDignity;
  verdict: TevaVerdict;
} {
  const pakkaHouses = LK_PLANET_PAKKA_HOUSES[planet] ?? [];
  const isPakkaGhar = pakkaHouses.includes(house);
  const exalted = LK_EXALTED_HOUSE[planet] === house;
  const debilitated = LK_DEBILITATED_HOUSE[planet] === house;

  const houseLords = LK_HOUSE_PAKKA_LORDS[house] ?? [];
  const friends = LK_FRIENDS[planet] ?? [];
  const enemies = LK_ENEMIES[planet] ?? [];

  let dignity: PlanetHouseDignity = "neutral";
  if (exalted) dignity = "exalted";
  else if (debilitated) dignity = "debilitated";
  else if (isPakkaGhar) dignity = "pakka";
  else if (houseLords.some((l) => friends.includes(l))) dignity = "friend_house";
  else if (houseLords.some((l) => enemies.includes(l))) dignity = "enemy_house";

  const enemyCompanion = companions.some((c) => enemies.includes(c));
  const friendCompanion = companions.some((c) => friends.includes(c));

  let verdict: TevaVerdict = "mixed";
  if (debilitated || (dignity === "enemy_house" && !isPakkaGhar)) {
    verdict = "bad";
  } else if (exalted || isPakkaGhar || (dignity === "friend_house" && !enemyCompanion)) {
    verdict = enemyCompanion ? "mixed" : "good";
  } else if (enemyCompanion && !friendCompanion) {
    verdict = "bad";
  }

  return { isPakkaGhar, dignity, verdict };
}

function buildTevaFlags(houses: Record<string, number>, sleepingHouses: number[], lang: Lang): TevaFlag[] {
  const flags: TevaFlag[] = [];
  const same = (a: string, b: string) => houses[a] && houses[a] === houses[b];

  if (same("Jupiter", "Rahu")) {
    flags.push({
      id: "guru_chandal",
      tone: "bad",
      title: lang === "hi" ? "बृहस्पति + राहु युति" : "Jupiter + Rahu Conjunction",
      detail:
        lang === "hi"
          ? `खाना नं. ${houses.Jupiter} में गुरु-राहु योग: निर्णय में भ्रम और बड़े-बुज़ुर्गों की सलाह से लाभ।`
          : `Placed together in Khana ${houses.Jupiter}: seek grounded elder counsel before bold leaps.`,
    });
  }
  if (same("Moon", "Ketu")) {
    flags.push({
      id: "chandra_ketu",
      tone: "bad",
      title: lang === "hi" ? "चन्द्र + केतु ग्रहण युति" : "Moon + Ketu Eclipse Combination",
      detail:
        lang === "hi"
          ? `खाना नं. ${houses.Moon} में चन्द्र-केतु: मन की शांति हेतु माता की सेवा व दूध-चाँदी के उपाय लाभकारी।`
          : `Placed together in Khana ${houses.Moon}: calm emotions via mother's blessings & silver/milk habits.`,
    });
  }
  if (same("Sun", "Rahu")) {
    flags.push({
      id: "surya_rahu",
      tone: "bad",
      title: lang === "hi" ? "सूर्य + राहु ग्रहण युति" : "Sun + Rahu Combination",
      detail:
        lang === "hi"
          ? `खाना नं. ${houses.Sun} में सूर्य-राहु: पिता व स्वास्थ्य के प्रति सजग रहें; गेहूँ-गुड़ का दान शुभ।`
          : `Placed together in Khana ${houses.Sun}: guard vitality/fatherly ties; wheat/jaggery donations calm Rahu.`,
    });
  }
  if (same("Sun", "Saturn")) {
    flags.push({
      id: "surya_shani",
      tone: "mixed",
      title: lang === "hi" ? "सूर्य + शनि टकराव" : "Sun + Saturn Interaction",
      detail:
        lang === "hi"
          ? `खाना नं. ${houses.Sun} में सूर्य-शनि: अनुशासन और विनम्रता से सफलता, अनावश्यक अहं से बचें।`
          : `Placed together in Khana ${houses.Sun}: steady discipline brings rewards; avoid ego friction.`,
    });
  }
  if (houses.Mars === 4 || houses.Mars === 8) {
    flags.push({
      id: "mars_bad",
      tone: houses.Mars === 8 ? "mixed" : "bad",
      title: lang === "hi" ? `मंगल बद्ध संकेत (खाना ${houses.Mars})` : `Mars Check (Khana ${houses.Mars})`,
      detail:
        lang === "hi"
          ? "मंगल को शुभ (नेक) रखने हेतु क्रोध पर नियंत्रण, मीठा बाँटना और भाइयों से प्रेम लाभदायक है।"
          : "Keep Mars Nek (benefic) through sweet-distribution, patience, and harmonious ties with siblings.",
    });
  }
  if (houses.Sun === 10 && (houses.Saturn === 4 || houses.Saturn === 7)) {
    flags.push({
      id: "andha_teva_watch",
      tone: "mixed",
      title: lang === "hi" ? "अंधा टेवा सावधानी" : "Blind Teva (Andha Teva) Watch",
      detail:
        lang === "hi"
          ? "सूर्य 10वें व शनि 4/7 में होने पर सात्विक आचरण और सुबह की रोशनी का दान/सेवा अत्यंत फलदायी है।"
          : "Sun in 10th with Saturn in 4th/7th highlights cautious planning, transparency, and daytime remedies.",
    });
  }
  if (sleepingHouses.length === 0) {
    flags.push({
      id: "all_awake",
      tone: "good",
      title: lang === "hi" ? "संपूर्ण टेवा जाग्रत" : "All 12 Khanas Active",
      detail:
        lang === "hi"
          ? "कोई भी खाना सोया हुआ नहीं है; हर भाव को ग्रह या दृष्टि से सक्रियता प्राप्त है।"
          : "No sleeping houses in this configuration — every Khana is awakened by occupancy or 100% Drishti.",
    });
  } else {
    flags.push({
      id: "sleeping_summary",
      tone: "mixed",
      title: lang === "hi" ? `सोए हुए घर: ${sleepingHouses.join(", ")}` : `Sleeping Houses (Soya Ghar): ${sleepingHouses.join(", ")}`,
      detail:
        lang === "hi"
          ? "सोए हुए घरों को उनके पक्का घर स्वामी के सात्विक उपायों से जाग्रत किया जा सकता है।"
          : "Empty houses without 100% Drishti can be gently awakened using the house lord's Karaka remedies.",
    });
  }
  return flags;
}

/** Computes a full Lal Kitab Teva analysis from any `planet -> house (1..12)` map. */
export function analyzeLalKitabTeva(
  rawHouses: Record<string, number> | undefined | null,
  lang: Lang = "en",
): LalKitabTevaResult {
  const houses: Record<string, number> = {};
  for (const p of PLANET_ORDER) {
    const h = rawHouses?.[p];
    if (typeof h === "number" && h >= 1 && h <= 12) {
      houses[p] = Math.trunc(h);
    }
  }

  const byHouse: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) byHouse[h] = [];
  for (const p of PLANET_ORDER) {
    if (houses[p]) byHouse[houses[p]].push(p);
  }

  // Incoming 100% aspects into each house
  const aspectedByHousesMap: Record<number, number[]> = {};
  const aspectedByPlanetsMap: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) {
    aspectedByHousesMap[h] = [];
    aspectedByPlanetsMap[h] = [];
  }

  for (let fromH = 1; fromH <= 12; fromH++) {
    const occ = byHouse[fromH];
    if (occ.length === 0) continue;
    for (const targetH of LK_ASPECTS[fromH] ?? []) {
      aspectedByHousesMap[targetH].push(fromH);
      aspectedByPlanetsMap[targetH].push(...occ);
    }
  }

  const houseRows: TevaHouseRow[] = [];
  const awakenedHouses: number[] = [];
  const aspectedHouses: number[] = [];
  const sleepingHouses: number[] = [];

  for (let h = 1; h <= 12; h++) {
    const occupants = byHouse[h];
    const aspectedByHouses = aspectedByHousesMap[h];
    const aspectedByPlanets = aspectedByPlanetsMap[h];
    const state: HouseState =
      occupants.length > 0 ? "awakened" : aspectedByHouses.length > 0 ? "aspected" : "sleeping";

    if (state === "awakened") awakenedHouses.push(h);
    else if (state === "aspected") aspectedHouses.push(h);
    else sleepingHouses.push(h);

    houseRows.push({
      house: h,
      fixedSign: SIGNS[(h - 1) % 12],
      pakkaLords: LK_HOUSE_PAKKA_LORDS[h] ?? [],
      occupants,
      aspectedByHouses,
      aspectedByPlanets,
      state,
      awakeningTip: AWAKEN_TIPS[h][lang],
    });
  }

  let pakkaCount = 0;
  let exaltedCount = 0;
  let debilitatedCount = 0;
  const sleepingPlanets: string[] = [];

  const planetRows: TevaPlanetRow[] = PLANET_ORDER.filter((p) => Boolean(houses[p])).map((planet) => {
    const house = houses[planet];
    const companions = byHouse[house].filter((x) => x !== planet);
    const { isPakkaGhar, dignity, verdict } = evaluatePlanetHouse(planet, house, companions);
    const receivedAspectFromHouses = aspectedByHousesMap[house];
    // Classical Teva: a planet with no companion and receiving no 100% aspect from other houses is "Soya Hua Graha"
    const isSleepingPlanet = companions.length === 0 && receivedAspectFromHouses.length === 0;

    if (isPakkaGhar) pakkaCount++;
    if (dignity === "exalted") exaltedCount++;
    if (dignity === "debilitated") debilitatedCount++;
    if (isSleepingPlanet) sleepingPlanets.push(planet);

    return {
      planet,
      house,
      isPakkaGhar,
      dignity,
      verdict,
      companions,
      aspectsToHouses: LK_ASPECTS[house] ?? [],
      receivedAspectFromHouses,
      isSleepingPlanet,
    };
  });

  return {
    houses,
    houseRows,
    planetRows,
    awakenedHouses,
    aspectedHouses,
    sleepingHouses,
    sleepingPlanets,
    pakkaCount,
    exaltedCount,
    debilitatedCount,
    flags: buildTevaFlags(houses, sleepingHouses, lang),
  };
}
