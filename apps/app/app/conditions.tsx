import { conditionsUtilisation } from "../src/legal";
import { LegalPage } from "../src/ui";

/** Conditions d'utilisation et avertissement juridique. Accessible sans compte. */
export default function ConditionsScreen() {
  return <LegalPage doc={conditionsUtilisation} />;
}
