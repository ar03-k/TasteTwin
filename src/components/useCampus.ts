"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Action } from "@/lib/club";
import type { FoodAnswers } from "@/data/questions";
import type { LiveView } from "@/lib/profiles";
import { parseAnswers } from "@/lib/matching";
import { rememberEntry, inviteKey, draftKey, tabKey } from "@/lib/session";
export type Tab = "dna" | "blend" | "twin" | "privacy";
export type Run = (action: Action) => Promise<boolean>;
function requestedTab(): Tab {
  const tab = sessionStorage.getItem(tabKey);
  return tab === "blend" || tab === "twin" || tab === "privacy" ? tab : "dna";
}
export function useCampus() {
  const [view, set] = useState<LiveView>();
  const [tab, setTab] = useState<Tab>("dna");
  const [draft, setDraft] = useState<FoodAnswers | null>(null);
  const [busy, pending] = useState(false);
  const [error, fail] = useState(""),
    [offline, disconnect] = useState("");
  const [notice, say] = useState("");
  const sequence = useRef(0),
    writing = useRef(false),
    reading = useRef(false);
  const go = useCallback((t: Tab) => {
    setTab(t);
    sessionStorage.setItem(tabKey, t);
    say("");
    fail("");
    window.scrollTo({ top: 0 });
  }, []);
  const discard = useCallback(() => {
    sessionStorage.removeItem(draftKey);
    setDraft(null);
  }, []);
  const load = useCallback(
    async (action?: Action, mode: "boot" | "manual" | "poll" = "manual") => {
      if (writing.current || (mode === "poll" && reading.current)) return false;
      const n = ++sequence.current;
      if (action) {
        writing.current = true;
        pending(true);
      }
      if (mode !== "poll") {
        fail("");
        say("");
      }
      reading.current = true;
      try {
        if (mode === "boot") {
          rememberEntry();
          setTab(requestedTab());
          let food = null;
          try {
            food = parseAnswers(
              JSON.parse(sessionStorage.getItem(draftKey) || "null"),
            );
          } catch {}
          setDraft(food);
        }
        const invitation = sessionStorage.getItem(inviteKey);
        const del = action?.op === "delete";
        const res = await fetch("/api/taste-profile", {
          method: del ? "DELETE" : action ? "POST" : "GET",
          headers: {
            "X-TasteTwin": "pilot",
            "Content-Type": "application/json",
            ...(!action && invitation && invitation !== "invalid"
              ? { "X-TasteTwin-Invite": invitation }
              : {}),
          },
          body: action && !del ? JSON.stringify(action) : undefined,
          cache: "no-store",
          signal: AbortSignal.timeout(20000),
        });
        const body = await res.json();
        if (n !== sequence.current) return false;
        if (!res.ok) {
          if (res.status === 401) set(undefined);
          if (mode === "poll") disconnect(body.message);
          else fail(body.message);
          return false;
        }
        const next = body as LiveView;
        if (invitation === "invalid" && !action) next.incoming = "expired";
        disconnect("");
        if (action) {
          if (
            [
              "saveBlend",
              "join",
              "saveCampus",
              "joinCampus",
              "delete",
            ].includes(action.op)
          ) {
            sessionStorage.removeItem(inviteKey);
            go(
              del
                ? "dna"
                : action.op.toLowerCase().endsWith("campus")
                  ? "twin"
                  : "blend",
            );
          }
          if (action.op.startsWith("save") || del) discard();
          if (action.op === "nickname") say("Nickname updated.");
          if (action.op === "save") say("Saved to your TasteTwin account.");
          if (del) say("Your profile and connections were deleted.");
          if (action.op === "joinCampus" || action.op === "saveCampus")
            say(
              "You’ve joined TasteTwin. Discovery stays private until you opt in.",
            );
        }
        set(next);
        return true;
      } catch (e) {
        if (n === sequence.current) {
          if (e instanceof DOMException && e.name === "SecurityError")
            fail("Enable storage in this tab, then reopen your invite.");
          else if (action)
            fail(
              "We couldn’t confirm that change. Refresh to check before trying again.",
            );
          else
            disconnect(
              "Couldn’t refresh your account. Check your connection and try again.",
            );
        }
        return false;
      } finally {
        if (n === sequence.current) reading.current = false;
        if (action) {
          writing.current = false;
          pending(false);
        }
      }
    },
    [discard, go],
  );
  useEffect(() => {
    function invalidate() {
      sequence.current += 1;
    }
    function boot() {
      void load(undefined, "boot");
    }
    function poll() {
      if (document.visibilityState === "visible") void load(undefined, "poll");
    }
    boot();
    const timer = window.setInterval(poll, 10000);
    window.addEventListener("hashchange", boot);
    window.addEventListener("focus", poll);
    document.addEventListener("visibilitychange", poll);
    return () => {
      invalidate();
      clearInterval(timer);
      window.removeEventListener("hashchange", boot);
      window.removeEventListener("focus", poll);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [load]);
  function dismiss() {
    sessionStorage.removeItem(inviteKey);
    if (view?.incoming === "already") go("blend");
    void load();
  }
  return {
    view,
    tab,
    go,
    busy,
    draft,
    discard,
    run: load as Run,
    refresh: () => void load(),
    error,
    offline,
    notice,
    dismiss,
  };
}
