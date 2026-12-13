import { describe, expect, it } from "vitest";
import { auth, balanceOf, makeApp, sendMoney, signup, totalOfAllBalances } from "./helpers.js";

describe("account lookup", () => {
  it("returns the holder name, and 404 for unknown or system accounts", async () => {
    const { app } = makeApp();
    const aiko = await signup(app, "aiko");
    const kenji = await signup(app, "kenji", "KENJI SATO");
    const ok = await app.inject({ method: "GET", url: `/api/accounts/lookup?branch=${kenji.branch}&number=${kenji.number}`, headers: auth(aiko) });
    expect(ok.json()).toEqual({ holderName: "KENJI SATO" });
    const missing = await app.inject({ method: "GET", url: "/api/accounts/lookup?branch=001&number=9999999", headers: auth(aiko) });
    expect(missing.statusCode).toBe(404);
    const system = await app.inject({ method: "GET", url: "/api/accounts/lookup?branch=000&number=0000000", headers: auth(aiko) });
    expect(system.statusCode).toBe(404);
    const noSession = await app.inject({ method: "GET", url: `/api/accounts/lookup?branch=001&number=${kenji.number}` });
    expect(noSession.statusCode).toBe(401);
  });
});

describe("transfers", () => {
  it("moves the money and answers with the new balance", async () => {
    const { app, db } = makeApp();
    const aiko = await signup(app, "aiko", "AIKO TANAKA");
    const kenji = await signup(app, "kenji", "KENJI SATO");
    const res = await sendMoney(app, aiko, kenji, 2000, "key-00000001");
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ amountYen: 2000, toHolderName: "KENJI SATO", balanceAfterYen: 8000 });
    expect(await balanceOf(app, aiko)).toBe(8000);
    expect(await balanceOf(app, kenji)).toBe(12000);
    expect(totalOfAllBalances(db)).toBe(0);
  });

  it("needs a session and an Idempotency-Key", async () => {
    const { app } = makeApp();
    const aiko = await signup(app, "aiko");
    const kenji = await signup(app, "kenji");
    const payload = { toBranch: kenji.branch, toAccountNumber: kenji.number, amountYen: 100 };
    const noSession = await app.inject({ method: "POST", url: "/api/transfers", headers: { "idempotency-key": "key-00000001" }, payload });
    expect(noSession.statusCode).toBe(401);
    const noKey = await app.inject({ method: "POST", url: "/api/transfers", headers: auth(aiko), payload });
    expect(noKey.statusCode).toBe(400);
    expect(noKey.json().code).toBe("VALIDATION_ERROR");
  });

  it.each([
    [0, 400, "INVALID_AMOUNT"],
    [-5, 400, "INVALID_AMOUNT"],
    [10.5, 400, "INVALID_AMOUNT"],
    [100001, 422, "LIMIT_EXCEEDED"],
    [10001, 422, "INSUFFICIENT_BALANCE"],
  ])("amount %s is rejected with %s %s and nothing changes", async (amount, status, code) => {
    const { app, db } = makeApp();
    const aiko = await signup(app, "aiko");
    const kenji = await signup(app, "kenji");
    const res = await sendMoney(app, aiko, kenji, amount, "key-00000001");
    expect(res.statusCode).toBe(status);
    expect(res.json().code).toBe(code);
    expect(await balanceOf(app, aiko)).toBe(10000);
    const n = db.prepare("SELECT COUNT(*) AS n FROM transfers WHERE type = 'TRANSFER'").get() as { n: number };
    expect(n.n).toBe(0);
  });

  it("insufficient balance explains the numbers", async () => {
    const { app } = makeApp();
    const aiko = await signup(app, "aiko");
    const kenji = await signup(app, "kenji");
    const res = await sendMoney(app, aiko, kenji, 10001, "key-00000001");
    expect(res.json().details).toEqual({ balanceYen: 10000, amountYen: 10001 });
  });

  it("text instead of a number is a validation error", async () => {
    const { app } = makeApp();
    const aiko = await signup(app, "aiko");
    const kenji = await signup(app, "kenji");
    const res = await app.inject({
      method: "POST",
      url: "/api/transfers",
      headers: { ...auth(aiko), "idempotency-key": "key-00000001" },
      payload: { toBranch: kenji.branch, toAccountNumber: kenji.number, amountYen: "100" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().code).toBe("VALIDATION_ERROR");
  });

  it("unknown account, own account and system account fail", async () => {
    const { app } = makeApp();
    const aiko = await signup(app, "aiko");
    const unknown = await app.inject({
      method: "POST", url: "/api/transfers", headers: { ...auth(aiko), "idempotency-key": "key-00000001" },
      payload: { toBranch: "001", toAccountNumber: "9999999", amountYen: 10 },
    });
    expect(unknown.json().code).toBe("ACCOUNT_NOT_FOUND");
    const self = await sendMoney(app, aiko, aiko, 10, "key-00000002");
    expect(self.json().code).toBe("SELF_TRANSFER");
    const system = await app.inject({
      method: "POST", url: "/api/transfers", headers: { ...auth(aiko), "idempotency-key": "key-00000003" },
      payload: { toBranch: "000", toAccountNumber: "0000000", amountYen: 10 },
    });
    expect(system.json().code).toBe("ACCOUNT_NOT_FOUND");
  });

  it("the same Idempotency-Key moves money once", async () => {
    const { app } = makeApp();
    const aiko = await signup(app, "aiko");
    const kenji = await signup(app, "kenji");
    const mika = await signup(app, "mika");
    const first = await sendMoney(app, aiko, kenji, 500, "same-key-1");
    const second = await sendMoney(app, aiko, kenji, 500, "same-key-1");
    expect(second.statusCode).toBe(201);
    expect(second.json()).toEqual(first.json());
    expect(await balanceOf(app, aiko)).toBe(9500);

    const otherAmount = await sendMoney(app, aiko, kenji, 600, "same-key-1");
    expect(otherAmount.statusCode).toBe(409);
    expect(otherAmount.json().code).toBe("IDEMPOTENCY_CONFLICT");
    const otherPerson = await sendMoney(app, aiko, mika, 500, "same-key-1");
    expect(otherPerson.json().code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("100 transfers at the same time: exactly 66 of 150 yen fit in 10,000 and money is conserved", async () => {
    const { app, db } = makeApp();
    const aiko = await signup(app, "aiko");
    const kenji = await signup(app, "kenji");
    const results = await Promise.all(
      Array.from({ length: 100 }, (_, i) => sendMoney(app, aiko, kenji, 150, `key-${String(i).padStart(3, "0")}-aaaa`)),
    );
    const ok = results.filter((r) => r.statusCode === 201).length;
    const rejected = results.filter((r) => r.statusCode === 422);
    expect(ok).toBe(66);
    expect(rejected).toHaveLength(34);
    expect(rejected.every((r) => r.json().code === "INSUFFICIENT_BALANCE")).toBe(true);

    expect(await balanceOf(app, aiko)).toBe(100);
    expect(await balanceOf(app, kenji)).toBe(10000 + 66 * 150);
    expect(totalOfAllBalances(db)).toBe(0);
    const negative = db.prepare("SELECT COUNT(*) AS n FROM accounts WHERE is_system = 0 AND balance_yen < 0").get() as { n: number };
    expect(negative.n).toBe(0);
    const sums = db.prepare("SELECT direction, SUM(amount_yen) AS s FROM ledger_entries GROUP BY direction").all() as { direction: string; s: number }[];
    expect(sums.find((r) => r.direction === "DEBIT")?.s).toBe(sums.find((r) => r.direction === "CREDIT")?.s);
  });

  it("an error after the balances are updated rolls everything back", async () => {
    const { app, db } = makeApp();
    const aiko = await signup(app, "aiko");
    const kenji = await signup(app, "kenji");
    db.exec("CREATE TRIGGER boom BEFORE INSERT ON notifications WHEN NEW.amount_yen = 777 BEGIN SELECT RAISE(ABORT, 'boom'); END;");
    const res = await sendMoney(app, aiko, kenji, 777, "boom-key-1");
    expect(res.statusCode).toBe(500);
    expect(res.json().code).toBe("INTERNAL_ERROR");
    expect(await balanceOf(app, aiko)).toBe(10000);
    expect(await balanceOf(app, kenji)).toBe(10000);
    const n = db.prepare("SELECT COUNT(*) AS n FROM transfers WHERE type = 'TRANSFER'").get() as { n: number };
    expect(n.n).toBe(0);
  });
});
