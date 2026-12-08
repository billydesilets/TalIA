import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "./tokens";

/**
 * Case à cocher, jamais cochée d'avance : la Loi 25 et la CAI exigent un geste
 * clair de la personne pour consentir.
 */
export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={styles.row}
    >
      <View style={[styles.box, checked && styles.boxOn]}>{checked ? <Text style={styles.check}>✓</Text> : null}</View>
      <View style={styles.label}>{children}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", marginBottom: spacing(1.5) },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing(1.25),
    marginTop: 1,
    backgroundColor: colors.card,
  },
  boxOn: { backgroundColor: colors.primary },
  check: { color: "#FFFFFF", fontWeight: "800", fontSize: 14, lineHeight: 16 },
  label: { flex: 1 },
});
