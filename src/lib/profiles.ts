import "server-only";
import { seasonAt, label } from "./picks";
import { randomUUID } from "node:crypto";
import { getDb } from "./prisma";
import {
  apply,
  dashboard,
  Problem,
  validPending,
  type Action,
  type Club,
} from "./club";
import { identical, parseAnswers } from "./matching";
import { questions } from "@/data/questions";

export class AccessError extends Problem {}
export type InviteState =
  "blend" | "campus" | "expired" | "membersOnly" | "self" | "already" | null;
export type LiveView = ReturnType<typeof dashboard> & {
  host: boolean;
  admitted: boolean;
  incoming: InviteState;
  localDuplicate: boolean;
};
// Serialise requests and invite claims. Read only the caller’s links and matching profiles.
export async function profileRequest(
  id: string,
  allowed: string[],
  action?: Action,
  now = Date.now(),
  incoming?: string,
  localCheck = false,
): Promise<LiveView> {
  const ids = Array.from(new Set(allowed));
  const host = ids.includes(id);
  const season = seasonAt(now);
  const empty = (status: InviteState = null): LiveView => ({
    ...dashboard({ members: [], pairs: [], season }, id, now),
    host,
    admitted: host,
    incoming: status,
    localDuplicate: false,
  });
  return getDb().$transaction(
    async (db) => {
      if (action) await db.$executeRaw`SELECT pg_advisory_xact_lock(24861207)`;
      if (action?.op === "delete") {
        await db.diningLink.deleteMany({
          where: { OR: [{ owner: id }, { guest: id }] },
        });
        await db.tasteProfile.deleteMany({ where: { clerkId: id } });
        return empty();
      }
      const savingJoin =
        action?.op === "saveBlend" || action?.op === "saveCampus";
      const joining =
        savingJoin || action?.op === "join" || action?.op === "joinCampus";
      const token = joining ? action?.id : incoming;
      const me = await db.tasteProfile.findUnique({ where: { clerkId: id } });
      // Host invitations govern first-time entry only. An existing adult profile
      // can participate regardless of who originally invited them.
      const enrolled = host || !!me?.adult;
      if (!enrolled && !token) {
        if (action)
          throw new AccessError("Open your private sign-up link first.");
        return empty();
      }
      if (action?.op === "campusInvite")
        throw new Problem("Use TasteTwin to search directly.");
      // Do not read, prune or rewrite any other members' conversations.
      const pairs = await db.diningLink.findMany({
        where: {
          OR: [
            { owner: id },
            { guest: id },
            ...(token
              ? [{ id: token, guest: null, kind: { in: ["blend", "campus"] } }]
              : []),
          ],
        },
        orderBy: { created: "asc" },
      });
      const peers = Array.from(
        new Set(
          pairs
            .flatMap((l) => [l.owner, l.guest])
            .filter((v): v is string => !!v && v !== id),
        ),
      );
      const related = peers.length
        ? await db.tasteProfile.findMany({
            where: { clerkId: { in: peers }, adult: true },
            select: {
              id: true,
              clerkId: true,
              nickname: true,
              preferences: true,
              discoverable: true,
              recapYear: true,
            },
          })
        : [];
      const members: Club["members"] = [];
      for (const p of [...(me?.adult ? [me] : []), ...related]) {
        const food = parseAnswers(p.preferences);
        if (!food) continue;
        members.push({
          id: p.clerkId,
          alias: p.nickname || "Foodie " + p.id.slice(-6).toUpperCase(),
          nickname: p.nickname,
          food,
          visible: p.discoverable && season.open && p.recapYear === season.year,
          saved: p.clerkId === id ? me?.savedPicks : undefined,
        });
      }
      const current = members.find((m) => m.id === id);
      const valid = new Map(members.map((m) => [m.id, m]));
      const state: Club = {
        members,
        season,
        pairs: structuredClone(pairs).filter((l) => {
          if (!valid.has(l.owner) || (l.guest && !valid.has(l.guest)))
            return false;
          if (l.kind !== "twin") return true;
          if (!l.guest) return false;
          if (l.status === "connected") return true;
          return !!valid.get(l.owner)?.visible && !!valid.get(l.guest)?.visible;
        }),
      };
      const canSearch =
        current &&
        season.open &&
        (current.visible || action?.op === "show") &&
        identical(current.food, current.food);
      let localDuplicate = false;
      if (canSearch) {
        // PostgreSQL compares the eight named JSON fields, ignoring key order and
        // unrelated metadata. There is deliberately no campus or sponsor filter.
        const criteria = {
          adult: true,
          clerkId: { not: id },
          AND: questions.map((q) => ({
            preferences: { path: [q.id], equals: current.food[q.id] },
          })),
        };
        const matches = await db.tasteProfile.findMany({
          where: { ...criteria, discoverable: true, recapYear: season.year },
          select: { clerkId: true, preferences: true },
          orderBy: { id: "asc" },
        });
        const matchingIds = matches.map((p) => p.clerkId);
        // Reject candidates with an active connection or request to a third party.
        // Existing caller links, including previous declines, are evaluated in candidate().
        const occupied = matchingIds.length
          ? await db.diningLink.findMany({
              where: {
                kind: "twin",
                status: { in: ["connected", "pending"] },
                owner: { not: id },
                guest: { not: id },
                OR: [
                  { owner: { in: matchingIds } },
                  { guest: { in: matchingIds } },
                ],
              },
              select: { owner: true, guest: true, created: true, status: true },
            })
          : [];
        const busy = new Set(
          occupied
            .filter((l) => l.status === "connected" || validPending(l, now))
            .flatMap((l) => [l.owner, l.guest]),
        );
        const available = new Set(matchingIds.filter((x) => !busy.has(x)));
        for (const peer of members) {
          if (peer !== current && !available.has(peer.id)) peer.visible = false;
        }
        for (const row of matches) {
          const peerId = row.clerkId;
          const food = parseAnswers(row.preferences);
          if (food && available.has(peerId) && !valid.has(peerId)) {
            // The SQL comparison already proved equality. No name, other preferences,
            // private bookmarks or Clerk details are needed for this anonymous preview.
            members.push({ id: peerId, alias: "", food, visible: true });
          }
        }
        // An organiser using their own local test instance can diagnose two
        // identical saves where the second test account has not enabled discovery.
        // This hint never grants the ability to request a private profile.
        if (localCheck && host && !matches.length) {
          localDuplicate = !!(await db.tasteProfile.findFirst({
            where: criteria,
            select: { adult: true },
          }));
        }
      }
      const invite = token
        ? state.pairs.find((p) => p.id === token)
        : undefined;
      let preview: InviteState = null;
      if (token) {
        if (!invite || !["blend", "campus"].includes(invite.kind))
          preview = "expired";
        else if (!valid.has(invite.owner)) preview = "expired";
        else if (invite.owner === id) preview = "self";
        else if (
          invite.kind === "blend" &&
          invite.guest === id &&
          invite.status === "connected"
        )
          preview = "already";
        else if (
          invite.guest ||
          !validPending(invite, now) ||
          (invite.kind === "campus" && !season.open)
        )
          preview = "expired";
        else if (!enrolled && !ids.includes(invite.owner))
          preview = "membersOnly";
        else preview = invite.kind === "blend" ? "blend" : "campus";
      }
      if (!enrolled && !action) return empty(preview);
      const hasProfile = !!current;
      if (joining) {
        const requested =
          action?.op === "joinCampus" || action?.op === "saveCampus"
            ? "campus"
            : "blend";
        if (preview !== requested || !invite)
          throw new Problem(
            "This link is unavailable. Check the invite or ask for a fresh one.",
          );
        if (savingJoin === hasProfile)
          throw new Problem("Your profile changed. Refresh before joining.");
      }
      if (!enrolled && !savingJoin)
        throw new AccessError("A campus host needs to invite you first.");
      const sponsor = !enrolled ? invite?.owner : undefined;
      if (action) {
        const editingName = action.op === "nickname";
        const providedName =
          editingName ||
          ((action.op === "save" || savingJoin) &&
            action.nickname !== undefined);
        const nickname = providedName ? label(action.nickname, 24) : "";
        if (providedName && !nickname && action.nickname !== "")
          throw new Problem(
            "Choose a nickname of 2–24 letters or numbers. Leave out links and contact details.",
          );
        if (editingName) {
          if (!hasProfile) throw new Problem("Save your Food DNA first.");
          const saved = await db.tasteProfile.update({
            where: { clerkId: id },
            data: { nickname: nickname || null },
          });
          const current = members.find((m) => m.id === id)!;
          current.alias =
            saved.nickname || "Foodie " + saved.id.slice(-6).toUpperCase();
          current.nickname = saved.nickname;
        } else if (savingJoin) {
          apply(state, id, { ...action, op: "save" }, randomUUID(), "", now);
          apply(
            state,
            id,
            { op: preview === "campus" ? "joinCampus" : "join", id: token },
            randomUUID(),
            "",
            now,
          );
        } else {
          apply(state, id, action, randomUUID(), "", now);
        }
        const m = members.find((x) => x.id === id);
        if (sponsor && me) {
          await db.diningLink.deleteMany({
            where: { OR: [{ owner: id }, { guest: id }] },
          });
        }
        if (m && ["bookmark", "unsave"].includes(action.op)) {
          await db.tasteProfile.update({
            where: { clerkId: id },
            data: { savedPicks: m.saved ?? [] },
          });
        }
        if (
          m &&
          ["save", "saveBlend", "saveCampus", "show", "hide"].includes(
            action.op,
          )
        ) {
          const values = {
            adult: true,
            preferences: m.food,
            ...(sponsor ? { invitedBy: sponsor, savedPicks: [] } : {}),
            ...(providedName ? { nickname: nickname || null } : {}),
            discoverable: m.visible,
            recapYear: m.visible ? season.year : null,
          };
          const saved = await db.tasteProfile.upsert({
            where: { clerkId: id },
            create: { ...values, clerkId: id },
            update: values,
          });
          m.alias =
            saved.nickname || "Foodie " + saved.id.slice(-6).toUpperCase();
          m.nickname = saved.nickname;
          // A privacy change must also remove links to profiles no longer present.
          if (action.op === "hide")
            await db.diningLink.deleteMany({
              where: { kind: "twin", OR: [{ owner: id }, { guest: id }] },
            });
          const old = parseAnswers(me?.preferences);
          if (
            action.op === "save" &&
            JSON.stringify(old) !== JSON.stringify(m.food)
          )
            await db.diningLink.deleteMany({
              where: { OR: [{ owner: id }, { guest: id }] },
            });
        }
        const dropped = pairs
          .filter(
            (p) =>
              (p.owner === id ||
                p.guest === id ||
                (joining && p.id === token)) &&
              !state.pairs.some((l) => l.id === p.id),
          )
          .map((p) => p.id);
        if (dropped.length)
          await db.diningLink.deleteMany({ where: { id: { in: dropped } } });
        for (const pair of state.pairs) {
          const before = pairs.find((l) => l.id === pair.id);
          if (!before) await db.diningLink.create({ data: pair });
          else if (JSON.stringify(before) !== JSON.stringify(pair))
            await db.diningLink.update({ where: { id: pair.id }, data: pair });
        }
      }
      return {
        ...dashboard(state, id, now),
        host,
        admitted: true,
        incoming: action ? null : preview,
        localDuplicate:
          localDuplicate && !!current?.visible && action?.op !== "hide",
      };
    },
    { timeout: 15000 },
  );
}
