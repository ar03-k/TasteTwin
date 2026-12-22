import { seasonAt, indiaDate, mealTime } from "../src/lib/picks";
import { test } from "node:test";
import assert from "node:assert/strict";
import { seed, fromHistory } from "./fixtures/food";
import { dashboard, apply, table } from "../src/lib/club";
import {
  identical,
  calculateCompatibility,
  parseAnswers,
} from "../src/lib/matching";
import { readPlaces, searchCall, liveSearch } from "../src/lib/dineout";
const food = fromHistory();
test("order aggregates reproduce sample profile, 95% friend is not a Twin", () => {
  const s = seed(),
    friend = s.members.at(-1)!.food;
  for (const p of s.members)
    assert.deepEqual(parseAnswers({ ...p.food, secret: 1 }), p.food);
  assert.deepEqual(s.members[0].food, food);
  assert.equal(calculateCompatibility(food, friend).score, 95);
  assert.equal(identical(food, friend), false);
  assert.equal(parseAnswers({ ...food, dish: "fake" }), null);
});
test("100% blend cannot bypass diet or unresolved Other responses", () => {
  const alt = { ...food, diet: "Vegetarian" };
  assert.equal(calculateCompatibility(food, alt).score, 100);
  assert(!identical(food, alt));
  assert(!identical({ ...alt, dish: "Other" }, { ...alt, dish: "Other" }));
});
test("private by default, mutual consent, one Twin, hiding severs link", () => {
  const s = seed();
  apply(
    s,
    "a",
    { op: "save", preferences: food, adult: true, consent: true },
    "",
    "A",
  );
  assert.equal(dashboard(s, "a").exact, false);
  assert.throws(() => apply(s, "a", { op: "show" }, "", ""));
  apply(s, "a", { op: "show", consent: true }, "", "");
  assert.equal(dashboard(s, "a").exact, true);
  apply(s, "a", { op: "request" }, "link", "");
  assert.equal(dashboard(s, "a").links[0].partner, null);
  assert.throws(() => apply(s, "a", { op: "accept", id: "link" }, "", ""));
  apply(s, "m0", { op: "accept", id: "link" }, "", "");
  assert.equal(dashboard(s, "a").links[0].partner, "Kabir");
  assert.throws(() => apply(s, "a", { op: "request" }, "new", ""));
  apply(s, "a", { op: "hide" }, "", "");
  assert.equal(dashboard(s, "m0").links.length, 0);
});
test("expired invitation, self acceptance and replay fail", () => {
  const s = seed();
  apply(s, "m0", { op: "invite" }, "old", "", 0);
  assert.throws(() => apply(s, "friend", { op: "join", id: "old" }, "", ""));
  apply(s, "m0", { op: "invite" }, "link", "");
  assert.throws(() => apply(s, "m0", { op: "join", id: "link" }, "", ""));
  apply(s, "friend", { op: "join", id: "link" }, "", "");
  assert.throws(() => apply(s, "m2", { op: "join", id: "link" }, "", ""));
  assert(!JSON.stringify(dashboard(s, "m0").links).includes("Extra spicy"));
  assert.equal(dashboard(s, "m2").links.length, 0);
});
test("lower price ceiling and two distinct confirmations required", () => {
  const s = seed();
  assert.equal(table(food, { ...food, budget: "Under ₹150" }).cap, 149);
  apply(
    s,
    "friend",
    { op: "save", adult: true, consent: true, preferences: food },
    "",
    "",
  );
  apply(s, "friend", { op: "show", consent: true }, "", "");
  apply(s, "m0", { op: "request" }, "link", "");
  apply(s, "friend", { op: "accept", id: "link" }, "", "");
  const action = {
    op: "propose",
    slot: indiaDate(Date.now() + 86400000),
    cost: 219,
    id: "link",
    venue: "Little Dumpling",
  };
  assert.throws(() =>
    apply(s, "friend", { ...action, venue: "https://example.com" }, "", ""),
  );
  assert.throws(() => apply(s, "friend", { ...action, cost: 300 }, "", ""));
  assert.throws(() =>
    apply(
      s,
      "friend",
      { ...action, slot: indiaDate(Date.now() - 86400000) },
      "",
      "",
    ),
  );
  assert(Number.isNaN(mealTime("2026-02-29T12:34")));
  apply(s, "m0", action, "old", "");
  const old = s.pairs[0].proposal!;
  apply(s, "m0", { op: "cancel", id: "link", slot: old }, "", "");
  apply(s, "m0", action, "new", "");
  assert.throws(() =>
    apply(s, "friend", { op: "confirm", id: "link", slot: old }, "", ""),
  );
  const confirm = { op: "confirm", slot: s.pairs[0].proposal!, id: "link" };
  assert.throws(() => apply(s, "m0", confirm, "", ""));
  apply(s, "friend", confirm, "", "");
  assert(s.pairs[0].agreed);
  apply(
    s,
    "friend",
    {
      op: "save",
      preferences: { ...food, dish: "Burger" },
      adult: true,
      consent: true,
    },
    "",
    "",
  );
  assert.equal(s.pairs.length, 0);
});
test("Swiggy MCP initialise, session and tool contract with mock transport", async () => {
  const original = global.fetch;
  const payload = {
    success: true,
    data: {
      restaurants: [{ name: "Test", locality: "Campus", costForTwo: "₹400" }],
    },
  };
  const methods: string[] = [];
  try {
    global.fetch = async (url, opts) => {
      assert.equal(url, "https://mcp.swiggy.com/dineout");
      const body = JSON.parse(String(opts?.body));
      methods.push(body.method);
      if (body.method === "initialize")
        return Response.json(
          { result: { protocolVersion: "2025-03-26" } },
          { headers: { "Mcp-Session-Id": "demo" } },
        );
      assert.equal(new Headers(opts?.headers).get("mcp-session-id"), "demo");
      if (!body.id) return new Response(null, { status: 202 });
      assert.deepEqual(body, searchCall("Chinese"));
      return new Response(
        "data: " +
          JSON.stringify({
            id: 2,
            result: { content: [{ text: JSON.stringify(payload) }] },
          }) +
          "\n\n",
        { headers: { "content-type": "text/event-stream" } },
      );
    };
    assert.deepEqual(
      await liveSearch("mock", "Chinese"),
      readPlaces({ structuredContent: payload }),
    );
    assert.deepEqual(methods, [
      "initialize",
      "notifications/initialized",
      "tools/call",
    ]);
  } finally {
    global.fetch = original;
  }
});

