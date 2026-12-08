/**
 * Veille des formulaires du TAL : télécharge chaque PDF du catalogue et le compare
 * à la copie du dépôt (empreinte SHA-256 et liste des champs remplissables).
 *
 *   npx tsx scripts/veille-formulaires.ts               # rapport seulement
 *   npx tsx scripts/veille-formulaires.ts --mettre-a-jour   # remplace les PDF changés
 *
 * Rien n'est remplacé sans --mettre-a-jour : un humain relit d'abord le rapport.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { chargerCatalogue } from "../src/agent/catalogue";
import { legalDir } from "../src/agent/legal-dir";

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

async function nomsDeChamps(b: Uint8Array): Promise<Set<string>> {
  const doc = await PDFDocument.load(b);
  return new Set(doc.getForm().getFields().map((f) => f.getName()));
}

async function main() {
  const mettreAJour = process.argv.includes("--mettre-a-jour");
  const dir = legalDir();
  const cat = chargerCatalogue(dir);
  let changements = 0;

  for (const f of cat.formulaires) {
    const dossier = path.dirname(path.join(dir, "formulaires", f.local));
    for (const fichier of [f.fichier, ...(f.autres_fichiers ?? [])]) {
      const local = path.join(dossier, fichier);
      const rep = await fetch(cat.base_pdf + fichier);
      if (!rep.ok) {
        console.log(`! ${fichier} : HTTP ${rep.status} (retiré ou renommé par le TAL ?)`);
        changements++;
        continue;
      }
      const distant = new Uint8Array(await rep.arrayBuffer());
      const actuel = fs.existsSync(local) ? new Uint8Array(fs.readFileSync(local)) : undefined;
      if (actuel && sha(actuel) === sha(distant)) continue;

      changements++;
      const avant = actuel ? await nomsDeChamps(actuel) : new Set<string>();
      const apres = await nomsDeChamps(distant);
      const ajoutes = [...apres].filter((n) => !avant.has(n));
      const retires = [...avant].filter((n) => !apres.has(n));
      console.log(`* ${f.code} ${fichier} a changé. Champs ajoutés : ${ajoutes.length}, retirés : ${retires.length}`);
      for (const n of retires) console.log(`    - ${n}`);
      for (const n of ajoutes) console.log(`    + ${n}`);
      if (mettreAJour) fs.writeFileSync(local, distant);
    }
  }

  if (mettreAJour && changements > 0) {
    const brut = JSON.parse(fs.readFileSync(path.join(dir, "formulaires", "catalogue.json"), "utf8"));
    brut.verifie_le = new Date().toISOString().slice(0, 10);
    fs.writeFileSync(path.join(dir, "formulaires", "catalogue.json"), JSON.stringify(brut, null, 2) + "\n");
  }
  console.log(changements === 0 ? "Aucun changement : tous les formulaires sont à jour." : `${changements} changement(s).`);
  process.exitCode = changements === 0 ? 0 : 1;
}

main();
