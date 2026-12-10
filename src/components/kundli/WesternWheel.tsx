import { memo, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import { useTheme } from "@/theme";
import type { Theme } from "@/theme";
import type { WesternPoint } from "@/domain/western";

const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"] as const;
const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
] as const;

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
  angle?: number;
  aspect?: string;
  nature?: string;
  orb?: number;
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
const R_OUT = 188;
const R_ZOD = 156;
const R_CUSP = 128;
const R_PL = 112;
const R_IN = 94;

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

function spreadAngles(items: { lon: number; angle: number }[], minGapDeg = 12): number[] {
  if (items.length <= 1) return items.map((i) => i.angle);
  const sorted = items.map((item, idx) => ({ ...item, idx })).sort((a, b) => a.angle - b.angle);
  const placed = sorted.map((x) => x.angle);
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < placed.length; i++) {
      if (placed[i] - placed[i - 1] < minGapDeg) {
        const mid = (placed[i] + placed[i - 1]) / 2;
        placed[i - 1] = mid - minGapDeg / 2;
        placed[i] = mid + minGapDeg / 2;
      }
    }
  }
  const out = new Array<number>(items.length);
  sorted.forEach((item, pos) => {
    out[item.idx] = placed[pos];
  });
  return out;
}

export const WesternWheel = memo(function WesternWheel({
  ascLongitude, planets, cusps, angles, aspects, ascLabel, centreLabel, abbr, signLabel, retroMark, size = 328, testID,
}: Props) {
  const theme = useTheme();
  const c = theme.colors;
  const styles = useMemo(() => makeStyles(theme), [theme]);

  // Counter-clockwise astrological wheel: Ascendant on left horizon (180 deg).
  const angleOf = (lon: number) => 180 - (((lon - ascLongitude) % 360) + 360) % 360;

  const elementColors: Record<ElementKind, { fill: string; ink: string }> = {
    fire: { fill: theme.mode === "dark" ? "#3b2319" : "#fdebe4", ink: c.accent },
    earth: { fill: theme.mode === "dark" ? "#1c3024" : "#e6f3ea", ink: c.good },
    air: { fill: theme.mode === "dark" ? "#1b293b" : "#e8effa", ink: theme.mode === "dark" ? "#7fb2f0" : "#2b5cab" },
    water: { fill: theme.mode === "dark" ? "#2a2038" : "#efeaf9", ink: theme.mode === "dark" ? "#b79cf0" : "#6d42b5" },
  };

  const rawHouseCusps = useMemo(() => {
    if (cusps && cusps.length === 12) return cusps;
    return Array.from({ length: 12 }, (_, i) => (ascLongitude + i * 30) % 360);
  }, [cusps, ascLongitude]);

  const planetPositions = useMemo(() => {
    const toAng = (lon: number) => 180 - (((lon - ascLongitude) % 360) + 360) % 360;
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
        angle: toAng(p.longitude),
      };
    });
    const placed = spreadAngles(items, 13);
    const byName = new Map<string, { rawAngle: number; placedAngle: number }>();
    items.forEach((it, idx) => byName.set(it.name, { rawAngle: it.angle, placedAngle: placed[idx] }));
    return { items, placed, byName };
  }, [planets, ascLongitude]);

  const renderedChords = useMemo(() => {
    const pickColor = (aspect?: WesternWheelAspect) => {
      const k = String(aspect?.aspect ?? "").toLowerCase();
      const ang = aspect?.angle;
      if (k.includes("opposition") || ang === 180 || k.includes("square") || ang === 90) return c.bad;
      if (k.includes("trine") || ang === 120) return c.good;
      if (k.includes("sextile") || ang === 60) return c.mixed;
      if (aspect?.nature === "challenging") return c.bad;
      if (aspect?.nature === "harmonious") return c.good;
      return c.accent;
    };
    if (!aspects?.length) return [];
    return aspects
      .map((a, idx) => {
        const p1 = a.planetA ?? a.planet_a ?? "";
        const p2 = a.planetB ?? a.planet_b ?? "";
        const pos1 = planetPositions.byName.get(p1);
        const pos2 = planetPositions.byName.get(p2);
        if (!pos1 || !pos2) return null;
        const pt1 = polar(R_IN - 2, pos1.rawAngle);
        const pt2 = polar(R_IN - 2, pos2.rawAngle);
        const k = String(a.aspect ?? "").toLowerCase();
        const dashed = k.includes("square") || k.includes("sextile") || a.angle === 90 || a.angle === 60;
        return { key: `${p1}-${p2}-${idx}`, x1: pt1.x, y1: pt1.y, x2: pt2.x, y2: pt2.y, color: pickColor(a), dashed, label: a.aspect };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [aspects, planetPositions, c.accent, c.bad, c.good, c.mixed]);

  const dcLon = angles?.DC?.longitude ?? (rawHouseCusps[6] ?? (ascLongitude + 180) % 360);
  const mcLon = angles?.MC?.longitude ?? (rawHouseCusps[9] ?? (ascLongitude + 270) % 360);
  const icLon = angles?.IC?.longitude ?? (rawHouseCusps[3] ?? (ascLongitude + 90) % 360);
  const angleMarkers = [
    { key: ascLabel, lon: ascLongitude },
    { key: "DC", lon: dcLon },
    { key: "MC", lon: mcLon },
    { key: "IC", lon: icLon },
  ];

  return (
    <View testID={testID} style={styles.wrap}>
      <Svg width={size} height={size} viewBox="0 0 400 400" accessibilityLabel={centreLabel}>
        <Circle cx={CX} cy={CY} r={R_OUT} fill={c.chartBg} stroke={c.chartLine} strokeWidth={1.6} />

        {/* 12 tropical zodiac sectors with element tint + 10 deg ticks */}
        {Array.from({ length: 12 }, (_, signIdx) => {
          const a1 = angleOf(signIdx * 30);
          const a2 = angleOf(signIdx * 30 + 30);
          const mid = angleOf(signIdx * 30 + 15);
          const pGlyph = polar((R_OUT + R_ZOD) / 2 - 5, mid);
          const pLbl = polar((R_OUT + R_ZOD) / 2 + 8, mid);
          const el = elementColors[SIGN_ELEMENTS[signIdx]];
          return (
            <G key={signIdx}>
              <Path d={sectorPath(R_ZOD, R_OUT, a1, a2)} fill={el.fill} stroke={c.chartLine} strokeWidth={1} />
              {[10, 20].map((d) => {
                const ta = angleOf(signIdx * 30 + d);
                const t1 = polar(R_ZOD, ta);
                const t2 = polar(R_ZOD + 4, ta);
                return <Line key={d} x1={t1.x} y1={t1.y} x2={t2.x} y2={t2.y} stroke={c.chartLine} strokeWidth={0.8} />;
              })}
              <SvgText x={pGlyph.x} y={pGlyph.y + 3} fontSize={12} fontWeight="700" fill={el.ink} textAnchor="middle">
                {SIGN_GLYPHS[signIdx]}
              </SvgText>
              <SvgText x={pLbl.x} y={pLbl.y + 3} fontSize={8.5} fontWeight="600" fill={c.chartLabel} textAnchor="middle">
                {signLabel(signIdx)}
              </SvgText>
            </G>
          );
        })}

        <Circle cx={CX} cy={CY} r={R_ZOD} fill="none" stroke={c.chartLine} strokeWidth={1.2} />
        <Circle cx={CX} cy={CY} r={R_CUSP} fill="none" stroke={c.lineSoft} strokeWidth={1} />
        <Circle cx={CX} cy={CY} r={R_IN} fill={c.bg} stroke={c.chartLine} strokeWidth={1.2} />

        {/* Placidus / Equal house cusps + 1..12 numbers */}
        {rawHouseCusps.map((cuspLon, idx) => {
          const nextLon = rawHouseCusps[(idx + 1) % 12];
          const span = ((nextLon - cuspLon) + 360) % 360;
          const midLon = (cuspLon + span / 2) % 360;
          const ca = angleOf(cuspLon);
          const pOuter = polar(R_ZOD, ca);
          const pInner = polar(R_IN, ca);
          const pNum = polar((R_ZOD + R_CUSP) / 2, angleOf(midLon));
          const isAxis = idx === 0 || idx === 3 || idx === 6 || idx === 9;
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
              <SvgText x={pNum.x} y={pNum.y + 3} fontSize={9.5} fontWeight={isAxis ? "700" : "500"} fill={isAxis ? c.accent : c.muted} textAnchor="middle">
                {String(idx + 1)}
              </SvgText>
            </G>
          );
        })}

        {/* Angle markers: ASC / DC / MC / IC */}
        {angleMarkers.map((m) => {
          const ang = angleOf(m.lon);
          const pt = polar(R_OUT + 6, ang);
          const dot = polar(R_ZOD, ang);
          return (
            <G key={m.key}>
              <Circle cx={dot.x} cy={dot.y} r={3} fill={c.accent} />
              <SvgText x={pt.x} y={pt.y + 3} fontSize={9.5} fontWeight="700" fill={c.accent} textAnchor="middle">
                {m.key}
              </SvgText>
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
            strokeOpacity={0.62}
            strokeWidth={1.3}
            strokeDasharray={ch.dashed ? "4,3" : undefined}
          />
        ))}

        {/* Planets with spread placement + exact ecliptic longitude ticks */}
        {planetPositions.items.map((p, i) => {
          const placedAng = planetPositions.placed[i];
          const pDot = polar(R_IN, p.angle);
          const pStem = polar(R_IN + 5, placedAng);
          const pLbl = polar(R_PL, placedAng);
          const degInSign = Math.floor(((p.lon % 30) + 30) % 30);
          return (
            <G key={p.name}>
              <Line x1={pDot.x} y1={pDot.y} x2={pStem.x} y2={pStem.y} stroke={c.accent} strokeWidth={1} />
              <Circle cx={pDot.x} cy={pDot.y} r={2.5} fill={c.accent} />
              <SvgText x={pLbl.x} y={pLbl.y + 3} fontSize={10.5} fontWeight="700" fill={c.ink} textAnchor="middle">
                {`${abbr(p.name)}${p.retro ? retroMark : ""}`}
              </SvgText>
              <SvgText x={pLbl.x} y={pLbl.y + 12} fontSize={7.8} fill={c.muted} textAnchor="middle">
                {`${degInSign}°`}
              </SvgText>
            </G>
          );
        })}

        <SvgText x={CX} y={CY + 4} fontSize={10.5} fontWeight="700" fill={c.muted} textAnchor="middle">
          {centreLabel}
        </SvgText>
      </Svg>

      {renderedChords.length > 0 && (
        <View style={styles.legend}>
          {[
            { label: "0°", color: c.accent },
            { label: "60°", color: c.mixed },
            { label: "90° / 180°", color: c.bad },
            { label: "120°", color: c.good },
          ].map((item) => (
            <View key={item.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <Text style={styles.legendText}>{item.label}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
});

const makeStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: { alignItems: "center" },
    legend: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 6 },
    legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { fontSize: 11, fontFamily: theme.fonts.medium, color: theme.colors.muted },
  });
