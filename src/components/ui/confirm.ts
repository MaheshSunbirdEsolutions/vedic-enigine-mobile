import { Alert, Platform } from "react-native";

/** Cross-platform yes/no confirm (Alert has no buttons on web). Pass `body` for multi-line messages so Android does not clip the title. */
export function confirmAsync(title: string, okLabel: string, cancelLabel: string, body?: string): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(globalThis.confirm?.(body ? `${title}\n\n${body}` : title) ?? true);
  }
  return new Promise((resolve) =>
    Alert.alert(title, body, [
      { text: cancelLabel, style: "cancel", onPress: () => resolve(false) },
      { text: okLabel, style: "destructive", onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) }),
  );
}
