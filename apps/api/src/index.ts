import "dotenv/config";
import { createApp } from "./app";
import { createMemoryStore } from "./store/memory";
import { createPostgresStore } from "./store/postgres";

async function main() {
  const url = process.env.DATABASE_URL;
  const store = url ? await createPostgresStore(url) : createMemoryStore();
  if (!url) console.warn("DATABASE_URL vide : stockage en mémoire (les comptes disparaissent au redémarrage).");

  const port = Number(process.env.PORT ?? 3000);
  createApp(store).listen(port, () => {
    console.log(`API TALAI sur http://localhost:${port}/health`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
