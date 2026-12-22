import { pickAt, label, maxPrice, mealTime, mealLabel } from "./picks";
import { type FoodAnswers, questions } from "@/data/questions";

import { parseAnswers, identical, calculateCompatibility } from "./matching";
import { getPersonality } from "./personality";

export type Member = {
  id: string;
  alias: string;
  nickname?: string | null;
  food: FoodAnswers;
  visible: boolean;
  saved?: string[];
};
export type Pair = {
  id: string;
  kind: string;
  owner: string;
  guest: string | null;
  ownerPick?: string | null;
  guestPick?: string | null;
  status: string;
  created: string;
  proposal: string | null;
  proposer: string | null;
  agreed: boolean;
};
export type Club = {
  members: Member[];
  pairs: Pair[];
  season?: { year: number; open: boolean };
};
export type Action = {
  op: string;
  nickname?: string;
  id?: string;
  preferences?: unknown;
  adult?: boolean;
  consent?: boolean;
  slot?: string;
  venue?: string;
  dish?: string;
  cost?: number;
};
export class Problem extends Error {}
const day = 86400000;
const bands = questions.find((q) => q.id === "budget")!.options;
export function table(a: FoodAnswers, b: FoodAnswers) {
  const budget =
    bands[Math.min(bands.indexOf(a.budget), bands.indexOf(b.budget))];
  return {
    budget,
    cap: maxPrice(budget),
    cuisine:
      a.cuisine === b.cuisine && a.cuisine !== "Other" ? a.cuisine : "Cafe",
  };
}
export function validPending(l: Pick<Pair, "created" | "status">, now: number) {
  const age = now - Date.parse(l.created);
  return l.status === "pending" && age >= 0 && age < day;
}
const member = (s: Club, id: string | null) =>
  s.members.find((m) => m.id === id);
