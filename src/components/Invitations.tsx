import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Copy, Share2, LockKeyhole, UserPlus } from "lucide-react";
import type { LinkView } from "@/lib/club";
import { mealLabel } from "@/lib/picks";
import { inviteKey } from "@/lib/session";
import type { Run, useCampus } from "./useCampus";
type Campus = ReturnType<typeof useCampus>;

export function ShareInvite({
  link,

  host,
  run,
}: {
  link?: LinkView;

  host: boolean;
  run: Run;
}) {
  const [msg, report] = useState("");
  const title = "Compare our tastes on TasteTwin";
  if (!link)
    return (
      <div className="actions">
        <button
          className="btn dark"
          onClick={() => {
            report("");
            void run({ op: "invite" });
          }}
        >
          <UserPlus />
          Create friend invite
        </button>
      </div>
    );
  const url = location.origin + "/pilot#" + link.id;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      report("Link copied. Send it privately.");
    } catch {
      report("Select the link above and copy it manually.");
    }
  }
  return (
    <div className="inviteBox">
      <label>
        <b>One person · expires {mealLabel(link.expires)}</b>
        <input
          aria-label="Invitation link"
          className="field"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
        />
      </label>
      <p className="note">
        {host
          ? "Send privately to one student aged 18+. The first eligible person to accept can join TasteTwin."
          : "This invite works with another TasteTwin member."}
      </p>
      {["localhost", "127.0.0.1"].includes(location.hostname) && (
        <p className="note mt-2">
          Local link. Use a separate browser on this computer, or deploy before
          sending it to another device.
        </p>
      )}
      <div className="actions">
        <button className="btn small dark" onClick={copy}>
          <Copy />
          Copy link
        </button>
        {typeof navigator.share === "function" && (
          <button
            className="btn small line"
            onClick={async () => {
              try {
                await navigator.share({ title, text: title, url });
              } catch (e) {
                if ((e as Error).name !== "AbortError")
                  report("Use Copy link instead.");
              }
            }}
          >
            <Share2 />
            Share
          </button>
        )}
        <button
          className="textlink"
          onClick={() => run({ op: "remove", id: link.id })}
        >
          Cancel invite
        </button>
      </div>
      <small role="status">{msg}</small>
    </div>
  );
}
export function Welcome({ c }: { c: Campus }) {
  const { view, run, draft, discard, dismiss } = c;
  const [adult, age] = useState(false),
    [consent, agree] = useState(false);
  const { profile, incoming, admitted } = view!;
  const [nickname, setName] = useState("");
  const blend = incoming === "blend",
    campus = incoming === "campus",
    invited = blend || campus;
  const wrong = incoming && !invited;
  const description = blend
    ? "Compare your saved Food DNA with the sender. You’ll both see an alias, your score and shared preferences. Restaurant picks are optional."
    : campus
      ? "Join TasteTwin. You decide separately whether to look for an exact Twin. This invite won’t automatically pair you."
      : "Your answers stay private until you choose to compare or opt in to discovery.";
  if (wrong)
    return (
      <section className="quiz panel enter">
        <h3>
          {incoming === "self"
            ? "This is your own invite."
            : incoming === "already"
              ? "You’ve already joined this Blend."
              : incoming === "membersOnly"
                ? "This link is for existing members."
                : "This link is unavailable."}
        </h3>
        <p>
          {incoming === "self"
            ? "Send it to a friend using a different account."
            : incoming === "already"
              ? "Open Taste Blend to see your shared picks."
              : incoming === "membersOnly"
                ? "Ask a host to invite you first."
                : "It may have expired, been used or been cancelled. Ask the sender for a fresh link."}
        </p>
        <button className="btn dark mt-6" onClick={dismiss}>
          {incoming === "already" ? "View my Blends" : "Dismiss link"}
        </button>
      </section>
    );
  if (!admitted && !invited)
    return (
      <section className="quiz panel enter">
        <span className="micro">
          <LockKeyhole size={17} />
          Private pilot
        </span>
        <h2>You’re signed in.</h2>
        <p>
          Open a private sign-up link from a TasteTwin host in this browser to
          join. If you’re the organiser, check your Clerk user ID in
          PILOT_USER_IDS.
        </p>
        {draft && (
          <button className="textlink mt-4" onClick={discard}>
            Clear my quiz draft
          </button>
        )}
        <button
          className="textlink mt-6 block"
          onClick={() => {
            if (
              confirm(
                "Delete any stored TasteTwin profile and connections for this account?",
              )
            )
              void run({ op: "delete" });
          }}
        >
          Delete any previous profile
        </button>
      </section>
    );
  const needsSave = !profile || !invited;
  return (
    <section className="quiz panel enter">
      <span className="micro accent">
        {invited ? "Private invitation" : "Food DNA"} · 18+
      </span>
      <h2>
        {blend
          ? "You’re invited to Blend."
          : campus
            ? "Join TasteTwin."
            : profile
              ? "Update your Food DNA?"
              : draft
                ? "Make it yours."
                : "First, your food story."}
      </h2>
      <p>{description}</p>
      {needsSave && !draft ? (
        <>
          <p className="mt-4">
            Answer eight quick questions in this tab.{" "}
            {invited ? "Your invitation will be waiting here." : ""}
          </p>
          <Link className="btn dark mt-6" href="/food-dna">
            Take the quiz <ArrowRight />
          </Link>
        </>
      ) : (
        <>
          <div className="tags">
            {Object.values(needsSave ? draft! : profile!.preferences).map(
              (v) => (
                <span key={v}>{v}</span>
              ),
            )}
          </div>
          {needsSave && profile && (
            <p className="notice">
              Changing answers removes current Blends and Twin connections,
              cancels your invites and turns off discovery.
            </p>
          )}
          {needsSave && (
            <>
              {!profile && (
                <div className="editPick mt-4">
                  <label>
                    Nickname (optional)
                    <input
                      className="field"
                      value={nickname}
                      maxLength={24}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Use a generated alias instead"
                    />
                  </label>
                  <p className="note">
                    Only connected friends and an accepted Twin see this name.
                    Leave it blank for a private alias.
                  </p>
                </div>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={adult}
                  onChange={(e) => age(e.target.checked)}
                />
                I’m a student and at least 18.
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => agree(e.target.checked)}
                />
                Save my answers to my TasteTwin account. I can delete my profile
                in Privacy.
              </label>
            </>
          )}
          <div className="actions">
            <button
              className="btn dark"
              disabled={needsSave && (!adult || !consent)}
              onClick={async () => {
                const op = blend
                  ? needsSave
                    ? "saveBlend"
                    : "join"
                  : campus
                    ? needsSave
                      ? "saveCampus"
                      : "joinCampus"
                    : "save";
                const ok = await run({
                  op,
                  ...(invited
                    ? { id: sessionStorage.getItem(inviteKey) ?? "" }
                    : {}),
                  ...(needsSave ? { preferences: draft, adult, consent } : {}),
                  ...(needsSave && !profile
                    ? { nickname: nickname.trim() }
                    : {}),
                });
                if (ok && invited && !needsSave) discard();
              }}
            >
              {blend
                ? needsSave
                  ? "Save & join Blend"
                  : "Join this Blend"
                : campus
                  ? needsSave
                    ? "Save & join TasteTwin"
                    : "Join TasteTwin"
                  : "Save my Food DNA"}
            </button>
            {needsSave && (
              <button className="textlink" onClick={discard}>
                Discard draft
              </button>
            )}
          </div>
        </>
      )}
      {invited && (
        <button className="textlink mt-6" onClick={dismiss}>
          Skip invitation
        </button>
      )}
    </section>
  );
}
