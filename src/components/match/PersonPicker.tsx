import { useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { errorMessageKey } from "@/api";
import { useAppAuth } from "@/auth/useAppAuth";
import { BirthForm } from "@/components/kundli/BirthForm";
import { Button, Card, InlineError, Text, tapFeedback, useToast } from "@/components/ui";
import type { IconName } from "@/components/ui";
import { describeBirth } from "@/domain/birth";
import { useSaveKundli } from "@/hooks/useKundlis";
import { useI18n } from "@/i18n/I18nProvider";
import { makeStyles, radius, spacing } from "@/theme";
import type { Kundli } from "@/types/api";

type PickerMode = "closed" | "saved" | "new" | "edit";

/** Pick a person for matching: one of the saved kundlis, or new birth details with edit/save/remove. */
export function PersonPicker({ title, icon, saved, value, onChange, onSaved, testID }: {
  title: string;
  icon?: IconName;
  saved: Kundli[];
  value: Kundli | null;
  onChange: (k: Kundli | null) => void;
  onSaved?: (k: Kundli) => void;
  testID?: string;
}) {
  const styles = useStyles();
  const { t } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const { isSignedIn } = useAppAuth();
  const save = useSaveKundli();
  const [mode, setMode] = useState<PickerMode>("closed");
  const [dirty, setDirty] = useState(false);
  const [formNonce, setFormNonce] = useState(0);

  const openMode = (next: PickerMode) => {
    setMode((cur) => {
      if (cur === next) return "closed";
      if (next === "new" || next === "edit") setFormNonce((n) => n + 1);
      return next;
    });
  };

  const handleSave = async () => {
    if (!value) return;
    if (!isSignedIn) {
      router.push("/(auth)/sign-in");
      return;
    }
    try {
      const stored = await save.mutateAsync(value);
      setDirty(false);
      tapFeedback("success");
      toast(t("saved_ok"));
      if (onSaved) onSaved(stored);
      else onChange(stored);
    } catch {
      // Error surfaced inline via save.error.
    }
  };

  const handleRemove = () => {
    save.reset();
    setDirty(false);
    setMode("closed");
    onChange(null);
  };

  const showSave = !!value && (!value.id || dirty);

  return (
    <Card icon={icon} title={title} testID={testID}>
      {value ? (
        <View style={styles.selectedBox}>
          <Text testID={testID ? `${testID}-value` : undefined}>
            {value.name} · <Text variant="small">{describeBirth(value)}</Text>
          </Text>
          <View style={styles.valueActions}>
            {showSave ? (
              <Button
                testID={testID ? `${testID}-save` : undefined}
                variant="primary"
                size="sm"
                icon="bookmark-outline"
                label={t(value.id ? "update" : "save")}
                disabled={mode === "edit"}
                loading={save.isPending}
                onPress={() => void handleSave()}
              />
            ) : null}
            <Button
              testID={testID ? `${testID}-edit` : undefined}
              variant="secondary"
              size="sm"
              icon="create-outline"
              label={t("edit")}
              disabled={save.isPending}
              onPress={() => openMode("edit")}
              style={mode === "edit" && styles.btnActive}
            />
            <Button
              testID={testID ? `${testID}-remove` : undefined}
              variant="danger"
              size="sm"
              icon="trash-outline"
              label={t("remove")}
              disabled={save.isPending}
              onPress={handleRemove}
            />
          </View>
          <InlineError message={save.error ? t(errorMessageKey(save.error)) : null} />
        </View>
      ) : (
        <Text variant="muted">{t("person_pick")}</Text>
      )}
      <View style={styles.actions}>
        <Button
          testID={testID ? `${testID}-saved` : undefined}
          variant="secondary"
          icon="albums-outline"
          label={t("choose_saved")}
          onPress={() => openMode("saved")}
          disabled={!saved.length}
          style={[styles.btn, mode === "saved" && styles.btnActive]}
        />
        <Button
          testID={testID ? `${testID}-manual` : undefined}
          variant="secondary"
          icon="add"
          label={t("new_kundli")}
          onPress={() => openMode("new")}
          style={[styles.btn, mode === "new" && styles.btnActive]}
        />
      </View>
      {mode === "saved" && saved.map((k) => (
        <Pressable
          key={k.id}
          onPress={() => {
            save.reset();
            setDirty(false);
            onChange(k);
            setMode("closed");
          }}
          accessibilityRole="button"
          style={[styles.option, value?.id === k.id && styles.on]}
        >
          <Text>{k.name} <Text variant="small">· {k.datetime_local.slice(0, 10)}</Text></Text>
        </Pressable>
      ))}
      {(mode === "new" || (mode === "edit" && value)) && (
        <BirthForm
          key={`${mode}-${mode === "edit" ? (value?.id ?? "draft") : "new"}-${formNonce}`}
          initial={mode === "edit" ? value ?? undefined : undefined}
          submitLabel="OK"
          requireAuth={false}
          onSubmit={(k) => {
            save.reset();
            setDirty(mode === "edit" && Boolean(k.id));
            onChange(k);
            setMode("closed");
          }}
          onCancel={() => setMode("closed")}
        />
      )}
    </Card>
  );
}

const useStyles = makeStyles((t) => ({
  selectedBox: { gap: spacing.xs },
  valueActions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.xs },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginVertical: spacing.sm },
  btn: { flexGrow: 1, borderWidth: 1, borderColor: "transparent" },
  btnActive: { backgroundColor: t.colors.accentSoft, borderColor: t.colors.accent },
  option: { padding: spacing.md, borderRadius: radius.sm, borderWidth: 1, borderColor: t.colors.line, marginBottom: 6 },
  on: { backgroundColor: t.colors.accentSoft, borderColor: t.colors.accent },
}));
