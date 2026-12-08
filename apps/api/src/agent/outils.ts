import { randomUUID } from "node:crypto";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod/v4";
import { cheminPdf, formulaireParCode, formulairesPourRecours, typesDeRecours, type Catalogue } from "./catalogue";
import { chercherArticles, type Article } from "./corpus";
import { listerChamps, remplirFormulaire } from "./pdf";
import { creerMandat, creerRecuPaiement, creerResolution } from "./recu";

export interface FichierGenere {
  id: string;
  code: string;
  nomFichier: string;
  pdf: Uint8Array;
  remplis: string[];
  ignores: { nom: string; raison: string }[];
}

export interface ContexteOutils {
  catalogue: Catalogue;
  corpus: Article[];
  legalDir: string;
  /** Reçoit chaque formulaire rempli pendant la conversation. */
  surFichier: (f: FichierGenere) => void;
}

export function ajouterJours(dateIso: string, jours = 0, mois = 0): string {
  const [a, m, j] = dateIso.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1, j));
  if (Number.isNaN(d.getTime())) throw new Error("Date invalide, format attendu AAAA-MM-JJ.");
  if (mois) {
    const jourVoulu = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + mois);
    const dernier = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(jourVoulu, dernier));
  }
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

export function creerOutils(ctx: ContexteOutils) {
  const recours = typesDeRecours(ctx.catalogue);

  const chercher = betaZodTool({
    name: "chercher_articles",
    description:
      "Cherche dans la base juridique officielle (Code civil du Québec, Loi sur le TAL, règlements et guides officiels du TAL). " +
      "Renvoie le texte exact des articles, leur source, leur lien et leur date de version. " +
      "À appeler avant toute affirmation juridique. On peut chercher un numéro d'article (ex. « 1971 ») ou des mots (ex. « retard loyer résiliation »).",
    inputSchema: z.object({
      requete: z.string().describe("Numéro d'article ou mots-clés en français"),
      limite: z.number().int().min(1).max(10).optional(),
    }),
    run: async ({ requete, limite }) => {
      if (ctx.corpus.length === 0) {
        return "La base juridique est vide pour le moment : aucun article ne peut être cité. Dis-le à la personne et oriente-la vers le TAL.";
      }
      const trouves = chercherArticles(ctx.corpus, requete, limite ?? 5);
      if (trouves.length === 0) return "Aucun article trouvé pour cette recherche.";
      return JSON.stringify(trouves);
    },
  });

  const formulaires = betaZodTool({
    name: "formulaires_pour_recours",
    description:
      "Donne les formulaires officiels du TAL à utiliser pour un type de demande, avec qui les dépose et leurs règles.",
    inputSchema: z.object({
      recours: z.enum(recours as [string, ...string[]]).describe("Type de demande"),
    }),
    run: async ({ recours: r }) =>
      JSON.stringify(
        formulairesPourRecours(ctx.catalogue, r).map(({ code, nom, qui, type, regle, page }) => ({
          code,
          nom,
          qui,
          type,
          regle,
          page,
        })),
      ),
  });

  const champs = betaZodTool({
    name: "champs_formulaire",
    description:
      "Liste les champs remplissables du vrai PDF d'un formulaire du TAL (nom exact, type, infobulle). À appeler avant remplir_formulaire.",
    inputSchema: z.object({ code: z.string().describe("Code du formulaire, ex. TAL-065") }),
    run: async ({ code }) => {
      const f = formulaireParCode(ctx.catalogue, code);
      if (!f) return `Formulaire inconnu : ${code}.`;
      return JSON.stringify(await listerChamps(cheminPdf(f, ctx.legalDir)));
    },
  });

  const remplir = betaZodTool({
    name: "remplir_formulaire",
    description:
      "Remplit le vrai PDF du TAL avec les données du dossier. N'utilise que des valeurs fournies par la personne ou lues dans ses documents, " +
      "jamais inventées. Les cases à cocher prennent true ou false. Le PDF reste modifiable pour que la personne le relise.",
    inputSchema: z.object({
      code: z.string().describe("Code du formulaire, ex. TAL-065"),
      valeurs: z
        .record(z.string(), z.union([z.string(), z.boolean()]))
        .describe("Nom exact du champ (voir champs_formulaire) → valeur"),
    }),
    run: async ({ code, valeurs }) => {
      const f = formulaireParCode(ctx.catalogue, code);
      if (!f) return `Formulaire inconnu : ${code}.`;
      const res = await remplirFormulaire(cheminPdf(f, ctx.legalDir), valeurs);
      const id = randomUUID();
      ctx.surFichier({ id, code: f.code, nomFichier: `${f.code}-rempli.pdf`, ...res });
      return JSON.stringify({ fichier: id, remplis: res.remplis.length, ignores: res.ignores });
    },
  });

  const date = betaZodTool({
    name: "calculer_date",
    description:
      "Calcule une date exacte à partir d'une date de départ et d'un délai (en jours et/ou en mois). " +
      "Le délai lui-même doit venir d'un article trouvé avec chercher_articles ou d'une règle du catalogue.",
    inputSchema: z.object({
      depart: z.string().describe("Date de départ, AAAA-MM-JJ"),
      jours: z.number().int().optional(),
      mois: z.number().int().optional(),
    }),
    run: async ({ depart, jours, mois }) => ajouterJours(depart, jours ?? 0, mois ?? 0),
  });

  const recu = betaZodTool({
    name: "creer_recu_paiement",
    description:
      "Crée un reçu de paiement en PDF, à faire signer par la personne qui a reçu l'argent (montant, date, objet, signatures). " +
      "Ce n'est pas un formulaire du TAL : c'est la preuve écrite qu'une somme a été payée, par exemple un loyer en retard réglé avant l'audience. " +
      "Toutes les valeurs viennent de la personne; demande celles qui manquent.",
    inputSchema: z.object({
      payeur: z.string().describe("Nom de la personne qui a payé"),
      beneficiaire: z.string().describe("Nom de la personne qui a reçu l'argent"),
      adresseLogement: z.string(),
      montant: z.string().describe("Ex. « 2 800,00 $ »"),
      datePaiement: z.string().describe("Date du paiement, ex. « 2026-12-05 »"),
      modePaiement: z.string().describe("Ex. virement Interac, chèque no 123, comptant"),
      objet: z.string().describe("Ce que le paiement couvre, ex. loyers de novembre et décembre 2026, intérêts et frais"),
      numeroDossierTal: z.string().optional(),
    }),
    run: async (infos) => {
      const pdf = await creerRecuPaiement(infos);
      const id = randomUUID();
      ctx.surFichier({ id, code: "RECU", nomFichier: "recu-de-paiement.pdf", pdf, remplis: [], ignores: [] });
      return JSON.stringify({ fichier: id });
    },
  });

  const mandat = betaZodTool({
    name: "creer_mandat",
    description:
      "Crée un mandat de représentation écrit en PDF, pour qu'une personne physique se fasse représenter au TAL par quelqu'un qui n'est pas avocat. " +
      "Pas pour une compagnie (utilise creer_resolution). Avant d'appeler, demande une question à la fois : qui est représenté, par qui, son lien, l'adresse du logement, le numéro de dossier et pour quoi. Toutes les valeurs viennent de la personne.",
    inputSchema: z.object({
      mandant: z.string().describe("Nom de la personne représentée"),
      mandataire: z.string().describe("Nom de la personne qui la représentera"),
      lien: z.string().optional().describe("Lien avec la personne, ex. conjoint, gestionnaire"),
      adresseLogement: z.string(),
      numeroDossierTal: z.string().optional(),
      portee: z.string().describe("Ex. l'audience du 15 janvier 2027, ou toutes les étapes du dossier"),
    }),
    run: async (infos) => {
      const pdf = await creerMandat(infos);
      const id = randomUUID();
      ctx.surFichier({ id, code: "MANDAT", nomFichier: "mandat-de-representation.pdf", pdf, remplis: [], ignores: [] });
      return JSON.stringify({ fichier: id });
    },
  });

  const resolution = betaZodTool({
    name: "creer_resolution",
    description:
      "Crée en PDF la résolution du conseil d'administration qui autorise une personne à représenter une compagnie au TAL, prête à signer par chaque administrateur. " +
      "À utiliser quand le représentant n'est ni un dirigeant ni un avocat. Avant d'appeler, demande une question à la fois : le nom exact de la compagnie, " +
      "son NEQ (facultatif), la date d'adoption, les administrateurs avec leur rôle, le représentant et sa fonction, l'adresse du logement, le numéro de dossier et pour quoi il représente.",
    inputSchema: z.object({
      compagnie: z.string(),
      neq: z.string().optional(),
      dateAdoption: z.string(),
      lieu: z.string().optional(),
      administrateurs: z
        .array(z.object({ nom: z.string(), role: z.string().describe("Ex. président, secrétaire") }))
        .min(1),
      representant: z.string(),
      fonctionRepresentant: z.string().optional(),
      adresseLogement: z.string(),
      numeroDossierTal: z.string().optional(),
      portee: z.string().describe("Ex. l'audience du 15 janvier 2027, ou toutes les étapes du dossier"),
    }),
    run: async (infos) => {
      const pdf = await creerResolution(infos);
      const id = randomUUID();
      ctx.surFichier({ id, code: "RESOLUTION", nomFichier: "resolution-conseil-administration.pdf", pdf, remplis: [], ignores: [] });
      return JSON.stringify({ fichier: id });
    },
  });

  return [chercher, formulaires, champs, remplir, date, recu, mandat, resolution];
}
