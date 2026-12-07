/**
 * Classical Parashari Graha Maitri (Natural, Temporary, and 5-fold Panchadha Friendship)
 * calculator among the 7 classical grahas (Sun through Saturn).
 */
import { BAV_PLANETS, type BavPlanet } from "./ashtakavarga";
import type { Tone } from "./tone";
import type { Chart } from "@/types/api";

export const FRIENDSHIP_PLANETS = BAV_PLANETS;
export type FriendshipPlanet = BavPlanet;

export type BaseRelation = "friend" | "neutral" | "enemy";
export type PanchadhaRelation = "best_friend" | "friend" | "neutral" | "enemy" | "bitter_enemy";
export type MaitriRelation = PanchadhaRelation | "self";
export type FriendshipMode = "compound" | "natural" | "temporary";

/** Natural (Naisargika) relationship scores (+1 friend, 0 neutral, -1 enemy) per BPHS. */
const NATURAL_FRIENDS: Record<FriendshipPlanet, readonly FriendshipPlanet[]> = {
  Sun: ["Moon", "Mars", "Jupiter"],
  Moon: ["Sun", "Mercury"],
  Mars: ["Sun", "Moon", "Jupiter"],
  Mercury: ["Sun", "Venus"],
  Jupiter: ["Sun", "Moon", "Mars"],
  Venus: ["Mercury", "Saturn"],
  Saturn: ["Mercury", "Venus"],
};

const NATURAL_ENEMIES: Record<FriendshipPlanet, readonly FriendshipPlanet[]> = {
  Sun: ["Venus", "Saturn"],
  Moon: [],
  Mars: ["Mercury"],
  Mercury: ["Moon"],
  Jupiter: ["Mercury", "Venus"],
  Venus: ["Sun", "Moon"],
  Saturn: ["Sun", "Moon", "Mars"],
};

const TEMP_FRIEND_HOUSES = new Set([2, 3, 4, 10, 11, 12]);

export type FriendshipCell = {
  natural: BaseRelation | "self";
  temporary: BaseRelation | "self";
  compound: PanchadhaRelation | "self";
};

export type FriendshipRow = {
  planet: FriendshipPlanet;
  cells: Record<FriendshipPlanet, FriendshipCell>;
};

export function naturalRelation(a: FriendshipPlanet, b: FriendshipPlanet): BaseRelation | "self" {
  if (a === b) return "self";
  if (NATURAL_FRIENDS[a].includes(b)) return "friend";
  if (NATURAL_ENEMIES[a].includes(b)) return "enemy";
  return "neutral";
}

export function temporaryRelation(
  signA: number,
  signB: number,
  samePlanet = false,
): BaseRelation | "self" {
  if (samePlanet) return "self";
  const houseDist = ((signB - signA + 12) % 12) + 1;
  return TEMP_FRIEND_HOUSES.has(houseDist) ? "friend" : "enemy";
}

const scoreOf = (r: BaseRelation): number => (r === "friend" ? 1 : r === "enemy" ? -1 : 0);

export function compoundRelation(
  nat: BaseRelation | "self",
  tmp: BaseRelation | "self",
): PanchadhaRelation | "self" {
  if (nat === "self" || tmp === "self") return "self";
  const s = scoreOf(nat) + scoreOf(tmp);
  if (s === 2) return "best_friend";
  if (s === 1) return "friend";
  if (s === 0) return "neutral";
  if (s === -1) return "enemy";
  return "bitter_enemy";
}

export function relationTone(rel: MaitriRelation): Tone {
  if (rel === "best_friend" || rel === "friend") return "good";
  if (rel === "enemy" || rel === "bitter_enemy") return "bad";
  return "neutral";
}

/** Builds the 7×7 Natural, Temporary, and Panchadha (5-fold) Friendship matrix from a Chart. */
export function computeFriendshipTable(chart: Chart): FriendshipRow[] {
  return FRIENDSHIP_PLANETS.map((planet) => {
    const signA = chart.planets[planet]?.sign_index ?? 1;
    const cells = {} as Record<FriendshipPlanet, FriendshipCell>;
    for (const other of FRIENDSHIP_PLANETS) {
      const same = planet === other;
      const signB = chart.planets[other]?.sign_index ?? 1;
      const nat = naturalRelation(planet, other);
      const tmp = temporaryRelation(signA, signB, same);
      cells[other] = {
        natural: nat,
        temporary: tmp,
        compound: compoundRelation(nat, tmp),
      };
    }
    return { planet, cells };
  });
}
