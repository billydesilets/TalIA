import fs from "node:fs";
import path from "node:path";
import { legalDir } from "./legal-dir";

/** Un formulaire officiel du TAL, tel que décrit dans legal/formulaires/catalogue.json. */
export interface Formulaire {
  code: string;
  fichier: string;
  nom: string;
  qui: string;
  recours: string[];
  type: string;
  regle?: string;
  page: string;
  local: string;
  champs_remplissables: number;
  autres_fichiers?: string[];
}

export interface Catalogue {
  verifie_le: string;
  base_pdf: string;
  formulaires: Formulaire[];
}

export function chargerCatalogue(dir = legalDir()): Catalogue {
  const brut = fs.readFileSync(path.join(dir, "formulaires", "catalogue.json"), "utf8");
  return JSON.parse(brut) as Catalogue;
}

/** Types de demande connus, dans l'ordre où ils apparaissent au catalogue. */
export function typesDeRecours(cat: Catalogue): string[] {
  return [...new Set(cat.formulaires.flatMap((f) => f.recours))];
}

/**
 * Formulaires à utiliser pour un type de demande : ceux propres à ce recours,
 * puis ceux qui servent à tous les dossiers (liste des pièces, amendement, avis public).
 */
export function formulairesPourRecours(cat: Catalogue, recours: string): Formulaire[] {
  const propres = cat.formulaires.filter((f) => f.recours.includes(recours));
  const communs = cat.formulaires.filter((f) => f.recours.includes("tous") && !propres.includes(f));
  return [...propres, ...communs];
}

export function formulaireParCode(cat: Catalogue, code: string): Formulaire | undefined {
  const cle = code.trim().toUpperCase().replace(/_/g, "-");
  return cat.formulaires.find((f) => f.code.toUpperCase() === cle);
}

export function cheminPdf(f: Formulaire, dir = legalDir()): string {
  return path.join(dir, "formulaires", f.local);
}
