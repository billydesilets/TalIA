import { Router } from "express";
import { z } from "zod";
import { ROLE_CHOICES, rolesFromChoice, type Me } from "@talai/shared";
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

  return router;
}
