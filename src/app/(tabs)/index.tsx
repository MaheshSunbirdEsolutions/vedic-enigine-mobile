/** Saved kundlis: search, list, pull to refresh, long-press to delete, + new (floating button). */
import { useCallback, useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { KundliListItem } from "@/components/kundli/KundliListItem";
import { useAppAuth } from "@/auth/useAppAuth";
import { EmptyState, ErrorState, Fab, Icon, SkeletonList, Text, TextField, confirmAsync, useToast } from "@/components/ui";
import { to12h } from "@/domain/time12";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useDeleteKundli, useKundliList } from "@/hooks/useKundlis";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles, radius, spacing, useTheme } from "@/theme";
import type { Kundli } from "@/types/api";

export default function KundlisScreen() {
  const s = useStyles();
  const { colors } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const { isLoaded, isSignedIn } = useAppAuth();
  const [search, setSearch] = useState("");
  const list = useKundliList(useDebouncedValue(search, 250));
  const del = useDeleteKundli();
  const count = isSignedIn ? (list.data?.length ?? 0) : 0;

  const open = useCallback((k: Kundli) => router.push({ pathname: "/kundli/[id]", params: { id: k.id! } }), [router]);
  const remove = useCallback(async (k: Kundli) => {
    if (!k.id || !(await confirmAsync(`${t("confirm_delete")}\n${k.name}`, t("delete"), t("cancel")))) return;
    del.mutate(k.id, { onSuccess: () => toast(t("kundli_deleted")) });
  }, [del, t, toast]);

  const items = isSignedIn ? (list.data ?? []) : [];
  const showFeatured = isSignedIn && !search.trim() && items.length > 0;
  const featured = showFeatured ? items[0] : null;
  const listData = showFeatured ? items.slice(1) : items;

  const header = (
    <View>
      <View style={s.titleRow}>
        <Text variant="hero" style={s.flex}>{t("saved_kundlis")}</Text>
        {count > 0 && <View style={s.count}><Text weight="semibold" style={s.countText}>{count}</Text></View>}
      </View>
      {isSignedIn && (
        <TextField testID="kundli-search" icon="search" value={search} onChangeText={setSearch} placeholder={t("search")}
          autoCorrect={false} clearButtonMode="while-editing" returnKeyType="search" />
      )}
      {featured && (() => {
        const tm = to12h(featured.datetime_local.slice(11, 19));
        return (
          <View style={s.featuredWrap}>
            <View style={s.featuredBg}>
              <Image source={require("../../../assets/kundlisavebg.jpg")} style={StyleSheet.absoluteFill} resizeMode="cover" />
              <View style={s.featuredCard}>
              <View style={s.featuredTopRow}>
                <View style={s.featuredBadgeDark}>
                  <View style={s.featuredDot} />
                  <Text variant="small" weight="semibold" style={s.featuredBadgeText}>{t("tab_chart")}</Text>
                </View>
                {featured.place ? (
                  <View style={s.featuredBadgeSaffron}>
                    <Text variant="small" weight="semibold" style={s.featuredBadgeText} numberOfLines={1}>{featured.place}</Text>
                  </View>
                ) : null}
              </View>
              <View style={s.featuredMain}>
                <View style={s.featuredEmblem}>
                  <Text variant="title" style={s.featuredEmblemText}>{(featured.name || "K").slice(0, 1).toUpperCase()}</Text>
                </View>
                <View style={s.flex}>
                  <Text variant="title" style={s.featuredName} numberOfLines={1}>{featured.name}</Text>
                  <Text variant="small" style={s.featuredMeta} numberOfLines={1}>
                    {featured.datetime_local.slice(0, 10)} · {tm.time} {tm.meridiem}
                  </Text>
                </View>
              </View>
              <View style={s.featuredActions}>
                <Pressable testID={featured.id ? `kundli-${featured.id}` : undefined} style={s.featuredBtnPrimary} onPress={() => open(featured)}>
                  <Text variant="small" weight="semibold" style={s.featuredBtnPrimaryText}>{t("tab_chart")}</Text>
                  <Icon name="arrow-forward" size={14} color="#FFFFFF" />
                </Pressable>
                <Pressable style={s.featuredBtnSecondary} onPress={() => router.push("/kundli/new")}>
                  <Icon name="add" size={15} color={colors.accent} />
                  <Text variant="small" weight="semibold" style={s.featuredBtnSecondaryText}>{t("new_kundli")}</Text>
                </Pressable>
              </View>
              </View>
            </View>

            <View style={s.quickStrip}>
              <Pressable style={s.quickCard} onPress={() => router.push("/(tabs)/panchang")}>
                <View style={s.quickIconSoft}>
                  <Icon name="sunny-outline" size={18} color={colors.accent} />
                </View>
                <Text variant="small" weight="semibold" numberOfLines={1}>{t("nav_panchang")}</Text>
              </Pressable>
              <Pressable style={s.quickCard} onPress={() => router.push("/(tabs)/match")}>
                <View style={s.quickIconSoft}>
                  <Icon name="heart-outline" size={18} color={colors.accent} />
                </View>
                <Text variant="small" weight="semibold" numberOfLines={1}>{t("nav_match")}</Text>
              </Pressable>
              <Pressable style={s.quickCard} onPress={() => router.push("/(tabs)/horoscope")}>
                <View style={s.quickIconFill}>
                  <Icon name="sparkles-outline" size={18} color={colors.mixed} />
                </View>
                <Text variant="small" weight="semibold" numberOfLines={1}>{t("nav_horoscope")}</Text>
              </Pressable>
            </View>

            {listData.length > 0 && (
              <View style={s.secHeader}>
                <Text variant="label" style={s.secHeaderText}>{t("saved_kundlis")}</Text>
                <Pressable onPress={() => router.push("/kundli/new")} style={s.secAddBtn}>
                  <Icon name="add" size={14} color={colors.accent} />
                  <Text variant="small" weight="semibold" style={s.secAddText}>{t("new_kundli")}</Text>
                </Pressable>
              </View>
            )}
          </View>
        );
      })()}
      {isSignedIn && list.isError && !list.isRefetching && <ErrorState error={list.error} onRetry={() => void list.refetch()} />}
    </View>
  );

  const emptyComponent = !isLoaded
    ? <SkeletonList />
    : !isSignedIn
      ? (
        <EmptyState
          title={t("saved_kundlis")}
          message={t("auth_signed_in_required")}
          action={{ label: t("auth_sign_in"), icon: "log-in-outline", onPress: () => router.push("/(auth)/sign-in") }}
        />
      )
      : list.isPending || (list.isError && list.isRefetching)
        ? <SkeletonList />
        : list.isError
          ? undefined
          : (
            <EmptyState title={search.trim() ? undefined : t("saved_kundlis")} message={search.trim() ? t("no_results") : t("no_saved")}
              action={search.trim() ? undefined : { label: t("new_kundli"), icon: "add", onPress: () => router.push("/kundli/new") }} />
          );

  return (
    <View style={s.root}>
      <FlatList
        testID="kundli-list"
        style={s.root}
        contentContainerStyle={s.content}
        data={listData}
        keyExtractor={(k) => k.id ?? k.datetime_local}
        renderItem={({ item, index }) => (
          <Animated.View entering={index < 8 ? FadeInDown.delay(index * 30).duration(200) : undefined}>
            <KundliListItem
              k={item}
              isFirst={index === 0}
              isLast={index === listData.length - 1}
              onPress={() => open(item)}
              onLongPress={() => void remove(item)}
            />
          </Animated.View>
        )}
        initialNumToRender={12}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews
        ListHeaderComponent={header}
        ListEmptyComponent={showFeatured ? undefined : emptyComponent}
        refreshControl={isSignedIn ? <RefreshControl refreshing={list.isRefetching && !list.isPending} onRefresh={() => void list.refetch()} tintColor={colors.accent} colors={[colors.accent]} /> : undefined}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      />
      <Fab testID="new-kundli" icon="add" label={t("new_kundli")} onPress={() => router.push("/kundli/new")} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: { flex: 1, backgroundColor: t.colors.bg },
  content: { padding: spacing.lg, paddingBottom: 120 },
  bannerBg: { borderRadius: 24, overflow: "hidden", marginBottom: spacing.md },
  bannerImage: { borderRadius: 24 },
  bannerOverlay: { padding: spacing.lg, gap: spacing.sm },
  bannerTitle: { flex: 1, color: "#FFFFFF" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  flex: { flex: 1 },
  count: { backgroundColor: "rgba(26,20,16,0.45)", borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4 },
  countText: { color: "#FFFFFF", fontSize: 12 },
  featuredWrap: { gap: spacing.md, marginBottom: spacing.md },
  featuredBg: { borderRadius: 24, overflow: "hidden", position: "relative" },
  featuredBgImage: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 0 },
  featuredCard: { borderRadius: 24, padding: spacing.lg, gap: spacing.md, zIndex: 1, backgroundColor: "rgba(26,20,16,0.35)" },
  featuredTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  featuredBadgeDark: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(26,20,16,0.65)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  featuredDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FBECE3" },
  featuredBadgeSaffron: { backgroundColor: t.colors.accent, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, maxWidth: "55%" },
  featuredBadgeText: { color: "#FFFFFF", fontSize: 11 },
  featuredMain: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  featuredEmblem: { width: 52, height: 52, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.95)", alignItems: "center", justifyContent: "center" },
  featuredEmblemText: { color: t.colors.accent, fontSize: 22 },
  featuredName: { color: "#FFFFFF" },
  featuredMeta: { color: "rgba(255,255,255,0.85)", marginTop: 2 },
  featuredActions: { flexDirection: "row", gap: spacing.sm, paddingTop: 2 },
  featuredBtnPrimary: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: t.colors.accent, borderRadius: radius.pill, paddingVertical: 10, paddingHorizontal: 14 },
  featuredBtnPrimaryText: { color: "#FFFFFF" },
  featuredBtnSecondary: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#FFFFFF", borderRadius: radius.pill, paddingVertical: 10, paddingHorizontal: 14 },
  featuredBtnSecondaryText: { color: "#1A1410" },
  quickStrip: { flexDirection: "row", gap: spacing.sm },
  quickCard: { flex: 1, backgroundColor: t.colors.card, borderRadius: radius.lg, paddingVertical: 12, paddingHorizontal: 8, alignItems: "center", gap: 6, borderWidth: 1, borderColor: t.colors.lineSoft },
  quickIconSoft: { width: 36, height: 36, borderRadius: 18, backgroundColor: t.colors.accentSoft, alignItems: "center", justifyContent: "center" },
  quickIconFill: { width: 36, height: 36, borderRadius: 18, backgroundColor: t.colors.fill, alignItems: "center", justifyContent: "center" },
  secHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 2, marginTop: 2 },
  secHeaderText: { color: t.colors.muted, textTransform: "uppercase", letterSpacing: 0.6 },
  secAddBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  secAddText: { color: t.colors.accent },
}));
