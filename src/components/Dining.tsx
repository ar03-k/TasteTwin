import { useState, useEffect } from "react";
import { Check, Utensils } from "lucide-react";
import { type LinkView, planInfo } from "@/lib/club";
import type { Run } from "./useCampus";
import { indiaDate } from "@/lib/picks";
type Place = { name: string; area: string; cost: string };
export function Dining({ link: l, run }: { link: LinkView; run: Run }) {
  const [venue, choose] = useState("");
  const [cost, price] = useState("");
  const [now, clock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => clock(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const [connect, linkAccount] = useState(false);
  const [live, results] = useState<Place[]>([]),
    [status, report] = useState("");
  const t = l.table!;
  async function search() {
    report("Searching Dineout…");
    results([]);
    try {
      const res = await fetch(
        "/api/dineout?query=" + encodeURIComponent(t.cuisine),
        { cache: "no-store", headers: { "X-TasteTwin": "pilot" } },
      );
      const body = await res.json();
      linkAccount(res.status === 401);
      if (!res.ok) throw new Error(body.message);
      results(body.places);
      report(
        body.places.length
          ? "Live Dineout results • verify prices before booking."
          : "No live results for this search.",
      );
    } catch (e) {
      report(e instanceof Error ? e.message : "Could not reach Dineout.");
    }
  }
  const plan = l.proposal ? planInfo(l.proposal) : null;
  const passed = plan && plan.when <= now;
  return (
    <div className="dining">
      <span className="micro accent">
        <Utensils size={17} />
        Twin Table · Optional
      </span>
      {plan ? (
        <>
          <h2>
            {passed
              ? "This plan has passed."
              : l.agreed
                ? "It’s a plan!"
                : l.offered
                  ? "Waiting for " + l.partner + "."
                  : "A plan for two."}
          </h2>
          <div className="receipt">
            <b>{plan.text}</b>
            <p className="note mt-3">
              A shared plan only. There’s no reservation or payment.
            </p>
          </div>
          <div className="actions">
            {!passed && !l.agreed && !l.offered && (
              <button
                className="btn dark"
                onClick={() =>
                  run({ op: "confirm", id: l.id, slot: l.proposal! })
                }
              >
                Agree to plan <Check />
              </button>
            )}
            <button
              className="textlink"
              onClick={() => run({ op: "cancel", id: l.id, slot: l.proposal! })}
            >
              {passed
                ? "Clear plan"
                : l.agreed
                  ? "Cancel plan"
                  : l.offered
                    ? "Withdraw plan"
                    : "Decline"}
            </button>
          </div>
        </>
      ) : (
        <>
          <h2>Where should we eat?</h2>
          <p>
            Your shared budget is {t.budget} each. Pick a public place and a
            time in the next 30 days. Your Twin decides whether to agree. No
            bookings or payments.
          </p>
          <form
            className="editPick"
            onSubmit={(e) => {
              e.preventDefault();
              const slot = String(new FormData(e.currentTarget).get("when"));
              void run({
                op: "propose",
                venue,
                cost: Number(cost),
                id: l.id,
                slot,
              });
            }}
          >
            <label>
              Public restaurant or café
              <input
                className="field"
                required
                minLength={2}
                maxLength={64}
                value={venue}
                onChange={(e) => choose(e.target.value)}
              />
            </label>
            <label>
              Date and time (IST)
              <input
                className="field"
                type="datetime-local"
                required
                name="when"
                min={indiaDate(now)}
                max={indiaDate(now + 30 * 86400000)}
              />
            </label>
            <label>
              Estimated cost per person (₹)
              <input
                className="field"
                type="number"
                required
                min={1}
                max={t.cap ?? 10000}
                step={1}
                value={cost}
                onChange={(e) => price(e.target.value)}
              />
            </label>
            <button className="btn dark">
              Propose plan
              {Number(cost) > 0 ? " · ₹" + Number(cost) * 2 + " total" : ""}
            </button>
          </form>
          {location.hostname === "localhost" && (
            <details>
              <summary>Optional local Dineout search</summary>
              <button className="textlink" onClick={search}>
                Check live places
              </button>
              <p role="status">{status}</p>
              {connect && (
                <a
                  href="/api/dineout?connect=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="textlink"
                >
                  Connect Swiggy
                </a>
              )}
              {live.map((item, i) => (
                <button
                  className="btn small line"
                  key={i}
                  onClick={() => choose(item.name)}
                >
                  {item.name} · {item.area} · {item.cost}
                </button>
              ))}
            </details>
          )}
        </>
      )}
    </div>
  );
}
