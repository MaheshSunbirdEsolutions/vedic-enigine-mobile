import chart from "@/__fixtures__/chart.json";
import type { Chart } from "@/types/api";
import {
  compoundRelation, computeFriendshipTable, FRIENDSHIP_PLANETS, naturalRelation, temporaryRelation,
} from "./friendship";

const c = chart as unknown as Chart;

describe("friendship table (Panchadha Maitri)", () => {
  it("follows classical BPHS permanent friendships", () => {
    expect(naturalRelation("Sun", "Moon")).toBe("friend");
    expect(naturalRelation("Sun", "Mercury")).toBe("neutral");
    expect(naturalRelation("Sun", "Saturn")).toBe("enemy");
    expect(naturalRelation("Moon", "Saturn")).toBe("neutral");
    expect(naturalRelation("Venus", "Sun")).toBe("enemy");
    expect(naturalRelation("Sun", "Sun")).toBe("self");
  });

  it("computes temporary friendships from houses 2,3,4,10,11,12", () => {
    expect(temporaryRelation(1, 2)).toBe("friend");   // 2nd
    expect(temporaryRelation(1, 12)).toBe("friend");  // 12th
    expect(temporaryRelation(1, 1)).toBe("enemy");    // 1st (conjunct)
    expect(temporaryRelation(1, 7)).toBe("enemy");    // 7th (opposite)
    expect(temporaryRelation(5, 5, true)).toBe("self");
  });

  it("combines natural and temporary into 5-fold Panchadha relations", () => {
    expect(compoundRelation("friend", "friend")).toBe("best_friend");
    expect(compoundRelation("neutral", "friend")).toBe("friend");
    expect(compoundRelation("friend", "enemy")).toBe("neutral");
    expect(compoundRelation("enemy", "friend")).toBe("neutral");
    expect(compoundRelation("neutral", "enemy")).toBe("enemy");
    expect(compoundRelation("enemy", "enemy")).toBe("bitter_enemy");
  });

  it("builds a complete 7x7 matrix for the fixture chart", () => {
    const rows = computeFriendshipTable(c);
    expect(rows).toHaveLength(7);
    for (const row of rows) {
      expect(row.cells[row.planet].compound).toBe("self");
    }
    // Fixture: Sun in Sagittarius (9), Mars in Capricorn (10 -> 2nd from Sun => temp friend) => best_friend
    const sunRow = rows.find((r) => r.planet === "Sun")!;
    expect(sunRow.cells.Mars.natural).toBe("friend");
    expect(sunRow.cells.Mars.temporary).toBe("friend");
    expect(sunRow.cells.Mars.compound).toBe("best_friend");
    // Sun (9) and Moon (5) -> Moon is 9th from Sun => temp enemy; natural friend + temp enemy => neutral
    expect(sunRow.cells.Moon.temporary).toBe("enemy");
    expect(sunRow.cells.Moon.compound).toBe("neutral");
    // All 7 columns populated per row
    for (const col of FRIENDSHIP_PLANETS) {
      expect(sunRow.cells[col]).toBeDefined();
    }
  });
});
