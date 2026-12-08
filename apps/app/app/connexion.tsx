import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { ApiError } from "../src/lib/api-client";
import { homeRouteFor, useAuth } from "../src/lib/auth-context";
import { PillButton, ScreenContainer, TextField, colors, spacing } from "../src/ui";

export default function ConnexionScreen() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) router.replace(homeRouteFor(user));
  }, [user]);

  async function handleLogin() {
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de se connecter. Réessayez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenContainer>
      <View style={styles.center}>
        <Text style={styles.brand}>TALAI</Text>
        <Text style={styles.title}>Bienvenue</Text>
        <Text style={styles.subtitle}>
          Ouvrez et suivez vos dossiers au Tribunal administratif du logement, sans paperasse.
        </Text>
        <TextField label="Courriel" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="vous@exemple.com" />
        <TextField label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PillButton label="Se connecter" onPress={handleLogin} loading={loading} disabled={!email || !password} />
        <View style={styles.footer}>
          <Text style={styles.footerText}>Nouveau sur TALAI ? </Text>
          <Link href="/inscription">
            <Text style={styles.link}>Créer un compte</Text>
          </Link>
        </View>
        <View style={styles.legal}>
          <Link href="/confidentialite">
            <Text style={styles.legalLink}>Confidentialité</Text>
          </Link>
          <Text style={styles.legalSep}> · </Text>
          <Link href="/conditions">
            <Text style={styles.legalLink}>Conditions d'utilisation</Text>
          </Link>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", maxWidth: 420, width: "100%", alignSelf: "center" },
  brand: { fontSize: 36, fontWeight: "800", color: colors.primary, textAlign: "center", marginBottom: spacing(4) },
  title: { fontSize: 24, fontWeight: "700", color: colors.navy, marginBottom: spacing(1) },
  subtitle: { fontSize: 16, color: colors.textMuted, marginBottom: spacing(3), lineHeight: 22 },
  error: { color: colors.danger, marginBottom: spacing(2) },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing(3) },
  footerText: { color: colors.textMuted },
  link: { color: colors.primary, fontWeight: "700" },
  legal: { flexDirection: "row", justifyContent: "center", marginTop: spacing(4) },
  legalLink: { color: colors.textMuted, fontSize: 13, textDecorationLine: "underline" },
  legalSep: { color: colors.textMuted, fontSize: 13 },
});
