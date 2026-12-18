import { memo } from "react";
import { View } from "react-native";
import Svg, { Polygon, Text as SvgText } from "react-native-svg";
import { Icon, PressableScale, Text } from "@/components/ui";
import { to12h } from "@/domain/time12";
import { makeStyles, radius, spacing, useTheme } from "@/theme";
import type { Kundli } from "@/types/api";

const initials = (name: string) =>
  name.trim().split(/\s+/).filter((w) => /\p{L}/u.test(w[0] ?? "")).slice(0, 1).map((w) => w[0]!.toUpperCase()).join("") || "?";

export const KundliListItem = memo(function KundliListItem({
  k, onPress, onLongPress, isFirst = true, isLast = true,
}: {
  k: Kundli; onPress: () => void; onLongPress?: () => void; isFirst?: boolean; isLast?: boolean;
}) {
  const s = useStyles();
  const t = useTheme();
  const time = to12h(k.datetime_local.slice(11, 19));
  const badge = k.tags?.split(",")[0]?.trim() || k.place;
  return (
    <PressableScale onPress={onPress} onLongPress={onLongPress} delayLongPress={350} accessibilityRole="button"
      accessibilityLabel={k.name} accessibilityHint="Long press to delete" testID={`kundli-${k.id}`} scaleTo={0.99}
      style={[
        s.item,
        isFirst && s.first,
        isLast && s.last,
        !isLast && s.divider,
      ]}>
      <View style={s.avatar}>
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Polygon points="12,2 22,12 12,22 2,12" stroke={t.colors.mixed} strokeWidth={1.6} fill="none" />
          <SvgText x={12} y={15.5} textAnchor="middle" fill={t.colors.mixed} fontSize={9.5} fontWeight="700">
            {initials(k.name)}
          </SvgText>
        </Svg>
      </View>
      <View style={s.who}>
        <View style={s.nameRow}>
          <Text variant="subheading" numberOfLines={1} style={s.name}>{k.name}</Text>
          {badge ? (
            <View style={s.badge}>
              <Text variant="small" weight="semibold" style={s.badgeText} numberOfLines={1}>{badge}</Text>
            </View>
          ) : null}
        </View>
        <Text variant="small" style={s.sub} numberOfLines={1}>
          {k.datetime_local.slice(0, 10)} · {time.time} {time.meridiem}{k.place ? ` · ${k.place}` : ""}
        </Text>
      </View>
      <Icon name="chevron-forward" size={18} color={t.colors.muted} />
    </PressableScale>
  );
});

const useStyles = makeStyles((t) => ({
  item: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: 14,
    backgroundColor: t.colors.card, borderLeftWidth: 1, borderRightWidth: 1, borderColor: t.colors.line,
  },
  first: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1 },
  last: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24, borderBottomWidth: 1, marginBottom: spacing.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: t.colors.line },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: t.colors.fill, alignItems: "center", justifyContent: "center" },
  who: { flex: 1, minWidth: 0, gap: 3 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { flexShrink: 1 },
  badge: { backgroundColor: t.colors.fill, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, maxWidth: 110 },
  badgeText: { color: t.colors.mixed, fontSize: 11 },
  sub: { color: t.colors.muted },
}));
