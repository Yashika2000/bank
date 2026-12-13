import { describe, expect, it } from "vitest";
import { auth, makeApp, sendMoney, signup } from "./helpers.js";

describe("statement", () => {
  it("shows deposits and withdrawals with a balance that chains correctly", async () => {
    const { app } = makeApp();
    const aiko = await signup(app, "aiko", "AIKO TANAKA");
    const kenji = await signup(app, "kenji", "KENJI SATO");
    const mika = await signup(app, "mika", "MIKA ITO");
    await sendMoney(app, aiko, kenji, 1500, "stmt-key-01");
    await sendMoney(app, mika, aiko, 3000, "stmt-key-02");
    await sendMoney(app, aiko, mika, 800, "stmt-key-03");

    const res = await app.inject({ method: "GET", url: "/api/statement", headers: auth(aiko) });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(4);
    expect(body.items.map((i: { description: string }) => i.description)).toEqual([
      "Transfer to MIKA ITO",
      "Transfer from MIKA ITO",
      "Transfer to KENJI SATO",
      "Opening deposit",
    ]);
    expect(body.items[0]).toMatchObject({ withdrawalYen: 800, depositYen: null, balanceYen: 10700 });
    expect(body.items[1]).toMatchObject({ withdrawalYen: null, depositYen: 3000, balanceYen: 11500 });

    for (let i = 0; i < body.items.length - 1; i++) {
      const it = body.items[i];
      const older = body.items[i + 1];
      expect(it.balanceYen).toBe(older.balanceYen + (it.depositYen ?? 0) - (it.withdrawalYen ?? 0));
    }
  });

  it("pages and filters by date", async () => {
    const { app } = makeApp();
    const aiko = await signup(app, "aiko");
    const kenji = await signup(app, "kenji");
    for (let i = 0; i < 4; i++) await sendMoney(app, aiko, kenji, 100, `page-key-${i}-aa`);

    const p1 = (await app.inject({ method: "GET", url: "/api/statement?pageSize=2&page=1", headers: auth(aiko) })).json();
    const p3 = (await app.inject({ method: "GET", url: "/api/statement?pageSize=2&page=3", headers: auth(aiko) })).json();
    expect(p1.items).toHaveLength(2);
    expect(p1.total).toBe(5);
    expect(p3.items).toHaveLength(1);

    const old = (await app.inject({ method: "GET", url: "/api/statement?from=2000-01-01&to=2000-01-31", headers: auth(aiko) })).json();
    expect(old.total).toBe(0);

    const bad = await app.inject({ method: "GET", url: "/api/statement?from=2026-13-45", headers: auth(aiko) });
    expect(bad.statusCode).toBe(400);
    expect(bad.json().code).toBe("VALIDATION_ERROR");
  });

  it("needs a session", async () => {
    const { app } = makeApp();
    const res = await app.inject({ method: "GET", url: "/api/statement" });
    expect(res.statusCode).toBe(401);
  });
});
