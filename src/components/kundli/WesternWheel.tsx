import { memo, useMemo } from "react";
import { View } from "react-native";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import { useTheme } from "@/theme";
import type { WesternPoint } from "@/domain/western";

const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"] as const;
const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
] as const;

const PLANET_GLYPHS: Record<string, string> = {
  Sun: "☉",
  Moon: "☽",
  Mars: "♂",
  Mercury: "☿",
  Jupiter: "♃",
  Venus: "♀",
  Saturn: "♄",
  Uranus: "♅",
  Neptune: "♆",
  Pluto: "♇",
  "North Node": "☊",
  "South Node": "☋",
  Rahu: "☊",
  Ketu: "☋",
};

type ElementKind = "fire" | "earth" | "air" | "water";
const SIGN_ELEMENTS: readonly ElementKind[] = [
  "fire", "earth", "air", "water",
  "fire", "earth", "air", "water",
  "fire", "earth", "air", "water",
];

export type WesternWheelAspect = {
  planetA?: string;
  planetB?: string;
  planet_a?: string;
  planet_b?: string;
  planet1?: string;
  planet2?: string;
  angle?: number;
  aspect?: string;
  nature?: string;
  orb?: number;
  orb_dms?: string;
};

type Props = {
  ascLongitude: number;
  planets: (WesternPoint | {
    name: string;
    longitude: number;
    sign?: string;
    sign_index?: number;
    retrograde?: boolean;
  })[];
  cusps?: number[];
  angles?: Record<string, { longitude?: number; sign?: string }>;
  aspects?: WesternWheelAspect[];
  ascLabel: string;
  centreLabel: string;
  abbr: (name: string) => string;
  signLabel: (index: number) => string;
  retroMark: string;
  size?: number;
  testID?: string;
};

const CX = 200;
const CY = 200;
const R_OUT = 184;
const R_ZOD = 152;
const R_CUSP = 100;
const R_IN = 82;
const R_AXIS_OUT = 189;
const R_AXIS_LBL = 193;

const polar = (r: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
};

const sectorPath = (r1: number, r2: number, a1: number, a2: number) => {
  const p1 = polar(r2, a1);
  const p2 = polar(r2, a2);
  const p3 = polar(r1, a2);
  const p4 = polar(r1, a1);
  return `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} A${r2},${r2} 0 0,0 ${p2.x.toFixed(1)},${p2.y.toFixed(1)} L${p3.x.toFixed(1)},${p3.y.toFixed(1)} A${r1},${r1} 0 0,1 ${p4.x.toFixed(1)},${p4.y.toFixed(1)} Z`;
};

function spreadLongitudes<T extends { lon: number }>(items: T[], minGap = 10.5): (T & { plotLon: number })[] {
  const sorted = [...items].sort((a, b) => a.lon - b.lon).map((it) => ({ ...it, plotLon: it.lon }));
  if (sorted.length < 2) return sorted;
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < sorted.length; i++) {
      const next = (i + 1) % sorted.length;
      const diff = (sorted[next].plotLon - sorted[i].plotLon + 360) % 360;
      if (diff < minGap) {
        const push = (minGap - diff) / 2;
        sorted[i].plotLon = (sorted[i].plotLon - push + 360) % 360;
        sorted[next].plotLon = (sorted[next].plotLon + push) % 360;
      }
    }
  }
  return sorted;
}

