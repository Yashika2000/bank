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

  it("updates only the selected notice and keeps unread counts consistent", async () => {
    const { app, db } = makeApp();
    try {
      const sender = await signup(app, "sender");
      const receiver = await signup(app, "receiver");
      await sendMoney(app, sender, receiver, 500, "selected-notice-01");
      await app.inject({ method: "POST", url: "/api/notifications/read-all", headers: auth(receiver) });
      const before = (await app.inject({ method: "GET", url: "/api/notifications", headers: auth(receiver) })).json();
      const id = before.items[0].id;

      for (let retry = 0; retry < 2; retry++) {
        const update = await app.inject({ method: "POST", url: `/api/notifications/${id}/read-state`, headers: auth(receiver), payload: { read: false } });
        expect(update.statusCode).toBe(204);
        const list = (await app.inject({ method: "GET", url: "/api/notifications", headers: auth(receiver) })).json();
        expect(list.unreadCount).toBe(1);
        expect(list.items.find((n: { id: number }) => n.id === id).read).toBe(false);
        expect(list.items.filter((n: { id: number }) => n.id !== id).every((n: { read: boolean }) => n.read)).toBe(true);
        const me = (await app.inject({ method: "GET", url: "/api/me", headers: auth(receiver) })).json();
        expect(me.unreadCount).toBe(1);
      }

      const read = await app.inject({ method: "POST", url: `/api/notifications/${id}/read-state`, headers: auth(receiver), payload: { read: true } });
      expect(read.statusCode).toBe(204);
      const after = (await app.inject({ method: "GET", url: "/api/notifications", headers: auth(receiver) })).json();
      expect(after.unreadCount).toBe(0);
    } finally { await app.close(); db.close(); }
  });

  it("does not expose or modify another user's notices", async () => {
    const { app, db } = makeApp();
    try {
      const owner = await signup(app, "owner");
      const other = await signup(app, "other");
      await app.inject({ method: "POST", url: "/api/notifications/read-all", headers: auth(owner) });
      const list = (await app.inject({ method: "GET", url: "/api/notifications", headers: auth(owner) })).json();
      const id = list.items[0].id;
      const response = await app.inject({ method: "POST", url: `/api/notifications/${id}/read-state`, headers: auth(other), payload: { read: false } });
      expect(response.statusCode).toBe(404);
      const after = (await app.inject({ method: "GET", url: "/api/notifications", headers: auth(owner) })).json();
      expect(after.items[0].read).toBe(true);
      expect(after.unreadCount).toBe(0);
      const missing = await app.inject({ method: "POST", url: "/api/notifications/999999/read-state", headers: auth(owner), payload: { read: false } });
      expect(missing.statusCode).toBe(404);
    } finally { await app.close(); db.close(); }
  });

  it("validates notice updates and requires authentication", async () => {
    const { app, db } = makeApp();
    try {
      const customer = await signup(app, "validation");
      for (const id of ["0", "-1", "abc", "9007199254740992"]) {
        const response = await app.inject({ method: "POST", url: `/api/notifications/${id}/read-state`, headers: auth(customer), payload: { read: false } });
        expect(response.statusCode).toBe(400);
      }
      for (const payload of [{ read: "false" }, {}, { read: false, userId: 1 }]) {
        const response = await app.inject({ method: "POST", url: "/api/notifications/1/read-state", headers: auth(customer), payload });
        expect(response.statusCode).toBe(400);
      }
      const guest = await app.inject({ method: "POST", url: "/api/notifications/1/read-state", payload: { read: false } });
      expect(guest.statusCode).toBe(401);
    } finally { await app.close(); db.close(); }
  });
});
