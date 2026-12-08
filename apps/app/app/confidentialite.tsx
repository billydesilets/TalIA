import { politiqueConfidentialite } from "../src/legal";
import { LegalPage } from "../src/ui";

/** Accessible sans compte : la politique doit être publique (Loi 25, art. 8.2). */
export default function ConfidentialiteScreen() {
  return <LegalPage doc={politiqueConfidentialite} />;
}
