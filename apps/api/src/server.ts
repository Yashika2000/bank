import { buildApp } from "./app.js";
import { config } from "./config.js";
import { createDb } from "./db/connection.js";
import { deleteExpiredSessions } from "./modules/auth/service.js";

const db = createDb(config.dbPath);
const app = buildApp({ db, rateLimit: true, logger: true });

// Remove expired sessions every 10 minutes.
setInterval(() => deleteExpiredSessions(db), 10 * 60_000).unref();

app.listen({ port: config.port, host: config.host }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
