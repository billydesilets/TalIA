import { StyleSheet, Text, View } from "react-native";
import { Redirect, router } from "expo-router";
import { homeRouteFor, useAuth } from "../src/lib/auth-context";
import { Card, PillButton, ScreenContainer, colors, spacing } from "../src/ui";

/**
 * Accueil provisoire. Prochaines étapes du parcours locataire (à construire) :
 * profil personnel, téléversement du bail lu par l'IA, avis d'augmentation,
 * puis bulle de conversation pour monter le dossier au TAL.
 */
export default function AccueilScreen() {
  const { user, logout } = useAuth();
  if (!user || user.roles.length === 0) return <Redirect href={homeRouteFor(user)} />;

  const isLocataire = user.roles.includes("locataire");
  const isProprietaire = user.roles.includes("proprietaire");

  return (
    <ScreenContainer>
      <Text style={styles.title}>Ton espace</Text>
      {isLocataire ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Espace locataire</Text>
          <Text style={styles.cardText}>Bientôt : ton profil, ton bail, ton avis d'augmentation et l'assistant TAL.</Text>
        </Card>
      ) : null}
      {isProprietaire ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Espace propriétaire</Text>
          <Text style={styles.cardText}>Bientôt : tes logements et tes dossiers.</Text>
        </Card>
      ) : null}
      <View style={{ marginTop: spacing(3), gap: spacing(1.5) }}>
        <PillButton label="Mes données et confidentialité" variant="secondary" onPress={() => router.push("/mes-donnees")} />
        <PillButton
          label="Se déconnecter"
          variant="secondary"
          onPress={async () => {
            await logout();
            router.replace("/connexion");
          }}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: "700", color: colors.navy, marginBottom: spacing(3) },
  card: { marginBottom: spacing(2) },
  cardTitle: { fontSize: 18, fontWeight: "700", color: colors.navy, marginBottom: spacing(0.5) },
  cardText: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
});
