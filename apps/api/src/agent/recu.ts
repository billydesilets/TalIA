import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

/** Ce que la personne a payé, pour le reçu que l'autre partie signe. Rien n'est deviné : tout vient de la personne. */
export interface InfosRecu {
  payeur: string;
  beneficiaire: string;
  adresseLogement: string;
  montant: string;
  datePaiement: string;
  modePaiement: string;
  /** Ex. « Loyers de novembre et décembre 2026, intérêts et frais ». */
  objet: string;
  numeroDossierTal?: string;
}

interface DocumentSimple {
  titre: string;
  sousTitre: string;
  champs: [string, string][];
  declaration: string;
  signataires: string[];
  /** Lignes de signature : « Signature de X » par défaut, ou un libellé complet. */
  libelleSignature?: (nom: string) => string;
}

/** Document d'une page : titre, champs, déclaration, lignes de signature et de date. */
async function documentSimple(d: DocumentSimple): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(d.titre);
  let page = doc.addPage([612, 792]);
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const gras = await doc.embedFont(StandardFonts.HelveticaBold);
  const encre = rgb(0.06, 0.09, 0.16);
  const gris = rgb(0.38, 0.42, 0.5);
  let y = 720;

  const texte = (t: string, x: number, taille = 11, police = normal, couleur = encre) => {
    page.drawText(t, { x, y, size: taille, font: police, color: couleur });
  };
  const lignes = (t: string, largeur: number) => {
    const res: string[] = [];
    let courante = "";
    for (const m of t.split(/\s+/)) {
      const essai = courante ? `${courante} ${m}` : m;
      if (normal.widthOfTextAtSize(essai, 11) > largeur && courante) {
        res.push(courante);
        courante = m;
      } else courante = essai;
    }
    if (courante) res.push(courante);
    return res;
  };

  texte(d.titre, 64, 22, gras);
  y -= 22;
  texte(d.sousTitre, 64, 10, normal, gris);
  y -= 36;

  for (const [etiquette, valeur] of d.champs) {
    texte(etiquette, 64, 10, gras, gris);
    for (const l of lignes(valeur, 340)) {
      texte(l, 208);
      y -= 16;
    }
    y -= 8;
  }

  y -= 12;
  for (const l of lignes(d.declaration, 484)) {
    texte(l, 64);
    y -= 16;
  }

  for (const nom of d.signataires) {
    if (y < 150) {
      page = doc.addPage([612, 792]);
      y = 740;
    }
    y -= 56;
    page.drawLine({ start: { x: 64, y }, end: { x: 330, y }, thickness: 0.8, color: encre });
    page.drawLine({ start: { x: 380, y }, end: { x: 548, y }, thickness: 0.8, color: encre });
    y -= 14;
    texte(d.libelleSignature ? d.libelleSignature(nom) : `Signature de ${nom}`, 64, 9, normal, gris);
    texte("Date", 380, 9, normal, gris);
  }

  y = 64;
  texte("Gardez une copie signée. Préparé avec Talia. Ce document ne remplace pas un conseil juridique.", 64, 9, normal, gris);
  return doc.save();
}

/**
 * Reçu de paiement à faire signer par la personne qui reçoit l'argent.
 * Ce n'est pas un formulaire du TAL : c'est une preuve écrite, utile avant l'audience
 * ou avec un désistement ou une entente (TAL-013).
 */
export function creerRecuPaiement(infos: InfosRecu): Promise<Uint8Array> {
  const champs: [string, string][] = [
    ["Payé par", infos.payeur],
    ["Reçu par", infos.beneficiaire],
    ["Logement", infos.adresseLogement],
    ["Montant reçu", infos.montant],
    ["Date du paiement", infos.datePaiement],
    ["Mode de paiement", infos.modePaiement],
    ["Pour", infos.objet],
  ];
  if (infos.numeroDossierTal) champs.push(["Dossier au TAL", infos.numeroDossierTal]);
  return documentSimple({
    titre: "Reçu de paiement",
    sousTitre: "À signer par la personne qui a reçu le paiement.",
    champs,
    declaration: `Je, soussigné(e), ${infos.beneficiaire}, confirme avoir reçu de ${infos.payeur} la somme de ${infos.montant} le ${infos.datePaiement}, pour : ${infos.objet}.`,
    signataires: [infos.beneficiaire, infos.payeur],
  });
}

