import fs from "node:fs";
import path from "node:path";
import { legalDir } from "./legal-dir";

/** Un article de loi, avec sa source officielle et la date de la version. */
export interface Article {
  /** Ex. « CCQ-1971 » ou « T-15.01-56.1 ». */
  id: string;
  /** Ex. « Code civil du Québec ». */
  source: string;
  numero: string;
  texte: string;
  url: string;
  /** Date « à jour au » affichée par LégisQuébec pour cette version (AAAA-MM-JJ). */
  a_jour_au: string;
}

/** Lit tous les fichiers JSON de legal/corpus/ (chacun est une liste d'articles). */
export function chargerCorpus(dir = legalDir()): Article[] {
  const dossier = path.join(dir, "corpus");
  if (!fs.existsSync(dossier)) return [];
  return fs
    .readdirSync(dossier)
    .filter((nom) => nom.endsWith(".json"))
    .sort()
    .flatMap((nom) => JSON.parse(fs.readFileSync(path.join(dossier, nom), "utf8")) as Article[]);
}

const MOTS_VIDES = new Set(
  "a au aux avec ce ces dans de des du elle en et il je la le les leur lui ma mais me mes mon ne nos notre nous on ou par pas pour qu que qui sa se ses son sur ta te tes ton tu un une vos votre vous est sont etre avoir peut doit".split(
    " ",
  ),
);

export function normaliser(texte: string): string {
  return texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9.]+/g, " ")
    .trim();
}

function mots(texte: string): string[] {
  return normaliser(texte)
    .split(" ")
    .map((m) => m.replace(/\.+$/, ""))
    .filter((m) => (m.length > 1 || /^\d+$/.test(m)) && !MOTS_VIDES.has(m));
}

/**
 * Recherche par mots-clés : un numéro d'article cité tel quel passe en premier,
 * puis les articles qui partagent le plus de mots rares avec la requête.
 */
export function chercherArticles(corpus: Article[], requete: string, limite = 5): Article[] {
  const termes = mots(requete);
  if (termes.length === 0 || corpus.length === 0) return [];

  const frequence = new Map<string, number>();
  const motsParArticle = corpus.map((a) => new Set(mots(a.texte)));
  for (const ensemble of motsParArticle) {
    for (const m of ensemble) frequence.set(m, (frequence.get(m) ?? 0) + 1);
  }

  const scores = corpus.map((article, i) => {
    let score = 0;
    for (const t of termes) {
      if (article.numero === t) score += 100;
      // Préfixe de 5 lettres : « payer », « paiement » et « paye » se rejoignent assez souvent.
      const racine = t.slice(0, 5);
      for (const m of motsParArticle[i]) {
        if (m === t || (racine.length === 5 && m.startsWith(racine))) {
          score += Math.log(1 + corpus.length / (frequence.get(m) ?? 1));
          break;
        }
      }
    }
    return { article, score };
  });

  return scores
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limite)
    .map((s) => s.article);
}
