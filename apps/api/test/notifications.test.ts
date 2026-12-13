import { describe, expect, it } from "vitest";
import { auth, makeApp, sendMoney, signup } from "./helpers.js";

describe("notifications", () => {
  it("the receiver gets a notification, the sender does not, and read-all clears the badge", async () => {
    const { app } = makeApp();
    const aiko = await signup(app, "aiko", "AIKO TANAKA");
    const kenji = await signup(app, "kenji", "KENJI SATO");

    const before = (await app.inject({ method: "GET", url: "/api/notifications", headers: auth(kenji) })).json();
    expect(before.unreadCount).toBe(1); // the "account opened" notice
    expect(before.items[0].type).toBe("ACCOUNT_OPENED");

    await sendMoney(app, aiko, kenji, 3000, "note-key-01");

    const kenjiList = (await app.inject({ method: "GET", url: "/api/notifications", headers: auth(kenji) })).json();
    expect(kenjiList.unreadCount).toBe(2);
    expect(kenjiList.items[0]).toMatchObject({ type: "MONEY_RECEIVED", message: "You received 3,000 yen from AIKO TANAKA", read: false });

    const aikoList = (await app.inject({ method: "GET", url: "/api/notifications", headers: auth(aiko) })).json();
    expect(aikoList.unreadCount).toBe(1); // only her own "account opened"

    const me = (await app.inject({ method: "GET", url: "/api/me", headers: auth(kenji) })).json();
    expect(me.unreadCount).toBe(2);

    const read = await app.inject({ method: "POST", url: "/api/notifications/read-all", headers: auth(kenji) });
    expect(read.statusCode).toBe(204);
    const after = (await app.inject({ method: "GET", url: "/api/notifications", headers: auth(kenji) })).json();
    expect(after.unreadCount).toBe(0);
    expect(after.items.every((n: { read: boolean }) => n.read)).toBe(true);
  });

  it("needs a session", async () => {
    const { app } = makeApp();
    const res = await app.inject({ method: "GET", url: "/api/notifications" });
    expect(res.statusCode).toBe(401);
  });
});
