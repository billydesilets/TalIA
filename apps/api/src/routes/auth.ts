import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { ACCOUNT_TYPES, LEGAL_VERSION } from "@talai/shared";
import { hashPassword, verifyPassword } from "../auth/password";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../auth/tokens";
import type { UserStore } from "../store/types";
import { toMe } from "./me";

const registerSchema = z
  .object({
    accountType: z.enum(ACCOUNT_TYPES),
    companyName: z.string().trim().max(200).optional(),
    firstName: z.string().trim().min(1).max(100),
    lastName: z.string().trim().min(1).max(100),
    phone: z.string().trim().min(7).max(30),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(200),
    /** Doit être la version courante : prouve que la personne a vu les bons textes. */
    acceptedTermsVersion: z.literal(LEGAL_VERSION, {
      errorMap: () => ({ message: "Vous devez accepter les conditions d'utilisation." }),
    }),
    newsletter: z.boolean().default(false),
  })
  .refine((d) => d.accountType !== "entreprise" || !!d.companyName, {
    message: "Le nom de l'entreprise est requis.",
    path: ["companyName"],
  });

const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1) });

function issueTokens(userId: string) {
  return { accessToken: signAccessToken({ sub: userId }), refreshToken: signRefreshToken({ sub: userId }) };
}

export function authRouter(store: UserStore) {
  const router = Router();
  // Plus strict que la limite globale : freine les essais de mots de passe.
  router.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }));

  router.post("/register", async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Informations invalides.", fields: parsed.error.flatten().fieldErrors });
      return;
    }
    const { password, companyName, acceptedTermsVersion, newsletter, ...rest } = parsed.data;
    const now = new Date().toISOString();
    const user = await store.create({
      ...rest,
      companyName: rest.accountType === "entreprise" ? (companyName ?? null) : null,
      passwordHash: await hashPassword(password),
      consents: {
        termsVersion: acceptedTermsVersion,
        termsAcceptedAt: now,
        newsletter,
        newsletterUpdatedAt: newsletter ? now : null,
      },
    });
    if (!user) {
      res.status(409).json({ error: "Un compte existe déjà avec ce courriel." });
      return;
    }
    res.status(201).json({ user: toMe(user), ...issueTokens(user.id) });
  });

  router.post("/login", async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Courriel ou mot de passe invalide." });
      return;
    }
    const user = await store.findByEmail(parsed.data.email);
    // Même message que le compte existe ou non : on ne révèle jamais lequel.
    if (!user || !(await verifyPassword(user.passwordHash, parsed.data.password))) {
      res.status(401).json({ error: "Courriel ou mot de passe invalide." });
      return;
    }
    res.json({ user: toMe(user), ...issueTokens(user.id) });
  });

  router.post("/refresh", (req, res) => {
    const parsed = z.object({ refreshToken: z.string().min(1) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Requête invalide." });
      return;
    }
    try {
      const { sub } = verifyRefreshToken(parsed.data.refreshToken);
      res.json({ accessToken: signAccessToken({ sub }) });
    } catch {
      res.status(401).json({ error: "Jeton de rafraîchissement invalide ou expiré." });
    }
  });

  return router;
}
