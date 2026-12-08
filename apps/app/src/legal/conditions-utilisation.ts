import { LEGAL_VERSION } from "@talai/shared";
import { ENTREPRISE, RESPONSABLE_PRP } from "./coordonnees";
import type { TexteJuridique } from "./types";

/**
 * Conditions d'utilisation de Talia, avec l'avertissement juridique
 * (information juridique, pas un avis juridique).
 *
 * BROUILLON : à faire relire par un avocat avant le lancement public. Points à
 * valider en priorité : limitation de responsabilité (la Loi sur la protection
 * du consommateur limite ce qu'on peut exclure envers un consommateur),
 * frais d'abonnement s'il y en a, et tribunal compétent.
 */
export const AVERTISSEMENT_COURT =
  "Talia donne de l'information juridique générale, pas un avis juridique. Pour un conseil adapté à votre situation, consultez un avocat ou un notaire.";

export const conditionsUtilisation: TexteJuridique = {
  titre: "Conditions d'utilisation",
  intro:
    `En vigueur le ${LEGAL_VERSION}. Ces conditions forment l'entente entre vous et ${ENTREPRISE.nomLegal}, qui exploite Talia. ` +
    "En créant un compte, vous les acceptez. Notre politique de confidentialité, présentée à part, explique comment on traite vos renseignements.",
  sections: [
    {
      titre: "Avertissement important : de l'information, pas un avis juridique",
      texte: [
        "Talia n'est pas un cabinet d'avocats, et l'assistant Talia n'est ni avocat, ni notaire, ni un représentant du Tribunal administratif du logement (TAL).",
        "Talia vous donne de l'information juridique générale, vous aide à remplir les formulaires officiels du TAL et vous rappelle les étapes et les délais. Ça ne remplace pas l'avis d'un avocat ou d'un notaire sur votre situation précise.",
        "L'intelligence artificielle peut se tromper : mal lire un document, oublier un détail, ou donner une information qui n'est plus à jour. Vérifiez toujours les renseignements, les montants et les dates avant de déposer ou d'envoyer quoi que ce soit.",
        "C'est vous qui décidez de déposer une demande, de la notifier, de vous entendre avec l'autre partie ou d'aller à l'audience. Vous restez responsable de votre dossier et du respect des délais.",
        "Talia n'est pas affiliée au TAL ni au gouvernement du Québec. Les formulaires officiels appartiennent au TAL. En cas de doute, l'information publiée par le TAL (www.tal.gouv.qc.ca) a priorité.",
        "Besoin d'aide gratuite ou à faible coût ? Pensez à l'aide juridique, aux cliniques juridiques, aux comités logement, aux associations de propriétaires, ou au service de conciliation du TAL.",
      ],
    },
    {
      titre: "Votre compte",
      texte: [
        "• Vous devez avoir 18 ans ou plus pour créer un compte.",
        "• Les renseignements que vous donnez doivent être exacts. Gardez votre mot de passe secret : vous êtes responsable de ce qui se fait avec votre compte.",
        "• Si vous agissez pour une entreprise ou pour quelqu'un d'autre, vous confirmez avoir le droit de le faire (par exemple un mandat écrit ou une résolution du conseil d'administration, selon les règles de représentation devant le TAL).",
      ],
    },
    {
      titre: "Ce que vous téléversez",
      texte: [
        "Vos documents restent à vous. Vous nous permettez seulement de les conserver et de les traiter pour vous offrir le service.",
        "Vos documents contiennent souvent des renseignements sur d'autres personnes. Téléversez seulement ce qui est nécessaire à votre dossier, et utilisez ces renseignements seulement pour votre démarche au TAL.",
      ],
    },
    {
      titre: "Utilisation acceptable",
      texte: [
        "Il est interdit d'utiliser Talia pour harceler ou intimider quelqu'un, pour fabriquer de faux documents ou de fausses preuves, pour tromper le TAL, ou pour obtenir les renseignements personnels d'une autre personne sans droit.",
        "Nous pouvons suspendre ou fermer un compte qui ne respecte pas ces règles.",
      ],
    },
    {
      titre: "Disponibilité du service",
      texte: [
        "On fait de notre mieux pour que Talia fonctionne bien et sans interruption, mais on ne peut pas le garantir. Gardez une copie de vos documents importants et ne comptez pas sur Talia comme seul rappel d'un délai.",
      ],
    },
    {
      titre: "Responsabilité",
      texte: [
        "Dans la mesure permise par la loi, nous ne sommes pas responsables des conséquences d'une décision que vous prenez à partir de l'information donnée par Talia, ni d'un délai manqué.",
        "Rien dans ces conditions ne limite les droits que vous accorde la Loi sur la protection du consommateur ou une autre loi qui ne peut pas être écartée par contrat.",
      ],
    },
    {
      titre: "Fermer votre compte",
      texte: [
        "Vous pouvez supprimer votre compte en tout temps dans « Mes données et confidentialité ». Vos renseignements sont alors détruits, comme l'explique notre politique de confidentialité.",
      ],
    },
    {
      titre: "Changements",
      texte: [
        "Si on modifie ces conditions de façon importante, on vous avise dans l'application avant que le changement s'applique. Si vous n'êtes pas d'accord, vous pouvez fermer votre compte.",
      ],
    },
    {
      titre: "Loi applicable et nous joindre",
      texte: [
        "Ces conditions sont régies par les lois du Québec et les lois du Canada qui s'y appliquent.",
        `Questions : ${RESPONSABLE_PRP.courriel} · ${ENTREPRISE.adresse}.`,
      ],
    },
  ],
};
