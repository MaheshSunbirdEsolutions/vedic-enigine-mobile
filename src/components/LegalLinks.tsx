import { Linking, View } from "react-native";
import { Button, PressableScale, Text } from "@/components/ui";
import { env } from "@/config/env";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles, spacing } from "@/theme";

export const SUPPORT_EMAIL = "office@sunbirdesolutions.com";
export const SUPPORT_ADDRESS =
  "House No. 228/2, Near Government School, Purani Mandi, District Mandi – 175001, Himachal Pradesh, India";

export function openExternalUrl(url: string): void {
  void Linking.openURL(url).catch(() => {});
}

/** Compact Privacy Policy + Terms of Service action buttons shared by Settings and Auth screens. */
export function LegalLinks({ compact = false }: { compact?: boolean }) {
  const s = useStyles();
  const { t } = useI18n();

  if (compact) {
    return (
      <View style={s.compactRow} testID="legal-links-compact">
        <PressableScale
          testID="auth-privacy-policy"
          accessibilityRole="link"
          onPress={() => openExternalUrl(env.privacyPolicyUrl)}
          style={s.compactLink}
        >
          <Text variant="small" weight="semibold" style={s.compactText}>{t("legal_privacy")}</Text>
        </PressableScale>
        <Text variant="small" style={s.dot}>·</Text>
        <PressableScale
          testID="auth-terms-of-service"
          accessibilityRole="link"
          onPress={() => openExternalUrl(env.termsOfServiceUrl)}
          style={s.compactLink}
        >
          <Text variant="small" weight="semibold" style={s.compactText}>{t("legal_terms")}</Text>
        </PressableScale>
      </View>
    );
  }

  return (
    <View style={s.stack} testID="legal-links">
      <View style={s.btnRow}>
        <Button
          testID="settings-privacy-policy"
          variant="secondary"
          size="sm"
          icon="shield-checkmark-outline"
          label={t("legal_privacy")}
          onPress={() => openExternalUrl(env.privacyPolicyUrl)}
        />
        <Button
          testID="settings-terms-of-service"
          variant="secondary"
          size="sm"
          icon="document-text-outline"
          label={t("legal_terms")}
          onPress={() => openExternalUrl(env.termsOfServiceUrl)}
        />
      </View>
      <Text variant="small" style={s.meta} testID="legal-privacy-url">{env.privacyPolicyUrl}</Text>
      <Text variant="small" style={s.meta} testID="legal-terms-url">{env.termsOfServiceUrl}</Text>
      <Text
        variant="small"
        style={s.contactEmail}
        onPress={() => openExternalUrl(`mailto:${SUPPORT_EMAIL}`)}
        testID="legal-support-email"
      >
        {t("legal_contact_email")}: {SUPPORT_EMAIL}
      </Text>
      <Text variant="small" style={s.meta}>{t("legal_contact_address")}: {SUPPORT_ADDRESS}</Text>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  compactRow: { width: "100%", flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 2 },
  compactLink: { paddingVertical: 4, paddingHorizontal: 6 },
  compactText: { color: t.colors.accent },
  dot: { color: t.colors.muted },
  stack: { gap: spacing.xs },
  btnRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.xs },
  contactEmail: { color: t.colors.accent, marginTop: spacing.xs },
  meta: { color: t.colors.muted },
}));
