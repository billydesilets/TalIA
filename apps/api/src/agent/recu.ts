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

/**
 * Reçu de paiement à faire signer par la personne qui reçoit l'argent.
 * Ce n'est pas un formulaire du TAL : c'est une preuve écrite, utile avant l'audience
 * ou avec un désistement ou une entente (TAL-013).
 */
export async function creerRecuPaiement(infos: InfosRecu): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Reçu de paiement");
  const page = doc.addPage([612, 792]);
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const gras = await doc.embedFont(StandardFonts.HelveticaBold);
  const encre = rgb(0.06, 0.09, 0.16);
  const gris = rgb(0.38, 0.42, 0.5);
  let y = 720;

  const texte = (t: string, x: number, taille = 11, police = normal, couleur = encre) => {
    page.drawText(t, { x, y, size: taille, font: police, color: couleur });
  };
  const lignes = (t: string, largeur: number) => {
    const mots = t.split(/\s+/);
    const res: string[] = [];
    let courante = "";
    for (const m of mots) {
      const essai = courante ? `${courante} ${m}` : m;
      if (normal.widthOfTextAtSize(essai, 11) > largeur && courante) {
        res.push(courante);
        courante = m;
      } else courante = essai;
    }
    if (courante) res.push(courante);
    return res;
  };

  texte("Reçu de paiement", 64, 22, gras);
  y -= 22;
  texte("À signer par la personne qui a reçu le paiement.", 64, 10, normal, gris);
  y -= 36;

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

  for (const [etiquette, valeur] of champs) {
    texte(etiquette, 64, 10, gras, gris);
    for (const l of lignes(valeur, 340)) {
      texte(l, 208);
      y -= 16;
    }
    y -= 8;
  }

  y -= 12;
  for (const l of lignes(
    `Je, soussigné(e), ${infos.beneficiaire}, confirme avoir reçu de ${infos.payeur} la somme de ${infos.montant} le ${infos.datePaiement}, pour : ${infos.objet}.`,
    484,
  )) {
    texte(l, 64);
    y -= 16;
  }

  y -= 56;
  page.drawLine({ start: { x: 64, y }, end: { x: 330, y }, thickness: 0.8, color: encre });
  page.drawLine({ start: { x: 380, y }, end: { x: 548, y }, thickness: 0.8, color: encre });
  y -= 14;
  texte(`Signature de ${infos.beneficiaire}`, 64, 9, normal, gris);
  texte("Date", 380, 9, normal, gris);

  y -= 56;
  page.drawLine({ start: { x: 64, y }, end: { x: 330, y }, thickness: 0.8, color: encre });
  page.drawLine({ start: { x: 380, y }, end: { x: 548, y }, thickness: 0.8, color: encre });
  y -= 14;
  texte(`Signature de ${infos.payeur}`, 64, 9, normal, gris);
  texte("Date", 380, 9, normal, gris);

  y = 64;
  texte("Gardez une copie signée. Préparé avec Talia.", 64, 9, normal, gris);
  return doc.save();
}
