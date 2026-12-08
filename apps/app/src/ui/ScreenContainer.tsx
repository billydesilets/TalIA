import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { colors, spacing } from "./tokens";

/**
 * Every screen's outer wrapper — keeps side/vertical padding and background
 * consistent app-wide, per the "shortest path, no unexplained clutter" rule.
 */
export function ScreenContainer({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const Wrapper = scroll ? ScrollView : View;
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Wrapper
        style={styles.flex}
        contentContainerStyle={scroll ? styles.scrollContent : styles.content}
      >
        {children}
      </Wrapper>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.backgroundPale },
  content: { flex: 1, padding: spacing(3) },
  scrollContent: { flexGrow: 1, padding: spacing(3) },
});
