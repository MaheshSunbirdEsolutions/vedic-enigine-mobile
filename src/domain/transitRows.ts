/**
 * Normalizes daily transit rows by merging optional `/chart/details.transit_today`
 * metadata (degree, pada, retrograde, BAV bindus) and Ashtakavarga fallback bindus.
 */
import type { DailyTransit } from "@/types/api";
import { BAV_PLANETS, type AshtakavargaResult } from "./ashtakavarga";
import { signIndex } from "./chart";

export type EnrichedTransitRow = {
  planet: string;
  retrograde: boolean;
  sign: string;
  degree: string;
  nakshatra: string;
  pada?: number;
  fromLagna: number;
  fromMoon: number;
  bindus: number | null;
  good: boolean;
};

type DetailTransit = {
  planet?: string;
  sign?: string;
  degree_in_sign?: string;
  degree?: string;
  nakshatra?: string | { name?: string; pada?: number };
  pada?: number;
  retrograde?: boolean;
  bindus?: number | null;
  bav_bindus?: number | null;
  from_lagna?: number;
  house_from_lagna?: number;
  from_moon?: number;
  house_from_moon?: number;
};

export function enrichTransitRows(
  transits: DailyTransit[],
  transitTodayDetail: Record<string, unknown> | undefined,
  ashtak: AshtakavargaResult,
  lagna: number,
  moonLagna: number,
): EnrichedTransitRow[] {
  const detailList = ((transitTodayDetail?.planets ?? transitTodayDetail?.transits ?? []) as DetailTransit[]);
  const detailByPlanet = new Map<string, DetailTransit>();
  for (const item of detailList) {
    if (item?.planet) detailByPlanet.set(item.planet, item);
  }

  return transits.map((tr) => {
    const det = detailByPlanet.get(tr.planet);
    const sIdx = signIndex(tr.sign);
    const fromLagna = tr.house_from_lagna ?? det?.house_from_lagna ?? det?.from_lagna ?? (sIdx >= 0 ? ((sIdx - lagna + 12) % 12) + 1 : 1);
    const fromMoon = tr.house_from_moon ?? det?.house_from_moon ?? det?.from_moon ?? (sIdx >= 0 ? ((sIdx - moonLagna + 12) % 12) + 1 : 1);
    const rawBindus = tr.bindus ?? det?.bindus ?? det?.bav_bindus;
    let bindus: number | null = typeof rawBindus === "number" ? rawBindus : null;
    if (bindus === null && sIdx >= 0 && (BAV_PLANETS as readonly string[]).includes(tr.planet)) {
      const bavRow = ashtak.summary.find((r) => r.contributor === tr.planet);
      if (bavRow) bindus = bavRow.cells[sIdx] ?? null;
    }
    const detNak = typeof det?.nakshatra === "object" ? det.nakshatra : undefined;
    const pada = tr.pada ?? det?.pada ?? detNak?.pada;
    const degree = tr.degree_in_sign ?? tr.degree ?? det?.degree_in_sign ?? det?.degree ?? "—";
    const retrograde =
      Boolean(tr.retrograde ?? det?.retrograde) && tr.planet !== "Rahu" && tr.planet !== "Ketu";

    return {
      planet: tr.planet,
      retrograde,
      sign: tr.sign,
      degree,
      nakshatra: tr.nakshatra,
      pada,
      fromLagna,
      fromMoon,
      bindus,
      good: Boolean(tr.good),
    };
  });
}
