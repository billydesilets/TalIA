import fs from "node:fs";
import { PDFCheckBox, PDFDocument, PDFDropdown, PDFName, PDFRadioGroup, PDFString, PDFHexString, PDFTextField } from "pdf-lib";

export interface Champ {
  nom: string;
  type: "texte" | "case" | "liste" | "choix" | "autre";
  /** Infobulle du PDF, souvent plus claire que le nom technique. */
  aide?: string;
  options?: string[];
}

function infobulle(champ: { acroField: { dict: { get(n: PDFName): unknown } } }): string | undefined {
  const tu = champ.acroField.dict.get(PDFName.of("TU"));
  if (tu instanceof PDFString || tu instanceof PDFHexString) return tu.decodeText();
  return undefined;
}

export async function listerChamps(fichier: string): Promise<Champ[]> {
  const doc = await PDFDocument.load(fs.readFileSync(fichier));
  return doc
    .getForm()
    .getFields()
    .map((f) => {
      const base = { nom: f.getName(), aide: infobulle(f) };
      if (f instanceof PDFTextField) return { ...base, type: "texte" as const };
      if (f instanceof PDFCheckBox) return { ...base, type: "case" as const };
      if (f instanceof PDFDropdown) return { ...base, type: "liste" as const, options: f.getOptions() };
      if (f instanceof PDFRadioGroup) return { ...base, type: "choix" as const, options: f.getOptions() };
      return { ...base, type: "autre" as const };
    });
}

export interface ResultatRemplissage {
  pdf: Uint8Array;
  remplis: string[];
  /** Champs demandés mais absents du PDF ou de valeur invalide : à montrer à la personne. */
  ignores: { nom: string; raison: string }[];
}

/**
 * Remplit le vrai PDF du TAL. Le formulaire reste modifiable (pas d'aplatissement)
 * pour que la personne relise et corrige avant le dépôt.
 */
export async function remplirFormulaire(
  fichier: string,
  valeurs: Record<string, string | boolean>,
): Promise<ResultatRemplissage> {
  const doc = await PDFDocument.load(fs.readFileSync(fichier));
  const form = doc.getForm();
  const parNom = new Map(form.getFields().map((f) => [f.getName(), f]));
  const remplis: string[] = [];
  const ignores: { nom: string; raison: string }[] = [];

  for (const [nom, valeur] of Object.entries(valeurs)) {
    const champ = parNom.get(nom);
    if (!champ) {
      ignores.push({ nom, raison: "champ absent du formulaire" });
      continue;
    }
    try {
      if (champ instanceof PDFTextField) {
        champ.setText(String(valeur));
      } else if (champ instanceof PDFCheckBox) {
        const coche = valeur === true || ["oui", "true", "x", "1"].includes(String(valeur).toLowerCase());
        if (coche) champ.check();
        else champ.uncheck();
      } else if (champ instanceof PDFDropdown || champ instanceof PDFRadioGroup) {
        champ.select(String(valeur));
      } else {
        ignores.push({ nom, raison: "type de champ non pris en charge" });
        continue;
      }
      remplis.push(nom);
    } catch (e) {
      ignores.push({ nom, raison: e instanceof Error ? e.message : "valeur refusée" });
    }
  }

  return { pdf: await doc.save(), remplis, ignores };
}
