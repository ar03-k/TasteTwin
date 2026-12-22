import { config } from "dotenv";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getDb } from "../src/lib/prisma";
import { profileRequest } from "../src/lib/profiles";
import { fromHistory } from "./fixtures/food";
import { type Action } from "../src/lib/club";
config({ path: ".env.local", quiet: true });
config({ path: ".env", quiet: true });
async function main() {
  const url = new URL(process.env.DATABASE_URL ?? "postgresql://localhost");
  if (!["localhost", "127.0.0.1"].includes(url.hostname))
    throw new Error("Use a disposable local test database for this test.");
  const ids = ["a", "b", "c", "d", "e", "f"].map(
      (x) => "test_" + x + randomUUID(),
    ),
    [a, b, c, d, e, f] = ids,
    db = getDb();
  const call = (id: string, op?: string, extra: Partial<Action> = {}) =>
    profileRequest(
      id,
      ids,
      op ? { op, ...extra } : undefined,
      Date.parse("2026-12-21T08:00:00Z"),
    );
  const data = { adult: true, consent: true, preferences: fromHistory() };
  try {
    if ((await db.tasteProfile.count()) || (await db.diningLink.count()))
      throw new Error("Use an empty test database.");
    assert(!(await call(a)).hasProfile);
    assert(!(await profileRequest(a, [b])).admitted);
    await assert.rejects(call(a, "save", { ...data, adult: false }));
    const now = Date.parse("2026-12-21T08:00:00Z");
    // Reproduce an existing database with two accounts and no invitation, no campus
    // membership in common, no Blend, one account absent from the current host list.
    const fromA = (action?: Action, local = false) =>
      profileRequest(a, [a], action, now, undefined, local);
    const fromB = (action?: Action) => profileRequest(b, [], action, now);
    await call(a, "save", data);
    assert(!(await fromA({ op: "show", consent: true }, true)).localDuplicate);
    const prefs = Object.fromEntries(
      Object.entries(data.preferences).reverse(),
    );
    await db.tasteProfile.create({
      data: {
        clerkId: b,
        adult: true,
        preferences: { ...prefs, extra: "harmless" },
        nickname: "Private alias",
        invitedBy: "former-host",
      },
    });
    assert.equal(await db.tasteProfile.count(), 2);
    const diag = await fromA(undefined, true);
    assert(diag.localDuplicate && !diag.exact && !diag.links.length);
    assert(!JSON.stringify(diag).includes("Private alias"));
    assert(!JSON.stringify(diag).includes(b));
    assert(!(await fromA()).localDuplicate);
    await assert.rejects(fromA({ op: "request" }));
    assert((await fromB()).hasProfile);
    await fromB({ op: "show", consent: true });
    assert((await fromA()).exact && (await fromB()).exact);
    assert(!JSON.stringify(await fromA()).includes("Private alias"));
    assert.equal(await db.diningLink.count(), 0);
    const race = await Promise.allSettled([
      fromA({ op: "request" }),
      fromB({ op: "request" }),
    ]);
    assert.equal(race.filter((x) => x.status === "fulfilled").length, 1);
    const req = (await fromA()).links[0];
    assert(req && !req.partner && req.status === "pending");
    const receiver = req.sent ? fromB : fromA;
    const sender = req.sent ? fromA : fromB;
    await assert.rejects(sender({ op: "accept", id: req.id }));
    await receiver({ op: "accept", id: req.id });
    assert.equal((await fromA()).links[0].partner, "Private alias");
    assert.equal((await fromB()).links[0].status, "connected");
    await call(c, "save", data);
    await call(c, "show", { consent: true });
    assert(!(await call(c)).exact);
    assert((await fromA()).links[0].partner);
    await call(c, "hide");
    await fromB({ op: "hide" });
    assert(!(await fromA()).exact);
    await fromB({
      op: "save",
      ...data,
      preferences: { ...data.preferences, diet: "Vegetarian" },
    });
    await fromB({ op: "show", consent: true });
    assert(!(await fromA()).exact);
    await fromB({ op: "save", ...data });
    await fromB({ op: "show", consent: true });
    assert((await profileRequest(a, [a, c], undefined, now)).exact);
    console.log(
      "PASS two identical accounts across the database, no invite, anonymous 8/8, local hint, concurrent request, mutual reveal, busy and 7/8 exclusions",
    );
    const jan = await profileRequest(
      a,
      ids,
      undefined,
      Date.parse("2027-01-01T08:00:00Z"),
    );
    assert(!jan.season.open && !jan.exact && !jan.profile?.discoverable);
    const nextYear = await profileRequest(
      a,
      ids,
      undefined,
      Date.parse("2027-12-01T08:00:00Z"),
    );
    assert(
      nextYear.season.open &&
        !nextYear.exact &&
        !nextYear.profile?.discoverable,
    );
    const id = (await call(a, "request")).links[0].id;
    await call(b, "accept", { id });
    assert.equal((await call(a)).links[0].status, "connected");
    await call(b, "hide");
    assert.equal((await call(a)).links.length, 0);
    console.log(
      "PASS private save, read, allowlist, exact match, mutual consent and hide",
    );
    await call(b, "save", {
      ...data,
      preferences: { ...fromHistory(), spice: "Extra spicy" },
    });
    const invite = (await call(a, "invite")).links[0].id;
    const races = await Promise.allSettled(
      [b, c].map((x) => call(x, "join", { id: invite })),
    );
    assert.equal(races.filter((x) => x.status === "fulfilled").length, 1);
    const winner = races[0].status === "fulfilled" ? b : c;
    const pair = (await call(a)).links[0];
    assert.equal(pair.blend?.score, winner === b ? 95 : 100);
    await assert.rejects(
      call(a, "propose", {
        id: invite,
        slot: "Sat · 6 pm",
        venue: "Little Dumpling",
      }),
    );
    await call(winner, "pick", { id: invite, venue: "Little Dumpling" });
    assert.equal((await call(a)).links[0].theirs?.place, "Little Dumpling");
    const pickKey = (await call(a)).links[0].theirs!.key;
    await call(a, "bookmark", { id: invite, venue: pickKey });
    assert.deepEqual((await call(a)).profile?.saved, [pickKey]);
    assert.deepEqual((await call(winner)).profile?.saved, []);
    await call(a, "delete");
    assert.equal((await call(winner)).links.length, 0);
    console.log(
      "PASS update, concurrent invite claim, pick sharing, private bookmarks and account deletion",
    );

    const act = (user: string, action?: Action, token?: string) =>
      profileRequest(user, [a], action, now, token);
    await act(a, { op: "save", ...data });
    const link = (await act(a, { op: "invite" })).links[0].id;
    assert(!(await act(d)).admitted);
    await assert.rejects(act(d, { op: "save", ...data }));
    const preview = await act(d, undefined, link);
    assert.equal(preview.incoming, "blend");
    assert(!preview.profile && !preview.links.length && !preview.admitted);
    assert.equal((await act(a, undefined, link)).incoming, "self");
    await assert.rejects(act(d, { op: "saveCampus", ...data, id: link }));
    await assert.rejects(
      act(d, { op: "saveBlend", ...data, consent: false, id: link }),
    );
    const first = await Promise.allSettled(
      [d, e].map((u) => act(u, { op: "saveBlend", ...data, id: link })),
    );
    assert.equal(first.filter((r) => r.status === "fulfilled").length, 1);
    const [guest, other] = first[0].status === "fulfilled" ? [d, e] : [e, d];
    assert((await act(guest)).admitted);
    await assert.rejects(
      act(guest, { op: "nickname", nickname: "https://example.com" }),
    );
    await act(guest, { op: "nickname", nickname: "Momo Fan" });
    assert.equal((await act(a)).links[0].partner, "Momo Fan");
    assert.equal((await act(a)).links[0].personality, null);
    await act(guest, { op: "nickname", nickname: "" });
    assert.match((await act(a)).links[0].partner!, /^Foodie /);
    console.log(
      "PASS optional nickname visible only on connected link, reset to alias",
    );
    assert(!(await act(other)).admitted);
    assert.equal((await act(other, undefined, link)).incoming, "expired");
    assert.equal((await act(guest, undefined, link)).incoming, "already");
    await assert.rejects(act(a, { op: "simulate", id: link }));
    await assert.rejects(act(guest, { op: "campusInvite" }));
    const limited = (await act(guest, { op: "invite" })).links.find(
      (x) => x.status === "pending",
    )!.id;
    assert.equal((await act(f, undefined, limited)).incoming, "membersOnly");
    await assert.rejects(act(f, { op: "saveBlend", id: limited, ...data }));
    await act(guest, { op: "remove", id: link });
    assert((await act(guest)).profile);
    console.log(
      "PASS invite-only enrollment, single-use concurrent onboarding, replay rejection and host-only admission",
    );
    await assert.rejects(act(a, { op: "campusInvite" }));
    await call(other, "save", data);
    await act(a, { op: "show", consent: true });
    assert(!(await act(a)).exact);
    await act(other, { op: "show", consent: true });
    const request = (await act(a, { op: "request" })).links.find(
      (l) => l.kind === "twin",
    )!;
    assert(!request.partner);
    await assert.rejects(act(a, { op: "accept", id: request.id }));
    await assert.rejects(act(guest, { op: "accept", id: request.id }));
    assert(
      (await act(other, { op: "accept", id: request.id })).links[0].partner,
    );
    assert((await profileRequest(other, [b], undefined, now)).admitted);
    console.log(
      "PASS requests respect both profiles, only the matched user accepts, saved profiles survive host list changes",
    );
  } finally {
    await db.diningLink.deleteMany({ where: { owner: { in: ids } } });
    await db.tasteProfile.deleteMany({ where: { clerkId: { in: ids } } });
    assert.equal(
      await db.tasteProfile.count({ where: { clerkId: { in: ids } } }),
      0,
    );
    console.log("PASS test profiles removed");
    await db.$disconnect();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
