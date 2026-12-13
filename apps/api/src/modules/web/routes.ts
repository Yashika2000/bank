import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { AppError } from "../../lib/errors.js";

// Serve only the app shell and Vite's flat assets directory. Never expose source,
// database, or arbitrary filesystem paths through the web server.
const MIME_TYPES: Record<string, string> = {
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  ico: "image/x-icon",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
};

export default async function webRoutes(app: FastifyInstance, opts: { webRoot: string }): Promise<void> {
  const indexHtml = await readFile(join(opts.webRoot, "index.html"), "utf8");
  for (const path of ["/", "/login", "/open-account", "/dashboard", "/transfer", "/statement", "/profile"]) {
    app.get(path, async (_req, reply) => {
      return reply.type("text/html; charset=utf-8").header("Cache-Control", "no-cache").send(indexHtml);
    });
  }

  app.get<{ Params: { file: string } }>("/assets/:file", async (req, reply) => {
    const { file } = req.params;
    const match = /^([A-Za-z0-9_-]+)\.([a-z0-9]+)$/.exec(file);
    const mimeType = match ? MIME_TYPES[match[2]] : undefined;
    if (!mimeType) throw new AppError("NOT_FOUND");
    try {
      const contents = await readFile(join(opts.webRoot, "assets", file));
      return reply.type(mimeType).header("Cache-Control", "public, max-age=86400").send(contents);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "ENOENT" || code === "ENOTDIR") throw new AppError("NOT_FOUND");
      throw err;
    }
  });
}
