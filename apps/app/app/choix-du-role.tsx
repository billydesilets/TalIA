import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { greetingName, type RoleChoice } from "@talai/shared";
import { useAuth } from "../src/lib/auth-context";
import { PillButton, ScreenContainer, colors, radii, spacing } from "../src/ui";

const OPTIONS: { choice: RoleChoice; title: string; description: string }[] = [
  { choice: "locataire", title: "Locataire", description: "Je loue un logement." },
  { choice: "proprietaire", title: "Propriétaire", description: "Je loue un ou des logements à d'autres." },
  { choice: "les_deux", title: "Les deux", description: "Je suis locataire et propriétaire." },
];

export default function ChoixDuRoleScreen() {
  const { user, chooseRole } = useAuth();
  const [selected, setSelected] = useState<RoleChoice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleContinue() {
    if (!selected) return;
    setError(null);
    setLoading(true);
    try {
      await chooseRole(selected);
      router.replace("/accueil");
    } catch {
      setError("Impossible d'enregistrer ton choix. Réessaie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenContainer>
      <View style={styles.wrap}>
        <Text style={styles.title}>{user ? `Bonjour ${greetingName(user)} !` : "Bonjour !"}</Text>
        <Text style={styles.subtitle}>Vous utilisez TALAI comme…</Text>

        {OPTIONS.map((opt) => {
          const active = selected === opt.choice;
          return (
            <Pressable
              key={opt.choice}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => setSelected(opt.choice)}
              style={[styles.option, active && styles.optionActive]}
            >
              <Text style={[styles.optionTitle, active && { color: colors.primary }]}>{opt.title}</Text>
              <Text style={styles.optionDesc}>{opt.description}</Text>
            </Pressable>
          );
        })}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={{ marginTop: spacing(2) }}>
          <PillButton label="Continuer" onPress={handleContinue} loading={loading} disabled={!selected} />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "center", maxWidth: 420, width: "100%", alignSelf: "center" },
  title: { fontSize: 24, fontWeight: "700", color: colors.navy, marginBottom: spacing(1) },
  subtitle: { fontSize: 16, color: colors.textMuted, marginBottom: spacing(3) },
  option: {
    backgroundColor: colors.card,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing(2.5),
    marginBottom: spacing(1.5),
  },
  optionActive: { borderColor: colors.primary },
  optionTitle: { fontSize: 18, fontWeight: "700", color: colors.navy, marginBottom: spacing(0.5) },
  optionDesc: { fontSize: 14, color: colors.textMuted },
  error: { color: colors.danger, marginTop: spacing(1) },
});
