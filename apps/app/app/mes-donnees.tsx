import { useState } from "react";
import { Platform, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { Link, Redirect, router } from "expo-router";
import { ApiError, me as meApi } from "../src/lib/api-client";
import { useAuth } from "../src/lib/auth-context";
import { RESPONSABLE_PRP } from "../src/legal";
import { Card, PillButton, ScreenContainer, TextField, colors, radii, spacing } from "../src/ui";

function dateFr(iso: string) {
  return new Date(iso).toLocaleDateString("fr-CA", { year: "numeric", month: "long", day: "numeric" });
}

/**
 * « Mes données et confidentialité » : les droits de la Loi 25 en libre-service.
 * Accès et portabilité (télécharger), retrait du consentement, suppression du compte.
 */
export default function MesDonneesScreen() {
  const { user, setNewsletter, deleteAccount } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!user) return <Redirect href="/connexion" />;

  async function changeNewsletter(value: boolean) {
    setBusy("newsletter");
    setMessage(null);
    try {
      await setNewsletter(value);
      setMessage(value ? "C'est noté : vous recevrez nos nouvelles." : "C'est noté : vous ne recevrez plus nos nouvelles.");
    } finally {
      setBusy(null);
    }
  }

  async function telecharger() {
    setBusy("export");
    setMessage(null);
    try {
      const json = JSON.stringify(await meApi.exportData(), null, 2);
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "mes-donnees-talia.json";
        a.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ title: "Mes données Talia", message: json });
      }
    } catch {
      setMessage("Le téléchargement n'a pas fonctionné. Réessayez.");
    } finally {
      setBusy(null);
    }
  }

  async function supprimer() {
    setBusy("delete");
    setError(null);
    try {
      await deleteAccount(password);
      router.replace("/connexion");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de supprimer le compte. Réessayez.");
    } finally {
      setBusy(null);
    }
  }

  const on = user.consents.newsletter;

  return (
    <ScreenContainer>
      <View style={styles.wrap}>
        <Text style={styles.title}>Mes données et confidentialité</Text>
        <Text style={styles.intro}>Vos renseignements vous appartiennent. Ici, vous gardez le contrôle.</Text>

        <Card style={styles.card}>
          <Text style={styles.h2}>Ce que vous avez accepté</Text>
          <Text style={styles.p}>
            Conditions d'utilisation et politique de confidentialité acceptées le {dateFr(user.consents.termsAcceptedAt)}.
          </Text>
          <View style={styles.links}>
            <Link href="/conditions">
              <Text style={styles.link}>Conditions d'utilisation</Text>
            </Link>
            <Link href="/confidentialite">
              <Text style={styles.link}>Politique de confidentialité</Text>
            </Link>
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.h2}>Nouvelles et conseils par courriel</Text>
          <Text style={styles.p}>Facultatif. Les avis importants sur votre compte et vos dossiers vous sont envoyés de toute façon.</Text>
          <View style={styles.segment}>
            {[
              { value: true, label: "Oui, je veux" },
              { value: false, label: "Non merci" },
            ].map((o) => (
              <Pressable
                key={o.label}
                accessibilityRole="radio"
                accessibilityState={{ selected: on === o.value }}
                disabled={busy === "newsletter"}
                onPress={() => changeNewsletter(o.value)}
                style={[styles.segItem, on === o.value && styles.segItemActive]}
              >
                <Text style={styles.segText}>{o.label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.h2}>Télécharger mes données</Text>
          <Text style={styles.p}>Recevez une copie de vos renseignements dans un fichier que vous pouvez garder ou transférer.</Text>
          <PillButton label="Télécharger mes données" variant="secondary" onPress={telecharger} loading={busy === "export"} />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.h2}>Corriger un renseignement ou poser une question</Text>
          <Text style={styles.p}>
            Écrivez à notre {RESPONSABLE_PRP.titre.toLowerCase()} : {RESPONSABLE_PRP.courriel}. Réponse dans un délai de 30 jours.
          </Text>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.h2}>Supprimer mon compte</Text>
          <Text style={styles.p}>
            Votre compte, vos dossiers et vos documents seront détruits. Pensez à télécharger ce que vous voulez garder avant.
          </Text>
          {confirmDelete ? (
            <>
              <TextField label="Entrez votre mot de passe pour confirmer" value={password} onChangeText={setPassword} secureTextEntry />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <View style={{ gap: spacing(1) }}>
                <PillButton label="Supprimer définitivement" variant="danger" onPress={supprimer} loading={busy === "delete"} disabled={!password} />
                <PillButton label="Annuler" variant="secondary" onPress={() => setConfirmDelete(false)} />
              </View>
            </>
          ) : (
            <PillButton label="Supprimer mon compte" variant="danger" onPress={() => setConfirmDelete(true)} />
          )}
        </Card>

        {message ? <Text style={styles.message}>{message}</Text> : null}
        <PillButton label="Retour" variant="secondary" onPress={() => (router.canGoBack() ? router.back() : router.replace("/accueil"))} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  wrap: { maxWidth: 560, width: "100%", alignSelf: "center", paddingVertical: spacing(2) },
  title: { fontSize: 24, fontWeight: "700", color: colors.navy, marginBottom: spacing(1) },
  intro: { fontSize: 15, color: colors.textMuted, marginBottom: spacing(2.5) },
  card: { marginBottom: spacing(2) },
  h2: { fontSize: 17, fontWeight: "700", color: colors.navy, marginBottom: spacing(1) },
  p: { fontSize: 14, color: colors.text, lineHeight: 20, marginBottom: spacing(1.5) },
  links: { gap: spacing(1) },
  link: { color: colors.primary, fontWeight: "700" },
  segment: { flexDirection: "row", backgroundColor: colors.border, borderRadius: radii.pill, padding: 4 },
  segItem: { flex: 1, alignItems: "center", paddingVertical: spacing(1.25), borderRadius: radii.pill },
  segItemActive: { backgroundColor: colors.card },
  segText: { fontSize: 15, fontWeight: "600", color: colors.navy },
  error: { color: colors.danger, marginBottom: spacing(1.5) },
  message: { color: colors.success, marginBottom: spacing(2), textAlign: "center" },
});
