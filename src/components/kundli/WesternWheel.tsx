/** Circular Western (Tropical) zodiac wheel rendered with react-native-svg. */
import { memo } from "react";
import { View } from "react-native";
import Svg, { Circle, G as SvgGroup, Line, Text as SvgText } from "react-native-svg";
import { SIGNS } from "@/domain/chart";
import type { WesternPoint } from "@/domain/western";
import { makeStyles, useTheme } from "@/theme";

type Props = {
  ascLongitude: number;
  planets: WesternPoint[];
  ascLabel: string;
  centreLabel: string;
  abbr: (planet: string) => string;
  signLabel: (sign: string) => string;
  retroMark?: string;
  testID?: string;
};

const CX = 200;
const CY = 200;
const R_OUTER = 186;
const R_SIGN = 152;
const R_PLANET = 114;
const R_INNER = 72;

/** Places a Western ecliptic degree counter-clockwise with Ascendant fixed at 9 o'clock (180°). */
const xyAt = (lon: number, ascLon: number, r: number): [number, number] => {
  const rad = ((180 - (lon - ascLon)) * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY - r * Math.sin(rad)];
};

export const WesternWheel = memo(function WesternWheel({
  ascLongitude,
  planets,
  ascLabel,
  centreLabel,
  abbr,
  signLabel,
  retroMark = "ᴿ",
  testID,
}: Props) {
  const styles = useStyles();
  const { colors, fonts } = useTheme();

  // Spread labels radially slightly when two planets fall within 10 degrees of each other.
  const sorted = [...planets].sort((a, b) => a.longitude - b.longitude);
  const ringOffsets = new Map<string, number>();
  sorted.forEach((pt, idx) => {
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const close = prev && Math.abs(pt.longitude - prev.longitude) < 12;
    ringOffsets.set(pt.name, close ? (ringOffsets.get(prev.name) === 0 ? -20 : 0) : 0);
  });

  return (
    <View style={styles.box} testID={testID}>
      <Svg viewBox="0 0 400 400" width="100%" height="100%">
        <Circle cx={CX} cy={CY} r={R_OUTER} fill={colors.chartBg} stroke={colors.chartLine} strokeWidth={2} />
        <Circle cx={CX} cy={CY} r={R_SIGN} fill="none" stroke={colors.chartLine} strokeWidth={1.2} />
        <Circle cx={CX} cy={CY} r={R_INNER} fill="none" stroke={colors.chartLine} strokeWidth={1.2} />

        {SIGNS.map((sign, idx) => {
          const boundaryLon = idx * 30;
          const midLon = boundaryLon + 15;
          const [x1, y1] = xyAt(boundaryLon, ascLongitude, R_INNER);
          const [x2, y2] = xyAt(boundaryLon, ascLongitude, R_OUTER);
          const [sx, sy] = xyAt(midLon, ascLongitude, (R_OUTER + R_SIGN) / 2);
          return (
            <SvgGroup key={sign}>
              <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colors.chartLine} strokeWidth={1} />
              <SvgText x={sx} y={sy + 4} fontSize={11} fontFamily={fonts.medium} fill={colors.chartLabel} textAnchor="middle">
                {signLabel(sign)}
              </SvgText>
            </SvgGroup>
          );
        })}

        {/* Ascendant axis at 9 o'clock */}
        <Line x1={CX - R_OUTER} y1={CY} x2={CX - R_INNER} y2={CY} stroke={colors.accent} strokeWidth={2} />
        <SvgText x={CX - R_INNER - 16} y={CY + 4} fontSize={10.5} fontFamily={fonts.bold} fill={colors.accent} textAnchor="end">
          {ascLabel}
        </SvgText>

        {planets.map((pt) => {
          const r = R_PLANET + (ringOffsets.get(pt.name) ?? 0);
          const [px, py] = xyAt(pt.longitude, ascLongitude, r);
          return (
            <SvgText
              key={pt.name}
              x={px}
              y={py + 4}
              fontSize={12.5}
              fontFamily={fonts.semibold}
              fill={colors.ink}
              textAnchor="middle"
            >
              {`${abbr(pt.name)}${pt.retrograde ? retroMark : ""}`}
            </SvgText>
          );
        })}

        <SvgText x={CX} y={CY + 4} fontSize={12.5} fontFamily={fonts.medium} fill={colors.muted} textAnchor="middle">
          {centreLabel}
        </SvgText>
      </Svg>
    </View>
  );
});

const useStyles = makeStyles(() => ({
  box: { width: "100%", maxWidth: 420, aspectRatio: 1, alignSelf: "center" },
}));
