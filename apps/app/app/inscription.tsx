import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import type { AccountType } from "@talai/shared";
import { ApiError } from "../src/lib/api-client";
import { useAuth } from "../src/lib/auth-context";
import { PillButton, ScreenContainer, TextField, colors, radii, spacing } from "../src/ui";

export default function InscriptionScreen() {
  const { register } = useAuth();
  const [accountType, setAccountType] = useState<AccountType>("particulier");
  const [companyName, setCompanyName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEntreprise = accountType === "entreprise";
  const complete =
    !!firstName.trim() && !!lastName.trim() && !!phone.trim() && !!email.trim() && password.length >= 8 && (!isEntreprise || !!companyName.trim());

  async function handleSubmit() {
    setError(null);
    setLoading(true);
    try {
      await register({ accountType, companyName: isEntreprise ? companyName : undefined, firstName, lastName, phone, email, password });
      router.replace("/choix-du-role");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de créer le compte. Réessayez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenContainer>
      <View style={styles.wrap}>
        <Text style={styles.title}>Créer votre compte</Text>

        <View style={styles.segment}>
          {(["particulier", "entreprise"] as const).map((t) => (
            <Pressable
              key={t}
              accessibilityRole="radio"
              accessibilityState={{ selected: accountType === t }}
              onPress={() => setAccountType(t)}
              style={[styles.segItem, accountType === t && styles.segItemActive]}
            >
              <Text style={styles.segText}>{t === "particulier" ? "Particulier" : "Entreprise"}</Text>
            </Pressable>
          ))}
        </View>

        {isEntreprise ? (
          <TextField label="Nom de l'entreprise" value={companyName} onChangeText={setCompanyName} autoCapitalize="words" placeholder="Ex. Gestion Immobilière ABC inc." />
        ) : null}
        <TextField label={isEntreprise ? "Prénom du responsable" : "Prénom"} value={firstName} onChangeText={setFirstName} autoCapitalize="words" />
        <TextField label={isEntreprise ? "Nom du responsable" : "Nom de famille"} value={lastName} onChangeText={setLastName} autoCapitalize="words" />
        <TextField label="Téléphone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="819 555-0100" />
        <TextField label="Courriel" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="vous@exemple.com" />
        <TextField label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry placeholder="8 caractères ou plus" />

        <Text style={styles.note}>Ces informations servent à remplir vos formulaires du TAL. Vous ne les entrez qu'une fois.</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PillButton label="Continuer" onPress={handleSubmit} loading={loading} disabled={!complete} />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Déjà un compte ? </Text>
          <Link href="/connexion">
            <Text style={styles.link}>Se connecter</Text>
          </Link>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: 420, width: "100%", alignSelf: "center", paddingVertical: spacing(2) },
  title: { fontSize: 24, fontWeight: "700", color: colors.navy, marginBottom: spacing(2) },
  segment: { flexDirection: "row", backgroundColor: colors.border, borderRadius: radii.pill, padding: 4, marginBottom: spacing(2.5) },
  segItem: { flex: 1, alignItems: "center", paddingVertical: spacing(1.25), borderRadius: radii.pill },
  segItemActive: { backgroundColor: colors.card },
  segText: { fontSize: 15, fontWeight: "600", color: colors.navy },
  note: { fontSize: 13, color: colors.textMuted, marginBottom: spacing(2), lineHeight: 18 },
  error: { color: colors.danger, marginBottom: spacing(2) },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing(3) },
  footerText: { color: colors.textMuted },
  link: { color: colors.primary, fontWeight: "700" },
});
