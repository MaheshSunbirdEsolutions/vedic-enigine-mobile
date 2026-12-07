/**
 * Lal Kitab 12 Months (Masik Varshphal) chart calculator.
 * Applies the classical 12-cycle Arun Sanhita progression matrix to the running
 * annual Varshphal house placements so each month (1..12) activates its corresponding
 * annual house into Khana 1 while shifting all other planets cyclically.
 */

export const LK_MONTH_PROGRESSION: readonly (readonly number[])[] = [
  [1, 9, 10, 3, 5, 2, 11, 7, 6, 12, 4, 8],
  [4, 1, 12, 9, 3, 7, 5, 6, 2, 8, 10, 11],
  [9, 4, 1, 2, 8, 3, 10, 5, 7, 11, 12, 6],
  [3, 8, 4, 1, 10, 9, 6, 11, 5, 7, 2, 12],
  [11, 3, 8, 4, 1, 5, 9, 2, 12, 6, 7, 10],
  [5, 12, 3, 8, 4, 11, 2, 9, 1, 10, 6, 7],
  [7, 6, 9, 5, 12, 4, 1, 10, 11, 2, 8, 3],
  [2, 7, 6, 12, 9, 10, 3, 1, 8, 5, 11, 4],
  [12, 2, 7, 6, 11, 1, 8, 4, 10, 3, 5, 9],
  [10, 11, 2, 7, 6, 12, 4, 8, 3, 1, 9, 5],
  [8, 5, 11, 10, 7, 6, 12, 3, 9, 4, 1, 2],
  [6, 10, 5, 11, 2, 8, 7, 12, 4, 9, 3, 1],
] as const;

export type LalKitabMonthChart = {
  /** Running month of the birth year (1..12). */
  month: number;
  /** Planet name -> 1-based Lal Kitab house (1..12) for that month. */
  houses: Record<string, number>;
  /** Planets shifted into Khana 1 (activated from Annual House `month`). */
  focusPlanets: string[];
};

/** Derives all 12 monthly Lal Kitab charts from the annual Varshphal planet->house map. */
export function computeLalKitabMonths(annualHouses: Record<string, number> | undefined | null): LalKitabMonthChart[] {
  if (!annualHouses) return [];
  const entries = Object.entries(annualHouses).filter(([, h]) => Number.isInteger(h) && h >= 1 && h <= 12);
  if (!entries.length) return [];

  return LK_MONTH_PROGRESSION.map((row, idx) => {
    const month = idx + 1;
    const houses: Record<string, number> = {};
    const focusPlanets: string[] = [];
    for (const [planet, annualHouse] of entries) {
      const shifted = row[annualHouse - 1];
      houses[planet] = shifted;
      if (shifted === 1) focusPlanets.push(planet);
    }
    return { month, houses, focusPlanets };
  });
}
