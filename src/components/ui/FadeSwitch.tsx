import type { ReactNode } from "react";
import Animated, { FadeIn } from "react-native-reanimated";

/** Cross-fades its children whenever `id` changes (tab content, step changes). */
export function FadeSwitch({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Animated.View key={id} entering={FadeIn.duration(180)}>
      {children}
    </Animated.View>
  );
}
