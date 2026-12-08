import path from "node:path";

/** Dossier `legal/` à la racine du dépôt (formulaires officiels et textes de loi). */
export function legalDir(): string {
  return process.env.LEGAL_DIR ?? path.resolve(__dirname, "../../../../legal");
}
