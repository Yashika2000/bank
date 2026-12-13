import { describe, expect, it } from "vitest";
import { auth, makeApp, PASSWORD, signup } from "./helpers.js";

describe("auth", () => {
  it("signup opens an account with the opening deposit and starts a session", async () => {
    const { app, db } = makeApp();
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/signup",
      payload: { fullName: "AIKO TANAKA", username: "Aiko", password: PASSWORD },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.user.username).toBe("aiko"); // lower-cased
    expect(body.account.branchCode).toBe("001");
    expect(body.account.accountNumber).toMatch(/^\d{7}$/);
    expect(body.account.balanceYen).toBe(10000);

    const setCookie = String(res.headers["set-cookie"]);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Strict");

    const ledgerRows = db.prepare("SELECT COUNT(*) AS n FROM ledger_entries").get() as { n: number };
    expect(ledgerRows.n).toBe(2); // system debit + customer credit
  });

  it("rejects a taken username and a weak password", async () => {
    const { app } = makeApp();
    await signup(app, "aiko");
    const again = await app.inject({
      method: "POST",
      url: "/api/auth/signup",
      payload: { fullName: "X", username: "aiko", password: PASSWORD },
    });
    expect(again.statusCode).toBe(409);
    expect(again.json().code).toBe("USERNAME_TAKEN");

    const weak = await app.inject({
      method: "POST",
      url: "/api/auth/signup",
      payload: { fullName: "X", username: "kenji", password: "short" },
    });
    expect(weak.statusCode).toBe(400);
    expect(weak.json().code).toBe("VALIDATION_ERROR");
  });

  it("login: right password works, wrong password and unknown user give the same error", async () => {
    const { app } = makeApp();
    await signup(app, "aiko");
    const ok = await app.inject({ method: "POST", url: "/api/auth/login", payload: { username: "aiko", password: PASSWORD } });
    expect(ok.statusCode).toBe(200);
    expect(ok.cookies.find((c) => c.name === "sid")).toBeTruthy();

    const wrong = await app.inject({ method: "POST", url: "/api/auth/login", payload: { username: "aiko", password: "wrong-password-1" } });
    const unknown = await app.inject({ method: "POST", url: "/api/auth/login", payload: { username: "nobody", password: "wrong-password-1" } });
    expect(wrong.statusCode).toBe(401);
    expect(wrong.json()).toEqual(unknown.json());
    expect(wrong.json().code).toBe("INVALID_CREDENTIALS");
  });

  it("/api/me needs a session; logout ends it", async () => {
    const { app } = makeApp();
    const noCookie = await app.inject({ method: "GET", url: "/api/me" });
    expect(noCookie.statusCode).toBe(401);
    expect(noCookie.json().code).toBe("SESSION_EXPIRED");

    const aiko = await signup(app, "aiko");
    const me = await app.inject({ method: "GET", url: "/api/me", headers: auth(aiko) });
    expect(me.statusCode).toBe(200);
    expect(me.json().user.fullName).toBe("AIKO");

    const out = await app.inject({ method: "POST", url: "/api/auth/logout", headers: auth(aiko) });
    expect(out.statusCode).toBe(204);
    const after = await app.inject({ method: "GET", url: "/api/me", headers: auth(aiko) });
    expect(after.statusCode).toBe(401);
  });

  it("an expired session is rejected", async () => {
    const { app, db } = makeApp();
    const aiko = await signup(app, "aiko");
    db.prepare("UPDATE sessions SET expires_at = '2000-01-01T00:00:00Z'").run();
    const res = await app.inject({ method: "GET", url: "/api/me", headers: auth(aiko) });
    expect(res.statusCode).toBe(401);
  });

  it("locks out after 5 wrong passwords", async () => {
    const { app } = makeApp();
    await signup(app, "aiko");
    for (let i = 0; i < 5; i++) {
      const r = await app.inject({ method: "POST", url: "/api/auth/login", payload: { username: "aiko", password: "wrong-password-1" } });
      expect(r.statusCode).toBe(401);
    }
    const blocked = await app.inject({ method: "POST", url: "/api/auth/login", payload: { username: "aiko", password: PASSWORD } });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json().code).toBe("TOO_MANY_REQUESTS");
  });
});
