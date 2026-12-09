/** Vimshottari dasha helpers: running periods and the flattened, expandable tree. */
import type { DashaPeriod } from "@/types/api";

export const isCurrent = (p: { start: string; end?: string | null }, now: Date = new Date()) =>
  new Date(p.start) <= now && (!p.end || now < new Date(p.end));

export type DashaRow = {
  key: string; // "3", "3-2", "3-2-5", "3-2-5-1"
  level: 1 | 2 | 3 | 4;
  lords: string[]; // [MD], [MD, AD], [MD, AD, PD], [MD, AD, PD, SD]
  start: string;
  end: string;
  current: boolean;
  expandable: boolean;
  expanded: boolean;
  meta?: Record<string, unknown>;
};

/** Keys of the running MD, AD, and PD, used as the initial expanded set. */
export function currentKeys(mds: DashaPeriod[], now: Date = new Date()): Set<string> {
  const keys = new Set<string>();
  mds.forEach((md, i) => {
    if (!isCurrent(md, now)) return;
    keys.add(String(i));
    (md.sub ?? []).forEach((ad, j) => {
      if (!isCurrent(ad, now)) return;
      keys.add(`${i}-${j}`);
      (ad.sub ?? []).forEach((pd, k) => {
        if (isCurrent(pd, now) && pd.sub?.length) keys.add(`${i}-${j}-${k}`);
      });
    });
  });
  return keys;
}

export function flattenDasha(mds: DashaPeriod[], expanded: Set<string>, now: Date = new Date()): DashaRow[] {
  const rows: DashaRow[] = [];
  mds.forEach((md, i) => {
    const k1 = String(i);
    rows.push({
      key: k1,
      level: 1,
      lords: [md.lord],
      start: md.start,
      end: md.end,
      current: isCurrent(md, now),
      expandable: !!md.sub?.length,
      expanded: expanded.has(k1),
      meta: md as unknown as Record<string, unknown>,
    });
    if (!expanded.has(k1)) return;
    (md.sub ?? []).forEach((ad, j) => {
      const k2 = `${i}-${j}`;
      rows.push({
        key: k2,
        level: 2,
        lords: [md.lord, ad.lord],
        start: ad.start,
        end: ad.end,
        current: isCurrent(ad, now),
        expandable: !!ad.sub?.length,
        expanded: expanded.has(k2),
        meta: ad as unknown as Record<string, unknown>,
      });
      if (!expanded.has(k2)) return;
      (ad.sub ?? []).forEach((pd, k) => {
        const k3 = `${k2}-${k}`;
        rows.push({
          key: k3,
          level: 3,
          lords: [md.lord, ad.lord, pd.lord],
          start: pd.start,
          end: pd.end,
          current: isCurrent(pd, now),
          expandable: !!pd.sub?.length,
          expanded: expanded.has(k3),
          meta: pd as unknown as Record<string, unknown>,
        });
        if (!expanded.has(k3)) return;
        (pd.sub ?? []).forEach((sd, l) =>
          rows.push({
            key: `${k3}-${l}`,
            level: 4,
            lords: [md.lord, ad.lord, pd.lord, sd.lord],
            start: sd.start,
            end: sd.end,
            current: isCurrent(sd, now),
            expandable: false,
            expanded: false,
            meta: sd as unknown as Record<string, unknown>,
          }),
        );
      });
    });
  });
  return rows;
}

export const toggleKey = (set: Set<string>, key: string): Set<string> => {
  const n = new Set(set);
  if (n.has(key)) n.delete(key); else n.add(key);
  return n;
};

/** Compact readable span between two ISO dates (e.g. "16y", "2y 6m", "4m 12d"). */
export function formatDuration(startIso: string, endIso: string, units = { y: "y", m: "m", d: "d" }): string {
  const days = Math.max(1, Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 86_400_000));
  let y = Math.floor(days / 365.25);
  const remAfterY = Math.max(0, Math.round(days - y * 365.25));
  let m = Math.floor(remAfterY / 30.4375);
  const d = Math.max(0, Math.round(remAfterY - m * 30.4375));
  if (m >= 12) {
    y += 1;
    m = 0;
  }
  if (y >= 1) return m > 0 ? `${y}${units.y} ${m}${units.m}` : `${y}${units.y}`;
  if (m >= 1) return d > 0 ? `${m}${units.m} ${d}${units.d}` : `${m}${units.m}`;
  return `${Math.max(1, d)}${units.d}`;
}
