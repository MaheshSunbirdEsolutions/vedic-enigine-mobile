/**
 * Western (Tropical / Sayana) chart conversion, Big Three (Sun/Moon/Rising),
 * Element/Modality balance, and Ptolemaic planetary orb aspects.
 */
import { angularDistance, DEFAULT_ASPECT_ORB_DEG, formatDegMin, ORB_ASPECTS, type OrbAspectDef } from "./bhavMadhyaAspects";
import { PLANET_ORDER, SIGNS } from "./chart";
import type { Tone } from "./tone";
import type { Chart } from "@/types/api";

export type ElementKind = "Fire" | "Earth" | "Air" | "Water";
export type ModalityKind = "Cardinal" | "Fixed" | "Mutable";

const SIGN_ELEMENT: readonly ElementKind[] = [
  "Fire", "Earth", "Air", "Water",
  "Fire", "Earth", "Air", "Water",
  "Fire", "Earth", "Air", "Water",
];

const SIGN_MODALITY: readonly ModalityKind[] = [
  "Cardinal", "Fixed", "Mutable",
  "Cardinal", "Fixed", "Mutable",
  "Cardinal", "Fixed", "Mutable",
  "Cardinal", "Fixed", "Mutable",
];

const CLASSICAL_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"] as const;

export type WesternPoint = {
  name: string;
  longitude: number;
  signIndex: number; // 0..11
  sign: string;
  degreeInSign: string;
  house: number; // 1..12 relative to Tropical Ascendant
  element: ElementKind;
  modality: ModalityKind;
  retrograde: boolean;
};

export type WesternPlanetAspect = {
  planetA: string;
  planetB: string;
  angle: OrbAspectDef["angle"];
  aspectKey: OrbAspectDef["key"];
  orbDeg: number;
  orbText: string;
  tone: Tone;
};

export type WesternSummary = {
  ayanamsaDeg: number;
  ascendant: WesternPoint;
  sun: WesternPoint;
  moon: WesternPoint;
  planets: WesternPoint[];
  aspects: WesternPlanetAspect[];
  elements: Record<ElementKind, number>;
  modalities: Record<ModalityKind, number>;
};

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

/** Parses an ayanamsa DMS string such as `23°35′30″` when numeric `value` is absent. */
export function parseDms(dms: string): number {
  const m = dms.match(/(\d+)\D+(\d+)?\D*(\d+(?:\.\d+)?)?/);
  if (!m) return 0;
  const d = Number(m[1] ?? 0);
  const min = Number(m[2] ?? 0);
  const sec = Number(m[3] ?? 0);
  return d + min / 60 + sec / 3600;
}

function toWesternPoint(
  name: string,
  siderealLon: number,
  ayanamsaDeg: number,
  ascSignIdx: number,
  retrograde: boolean,
): WesternPoint {
  const longitude = norm360(siderealLon + ayanamsaDeg);
  const signIndex = Math.floor(longitude / 30) % 12;
  return {
    name,
    longitude,
    signIndex,
    sign: SIGNS[signIndex],
    degreeInSign: formatDegMin(longitude % 30),
    house: ((signIndex - ascSignIdx + 12) % 12) + 1,
    element: SIGN_ELEMENT[signIndex],
    modality: SIGN_MODALITY[signIndex],
    retrograde,
  };
}

/** Converts a sidereal engine Chart into Western (Tropical) placements, balance, and planetary aspects. */
export function computeWesternSystem(chart: Chart, orbLimit = DEFAULT_ASPECT_ORB_DEG): WesternSummary {
  const ayanamsaDeg = chart.ayanamsa.value ?? parseDms(chart.ayanamsa.dms);
  const ascLon = norm360(chart.lagna.longitude + ayanamsaDeg);
  const ascSignIdx = Math.floor(ascLon / 30) % 12;

  const ascendant: WesternPoint = {
    name: "Ascendant",
    longitude: ascLon,
    signIndex: ascSignIdx,
    sign: SIGNS[ascSignIdx],
    degreeInSign: formatDegMin(ascLon % 30),
    house: 1,
    element: SIGN_ELEMENT[ascSignIdx],
    modality: SIGN_MODALITY[ascSignIdx],
    retrograde: false,
  };

  const planets: WesternPoint[] = PLANET_ORDER
    .filter((p) => Boolean(chart.planets[p]))
    .map((p) => {
      const src = chart.planets[p];
      const retro = src.retrograde && p !== "Rahu" && p !== "Ketu";
      return toWesternPoint(p, src.longitude, ayanamsaDeg, ascSignIdx, retro);
    });

  const byName = Object.fromEntries(planets.map((p) => [p.name, p]));

  const elements: Record<ElementKind, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  const modalities: Record<ModalityKind, number> = { Cardinal: 0, Fixed: 0, Mutable: 0 };
  for (const name of CLASSICAL_PLANETS) {
    const pt = byName[name];
    if (!pt) continue;
    elements[pt.element] += 1;
    modalities[pt.modality] += 1;
  }

  const aspects: WesternPlanetAspect[] = [];
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i];
      const b = planets[j];
      if ((a.name === "Rahu" && b.name === "Ketu") || (a.name === "Ketu" && b.name === "Rahu")) continue;
      const dist = angularDistance(a.longitude, b.longitude);
      let best: { def: OrbAspectDef; orb: number } | null = null;
      for (const def of ORB_ASPECTS) {
        const orb = Math.abs(dist - def.angle);
        if (orb <= orbLimit && (!best || orb < best.orb)) {
          best = { def, orb };
        }
      }
      if (best) {
        aspects.push({
          planetA: a.name,
          planetB: b.name,
          angle: best.def.angle,
          aspectKey: best.def.key,
          orbDeg: Number(best.orb.toFixed(2)),
          orbText: formatDegMin(best.orb),
          tone: best.def.tone,
        });
      }
    }
  }
  aspects.sort((x, y) => x.orbDeg - y.orbDeg);

  return {
    ayanamsaDeg: Number(ayanamsaDeg.toFixed(4)),
    ascendant,
    sun: byName.Sun,
    moon: byName.Moon,
    planets,
    aspects,
    elements,
    modalities,
  };
}
