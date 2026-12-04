/**
 * Equal-house Bhav Madhya longitudes and planetary aspects (Western/Tajika orb aspects
 * and Parashari Vedic Drishti) cast onto each Bhav Madhya from a natal Chart.
 */
import { PLANET_ORDER, SIGNS } from "./chart";
import type { Tone } from "./tone";
import type { Chart } from "@/types/api";

export type OrbAspectDef = {
  angle: 0 | 60 | 90 | 120 | 180;
  key: "aspect_0" | "aspect_60" | "aspect_90" | "aspect_120" | "aspect_180";
  tone: Tone;
};

export const ORB_ASPECTS: readonly OrbAspectDef[] = [
  { angle: 0, key: "aspect_0", tone: "mixed" },
  { angle: 60, key: "aspect_60", tone: "good" },
  { angle: 90, key: "aspect_90", tone: "bad" },
  { angle: 120, key: "aspect_120", tone: "good" },
  { angle: 180, key: "aspect_180", tone: "bad" },
];

export const DEFAULT_ASPECT_ORB_DEG = 5;

const VEDIC_ASPECT_OFFSETS: Record<string, readonly number[]> = {
  Sun: [7],
  Moon: [7],
  Mars: [4, 7, 8],
  Mercury: [7],
  Jupiter: [5, 7, 9],
  Venus: [7],
  Saturn: [3, 7, 10],
};

export type BhavOrbAspect = {
  planet: string;
  planetHouse: number;
  angle: OrbAspectDef["angle"];
  aspectKey: OrbAspectDef["key"];
  orbDeg: number;
  orbText: string;
  tone: Tone;
};

export type BhavVedicDrishti = {
  planet: string;
  fromHouse: number;
  aspectHouse: number;
};

export type BhavMadhyaAspectRow = {
  house: number;
  longitude: number;
  sign: string;
  degreeInSign: string;
  orbAspects: BhavOrbAspect[];
  vedicDrishti: BhavVedicDrishti[];
};

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

export function formatDegMin(deg: number): string {
  const totalMin = Math.round(norm360(deg) * 60);
  const d = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${d}°${String(m).padStart(2, "0")}′`;
}

export function angularDistance(a: number, b: number): number {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
}

/** Computes all 12 Equal-House Bhav Madhyas and the planetary aspects cast onto each. */
export function computeBhavMadhyaAspects(
  chart: Chart,
  orbLimit = DEFAULT_ASPECT_ORB_DEG,
): BhavMadhyaAspectRow[] {
  const lagnaLon = chart.lagna.longitude;
  return Array.from({ length: 12 }, (_, idx) => {
    const house = idx + 1;
    const longitude = norm360(lagnaLon + idx * 30);
    const sign = SIGNS[Math.floor(longitude / 30) % 12];
    const degreeInSign = formatDegMin(longitude % 30);

    const orbAspects: BhavOrbAspect[] = [];
    const vedicDrishti: BhavVedicDrishti[] = [];

    for (const planet of PLANET_ORDER) {
      const pos = chart.planets[planet];
      if (!pos) continue;

      const dist = angularDistance(pos.longitude, longitude);
      let best: { def: OrbAspectDef; orb: number } | null = null;
      for (const def of ORB_ASPECTS) {
        const orb = Math.abs(dist - def.angle);
        if (orb <= orbLimit && (!best || orb < best.orb)) {
          best = { def, orb };
        }
      }
      if (best) {
        orbAspects.push({
          planet,
          planetHouse: pos.house,
          angle: best.def.angle,
          aspectKey: best.def.key,
          orbDeg: Number(best.orb.toFixed(2)),
          orbText: formatDegMin(best.orb),
          tone: best.def.tone,
        });
      }

      const offsets = VEDIC_ASPECT_OFFSETS[planet];
      if (offsets) {
        for (const offset of offsets) {
          const targetHouse = ((pos.house - 1 + offset - 1) % 12) + 1;
          if (targetHouse === house) {
            vedicDrishti.push({ planet, fromHouse: pos.house, aspectHouse: offset });
          }
        }
      }
    }

    orbAspects.sort((a, b) => a.orbDeg - b.orbDeg);
    return { house, longitude, sign, degreeInSign, orbAspects, vedicDrishti };
  });
}
