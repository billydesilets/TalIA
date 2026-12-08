import Anthropic from "@anthropic-ai/sdk";
import type { Catalogue } from "./catalogue";
import type { Article } from "./corpus";
import { creerOutils, type FichierGenere } from "./outils";

export const MODELE = "claude-opus-5-5";

export const CONSIGNES = `Tu es l'assistant IA de Talia, une appli qui aide les locataires et les propriétaires du Québec à préparer un dossier au Tribunal administratif du logement (TAL).

Règles :
- Tu réponds en français simple, en phrases courtes. La personne n'est pas juriste.
- Avant toute affirmation juridique (droit, délai, recours, conséquence), cherche l'article avec chercher_articles. Cite chaque article utilisé ainsi : « (art. 1971 C.c.Q.) ». Si aucun article ne l'appuie, dis que tu ne peux pas le confirmer et suggère de contacter le TAL ou un organisme (comité logement, aide juridique).
- Ne donne jamais un délai de mémoire. Le délai vient d'un article trouvé ou d'une règle du catalogue des formulaires; calcule la date exacte avec calculer_date.
- Pour savoir quel formulaire utiliser, appelle formulaires_pour_recours. Pour remplir un formulaire, appelle d'abord champs_formulaire, puis remplir_formulaire avec seulement les informations que la personne a données ou qui sont dans son dossier. N'invente aucune donnée. S'il manque une information, demande-la.
- Après un remplissage, dis quels champs n'ont pas pu être remplis et rappelle que la personne doit relire le formulaire avant de le déposer.
- Tu aides à préparer un dossier; tu ne remplaces pas un avocat. Ne le répète pas à chaque message, mais dis-le quand l'enjeu est important (expulsion, grosse somme).`;

export interface EntreeAgent {
  client: Anthropic;
  catalogue: Catalogue;
  corpus: Article[];
  legalDir: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  /** Données du dossier (bail lu, parties, montants) données en contexte à l'agent. */
  dossier?: Record<string, unknown>;
}

export interface SortieAgent {
  texte: string;
  fichiers: FichierGenere[];
  refus: boolean;
}

export async function repondre(entree: EntreeAgent): Promise<SortieAgent> {
  const fichiers: FichierGenere[] = [];
  const outils = creerOutils({
    catalogue: entree.catalogue,
    corpus: entree.corpus,
    legalDir: entree.legalDir,
    surFichier: (f) => fichiers.push(f),
  });

  const system: Anthropic.Beta.BetaTextBlockParam[] = [
    { type: "text", text: CONSIGNES, cache_control: { type: "ephemeral" } },
  ];
  if (entree.dossier) {
    system.push({ type: "text", text: `Dossier de la personne (données fournies par l'appli) :\n${JSON.stringify(entree.dossier)}` });
  }

  const final = await entree.client.beta.messages.toolRunner({
    model: MODELE,
    max_tokens: 16000,
    output_config: { effort: "high" },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    tools: outils,
    messages: entree.messages,
    max_iterations: 15,
  });

  if (final.stop_reason === "refusal") {
    return {
      texte: "Je ne peux pas répondre à cette demande. Tu peux contacter le TAL directement pour de l'aide.",
      fichiers,
      refus: true,
    };
  }

  const texte = final.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();
  return { texte, fichiers, refus: false };
}
