import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { agentRouter, type OptionsAgent } from "./routes/agent";
import { authRouter } from "./routes/auth";
import { meRouter } from "./routes/me";
import type { UserStore } from "./store/types";

/** Construit l'app sans ouvrir de port, pour que les tests puissent la piloter avec supertest. */
export function createApp(store: UserStore, agent: OptionsAgent = {}) {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use("/auth", authRouter(store));
  app.use("/me", meRouter(store));
  app.use("/agent", agentRouter(agent));

  return app;
}
