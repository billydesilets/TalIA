import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import type { TexteJuridique } from "../legal/types";
import { Card } from "./Card";
import { PillButton } from "./PillButton";
import { ScreenContainer } from "./ScreenContainer";
import { colors, spacing } from "./tokens";

/** Affiche un texte juridique (politique, conditions) en sections lisibles sur téléphone. */
export function LegalPage({ doc }: { doc: TexteJuridique }) {
  return (
    <ScreenContainer>
      <View style={styles.wrap}>
        <Text style={styles.title} accessibilityRole="header">
          {doc.titre}
        </Text>
        <Text style={styles.intro}>{doc.intro}</Text>
        {doc.sections.map((s) => (
          <Card key={s.titre} style={styles.card}>
            <Text style={styles.h2} accessibilityRole="header">
              {s.titre}
            </Text>
            {s.texte.map((p, i) =>
              p.startsWith("• ") ? (
                <View key={i} style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={[styles.p, styles.bulletText]}>{p.slice(2)}</Text>
                </View>
              ) : (
                <Text key={i} style={styles.p}>
                  {p}
                </Text>
              ),
            )}
          </Card>
        ))}
        <PillButton label="Retour" variant="secondary" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: 720, width: "100%", alignSelf: "center", paddingVertical: spacing(2) },
  title: { fontSize: 26, fontWeight: "700", color: colors.navy, marginBottom: spacing(1) },
  intro: { fontSize: 15, color: colors.textMuted, lineHeight: 22, marginBottom: spacing(2.5) },
  card: { marginBottom: spacing(2) },
  h2: { fontSize: 17, fontWeight: "700", color: colors.navy, marginBottom: spacing(1) },
  p: { fontSize: 15, color: colors.text, lineHeight: 22, marginBottom: spacing(1) },
  bulletRow: { flexDirection: "row" },
  bullet: { fontSize: 15, color: colors.primary, width: spacing(2), lineHeight: 22 },
  bulletText: { flex: 1 },
});