export const WesternWheel = memo(function WesternWheel({
  ascLongitude, planets, cusps, angles, aspects, ascLabel, centreLabel, abbr, signLabel, retroMark, size = 328, testID,
}: Props) {
  const theme = useTheme();
  const c = theme.colors;

  // Counter-clockwise astrological wheel: Ascendant on left horizon (180 deg).
  const angleOf = (lon: number) => 180 - (((lon - ascLongitude) % 360) + 360) % 360;

  const elementColors: Record<ElementKind, { fill: string; ink: string }> = {
    fire: { fill: theme.mode === "dark" ? "#3b2319" : "#fdebe1", ink: c.accent },
    earth: { fill: theme.mode === "dark" ? "#1c3024" : "#eef3e2", ink: c.good },
    air: { fill: theme.mode === "dark" ? "#1b293b" : "#e8f1f8", ink: theme.mode === "dark" ? "#7fb2f0" : "#2b6cb0" },
    water: { fill: theme.mode === "dark" ? "#2a2038" : "#e5f3f2", ink: theme.mode === "dark" ? "#b79cf0" : "#2b7a78" },
  };

  const rawHouseCusps = useMemo(() => {
    if (cusps && cusps.length === 12) return cusps;
    return Array.from({ length: 12 }, (_, i) => (ascLongitude + i * 30) % 360);
  }, [cusps, ascLongitude]);

  const planetPositions = useMemo(() => {
    const items = planets.map((p) => {
      const sIdxRaw = "sign_index" in p ? p.sign_index : undefined;
      const signIdx = "signIndex" in p && typeof p.signIndex === "number"
        ? p.signIndex
        : typeof sIdxRaw === "number"
          ? Math.max(0, (sIdxRaw - 1) % 12)
          : Math.max(0, SIGN_NAMES.indexOf((p.sign ?? "Aries") as (typeof SIGN_NAMES)[number]));
      return {
        name: p.name,
        lon: p.longitude,
        signIdx,
        retro: !!p.retrograde,
      };
    });
    const placed = spreadLongitudes(items, 10.5);
    const byName = new Map<string, number>();
    items.forEach((it) => byName.set(it.name, it.lon));
    return { placed, byName };
  }, [planets]);

  const renderedChords = useMemo(() => {
    const pickStyle = (aspect?: WesternWheelAspect): { color: string; dash?: string } => {
      const k = String(aspect?.aspect ?? (aspect as { aspectKey?: string })?.aspectKey ?? "").toLowerCase();
      const ang = aspect?.angle;
      if (k.includes("trine") || ang === 120) return { color: c.good };
      if (k.includes("sextile") || ang === 60) return { color: "#2b6cb0", dash: "4,3" };
      if (k.includes("opposition") || k.includes("opp") || ang === 180) return { color: c.bad, dash: "6,3" };
      if (k.includes("square") || ang === 90) return { color: c.bad };
      if (k.includes("conj") || ang === 0) return { color: c.mixed };
      if (aspect?.nature === "challenging") return { color: c.bad };
      if (aspect?.nature === "harmonious") return { color: c.good };
      return { color: c.mixed };
    };
    if (!aspects?.length) return [];
    const toAng = (lon: number) => 180 - (((lon - ascLongitude) % 360) + 360) % 360;
    return aspects
      .map((a, idx) => {
        const p1 = a.planetA ?? a.planet_a ?? a.planet1 ?? "";
        const p2 = a.planetB ?? a.planet_b ?? a.planet2 ?? "";
        const lon1 = planetPositions.byName.get(p1);
        const lon2 = planetPositions.byName.get(p2);
        if (lon1 === undefined || lon2 === undefined) return null;
        const pt1 = polar(R_IN - 1, toAng(lon1));
        const pt2 = polar(R_IN - 1, toAng(lon2));
        const st = pickStyle(a);
        return { key: `${p1}-${p2}-${idx}`, x1: pt1.x, y1: pt1.y, x2: pt2.x, y2: pt2.y, color: st.color, dashed: st.dash };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [aspects, planetPositions, ascLongitude, c.bad, c.good, c.mixed]);

  const axisOverrides: Record<number, number | undefined> = {
    0: ascLongitude,
    3: angles?.IC?.longitude,
    6: angles?.DC?.longitude,
    9: angles?.MC?.longitude,
  };

  return (
    <View testID={testID} style={{ alignItems: "center" }}>
      <Svg width={size} height={size} viewBox="0 0 400 400" accessibilityLabel={centreLabel}>
        <Circle cx={CX} cy={CY} r={R_OUT} fill={c.chartBg} stroke={c.chartLine} strokeWidth={1.5} />

        {/* 12 tropical zodiac sectors with element tint + 10 deg ticks */}
        {Array.from({ length: 12 }, (_, signIdx) => {
          const a1 = angleOf(signIdx * 30);
          const a2 = angleOf(signIdx * 30 + 30);
          const mid = angleOf(signIdx * 30 + 15);
          const pGlyph = polar((R_OUT + R_ZOD) / 2 - 4, mid);
          const pLbl = polar((R_OUT + R_ZOD) / 2 + 8, mid);
          const el = elementColors[SIGN_ELEMENTS[signIdx]];
          return (
            <G key={signIdx}>
              <Path d={sectorPath(R_ZOD, R_OUT, a1, a2)} fill={el.fill} stroke={c.chartLine} strokeWidth={0.9} />
              {[10, 20].map((d) => {
                const ta = angleOf(signIdx * 30 + d);
                const t1 = polar(R_ZOD - 4, ta);
                const t2 = polar(R_ZOD, ta);
                return <Line key={d} x1={t1.x} y1={t1.y} x2={t2.x} y2={t2.y} stroke={c.chartLine} strokeWidth={0.8} />;
              })}
              <SvgText x={pGlyph.x} y={pGlyph.y + 3} fontSize={11.5} fontWeight="700" fill={el.ink} textAnchor="middle">
                {SIGN_GLYPHS[signIdx]}
              </SvgText>
              <SvgText x={pLbl.x} y={pLbl.y + 3} fontSize={7.8} fontWeight="600" fill={c.chartLabel} textAnchor="middle">
                {signLabel(signIdx)}
              </SvgText>
            </G>
          );
        })}

        <Circle cx={CX} cy={CY} r={R_ZOD} fill="none" stroke={c.chartLine} strokeWidth={1.2} />
        <Circle cx={CX} cy={CY} r={R_CUSP} fill="none" stroke={c.lineSoft} strokeWidth={1} />
        <Circle cx={CX} cy={CY} r={R_IN} fill={c.bg} stroke={c.chartLine} strokeWidth={1} />

        {/* Placidus / Equal house cusps + 1..12 numbers + ASC/DC/MC/IC axes */}
        {rawHouseCusps.map((rawLon, idx) => {
          const cuspLon = axisOverrides[idx] ?? rawLon;
          const nextLon = axisOverrides[(idx + 1) % 12] ?? rawHouseCusps[(idx + 1) % 12];
          const span = ((nextLon - cuspLon) + 360) % 360;
          const midLon = (cuspLon + span / 2) % 360;
          const ca = angleOf(cuspLon);
          const isAxis = idx === 0 || idx === 3 || idx === 6 || idx === 9;
          const pInner = polar(R_IN, ca);
          const pOuter = polar(isAxis ? R_AXIS_OUT : R_ZOD, ca);
          const pNum = polar((R_IN + R_CUSP) / 2, angleOf(midLon));
          const axisTag = idx === 0 ? ascLabel : idx === 6 ? "DC" : idx === 9 ? "MC" : idx === 3 ? "IC" : null;
          const pAxis = polar(R_AXIS_LBL, ca);
          return (
            <G key={idx}>
              <Line
                x1={pInner.x}
                y1={pInner.y}
                x2={pOuter.x}
                y2={pOuter.y}
                stroke={isAxis ? c.accent : c.line}
                strokeWidth={isAxis ? 1.5 : 0.9}
              />
              <SvgText x={pNum.x} y={pNum.y + 3} fontSize={8.5} fontWeight={isAxis ? "700" : "500"} fill={isAxis ? c.accent : c.muted} textAnchor="middle">
                {String(idx + 1)}
              </SvgText>
              {axisTag && (
                <SvgText x={pAxis.x} y={pAxis.y + 3} fontSize={8.2} fontWeight="700" fill={c.accent} textAnchor="middle">
                  {axisTag}
                </SvgText>
              )}
            </G>
          );
        })}

        {/* Planetary Aspect Chords inside inner circle */}
        {renderedChords.map((ch) => (
          <Line
            key={ch.key}
            x1={ch.x1}
            y1={ch.y1}
            x2={ch.x2}
            y2={ch.y2}
            stroke={ch.color}
            strokeOpacity={0.75}
            strokeWidth={1.25}
            strokeDasharray={ch.dashed}
          />
        ))}

        {/* Plotted Tropical Planets with exact ecliptic ticks on R_ZOD pointing inward */}
        {planetPositions.placed.map((p) => {
          const rawAng = angleOf(p.lon);
          const plotAng = angleOf(p.plotLon);
          const pEdge = polar(R_ZOD, rawAng);
          const pStem = polar(R_ZOD - 11, plotAng);
          const pGlyph = polar(R_ZOD - 23, plotAng);
          const pDeg = polar(R_ZOD - 37, plotAng);
          const degInSign = Math.floor(((p.lon % 30) + 30) % 30);
          const glyph = PLANET_GLYPHS[p.name] ?? abbr(p.name);
          return (
            <G key={p.name}>
              <Line x1={pEdge.x} y1={pEdge.y} x2={pStem.x} y2={pStem.y} stroke={c.line} strokeWidth={0.9} />
              <Circle cx={pEdge.x} cy={pEdge.y} r={2.2} fill={c.accent} />
              <SvgText x={pGlyph.x} y={pGlyph.y + 3.5} fontSize={12} fontWeight="700" fill={c.ink} textAnchor="middle">
                {glyph}
              </SvgText>
              <SvgText x={pDeg.x} y={pDeg.y + 3} fontSize={8} fill={p.retro ? c.bad : c.muted} textAnchor="middle">
                {`${degInSign}°${p.retro ? retroMark : ""}`}
              </SvgText>
            </G>
          );
        })}

        {renderedChords.length === 0 && (
          <SvgText x={CX} y={CY + 4} fontSize={10.5} fontWeight="700" fill={c.muted} textAnchor="middle">
            {centreLabel}
          </SvgText>
        )}
      </Svg>
    </View>
  );
});