test("A private Blend supports shared picks and personal bookmarks but no dining operations", () => {
  const s = seed();
  apply(s, "m0", { op: "invite" }, "link", "");
  apply(s, "friend", { op: "join", id: "link" }, "", "");
  const view = () => dashboard(s, "m0").links[0];
  assert.equal(view().table, null);
  for (const op of ["cancel", "propose", "confirm"])
    assert.throws(() =>
      apply(
        s,
        "m0",
        {
          op,
          id: "link",
          slot: indiaDate(Date.now() + 86400000),
          venue: "Little Dumpling",
        },
        "",
        "",
      ),
    );
  assert.throws(() =>
    apply(
      s,
      "friend",
      { op: "pick", id: "link", venue: "https://example.com" },
      "",
      "",
    ),
  );
  apply(
    s,
    "friend",
    { op: "pick", id: "link", venue: "Little Dumpling" },
    "",
    "",
  );
  apply(s, "m0", { op: "pick", id: "link", venue: "Steam Society" }, "", "");
  assert.equal(view().mine?.place, "Steam Society");
  assert.equal(view().theirs?.place, "Little Dumpling");
  assert.throws(() =>
    apply(
      s,
      "m2",
      { op: "bookmark", id: "link", venue: view().theirs!.key },
      "",
      "",
    ),
  );
  for (let j = 0; j < 2; j++)
    apply(
      s,
      "m0",
      { op: "bookmark", id: "link", venue: view().theirs!.key },
      "",
      "",
    );
  assert.deepEqual(dashboard(s, "friend").profile?.saved, []);
  const savedKey = view().theirs!.key;
  apply(s, "m0", { op: "remove", id: "link" }, "", "");
  assert.deepEqual(dashboard(s, "m0").profile?.saved, [savedKey]);
  apply(s, "m0", { op: "unsave", venue: savedKey }, "", "");
  assert.deepEqual(dashboard(s, "m0").profile?.saved, []);
});
test("December in India gates Twin discovery but never blocks friend invitations", () => {
  const s = seed();
  s.season = seasonAt(Date.parse("2026-11-30T18:29:59Z"));
  assert(!s.season.open);
  assert.throws(() =>
    apply(s, "friend", { op: "show", consent: true }, "", ""),
  );
  apply(s, "friend", { op: "invite" }, "f", "");
  assert.equal(dashboard(s, "friend").links.length, 1);
  s.season = seasonAt(Date.parse("2026-11-30T18:30:00Z"));
  assert(s.season.open);
  apply(s, "friend", { op: "show", consent: true }, "", "");
  assert(!seasonAt(Date.parse("2026-12-31T18:30:00Z")).open);
});

test("declining prevents an immediate rematch and a third account cannot accept", () => {
  const state = seed();
  apply(
    state,
    "friend",
    { op: "save", adult: true, consent: true, preferences: food },
    "",
    "",
  );
  apply(state, "friend", { op: "show", consent: true }, "", "");
  apply(state, "friend", { op: "request" }, "pair", "");
  assert.throws(() => apply(state, "m1", { op: "accept", id: "pair" }, "", ""));
  apply(state, "m0", { op: "remove", id: "pair" }, "", "");
  assert(!dashboard(state, "friend").exact);
  assert(!dashboard(state, "m0").exact);
  assert.equal(dashboard(state, "friend").links.length, 0);
  assert.throws(() => apply(state, "friend", { op: "request" }, "repeat", ""));
});
