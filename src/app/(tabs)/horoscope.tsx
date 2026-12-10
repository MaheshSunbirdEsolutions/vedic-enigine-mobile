/**
 * Personalized Daily Horoscope tab:
 * Requires sign-in, resolves user's saved Kundlis (with inline creation when none exist
 * or "+ Add new birth chart" is toggled), remembers the selected Kundli per user,
 * and renders full personal DailyView with natal chips, Dasha backdrop, Health Watch,
 * transits expanded, and email sharing locked to the signed-in email.
 * Port of web/app/(app)/horoscope/page.tsx.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { engineApi, errorMessageKey, queryKeys } from "@/api";
import { useAppAuth } from "@/auth/useAppAuth";
import { DateField } from "@/components/form/DateField";
import { DailyView } from "@/components/horoscope/DailyView";
import { BirthForm } from "@/components/kundli/BirthForm";
import {
  Button, Card, Chip, ErrorState, InlineError, QueryView, Screen, SkeletonCards, Text,
} from "@/components/ui";
import { todayIn } from "@/domain/birth";
import { isValidDate } from "@/domain/birthForm";
import { formatDate } from "@/domain/format";
import { useChart, useDailyReport } from "@/hooks/useAstro";
import { useKundliList, useSaveKundli } from "@/hooks/useKundlis";
import { useI18n } from "@/i18n/I18nProvider";
import { usePreferences } from "@/state/preferences";
import { makeStyles, spacing } from "@/theme";
import type { Kundli } from "@/types/api";

export default function HoroscopeScreen() {
  const s = useStyles();
  const router = useRouter();
  const { t, T, lang } = useI18n();
  const { isConfigured, isLoaded, isSignedIn, userId, email, fullName } = useAppAuth();

  const [selectedId, setSelectedId] = useState("");
  const [day, setDay] = useState(() => todayIn("Asia/Kolkata"));
  const [showNew, setShowNew] = useState(false);

  const rememberedId = usePreferences((p) => (userId ? p.horoscopeKundliByUser[userId] : undefined));
  const setRememberedKundli = usePreferences((p) => p.setHoroscopeKundli);

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: ({ signal }) => engineApi.auth.me({ signal }),
    enabled: isLoaded && isSignedIn && !email && !!engineApi.auth?.me,
    staleTime: 5 * 60_000,
  });
  const userEmail = email ?? meQuery.data?.email ?? null;
  const userName = fullName ?? meQuery.data?.full_name ?? null;

  const kundlisQuery = useKundliList("");
  const kundlis = useMemo(() => kundlisQuery.data ?? [], [kundlisQuery.data]);
  const saveKundli = useSaveKundli();

  const activeKundli = useMemo(() => {
    if (!kundlis.length) return undefined;
    if (selectedId) {
      const picked = kundlis.find((k) => k.id === selectedId);
      if (picked) return picked;
    }
    if (rememberedId) {
      const remembered = kundlis.find((k) => k.id === rememberedId);
      if (remembered) return remembered;
    }
    return kundlis[0];
  }, [kundlis, selectedId, rememberedId]);

  const initializedKundliRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (activeKundli && activeKundli.id !== initializedKundliRef.current) {
      initializedKundliRef.current = activeKundli.id;
      setDay(todayIn(activeKundli.tz));
    }
  }, [activeKundli]);

  const chooseKundli = useCallback((k: Kundli) => {
    if (k.id) {
      setSelectedId(k.id);
      if (userId) setRememberedKundli(userId, k.id);
    }
    setDay(todayIn(k.tz));
    setShowNew(false);
  }, [setRememberedKundli, userId]);

  const handleSaveKundli = useCallback(async (k: Kundli) => {
    try {
      const saved = await saveKundli.mutateAsync(k);
      chooseKundli(saved);
    } catch {
      // Displayed inline via saveKundli.error
    }
  }, [chooseKundli, saveKundli]);

  const validDay = isValidDate(day);
  const dailyQuery = useDailyReport(activeKundli ?? null, lang, day, !!activeKundli && validDay);
  const chartQuery = useChart(activeKundli ?? null, !!activeKundli);

  const authLoading = isConfigured && !isLoaded;
  const needsSignIn = isLoaded && !isSignedIn;

  if (authLoading) {
    return (
      <Screen testID="horoscope-screen">
        <Text variant="hero" style={s.title}>{t("daily_title")}</Text>
        <SkeletonCards count={4} lines={3} />
      </Screen>
    );
  }

  if (needsSignIn) {
    return (
      <Screen testID="horoscope-screen">
        <Text variant="hero" style={s.title}>{t("daily_title")}</Text>
        <Card testID="horoscope-auth-gate" style={s.gateCard}>
          <Text variant="body" style={s.sub}>{t("sign_in_horoscope")}</Text>
          <View style={s.actionRow}>
            <Button
              label={t("sign in")}
              icon="log-in-outline"
              onPress={() => router.push({ pathname: "/(auth)/sign-in", params: { redirectTo: "/(tabs)/horoscope" } })}
            />
            {/* <Button
              label={t("auth_create_account")}
              variant="secondary"
              icon="person-add-outline"
              onPress={() => router.push({ pathname: "/(auth)/sign-up", params: { redirectTo: "/(tabs)/horoscope" } })}
            /> */}
          </View>
        </Card>
      </Screen>
    );
  }

  const daily = dailyQuery.data;
  const chart = chartQuery.data;
  const moonRashi = chart?.planets?.Moon?.sign || daily?.natal?.moon_sign;
  const moonSanskrit = daily?.natal?.moon_rashi_sanskrit;
  const lagnaSign = chart?.lagna?.sign || daily?.natal?.lagna;
  const sunSign = chart?.planets?.Sun?.sign;
  const showingNewForm = showNew || (kundlisQuery.isSuccess && kundlis.length === 0);

  return (
    <Screen testID="horoscope-screen">
      <Card style={s.headCard}>
        <View style={s.headTop}>
          <Text variant="hero" style={s.headTitle}>{t("daily_title")}</Text>
          {activeKundli ? <Chip tone="neutral" label={activeKundli.name} /> : null}
        </View>

        {(moonRashi || lagnaSign || sunSign || userEmail) ? (
          <View style={s.chipsRow} testID="horoscope-identity-chips">
            {moonRashi ? (
              <Chip
                tone="accent"
                label={`${t("janma_rashi")} (${T("Moon")}): ${T(moonRashi)}${moonSanskrit ? ` (${moonSanskrit})` : ""}`}
              />
            ) : null}
            {lagnaSign ? <Chip tone="neutral" label={`${t("lagna")}: ${T(lagnaSign)}`} /> : null}
            {sunSign ? <Chip tone="neutral" label={`${T("Sun")}: ${T(sunSign)}`} /> : null}
            {userEmail ? (
              <Chip
                tone="neutral"
                label={`${t("signed_in_as")}: ${userName ? `${userName} · ${userEmail}` : userEmail}`}
              />
            ) : null}
          </View>
        ) : null}

        {kundlis.length > 0 ? (
          <View style={s.controls} testID="horoscope-controls">
            <Text variant="label">{t("choose_saved")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.kundliStrip}>
              {kundlis.map((k, idx) => {
                const isSelected = activeKundli?.id ? k.id === activeKundli.id : idx === 0;
                const label = `${k.name} (${formatDate(k.datetime_local, lang)})`;
                return (
                  <Chip
                    key={k.id ?? `${k.name}-${idx}`}
                    testID={`horoscope-kundli-${k.id ?? idx}`}
                    tone={isSelected ? "accent" : "neutral"}
                    label={label}
                    onPress={() => chooseKundli(k)}
                  />
                );
              })}
            </ScrollView>

            <DateField
              testID="horoscope-date"
              label={t("date")}
              value={day}
              onChange={setDay}
              error={validDay ? null : t("err_date_format")}
            />

            <View style={s.actionRow}>
              {activeKundli?.id ? (
                <Button
                  testID="horoscope-open-kundli"
                  size="sm"
                  variant="secondary"
                  icon="open-outline"
                  label={t("open_kundli_full")}
                  onPress={() => router.push({ pathname: "/kundli/[id]", params: { id: activeKundli.id! } })}
                />
              ) : null}
              <Button
                testID="horoscope-add-kundli-btn"
                size="sm"
                variant={showNew ? "primary" : "secondary"}
                icon={showNew ? "close-outline" : "add"}
                label={showNew ? t("cancel") : `+ ${t("add_kundli")}`}
                onPress={() => setShowNew((v) => !v)}
              />
            </View>
          </View>
        ) : null}
      </Card>

      {kundlisQuery.isPending ? <SkeletonCards count={4} lines={3} /> : null}

      {kundlisQuery.isError ? (
        <ErrorState error={kundlisQuery.error} onRetry={() => void kundlisQuery.refetch()} />
      ) : null}

      {!kundlisQuery.isPending && !kundlisQuery.isError && showingNewForm ? (
        <Card style={s.formCard} testID="horoscope-create-kundli-gate">
          {kundlis.length === 0 ? <Text style={s.formNote}>{t("need_kundli_horoscope")}</Text> : null}
          <InlineError message={saveKundli.error ? t(errorMessageKey(saveKundli.error)) : null} />
          <BirthForm
            requireAuth={false}
            busy={saveKundli.isPending}
            submitLabel={kundlis.length === 0 ? t("create_my_kundli") : t("save")}
            onCancel={kundlis.length > 0 ? () => setShowNew(false) : undefined}
            onSubmit={handleSaveKundli}
          />
        </Card>
      ) : null}

      {activeKundli && validDay ? (
        <QueryView
          query={dailyQuery}
          skeleton={<SkeletonCards count={4} lines={4} />}
        >
          {(r) => (
            <DailyView
              r={r}
              kundli={activeKundli}
              chart={chart}
              userEmail={userEmail}
              lockToUserEmail={Boolean(userEmail)}
              showAllDetails
              onSelectDay={setDay}
            />
          )}
        </QueryView>
      ) : null}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  title: { marginBottom: spacing.xs },
  sub: { marginBottom: spacing.md, color: t.colors.muted },
  gateCard: { gap: spacing.sm },
  headCard: { marginBottom: spacing.md, gap: spacing.sm },
  headTop: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  headTitle: { marginRight: spacing.xs },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  controls: { gap: spacing.xs, marginTop: spacing.xs },
  kundliStrip: { flexDirection: "row", alignItems: "center", paddingVertical: 2 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.xs },
  formCard: { marginBottom: spacing.md, gap: spacing.sm },
  formNote: { color: t.colors.muted, marginBottom: spacing.xs },
}));
