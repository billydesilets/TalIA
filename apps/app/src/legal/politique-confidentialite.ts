import { LEGAL_VERSION } from "@talai/shared";
import { ENTREPRISE, HEBERGEMENT, RESPONSABLE_PRP } from "./coordonnees";
import type { TexteJuridique } from "./types";

/**
 * Politique de confidentialité de Talia.
 *
 * Rédigée selon la Loi sur la protection des renseignements personnels dans le
 * secteur privé (RLRQ, c. P-39.1, modifiée par la Loi 25), notamment les art. 3.1,
 * 8, 8.1, 8.2, 17, 23, 27 et 28.1, et selon le guide de la Commission d'accès à
 * l'information (CAI) sur les politiques de confidentialité : termes simples et
 * clairs, document distinct des conditions d'utilisation.
 *
 * BROUILLON : à faire relire par un avocat avant le lancement public.
 */
export const politiqueConfidentialite: TexteJuridique = {
  titre: "Politique de confidentialité",
  intro:
    `En vigueur le ${LEGAL_VERSION}. Talia vous aide à monter votre dossier au Tribunal administratif du logement (TAL). ` +
    "Pour ça, on a besoin de certains renseignements sur vous et sur votre logement. Voici, en mots simples, ce qu'on recueille, " +
    "pourquoi, qui peut le voir, et comment vous gardez le contrôle.",
  sections: [
    {
      titre: "Qui est responsable de vos renseignements",
      texte: [
        `Talia est exploitée par ${ENTREPRISE.nomLegal} (« nous »), ${ENTREPRISE.adresse}.`,
        `Notre ${RESPONSABLE_PRP.titre.toLowerCase()} est ${RESPONSABLE_PRP.nom}. ` +
          `Pour toute question, demande ou plainte : ${RESPONSABLE_PRP.courriel}.`,
      ],
    },
    {
      titre: "Ce qu'on recueille",
      texte: [
        "• Votre compte : type de compte (particulier ou entreprise), nom de l'entreprise s'il y a lieu, prénom, nom, téléphone, courriel, mot de passe (enregistré de façon chiffrée, nous ne le voyons jamais) et votre rôle (propriétaire, locataire ou les deux).",
        "• Vos dossiers : les documents que vous téléversez ou photographiez (bail, avis d'augmentation, avis du TAL, reçus, photos, etc.) et les renseignements qu'on en tire : adresse du logement, loyer, dates, noms et coordonnées des parties.",
        "• Vos conversations avec l'assistant Talia : ce que vous écrivez et les réponses données.",
        "• Des renseignements techniques de base nécessaires au fonctionnement et à la sécurité : date de création du compte, jetons de connexion, journaux d'erreurs.",
        "Attention : vos documents contiennent souvent des renseignements sur une autre personne (votre locataire ou votre propriétaire). Téléversez seulement ce qui est utile à votre dossier au TAL.",
        "Nous ne recueillons pas votre position géographique, et nous n'utilisons aucun témoin (cookie) publicitaire ni outil de profilage.",
      ],
    },
    {
      titre: "Pourquoi on les recueille",
      texte: [
        "• Créer et sécuriser votre compte.",
        "• Lire vos documents, préremplir les formulaires officiels du TAL et vous montrer les étapes et les délais de votre dossier.",
        "• Faire fonctionner l'assistant Talia, qui vous donne de l'information sur votre situation.",
        "• Vous envoyer les avis nécessaires au service (ex. sécurité du compte, changement de nos conditions).",
        "• Seulement si vous dites oui : vous envoyer des nouvelles et des conseils par courriel. Vous pouvez changer d'idée en tout temps.",
        "Nous ne vendons pas vos renseignements. Nous ne les utilisons pas pour de la publicité.",
      ],
    },
    {
      titre: "L'intelligence artificielle dans Talia",
      texte: [
        "Pour lire vos documents et répondre à vos questions, Talia envoie le texte et les images nécessaires à un fournisseur d'intelligence artificielle : Anthropic (modèle Claude), situé aux États-Unis.",
        "Selon ses conditions commerciales, Anthropic n'utilise pas ces données pour entraîner ses modèles et les supprime généralement dans un délai de 30 jours.",
        "L'assistant ne prend aucune décision à votre place. Il vous propose de l'information et des étapes, et c'est toujours vous qui vérifiez, corrigez et décidez quoi déposer au TAL.",
      ],
    },
    {
      titre: "Qui peut voir vos renseignements",
      texte: [
        "• Vous, dans votre compte.",
        "• Les membres de notre équipe qui en ont besoin pour vous aider ou pour régler un problème technique, et seulement dans cette mesure.",
        `• Nos fournisseurs de services, qui agissent pour notre compte et sont liés par contrat : hébergement (${HEBERGEMENT}) et intelligence artificielle (Anthropic, États-Unis).`,
        "• Le TAL ou une autre partie, seulement lorsque vous choisissez vous-même de déposer ou d'envoyer un document.",
        "• Une autorité, seulement si la loi nous y oblige.",
      ],
    },
    {
      titre: "Renseignements traités à l'extérieur du Québec",
      texte: [
        "Certains de vos renseignements peuvent être traités à l'extérieur du Québec, notamment aux États-Unis par notre fournisseur d'intelligence artificielle. " +
          "Avant de confier vos renseignements à un fournisseur hors Québec, nous évaluons si leur protection sera adéquate (évaluation des facteurs relatifs à la vie privée) et nous signons une entente écrite avec lui.",
      ],
    },
    {
      titre: "Comment on protège vos renseignements",
      texte: [
        "• Connexions chiffrées (HTTPS) entre l'application et nos serveurs.",
        "• Mots de passe hachés : personne ne peut les lire, pas même nous.",
        "• Accès limité aux seules personnes qui en ont besoin.",
        "• Si un incident touche vos renseignements et risque de vous causer un préjudice sérieux, nous vous avisons, ainsi que la Commission d'accès à l'information, rapidement.",
      ],
    },
    {
      titre: "Combien de temps on les garde",
      texte: [
        "Nous gardons vos renseignements tant que votre compte est actif, puisque vos dossiers au TAL peuvent durer plusieurs mois.",
        "Si vous supprimez votre compte, vos renseignements et vos documents sont détruits. Les copies de sauvegarde sont effacées automatiquement dans les 30 jours suivants.",
        "Un compte inactif pendant 3 ans est supprimé, après un avis par courriel.",
      ],
    },
    {
      titre: "Vos droits",
      texte: [
        "• Accès : savoir quels renseignements on a sur vous et en obtenir une copie.",
        "• Portabilité : recevoir vos renseignements dans un format structuré et courant (bouton « Télécharger mes données »).",
        "• Rectification : corriger un renseignement inexact ou incomplet.",
        "• Retrait du consentement : changer d'idée sur ce que vous avez accepté, quand vous le voulez.",
        "• Suppression : supprimer votre compte et vos renseignements (bouton « Supprimer mon compte »).",
        "• Cessation de diffusion : demander qu'on cesse de diffuser un renseignement vous concernant.",
        `Dans l'application, allez à « Mes données et confidentialité ». Sinon, écrivez à ${RESPONSABLE_PRP.courriel}. Nous répondons dans un délai de 30 jours.`,
      ],
    },
    {
      titre: "Si vous n'êtes pas satisfait",
      texte: [
        `Écrivez d'abord à notre responsable (${RESPONSABLE_PRP.courriel}). On va regarder votre plainte sérieusement et vous répondre.`,
        "Vous pouvez aussi vous adresser à la Commission d'accès à l'information du Québec : www.cai.gouv.qc.ca.",
      ],
    },
    {
      titre: "Changements à cette politique",
      texte: [
        "Si on change cette politique de façon importante, on vous avise dans l'application avant que le changement s'applique et, au besoin, on vous redemande votre accord.",
      ],
    },
  ],
};
