import fs from "node:fs";
import type Anthropic from "@anthropic-ai/sdk";
import { PDFDocument } from "pdf-lib";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app";
import { createMemoryStore } from "../store/memory";
import { chargerCatalogue, cheminPdf, formulaireParCode, formulairesPourRecours } from "./catalogue";
import { chargerCorpus, chercherArticles, type Article } from "./corpus";
import { ajouterJours } from "./outils";
import { listerChamps, remplirFormulaire } from "./pdf";
import { creerMandat, creerRecuPaiement, creerResolution } from "./recu";

const catalogue = chargerCatalogue();

describe("catalogue des formulaires du TAL", () => {
  it("chaque formulaire du catalogue a son PDF dans le dépôt", () => {
    for (const f of catalogue.formulaires) {
      expect(fs.existsSync(cheminPdf(f)), f.local).toBe(true);
    }
  });

  it("propose le TAL-065 en premier pour un non-paiement, puis les formulaires communs", () => {
    const codes = formulairesPourRecours(catalogue, "non_paiement_loyer").map((f) => f.code);
    expect(codes[0]).toBe("TAL-065");
    expect(codes).toContain("TAL-100");
    expect(codes).not.toContain("TAL-102");
  });

  it("trouve un formulaire même écrit avec un trait de soulignement", () => {
    expect(formulaireParCode(catalogue, "tal_001")?.nom).toMatch(/Demande/);
  });
});

describe("recherche d'articles", () => {
  // Textes fictifs, seulement pour tester la recherche : ce ne sont pas des articles de loi.
  const corpus: Article[] = [
    { id: "T-1", source: "Test", numero: "1", texte: "Le locataire paie le loyer le premier jour du mois.", url: "", a_jour_au: "2026-01-01" },
    { id: "T-2", source: "Test", numero: "2", texte: "Le locateur peut demander la résiliation en cas de retard.", url: "", a_jour_au: "2026-01-01" },
    { id: "T-3", source: "Test", numero: "3", texte: "Les animaux sont permis selon le bail.", url: "", a_jour_au: "2026-01-01" },
  ];

  it("met un numéro d'article cité en premier", () => {
    expect(chercherArticles(corpus, "article 3")[0].id).toBe("T-3");
  });

  it("trouve par mots, sans tenir compte des accents", () => {
    expect(chercherArticles(corpus, "resiliation retard")[0].id).toBe("T-2");
  });

  it("ne renvoie rien quand rien ne correspond", () => {
    expect(chercherArticles(corpus, "piscine")).toEqual([]);
  });
});

describe("remplissage du vrai PDF", () => {
  const tal065 = cheminPdf(formulaireParCode(catalogue, "TAL-065")!);

  it("liste les 124 champs du TAL-065", async () => {
    const champs = await listerChamps(tal065);
    expect(champs).toHaveLength(124);
    expect(champs.find((c) => c.nom === "Loyer mensuel")?.type).toBe("texte");
  });

  it("remplit le texte et les cases, et signale les champs inconnus", async () => {
    const res = await remplirFormulaire(tal065, { "Loyer mensuel": "1 200 $", "1971RF": true, "Champ inventé": "x" });
    expect(res.remplis).toEqual(["Loyer mensuel", "1971RF"]);
    expect(res.ignores).toEqual([{ nom: "Champ inventé", raison: "champ absent du formulaire" }]);

    const relu = (await PDFDocument.load(res.pdf)).getForm();
    expect(relu.getTextField("Loyer mensuel").getText()).toBe("1 200 $");
    expect(relu.getCheckBox("1971RF").isChecked()).toBe(true);
  });
});

describe("règlement avant l'audience", () => {
  it("propose le Désistement ou entente (TAL-013) pour un règlement à l'amiable", () => {
    const codes = formulairesPourRecours(catalogue, "reglement_amiable").map((f) => f.code);
    expect(codes[0]).toBe("TAL-013");
  });

  it("crée un reçu de paiement lisible avec le montant et les deux noms", async () => {
    const pdf = await creerRecuPaiement({
      payeur: "Alex Tremblay",
      beneficiaire: "Sam Gagnon",
      adresseLogement: "123, rue Principale, app. 4, Sherbrooke",
      montant: "2 800,00 $",
      datePaiement: "2026-12-05",
      modePaiement: "Virement Interac",
      objet: "Loyers de novembre et décembre 2026",
      numeroDossierTal: "123456 31 20261101 G",
    });
    const doc = await PDFDocument.load(pdf);
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getTitle()).toBe("Reçu de paiement");
  });
});

