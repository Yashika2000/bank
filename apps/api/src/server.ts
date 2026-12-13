import { buildApp } from "./app.js";
import { config } from "./config.js";
import { createDb } from "./db/connection.js";
import { deleteExpiredSessions } from "./modules/auth/service.js";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const webRoot = fileURLToPath(new URL("../../web/dist/", import.meta.url));
const hasWebBuild = existsSync(new URL("../../web/dist/index.html", import.meta.url));
if (config.isProd && !hasWebBuild) {
  throw new Error("Website build is missing. Run pnpm build before starting the production server.");
}

const db = createDb(config.dbPath);
const app = buildApp({ db, rateLimit: true, logger: true, webRoot: hasWebBuild ? webRoot : undefined });

// Remove expired sessions every 10 minutes.
setInterval(() => deleteExpiredSessions(db), 10 * 60_000).unref();

app.listen({ port: config.port, host: config.host }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
