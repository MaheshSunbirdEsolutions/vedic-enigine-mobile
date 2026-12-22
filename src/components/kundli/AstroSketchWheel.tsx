import { memo, useMemo } from "react";
import { View } from "react-native";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import { useTheme } from "@/theme";
import type { Chart } from "@/types/api";

const NAK_SHORT = [
  "Ashw", "Bhar", "Krit", "Rohi", "Mrig", "Ardr", "Puna", "Push", "Ashl",
  "Magh", "PPh", "UPha", "Hast", "Chit", "Swat", "Vish", "Anur", "Jyes",
  "Mula", "PAsh", "UAsh", "Shra", "Dhan", "Shat", "PBha", "UBha", "Reva",
] as const;

const ELEMENT_FILL = [
  "rgba(194, 89, 58, 0.12)",  // Fire
  "rgba(138, 154, 91, 0.12)", // Earth
  "rgba(74, 144, 164, 0.12)", // Air
  "rgba(96, 118, 178, 0.12)", // Water
] as const;

const CX = 200;
const CY = 200;
const R_OUT = 190;
const R_NAK = 160;
const R_SIGN = 130;
const R_IN = 98;
const R_PL = 113;

const polar = (r: number, deg: number) => {
  const rad = (deg * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
};

const arcSector = (r1: number, r2: number, a1: number, a2: number) => {
  const p1 = polar(r2, a1);
  const p2 = polar(r2, a2);
  const p3 = polar(r1, a2);
  const p4 = polar(r1, a1);
  return `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} A${r2},${r2} 0 0,0 ${p2.x.toFixed(1)},${p2.y.toFixed(1)} L${p3.x.toFixed(1)},${p3.y.toFixed(1)} A${r1},${r1} 0 0,1 ${p4.x.toFixed(1)},${p4.y.toFixed(1)} Z`;
};

function spreadAngles(angles: number[], minGap = 12): number[] {
  const sorted = angles.map((a, idx) => ({ a, idx })).sort((x, y) => x.a - y.a);
  const out = sorted.map((x) => x.a);
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < out.length; i++) {
      if (out[i] - out[i - 1] < minGap) {
        const mid = (out[i] + out[i - 1]) / 2;
        out[i - 1] = mid - minGap / 2;
        out[i] = mid + minGap / 2;
      }
    }
  }
  const res = new Array<number>(angles.length);
  sorted.forEach((s, i) => {
    res[s.idx] = out[i];
  });
  return res;
}

type Props = {
  chart: Chart;
  abbr: (name: string) => string;
  signLabel: (idx: number) => string;
  tSign: (sign: string) => string;
  centerTitle?: string;
  size?: number;
  testID?: string;
};

