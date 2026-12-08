import Anthropic from "@anthropic-ai/sdk";
import { Router } from "express";
import { z } from "zod";
import { repondre } from "../agent/agent";
import { chargerCatalogue } from "../agent/catalogue";
import { chargerCorpus } from "../agent/corpus";
import { legalDir } from "../agent/legal-dir";
import type { FichierGenere } from "../agent/outils";
import { requireAuth } from "../middleware/require-auth";

const corps = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(20000) }))
    .min(1)
    .max(60),
  dossier: z.record(z.string(), z.unknown()).optional(),
});

/** Formulaires remplis gardés en mémoire 1 h, lisibles seulement par la personne qui les a demandés. */
const DUREE_FICHIER_MS = 60 * 60 * 1000;

export interface OptionsAgent {
  /** Client Claude injecté (tests). Sinon créé au premier appel à partir de l'environnement. */
  client?: Anthropic;
}

export function agentRouter(options: OptionsAgent = {}) {
  const router = Router();
  router.use(requireAuth);

  const dir = legalDir();
  const catalogue = chargerCatalogue(dir);
  const corpus = chargerCorpus(dir);
  const fichiers = new Map<string, FichierGenere & { userId: string; expire: number }>();
  let client = options.client;

  router.post("/message", async (req, res) => {
    const parse = corps.safeParse(req.body);
    if (!parse.success) {
      res.status(400).json({ error: "Requête invalide.", details: parse.error.flatten() });
      return;
    }
    if (!client) {
      if (!process.env.ANTHROPIC_API_KEY) {
        res.status(503).json({ error: "L'assistant IA n'est pas configuré (ANTHROPIC_API_KEY manquante)." });
        return;
      }
      client = new Anthropic();
    }

    try {
      const sortie = await repondre({ client, catalogue, corpus, legalDir: dir, ...parse.data });
      const maintenant = Date.now();
      for (const [id, f] of fichiers) if (f.expire < maintenant) fichiers.delete(id);
      for (const f of sortie.fichiers) fichiers.set(f.id, { ...f, userId: req.userId!, expire: maintenant + DUREE_FICHIER_MS });

      res.json({
        reponse: sortie.texte,
        refus: sortie.refus,
        fichiers: sortie.fichiers.map((f) => ({
          id: f.id,
          code: f.code,
          nom: f.nomFichier,
          url: `/agent/fichiers/${f.id}`,
          champsNonRemplis: f.ignores,
        })),
      });
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) {
        res.status(429).json({ error: "L'assistant est très sollicité. Réessaie dans un instant." });
      } else if (e instanceof Anthropic.APIError) {
        res.status(502).json({ error: "L'assistant n'a pas pu répondre." });
      } else {
        throw e;
      }
    }
  });

  router.get("/fichiers/:id", (req, res) => {
    const f = fichiers.get(req.params.id);
    if (!f || f.userId !== req.userId || f.expire < Date.now()) {
      res.status(404).json({ error: "Fichier introuvable ou expiré." });
      return;
    }
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${f.nomFichier}"`);
    res.send(Buffer.from(f.pdf));
  });

  return router;
}
