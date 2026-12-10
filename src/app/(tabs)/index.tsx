/** Saved kundlis: search, list, pull to refresh, long-press to delete, + new (floating button). */
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { KundliListItem } from "@/components/kundli/KundliListItem";
import { useAppAuth } from "@/auth/useAppAuth";
import { EmptyState, ErrorState, Fab, SkeletonList, Text, TextField, confirmAsync, useToast } from "@/components/ui";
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
        data={isSignedIn ? (list.data ?? []) : []}
        keyExtractor={(k) => k.id ?? k.datetime_local}
        renderItem={({ item, index }) => (
          <Animated.View entering={index < 8 ? FadeInDown.delay(index * 30).duration(200) : undefined}>
            <KundliListItem k={item} onPress={() => open(item)} onLongPress={() => void remove(item)} />
          </Animated.View>
        )}
        initialNumToRender={12}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews
        ListHeaderComponent={header}
        ListEmptyComponent={emptyComponent}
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
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.lg, marginTop: spacing.xs },
  flex: { flex: 1 },
  count: { backgroundColor: t.colors.accentSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 2 },
  countText: { color: t.colors.accent, fontSize: 13 },
}));
