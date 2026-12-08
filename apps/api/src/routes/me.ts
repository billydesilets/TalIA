import { Router } from "express";
import { z } from "zod";
import { ROLE_CHOICES, rolesFromChoice, type Me } from "@talai/shared";
import { verifyPassword } from "../auth/password";
import { requireAuth } from "../middleware/require-auth";
import type { User, UserStore } from "../store/types";

export function toMe(u: User): Me {
  return {
    id: u.id,
    email: u.email,
    accountType: u.accountType,
    companyName: u.companyName,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    roles: u.roles,
    consents: u.consents,
  };
}

export function meRouter(store: UserStore) {
  const router = Router();
  router.use(requireAuth);

  router.get("/", async (req, res) => {
    const user = await store.findById(req.userId!);
    if (!user) {
      res.status(404).json({ error: "Utilisateur introuvable." });
      return;
    }
    res.json(toMe(user));
  });

  /** Choix du rôle après la connexion : proprietaire, locataire ou les_deux. */
  router.put("/role", async (req, res) => {
    const parsed = z.object({ choice: z.enum(ROLE_CHOICES) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Choix de rôle invalide." });
      return;
    }
    const user = await store.setRoles(req.userId!, rolesFromChoice(parsed.data.choice));
    if (!user) {
      res.status(404).json({ error: "Utilisateur introuvable." });
      return;
    }
    res.json(toMe(user));
  });

  /** Retrait ou ajout du consentement aux nouvelles par courriel, en tout temps. */
  router.put("/consentements", async (req, res) => {
    const parsed = z.object({ newsletter: z.boolean() }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Choix invalide." });
      return;
    }
    const user = await store.setNewsletter(req.userId!, parsed.data.newsletter);
    if (!user) {
      res.status(404).json({ error: "Utilisateur introuvable." });
      return;
    }
    res.json(toMe(user));
  });

  /**
   * Droit d'accès et de portabilité (Loi 25, art. 27) : tous les renseignements
   * du compte dans un format structuré et courant (JSON). À compléter quand les
   * dossiers, baux et conversations seront enregistrés.
   */
  router.get("/export", async (req, res) => {
    const user = await store.findById(req.userId!);
    if (!user) {
      res.status(404).json({ error: "Utilisateur introuvable." });
      return;
    }
    res.setHeader("Content-Disposition", 'attachment; filename="mes-donnees-talia.json"');
    res.json({ exporteLe: new Date().toISOString(), compte: toMe(user) });
  });

  /** Droit à l'effacement : supprime le compte. Le mot de passe est redemandé. */
  router.delete("/", async (req, res) => {
    const parsed = z.object({ password: z.string().min(1) }).safeParse(req.body);
    const user = await store.findById(req.userId!);
    if (!user) {
      res.status(404).json({ error: "Utilisateur introuvable." });
      return;
    }
    if (!parsed.success || !(await verifyPassword(user.passwordHash, parsed.data.password))) {
      res.status(401).json({ error: "Mot de passe incorrect." });
      return;
    }
    await store.delete(user.id);
    res.status(204).end();
  });

  return router;
}
