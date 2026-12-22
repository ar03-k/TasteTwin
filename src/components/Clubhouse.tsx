"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  Blend,
  ArrowRight,
  Fingerprint,
  Sparkles,
  Settings2,
  RefreshCw,
  ShieldCheck,
  Check,
  Clock3,
} from "lucide-react";
import { Brand } from "./Brand";
import { DNA } from "./DNA";
import { Recap, Replay } from "./Recap";
import { Dining } from "./Dining";
import { Exchange, Saved } from "./Exchange";
import { ShareInvite, Welcome } from "./Invitations";
import { useCampus, type Tab, type Run } from "./useCampus";
import type { LiveView } from "@/lib/profiles";
import { mealLabel } from "@/lib/picks";
import { identical } from "@/lib/matching";

const sections = [
  ["dna", "Food DNA", Fingerprint],
  ["blend", "Taste Blend", Blend],
  ["twin", "TasteTwin", Sparkles],
  ["privacy", "Privacy", Settings2],
] as const;

export function Clubhouse({ account }: { account?: ReactNode }) {
  const c = useCampus();
  const { view, tab, go, draft, busy, error, notice, offline, refresh, run } =
    c;
  const me = view?.profile;
  const [recap, setRecap] = useState<boolean | null>(null);
  const twin = view?.links.find((l) => l.kind === "twin");
  const incoming = twin?.status === "pending" && !twin.sent;
  const plan = twin?.proposal && !twin.agreed && !twin.offered;
  const welcome = !!view && (!me || !!draft || !!view.incoming);
  function open(t: Tab) {
    go(t);
    if (t === "twin") setRecap(null);
  }
  return (
    <main className="wrap club">
      <header>
        <Brand />
        <span className="pill">{view?.host ? "Host" : "Member"}</span>
        {account}
        <button
          type="button"
          className="circle"
          onClick={refresh}
          disabled={busy}
          aria-label="Refresh"
        >
          <RefreshCw />
        </button>
      </header>
      {(error || offline) && (
        <div className="alert liveError" role="alert">
          {error || offline}{" "}
          <button className="textlink" onClick={refresh}>
            Refresh now
          </button>
        </div>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
      {!view && !error && !offline && (
        <p className="quiz">Loading your food profile…</p>
      )}
      <fieldset disabled={busy} aria-busy={busy}>
        {welcome ? (
          <Welcome c={c} key={(view?.incoming || "profile") + !!draft} />
        ) : (
          view &&
          me && (
            <>
              <nav className="tabs" aria-label="Dashboard">
                {sections.map(([key, title, Icon]) => (
                  <button
                    key={key}
                    aria-current={tab === key ? "page" : undefined}
                    onClick={() => open(key)}
                  >
                    <Icon />
                    {title}
                  </button>
                ))}
              </nav>
              {tab !== "twin" && (incoming || plan || view.exact) && (
                <div className="notice">
                  <button className="textlink" onClick={() => open("twin")}>
                    {incoming
                      ? "An exact Twin sent you a request. Review it"
                      : plan
                        ? "Your Twin suggested a plan. Review it"
                        : "8/8 match found. See your TasteTwin"}
                  </button>
                </div>
              )}
              {tab === "dna" && (
                <section className="split enter">
                  <DNA food={me.preferences} />
                  <div>
                    <span className="micro">
                      <ShieldCheck size={18} />
                      {me.alias} ·{" "}
                      {me.discoverable ? "In discovery" : "Private profile"}
                    </span>
                    <h2>Your food story.</h2>
                    <p>
                      Eight choices, one Food DNA. Your December recap brings
                      them together.
                    </p>
                    <button
                      className="launch yearLaunch"
                      onClick={() => open("twin")}
                    >
                      <Sparkles />
                      <span>
                        <strong>TasteTwin {view.season.year}</strong>
                        {twin
                          ? "Open your Twin connection"
                          : view.season.open
                            ? view.exact
                              ? "Your 8/8 match is ready"
                              : "December special · Your year in bites."
                            : "Opens in December"}
                      </span>
                      <ArrowRight />
                    </button>
                    <Saved saved={me.saved} run={run} />
                    <Link
                      href="/food-dna"
                      className="textlink mt-6 inline-block"
                    >
                      Retake quiz
                    </Link>
                  </div>
                </section>
              )}
              {tab === "blend" && <Blends data={view} run={run} />}
              {tab === "twin" &&
                (view.season.open && (recap ?? (!me.discoverable && !twin)) ? (
                  <Recap data={view} finish={() => setRecap(false)} />
                ) : (
                  <Twins data={view} run={run} replay={() => setRecap(true)} />
                ))}
              {tab === "privacy" && (
                <section className="quiz panel enter">
                  <span className="micro">
                    <ShieldCheck size={18} />
                    Privacy · {me.alias}
                  </span>
                  <h2>You’re in control.</h2>
                  <p>
                    Friends see your alias, Blend score, overlap and picks you
                    send. Only you can see your saved list. Someone who saved a
                    pick can keep their copy.
                  </p>
                  <form
                    className="editPick"
                    key={me.alias}
                    onSubmit={(e) => {
                      e.preventDefault();
                      void run({
                        op: "nickname",
                        nickname: String(
                          new FormData(e.currentTarget).get("nickname") ?? "",
                        ).trim(),
                      });
                    }}
                  >
                    <label>
                      Nickname (optional)
                      <input
                        className="field"
                        name="nickname"
                        defaultValue={me.nickname ?? ""}
                        maxLength={24}
                        placeholder="Use my generated alias"
                      />
                    </label>
                    <p className="note">
                      Connected people see this name. Clear it to return to your
                      generated alias.
                    </p>
                    <button className="btn small line mt-3">
                      Save nickname
                    </button>
                  </form>
                  <h3 className="mt-6">
                    Twin discovery {me.discoverable ? "is on" : "is off"}
                  </h3>
                  <p>
                    Exact matches share all eight answers. Aliases appear after
                    both agree. Turning off discovery also removes your Twin
                    requests, connection and plan.
                  </p>
                  {view.season.open &&
                    !me.discoverable &&
                    !twin &&
                    identical(me.preferences, me.preferences) && (
                      <>
                        <p className="mt-3">
                          Join this December’s search across TasteTwin. A match
                          can infer all eight of your answers. Both of you
                          choose whether to reveal your names.
                        </p>
                        <button
                          className="btn dark mt-4"
                          onClick={async () => {
                            if (await run({ op: "show", consent: true }))
                              open("twin");
                          }}
                        >
                          Enable discovery
                        </button>
                      </>
                    )}
                  {(me.discoverable || twin) && (
                    <button
                      className="btn line mt-4"
                      onClick={() => {
                        if (
                          confirm(
                            "Turn off discovery and remove your Twin connection?",
                          )
                        )
                          void run({ op: "hide" });
                      }}
                    >
                      Turn off discovery
                    </button>
                  )}
                  <h3 className="mt-6">Delete your Food DNA</h3>
                  <p>
                    Remove your answers, saved picks, invitations and
                    connections from TasteTwin. Your sign-in account stays
                    active. First-time entry rules will apply again.
                  </p>
                  <button
                    className="textlink mt-4"
                    onClick={() => {
                      if (
                        confirm(
                          "Permanently delete your TasteTwin profile and connections?",
                        )
                      )
                        void run({ op: "delete" });
                    }}
                  >
                    Delete my TasteTwin profile
                  </button>
                </section>
              )}
            </>
          )
        )}
      </fieldset>
      {me && !welcome && (
        <footer>
          <RefreshCw size={15} />
          Updates every 10 seconds while this tab is open.
        </footer>
      )}
    </main>
  );
}

function Blends({ data, run }: { data: LiveView; run: Run }) {
  const links = data.links.filter((l) => l.kind === "blend");
  const open = links.find((l) => l.status === "pending");
  const connected = links.filter((l) => l.blend);
  const profile = data.profile!;
  return (
    <div className="enter">
      <section className={"blendHeader " + (connected.length ? "compact" : "")}>
        <div>
          <span className="micro">
            <Blend size={19} />
            Taste Blend · All year
          </span>
          <h2>
            {connected.length
              ? "Your Blends."
              : "Same craving, different spot?"}
          </h2>
          <p>
            {open
              ? "Waiting for your friend to accept. Your result will appear here."
              : data.host
                ? "Invite a friend to compare seven preferences. Swap your favourite places and save a dish to try later."
                : "Compare tastes with another TasteTwin member and swap your favourite places."}
          </p>
        </div>
        <ShareInvite host={data.host} link={open} run={run} />
      </section>
      {connected.map((l) => (
        <Exchange
          key={l.id}
          link={l}
          dish={profile.preferences.dish}
          saved={profile.saved}
          run={run}
        />
      ))}
    </div>
  );
}

function Twins({
  data,
  run,
  replay,
}: {
  data: LiveView;
  run: Run;
  replay: () => void;
}) {
  const me = data.profile!;
  const l = data.links.find((l) => l.kind === "twin");

  const [dine, eat] = useState(false);
  const eligible = identical(me.preferences, me.preferences);
  if (
    !l &&
    me.discoverable &&
    data.season.open &&
    (data.exact || data.localDuplicate)
  ) {
    return (
      <section className="split enter" aria-label="Exact match">
        <div className="score green">
          <span className="micro">
            <Sparkles size={20} />
            TasteTwin · December {data.season.year}
          </span>
          <strong className="display">8/8</strong>
          <h3>Every taste in common.</h3>
          <p>
            You both picked {me.preferences.dish.toLowerCase()} and{" "}
            {me.preferences.cuisine} food. Even your usual budget matches.
          </p>
          <div className="tags">
            {Object.values(me.preferences).map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        </div>
        <div>
          {data.exact ? (
            <>
              <span className="micro accent">
                <Sparkles size={19} />
                Exact match
              </span>
              <h2>You found your TasteTwin.</h2>
              <p>
                Someone on TasteTwin shares all eight of your choices. Want to
                say hello? You’ll see each other’s names once they accept.
              </p>
              <button
                className="btn dark mt-6"
                onClick={() => run({ op: "request" })}
              >
                Send connection request <ArrowRight />
              </button>
            </>
          ) : (
            <>
              <span className="micro accent">
                <ShieldCheck size={19} />
                Local host check
              </span>
              <h2>Eight answers match.</h2>
              <p>
                Another saved profile matches yours, but discovery is off for
                that account this December. Their name stays private.
              </p>
              <div className="notice">
                Testing with two accounts? In the second account, open{" "}
                <b>Privacy → Enable discovery</b>. This screen updates
                automatically.
              </div>
            </>
          )}
          <div className="actions">
            <Replay replay={replay} />
            <button className="textlink" onClick={() => run({ op: "hide" })}>
              Leave discovery
            </button>
          </div>
        </div>
      </section>
    );
  }
  if (l?.status === "connected")
    return (
      <section className="split enter">
        <div className="score green">
          <span className="micro">
            <Sparkles size={20} />
            TasteTwin · Exact match
          </span>
          <strong className="display">8/8</strong>
          <h3>You + {l.partner}</h3>
          <p>Both of you accepted. You share all eight tastes.</p>
          <div className="tags">
            {Object.values(me.preferences).map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          {data.season.open && <Replay replay={replay} />}
        </div>
        <div>
          {dine || l.proposal ? (
            <Dining key={l.id} run={run} link={l} />
          ) : (
            <>
              <span className="micro accent">Your TasteTwin</span>
              <h2>{l.personality}</h2>
              <p>
                You both picked {me.preferences.dish.toLowerCase()} and{" "}
                {me.preferences.cuisine} food. If you’d like to meet, suggest a
                public restaurant within your shared budget.
              </p>
              <button className="btn dark mt-6" onClick={() => eat(true)}>
                Explore a Twin Table <ArrowRight />
              </button>
            </>
          )}
          <button
            className="textlink mt-6 block"
            onClick={() => {
              if (
                confirm(
                  "End this connection, delete your plan and leave discovery?",
                )
              )
                void run({ op: "hide" });
            }}
          >
            Disconnect & leave discovery
          </button>
        </div>
      </section>
    );
  return (
    <section className="quiz panel enter">
      <span className="micro accent">
        <Sparkles size={18} />
        TasteTwin · December {data.season.year}
      </span>
      {!data.season.open ? (
        <>
          <h2>See you in December.</h2>
          <p>
            Matching and the recap open on 1 December, India time. Your profile
            stays private until you opt in.
          </p>
        </>
      ) : (
        <>
          {l ? (
            <>
              <h2>
                {l.sent ? "Over to your Twin." : "An exact Twin found you."}
              </h2>
              <p>
                {l.sent
                  ? "They’ll see the request in their account. Your aliases stay private until they accept."
                  : "All eight preferences match. Accept to reveal your aliases to each other. You choose whether to make plans."}
              </p>
              <p className="note mt-3">Expires {mealLabel(l.expires)}</p>
              <div className="actions">
                {!l.sent && (
                  <button
                    className="btn dark"
                    onClick={() => run({ op: "accept", id: l.id })}
                  >
                    Accept request <Check />
                  </button>
                )}
                <button
                  className="btn line"
                  onClick={() => run({ op: "remove", id: l.id })}
                >
                  {l.sent ? "Cancel request" : "Decline"}
                </button>
              </div>
            </>
          ) : !eligible ? (
            <>
              <h2>Let’s get specific.</h2>
              <p>
                Two “Other” answers can mean very different things. Choose a
                specific answer in each category to enable exact matching.
              </p>
              <Link href="/food-dna" className="btn dark mt-6">
                Retake quiz
              </Link>
            </>
          ) : !me.discoverable ? (
            <>
              <h2>Eight out of eight.</h2>
              <p>
                Search across TasteTwin for someone with the same eight answers,
                including diet. They can infer those choices from an exact
                match. Your aliases stay hidden until you both agree.
              </p>
              <button
                className="btn dark mt-6"
                onClick={() => run({ op: "show", consent: true })}
              >
                Opt in & find my Twin <Sparkles />
              </button>
            </>
          ) : (
            <>
              <h2>Still looking for your Twin.</h2>
              <p>
                We checked for all eight answers across TasteTwin. No available
                match yet. We’ll keep checking while this tab is open.
              </p>
              <details>
                <summary>What counts as a match?</summary>
                <p>
                  Both people need discovery on this December, eight identical
                  answers including diet, and no other active Twin request or
                  connection. A 100% Blend can still have a different diet.
                </p>
              </details>
            </>
          )}
          <div className="actions">
            <Replay replay={replay} />
            {me.discoverable && (
              <button className="textlink" onClick={() => run({ op: "hide" })}>
                Leave discovery
              </button>
            )}
          </div>
          {l && (
            <p className="note mt-4">
              <Clock3 className="inline" size={15} /> Requests last up to 24
              hours or until December ends.
            </p>
          )}
        </>
      )}
    </section>
  );
}