export interface InfosMandat {
  mandant: string;
  mandataire: string;
  /** Lien du mandataire avec la personne, ex. « conjointe », « gestionnaire de l'immeuble ». */
  lien?: string;
  adresseLogement: string;
  numeroDossierTal?: string;
  /** Ex. « l'audience du 15 janvier 2027 » ou « toutes les étapes du dossier ». */
  portee: string;
}

/**
 * Mandat écrit pour qu'une personne physique se fasse représenter au TAL par
 * quelqu'un qui n'est pas avocat. Le TAL exige un mandat écrit, signé par la personne représentée.
 */
export function creerMandat(infos: InfosMandat): Promise<Uint8Array> {
  const champs: [string, string][] = [
    ["Personne représentée", infos.mandant],
    ["Représentant(e)", infos.lien ? `${infos.mandataire} (${infos.lien})` : infos.mandataire],
    ["Logement", infos.adresseLogement],
  ];
  if (infos.numeroDossierTal) champs.push(["Dossier au TAL", infos.numeroDossierTal]);
  champs.push(["Pour", infos.portee]);
  return documentSimple({
    titre: "Mandat de représentation",
    sousTitre: "Tribunal administratif du logement. Signé par la personne représentée.",
    champs,
    declaration: `Je, soussigné(e), ${infos.mandant}, donne mandat à ${infos.mandataire} de me représenter devant le Tribunal administratif du logement${infos.numeroDossierTal ? ` dans le dossier ${infos.numeroDossierTal}` : ""}, concernant le logement situé au ${infos.adresseLogement}, pour ${infos.portee}.`,
    signataires: [infos.mandant, infos.mandataire],
  });
}

export interface Administrateur {
  nom: string;
  /** Ex. président, vice-présidente, secrétaire, trésorier, administrateur. */
  role: string;
}

export interface InfosResolution {
  compagnie: string;
  neq?: string;
  dateAdoption: string;
  lieu?: string;
  administrateurs: Administrateur[];
  representant: string;
  fonctionRepresentant?: string;
  adresseLogement: string;
  numeroDossierTal?: string;
  portee: string;
}

/**
 * Résolution du conseil d'administration qui autorise une personne (autre qu'un dirigeant
 * ou un avocat) à représenter la compagnie au TAL, comme le TAL l'exige.
 */
export function creerResolution(infos: InfosResolution): Promise<Uint8Array> {
  const champs: [string, string][] = [["Compagnie", infos.compagnie]];
  if (infos.neq) champs.push(["NEQ", infos.neq]);
  champs.push(["Date d'adoption", infos.dateAdoption]);
  if (infos.lieu) champs.push(["Lieu", infos.lieu]);
  champs.push([
    "Administrateurs",
    infos.administrateurs.map((a) => `${a.nom} (${a.role})`).join(", "),
  ]);
  champs.push([
    "Représentant(e) autorisé(e)",
    infos.fonctionRepresentant ? `${infos.representant}, ${infos.fonctionRepresentant}` : infos.representant,
  ]);
  champs.push(["Logement", infos.adresseLogement]);
  if (infos.numeroDossierTal) champs.push(["Dossier au TAL", infos.numeroDossierTal]);

  return documentSimple({
    titre: "Résolution du conseil d'administration",
    sousTitre: `${infos.compagnie}. Autorisation de représenter la compagnie au Tribunal administratif du logement.`,
    champs,
    declaration:
      `Il est résolu que ${infos.representant} soit autorisé(e) à représenter ${infos.compagnie} devant le Tribunal administratif du logement` +
      `${infos.numeroDossierTal ? `, dans le dossier ${infos.numeroDossierTal},` : ""} concernant le logement situé au ${infos.adresseLogement}, ` +
      `pour ${infos.portee}, et à signer tout document utile à cette fin. Adoptée par le conseil d'administration le ${infos.dateAdoption}.`,
    signataires: infos.administrateurs.map((a) => `${a.nom}, ${a.role}`),
    libelleSignature: (nom) => `Signature de ${nom}`,
  });
}