describe("guides du TAL dans le corpus", () => {
  const corpus = chargerCorpus();
  it("trouve la règle de représentation d'une compagnie", () => {
    expect(chercherArticles(corpus, "représenter une compagnie personne morale à l'audience")[0].id).toBe("TAL-REP-MORALE");
  });
  it("garde la source officielle de chaque extrait", () => {
    for (const a of corpus) expect(a.url).toMatch(/^https:\/\/www\.tal\.gouv\.qc\.ca\//);
  });
});

describe("documents de représentation", () => {
  it("crée une résolution avec une page de plus quand il y a beaucoup d'administrateurs", async () => {
    const pdf = await creerResolution({
      compagnie: "Immeubles Exemple inc.",
      neq: "1234567890",
      lieu: "Sherbrooke",
      numeroDossierTal: "123456 31 20261101 G",
      dateAdoption: "2026-12-08",
      administrateurs: [
        { nom: "Ana Roy", role: "présidente" },
        { nom: "Ben Roy", role: "vice-président" },
        { nom: "Cam Roy", role: "secrétaire" },
        { nom: "Dan Roy", role: "trésorier" },
        { nom: "Eve Roy", role: "administratrice" },
      ],
      representant: "Fred Côté",
      fonctionRepresentant: "gestionnaire de l'immeuble",
      adresseLogement: "123, rue Principale, app. 4, Sherbrooke",
      portee: "toutes les étapes du dossier",
    });
    const doc = await PDFDocument.load(pdf);
    expect(doc.getTitle()).toBe("Résolution du conseil d'administration");
    expect(doc.getPageCount()).toBe(2);
  });

  it("crée un mandat d'une page", async () => {
    const pdf = await creerMandat({
      mandant: "Alex Tremblay",
      mandataire: "Sam Tremblay",
      lien: "conjoint",
      adresseLogement: "123, rue Principale",
      portee: "l'audience du 15 janvier 2027",
    });
    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(1);
  });
});

describe("calcul de dates", () => {
  it("ajoute des jours", () => {
    expect(ajouterJours("2026-12-08", 45)).toBe("2027-01-22");
  });
  it("ajoute un mois sans déborder sur le mois suivant", () => {
    expect(ajouterJours("2026-01-31", 0, 1)).toBe("2026-02-28");
  });
});

describe("route /agent", () => {
  beforeAll(() => {
    process.env.JWT_ACCESS_SECRET = "test-access";
    process.env.JWT_REFRESH_SECRET = "test-refresh";
  });

  /** Faux client : appelle l'outil de remplissage comme le ferait Claude, puis répond. */
  function fauxClient(): Anthropic {
    return {
      beta: {
        messages: {
          toolRunner: async (params: { tools: { name: string; run: (i: unknown) => Promise<unknown> }[] }) => {
            const remplir = params.tools.find((t) => t.name === "remplir_formulaire")!;
            await remplir.run({ code: "TAL-065", valeurs: { "Loyer mensuel": "950 $" } });
            return {
              stop_reason: "end_turn",
              content: [{ type: "text", text: "J'ai rempli le TAL-065 (art. test)." }],
            };
          },
        },
      },
    } as unknown as Anthropic;
  }

  async function jeton(app: ReturnType<typeof createApp>) {
    const res = await request(app).post("/auth/register").send({
      accountType: "particulier",
      firstName: "Test",
      lastName: "Agent",
      phone: "819 555-0100",
      email: `agent-${Math.random()}@exemple.com`,
      password: "motdepasse123",
    });
    return res.body.accessToken as string;
  }

  it("refuse sans connexion", async () => {
    const res = await request(createApp(createMemoryStore())).post("/agent/message").send({});
    expect(res.status).toBe(401);
  });

  it("dit clairement quand la clé d'API manque", async () => {
    const ancienne = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    const app = createApp(createMemoryStore());
    const res = await request(app)
      .post("/agent/message")
      .set("Authorization", `Bearer ${await jeton(app)}`)
      .send({ messages: [{ role: "user", content: "Bonjour" }] });
    if (ancienne) process.env.ANTHROPIC_API_KEY = ancienne;
    expect(res.status).toBe(503);
  });

  it("répond et rend le formulaire rempli téléchargeable par la même personne seulement", async () => {
    const app = createApp(createMemoryStore(), { client: fauxClient() });
    const tok = await jeton(app);
    const res = await request(app)
      .post("/agent/message")
      .set("Authorization", `Bearer ${tok}`)
      .send({ messages: [{ role: "user", content: "Mon locataire ne paie pas." }] });
    expect(res.status).toBe(200);
    expect(res.body.reponse).toContain("TAL-065");
    expect(res.body.fichiers).toHaveLength(1);

    const pdf = await request(app)
      .get(res.body.fichiers[0].url)
      .set("Authorization", `Bearer ${tok}`)
      .buffer(true)
      .parse((r, cb) => {
        const parts: Buffer[] = [];
        r.on("data", (c: Buffer) => parts.push(c));
        r.on("end", () => cb(null, Buffer.concat(parts)));
      });
    expect(pdf.status).toBe(200);
    const relu = (await PDFDocument.load(pdf.body as Buffer)).getForm();
    expect(relu.getTextField("Loyer mensuel").getText()).toBe("950 $");

    const autre = await request(app).get(res.body.fichiers[0].url).set("Authorization", `Bearer ${await jeton(app)}`);
    expect(autre.status).toBe(404);
  });
});

