import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { buildApp } from "../src/app.js";
import { createDb } from "../src/db/connection.js";

describe("production website", () => {
  let webRoot: string;
  const db = createDb(":memory:");
  let app: ReturnType<typeof buildApp>;
  const html = '<!doctype html><title>Shinrai Bank</title><div id="root"></div><script type="module" src="/assets/index-demo1234.js"></script>';

  beforeAll(async () => {
    webRoot = await mkdtemp(join(tmpdir(), "shinrai-web-"));
    await mkdir(join(webRoot, "assets"));
    await writeFile(join(webRoot, "index.html"), html);
    await writeFile(join(webRoot, "assets", "index-demo1234.js"), 'console.log("Shinrai");');
    await writeFile(join(webRoot, "assets", "index-demo1234.css"), "body { margin: 0; }");
    app = buildApp({ db, webRoot });
    await app.ready();
  });

  afterAll(async () => {
    if (app) await app.close();
    db.close();
    if (webRoot) {
      const cleanupRoot = resolve(webRoot);
      if (dirname(cleanupRoot) !== resolve(tmpdir()) || !basename(cleanupRoot).startsWith("shinrai-web-")) {
        throw new Error("Refusing to remove a directory outside the test fixture location");
      }
      await rm(cleanupRoot, { recursive: true, force: true });
    }
  });

  it("serves the landing page and direct React Router URLs as HTML", async () => {
    for (const url of ["/", "/login", "/open-account", "/dashboard", "/transfer", "/statement", "/profile", "/login?next=dashboard"]) {
      const response = await app.inject({ method: "GET", url });
      expect(response.statusCode).toBe(200);
      expect(response.headers["content-type"]).toContain("text/html");
      expect(response.headers["cache-control"]).toBe("no-cache");
      expect(response.body).toBe(html);
    }
    const head = await app.inject({ method: "HEAD", url: "/" });
    expect(head.statusCode).toBe(200);
    expect(head.body).toBe("");
  });

  it("serves scripts and styles with the right content types", async () => {
    const js = await app.inject({ method: "GET", url: "/assets/index-demo1234.js" });
    expect(js.statusCode).toBe(200);
    expect(js.headers["content-type"]).toContain("text/javascript");
    expect(js.body).toContain("Shinrai");
    const css = await app.inject({ method: "GET", url: "/assets/index-demo1234.css" });
    expect(css.statusCode).toBe(200);
    expect(css.headers["content-type"]).toContain("text/css");
  });

  it("preserves API responses and authentication instead of returning HTML", async () => {
    const health = await app.inject({ method: "GET", url: "/api/health" });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({ status: "ok" });
    const me = await app.inject({ method: "GET", url: "/api/me" });
    expect(me.statusCode).toBe(401);
    expect(me.json().code).toBe("SESSION_EXPIRED");
    const missing = await app.inject({ method: "GET", url: "/api/missing" });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().code).toBe("NOT_FOUND");
  });

  it("does not serve missing assets, server files, or traversal paths", async () => {
    for (const url of ["/assets/missing.js", "/assets/server.ts", "/assets/package.json", "/assets/..%2F..%2Fpackage.json", "/assets/%2e%2e%5cpackage.json", "/bank.db", "/src/server.ts"]) {
      const response = await app.inject({ method: "GET", url });
      expect(response.statusCode).toBeGreaterThanOrEqual(400);
      expect(response.headers["content-type"]).not.toContain("text/html");
    }
  });
});