/** 360 deg Sidereal Mandala showing 27 Nakshatras, 12 Rashis, houses, and dignity-colored planets. */
export const AstroSketchWheel = memo(function AstroSketchWheel({
  chart, abbr, signLabel, tSign, centerTitle = "Sidereal Mandala", size = 340, testID,
}: Props) {
  const theme = useTheme();
  const c = theme.colors;
  const lagnaLon = chart.lagna.longitude;
  const moonNakIdx = Math.max(0, Math.min(26, Math.floor((chart.planets.Moon?.longitude ?? 0) / (360 / 27))));

  // Counter-clockwise starting with Lagna on the left horizon (180 deg)
  const angleOf = (lon: number) => 180 - (((lon - lagnaLon) % 360) + 360) % 360;

  const planetEntries = useMemo(() => {
    const toAng = (lon: number) => 180 - (((lon - lagnaLon) % 360) + 360) % 360;
    const entries = Object.entries(chart.planets).map(([name, pos]) => ({
      name,
      lon: pos.longitude,
      retro: pos.retrograde,
      dignity: pos.dignity,
      angle: toAng(pos.longitude),
    }));
    const placed = spreadAngles(entries.map((e) => e.angle), 13);
    return entries.map((e, i) => ({ ...e, placedAngle: placed[i] }));
  }, [chart.planets, lagnaLon]);

  const dignityColor = (d: string) => {
    const low = d.toLowerCase();
    if (low === "exalted" || low === "own" || low === "moolatrikona") return c.good;
    if (low === "debilitated" || low === "enemy") return c.bad;
    return c.ink;
  };

  return (
    <View testID={testID} style={{ alignItems: "center" }}>
      <Svg width={size} height={size} viewBox="0 0 400 400" accessibilityLabel="Astro Sketch Mandala">
        <Circle cx={CX} cy={CY} r={R_OUT} fill={c.chartBg} stroke={c.chartLine} strokeWidth={1.6} />

        {/* 27 Nakshatra sectors */}
        {Array.from({ length: 27 }, (_, i) => {
          const span = 360 / 27;
          const a1 = angleOf(i * span);
          const a2 = angleOf((i + 1) * span);
          const mid = angleOf((i + 0.5) * span);
          const pos = polar((R_OUT + R_NAK) / 2, mid);
          const isJanma = i === moonNakIdx;
          return (
            <G key={i}>
              <Path
                d={arcSector(R_NAK, R_OUT, a1, a2)}
                fill={isJanma ? c.accentSoft : i % 2 === 0 ? c.panel : c.chartBg}
                stroke={c.line}
                strokeWidth={0.8}
              />
              <SvgText
                x={pos.x}
                y={pos.y + 3}
                fontSize={8}
                fontWeight={isJanma ? "700" : "500"}
                fill={isJanma ? c.accent : c.muted}
                textAnchor="middle"
              >
                {NAK_SHORT[i]}
              </SvgText>
            </G>
          );
        })}

        {/* 12 Sidereal Rashi sectors */}
        {Array.from({ length: 12 }, (_, signIdx) => {
          const a1 = angleOf(signIdx * 30);
          const a2 = angleOf((signIdx + 1) * 30);
          const mid = angleOf(signIdx * 30 + 15);
          const pos = polar((R_NAK + R_SIGN) / 2, mid);
          const isLagnaSign = signIdx + 1 === chart.lagna.sign_index;
          return (
            <G key={signIdx}>
              <Path
                d={arcSector(R_SIGN, R_NAK, a1, a2)}
                fill={isLagnaSign ? c.goodSoft : ELEMENT_FILL[signIdx % 4]}
                stroke={c.chartLine}
                strokeWidth={1}
              />
              <SvgText
                x={pos.x}
                y={pos.y + 3.5}
                fontSize={10}
                fontWeight="700"
                fill={isLagnaSign ? c.good : c.ink}
                textAnchor="middle"
              >
                {signLabel(signIdx)}
              </SvgText>
            </G>
          );
        })}

        {/* Equal Whole-Sign house boundaries & numbers */}
        <Circle cx={CX} cy={CY} r={R_IN} fill={c.bg} stroke={c.chartLine} strokeWidth={1.2} />
        {Array.from({ length: 12 }, (_, i) => {
          const hLon = (chart.lagna.sign_index - 1) * 30 + i * 30;
          const a = angleOf(hLon);
          const p1 = polar(R_IN, a);
          const p2 = polar(R_SIGN, a);
          const pNum = polar(R_IN + 12, angleOf(hLon + 15));
          return (
            <G key={i}>
              <Line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={i === 0 ? c.accent : c.line} strokeWidth={i === 0 ? 1.5 : 0.8} strokeDasharray={i === 0 ? undefined : "3,2"} />
              <SvgText x={pNum.x} y={pNum.y + 3} fontSize={8} fontWeight="600" fill={c.muted} textAnchor="middle">
                {`H${i + 1}`}
              </SvgText>
            </G>
          );
        })}

        {/* Exact Lagna Marker */}
        {(() => {
          const a = angleOf(lagnaLon);
          const p1 = polar(R_IN, a);
          const p2 = polar(R_OUT + 4, a);
          return <Line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={c.accent} strokeWidth={1.8} />;
        })()}

        {/* Planets */}
        {planetEntries.map((p) => {
          const dot = polar(R_IN, p.angle);
          const stem = polar(R_IN + 4, p.placedAngle);
          const lbl = polar(R_PL, p.placedAngle);
          const deg = Math.floor(((p.lon % 30) + 30) % 30);
          return (
            <G key={p.name}>
              <Line x1={dot.x} y1={dot.y} x2={stem.x} y2={stem.y} stroke={dignityColor(p.dignity)} strokeWidth={1} />
              <Circle cx={dot.x} cy={dot.y} r={2.5} fill={dignityColor(p.dignity)} />
              <SvgText x={lbl.x} y={lbl.y + 3} fontSize={10} fontWeight="700" fill={dignityColor(p.dignity)} textAnchor="middle">
                {`${abbr(p.name)}${p.retro ? "\u1D3F" : ""}`}
              </SvgText>
              <SvgText x={lbl.x} y={lbl.y + 11.5} fontSize={7.5} fill={c.muted} textAnchor="middle">
                {`${deg}°`}
              </SvgText>
            </G>
          );
        })}

        {/* Center Identity */}
        <Circle cx={CX} cy={CY} r={R_IN - 22} fill={c.card} stroke={c.lineSoft} strokeWidth={1} />
        <SvgText x={CX} y={CY - 14} fontSize={9.5} fontWeight="600" fill={c.muted} textAnchor="middle">
          {centerTitle}
        </SvgText>
        <SvgText x={CX} y={CY + 4} fontSize={13} fontWeight="700" fill={c.accent} textAnchor="middle">
          {tSign(chart.lagna.sign)}
        </SvgText>
        {(() => {
          const nak = chart.planets.Moon?.nakshatra ?? chart.lagna.nakshatra;
          return (
            <SvgText x={CX} y={CY + 20} fontSize={9} fill={c.muted} textAnchor="middle">
              {`${nak.name}${nak.pada != null ? ` (${nak.pada})` : ""}`}
            </SvgText>
          );
        })()}
      </Svg>
    </View>
  );
});