const mine = (l: Pair, id: string) => l.owner === id || l.guest === id;
const other = (l: Pair, id: string) => (l.owner === id ? l.guest : l.owner);
function clearLinks(s: Club, id: string, kind?: string) {
  s.pairs = s.pairs.filter((l) => !mine(l, id) || (kind && l.kind !== kind));
}
function prune(s: Club, now: number) {
  s.pairs = s.pairs.filter(
    (l) => l.status !== "pending" || validPending(l, now),
  );
}
function candidate(s: Club, m: Member) {
  if (
    s.season?.open === false ||
    !m.visible ||
    s.pairs.some(
      (p) => p.kind === "twin" && p.status !== "declined" && mine(p, m.id),
    )
  )
    return;
  return s.members.find(
    (p) =>
      p.visible &&
      p.id !== m.id &&
      identical(m.food, p.food) &&
      !s.pairs.some(
        (l) =>
          l.kind === "twin" &&
          mine(l, p.id) &&
          (l.status !== "declined" || mine(l, m.id)),
      ),
  );
}
// Return a projection. Only the owner ever receives a full profile or a reusable invite.
export function dashboard(s: Club, id: string, now = Date.now()) {
  prune(s, now);
  const me = member(s, id);
  const links = s.pairs
    .filter(
      (l) => mine(l, id) && l.kind !== "campus" && l.status !== "declined",
    )
    .map((l) => {
      const peer = member(s, other(l, id));
      const accepted = l.status === "connected" && peer && me;
      return {
        id: l.id,
        kind: l.kind,
        status: l.status,
        sent: l.owner === id,
        expires: Date.parse(l.created) + day,
        partner: accepted ? peer.alias : null,
        personality:
          accepted && l.kind === "twin" ? getPersonality(peer.food).name : null,
        blend:
          accepted && l.kind === "blend"
            ? calculateCompatibility(me.food, peer.food)
            : null,
        table: accepted && l.kind === "twin" ? table(me.food, peer.food) : null,
        mine:
          accepted && l.kind === "blend"
            ? pickAt(l.owner === id ? l.ownerPick : l.guestPick)
            : null,
        theirs:
          accepted && l.kind === "blend"
            ? pickAt(l.owner === id ? l.guestPick : l.ownerPick)
            : null,
        proposal: l.kind === "twin" ? l.proposal : null,
        offered: l.kind === "twin" && l.proposer === id,
        agreed: l.kind === "twin" && l.agreed,
      };
    });
  return {
    success: true,
    season: s.season ?? { year: 2026, open: true },
    hasProfile: !!me,
    profile: me
      ? {
          alias: me.alias,
          nickname: me.nickname ?? null,
          preferences: me.food,
          discoverable: me.visible,
          saved: me.saved ?? [],
        }
      : null,
    exact: !!me && !!candidate(s, me),
    links,
  };
}
export type Dashboard = ReturnType<typeof dashboard>;
export type LinkView = Dashboard["links"][number];
export function apply(
  s: Club,
  id: string,
  a: Action,
  key: string,
  alias: string,
  now = Date.now(),
) {
  prune(s, now);
  const me = member(s, id);
  if (a.op === "delete") {
    clearLinks(s, id);
    s.members = s.members.filter((m) => m.id !== id);
    return;
  }
  if (a.op === "save") {
    const food = parseAnswers(a.preferences);
    if (!food || a.adult !== true || a.consent !== true)
      throw new Problem("Check your answers, age and consent.");
    if (!me) s.members.push({ id, food, alias, visible: false });
    else if (questions.some((q) => me.food[q.id] !== food[q.id])) {
      clearLinks(s, id);
      me.food = food;
      me.visible = false;
    }
    return;
  }
  if (!me) throw new Problem("Save your Food DNA first.");
  if (a.op === "unsave") {
    me.saved = (me.saved || []).filter((x) => x !== a.venue);
    return;
  }
  if (s.season?.open === false && ["show", "request", "accept"].includes(a.op))
    throw new Problem("TasteTwin opens in December.");
  if (a.op === "hide") {
    me.visible = false;
    clearLinks(s, id, "twin");
    return;
  }
  if (a.op === "show") {
    if (a.consent !== true) throw new Problem("Opt in to discovery first.");
    if (!identical(me.food, me.food))
      throw new Problem(
        "Replace “Other” answers before searching for an exact Twin.",
      );
    me.visible = true;
    return;
  }
  if (a.op === "invite" || a.op === "request") {
    const kind = a.op === "request" ? "twin" : "blend";
    const twin = a.op === "request";
    const peer = twin ? candidate(s, me) : undefined;
    if (twin && !peer)
      throw new Problem(
        "No exact Twin available right now. Refresh to check again.",
      );
    if (
      !twin &&
      s.pairs.some(
        (l) => l.owner === id && l.status === "pending" && l.kind === kind,
      )
    )
      throw new Problem("Use or cancel your open invitation first.");
    s.pairs.push({
      id: key,
      owner: id,
      guest: peer?.id ?? null,
      kind,
      status: "pending",
      created: new Date(now).toISOString(),
      proposal: null,
      proposer: null,
      agreed: false,
    });
    return;
  }
  const link = s.pairs.find((l) => l.id === a.id);
  if (!link) throw new Problem("This invitation expired or was removed.");
  if (
    a.op === "join" &&
    link.kind === "blend" &&
    link.status === "pending" &&
    !link.guest
  ) {
    if (link.owner === id)
      throw new Problem(
        "Send this link to a friend who has a different account.",
      );
    if (
      s.pairs.some(
        (l) => l.kind === "blend" && mine(l, id) && mine(l, link.owner),
      )
    )
      throw new Problem("You already have a Blend together.");
    link.guest = id;
    link.status = "connected";
    return;
  }
  if (
    a.op === "joinCampus" &&
    link.kind === "campus" &&
    link.status === "pending" &&
    !link.guest &&
    link.owner !== id &&
    s.season?.open !== false
  ) {
    s.pairs = s.pairs.filter((l) => l.id !== link.id);
    return;
  }
  if (!mine(link, id)) throw new Problem("Invitation unavailable.");
  if (link.status === "declined") throw new Problem("Request closed.");
  if (a.op === "remove") {
    if (
      link.kind === "twin" &&
      link.guest === id &&
      link.status === "pending"
    ) {
      link.status = "declined";
      return;
    }
    s.pairs = s.pairs.filter((l) => l !== link);
    return;
  }
  const peer = member(s, other(link, id));
  if (!peer) throw new Problem("Your friend has not joined yet.");
  if (
    a.op === "accept" &&
    link.guest === id &&
    link.kind === "twin" &&
    link.status === "pending" &&
    peer.visible &&
    me.visible &&
    identical(me.food, peer.food)
  ) {
    link.status = "connected";
    return;
  }
  if (link.status !== "connected")
    throw new Problem("Both students must agree first.");
  if (link.kind === "blend") {
    const owner = link.owner === id;
    if (a.op === "pick") {
      const place = label(a.venue),
        dish = me.food.dish === "Other" ? label(a.dish, 40) : me.food.dish;
      if (a.venue !== "" && (!place || !dish))
        throw new Problem(
          "Use a short restaurant and dish name, without links or contact details.",
        );
      const key = place ? JSON.stringify([place, dish]) : null;
      if (owner) link.ownerPick = key;
      else link.guestPick = key;
      return;
    }
    const choice = owner ? link.guestPick : link.ownerPick;
    if (a.op === "bookmark" && choice && choice === a.venue) {
      me.saved = Array.from(new Set([...(me.saved || []), choice]));
      return;
    }
    throw new Problem("Blend is for sharing food picks.");
  }
  if (link.kind !== "twin") throw new Problem("No Twin Table for this link.");
  if (a.op === "propose") {
    if (link.proposal)
      throw new Problem(
        "Withdraw or decline the current proposal before starting a new plan.",
      );
    const place = label(a.venue);
    const when = mealTime(a.slot || "");
    const cost = a.cost;
    const { cap } = table(me.food, peer.food);
    if (!place)
      throw new Problem("Enter the name of a public restaurant or café.");
    if (!Number.isFinite(when) || when <= now || when > now + 30 * day)
      throw new Problem(
        "Choose a future time within the next 30 days, in India time.",
      );
    if (
      typeof cost !== "number" ||
      !Number.isSafeInteger(cost) ||
      cost < 1 ||
      cost > (cap ?? 10000)
    )
      throw new Problem("The estimate must fit both budgets.");
    link.proposal = [
      place,
      mealLabel(when),
      "₹" + cost + " each",
      "₹" + cost * 2 + " total",
    ].join(" · ");
    // Store the time and a revision with the label so stale confirmations cannot accept a replacement.
    link.proposal = JSON.stringify({
      text: link.proposal,
      when,
      revision: key,
    });
    link.proposer = id;
    link.agreed = false;
    return;
  }
  if (
    a.op === "confirm" &&
    link.proposal &&
    !link.agreed &&
    link.proposer !== id &&
    link.proposal === a.slot
  ) {
    if (planInfo(link.proposal).when <= now)
      throw new Problem(
        "This proposal has passed. Clear it and choose a new time.",
      );
    link.agreed = true;
    return;
  }
  if (a.op === "cancel" && link.proposal && link.proposal === a.slot) {
    link.proposal = null;
    link.proposer = null;
    link.agreed = false;
    return;
  }
  throw new Problem("That action is unavailable. Refresh and try again.");
}
export function planInfo(value: string): { text: string; when: number } {
  try {
    const item = JSON.parse(value);
    if (typeof item?.text === "string" && Number.isFinite(item?.when))
      return item;
  } catch {}
  return {
    text: "An earlier sample plan. Clear it to propose a real venue.",
    when: 0,
  };
}
