import { StyleSheet, Text, View } from "react-native";
import { Link } from "expo-router";
import { AVERTISSEMENT_COURT } from "../legal/conditions-utilisation";
import { colors, radii, spacing } from "./tokens";

/**
 * Rappel à afficher au-dessus de l'assistant Talia et sur les écrans qui
 * préparent un formulaire : de l'information juridique, pas un avis juridique.
 */
export function AvertissementIA() {
  return (
    <View style={styles.box} accessibilityRole="text">
      <Text style={styles.text}>
        {AVERTISSEMENT_COURT}{" "}
        <Link href="/conditions">
          <Text style={styles.link}>En savoir plus</Text>
        </Link>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: "#FFF7E6", borderRadius: radii.input, padding: spacing(1.5), marginBottom: spacing(2) },
  text: { fontSize: 13, color: colors.navy, lineHeight: 18 },
  link: { color: colors.primary, fontWeight: "700" },
});
