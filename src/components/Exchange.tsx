import {
  Bookmark,
  BookmarkCheck,
  Blend,
  ArrowRightLeft,
  Store,
  X,
} from "lucide-react";
import { pickAt } from "@/lib/picks";
import type { LinkView, Action } from "@/lib/club";
type Run = (a: Action) => Promise<boolean>;
type CardProps = { link: LinkView; run: Run; saved: string[]; dish: string };

export function Saved({ saved, run }: { saved: string[]; run: Run }) {
  if (!saved.length) return null;
  return (
    <div className="shelf">
      <span className="micro">
        <BookmarkCheck size={17} /> Saved for later · {saved.length}
      </span>
      {saved.map((name) => (
        <div className="row justify-between" key={name}>
          <div>
            <b>{pickAt(name)?.place}</b>
            <p className="note">{pickAt(name)?.order}</p>
          </div>
          <button
            className="circle"
            aria-label={"Remove " + pickAt(name)?.place}
            onClick={() => run({ op: "unsave", venue: name })}
          >
            <X />
          </button>
        </div>
      ))}
    </div>
  );
}
export function Exchange({ link: l, run, saved, dish }: CardProps) {
  const { mine, theirs, partner } = l;
  const same = !!theirs && theirs.dish === (mine?.dish ?? dish);
  const bookmarked = !!theirs && saved.includes(theirs.key);
  const diffs = l
    .blend!.breakdown.filter((b) => b.points !== b.max)
    .map((b) => b.label.toLowerCase());
  const copy = !theirs
    ? "Swap a favourite."
    : same && mine?.place === theirs.place
      ? "Same dish. Same spot!"
      : same && mine
        ? "Same dish. Different spots."
        : same
          ? "You both love " + theirs.dish.toLowerCase() + "."
          : partner + "’s go-to order.";
  return (
    <section className="split blendView enter">
      <div className="score purple">
        <span className="micro">
          <Blend size={20} />
          Taste Blend · You + {partner}
        </span>
        <strong className="display">{l.blend!.score}%</strong>
        <h3>Your taste overlap</h3>
        <p>
          {diffs.length
            ? "You differ on " + diffs.join(", ") + "."
            : "All seven scored preferences match."}
        </p>
        <div className="tags">
          {l
            .blend!.breakdown.filter((b) => b.points === b.max)
            .map((b) => (
              <span key={b.label}>{b.shared}</span>
            ))}
        </div>
        <details>
          <summary>How the score works</summary>
          {l.blend!.breakdown.map((b) => (
            <div className="row justify-between" key={b.label}>
              {b.label}
              {b.shared === "Nearby range" ? " · close" : ""}
              <b>
                {b.points}/{b.max}
              </b>
            </div>
          ))}
          <p className="note">
            Adjacent spice or budget choices earn half points. Diet is separate
            from this score.
          </p>
        </details>
      </div>
      <div className="exchange">
        <span className="micro accent">
          <ArrowRightLeft size={18} />
          Friend picks
        </span>
        <h2>{copy}</h2>
        {theirs && mine && same && mine.place !== theirs.place ? (
          <p>
            You get your {theirs.dish.toLowerCase()} from {mine.place}.{" "}
            {partner} swears by {theirs.place}. Give it a try next time?
          </p>
        ) : (
          <p>
            {!theirs
              ? partner +
                " hasn’t shared a spot yet. Pick a favourite to send their way."
              : same && mine?.place === theirs.place
                ? "You already have a favourite in common. Try swapping a second pick."
                : "A little inspiration for the next time you’re hungry."}
          </p>
        )}
        {theirs && (
          <div className="recommend">
            <span className="micro">
              <Store size={16} />
              {partner}’s pick · {theirs.dish}
            </span>
            <h3>{theirs.place}</h3>

            <button
              className={"btn small " + (bookmarked ? "green" : "dark")}
              onClick={() =>
                run({
                  op: bookmarked ? "unsave" : "bookmark",
                  id: l.id,
                  venue: theirs.key,
                })
              }
            >
              {bookmarked ? <BookmarkCheck /> : <Bookmark />}
              {bookmarked ? "Saved to Food DNA" : "Save for later"}
            </button>
            {bookmarked && (
              <span className="note ml-3" role="status">
                Tap to undo
              </span>
            )}
          </div>
        )}
        <details open={!mine}>
          <summary>
            {mine ? "Your pick · " + mine.place : "Share your own pick"}
          </summary>
          <p className="note">
            Share your go-to spot for{" "}
            {dish === "Other" ? "your favourite dish" : dish} with {partner}.
            They can keep a private copy. Leave out contact details.
          </p>
          <form
            className="editPick"
            key={mine?.key ?? "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const fields = new FormData(e.currentTarget);
              await run({
                op: "pick",
                id: l.id,
                venue: String(fields.get("place")).trim(),
                dish: String(fields.get("food") || ""),
              });
            }}
          >
            {dish === "Other" && (
              <label>
                Favourite dish
                <input
                  className="field"
                  name="food"
                  minLength={2}
                  maxLength={40}
                  defaultValue={mine?.dish}
                  required
                />
              </label>
            )}
            <label>
              Restaurant or café
              <input
                className="field"
                name="place"
                defaultValue={mine?.place}
                pattern=".*[^ ].*"
                required
                minLength={2}
                maxLength={64}
                placeholder="Where do you get it?"
              />
            </label>
            <button className="btn small dark">
              {mine ? "Update pick" : "Share pick"}
            </button>
          </form>
          {mine && (
            <button
              className="textlink"
              onClick={() => run({ op: "pick", id: l.id, venue: "" })}
            >
              Stop sharing my pick
            </button>
          )}
        </details>
        <button
          className="textlink mt-4"
          onClick={() => {
            if (
              confirm(
                "Remove this Blend for both friends? Saved picks stay private.",
              )
            )
              run({ op: "remove", id: l.id });
          }}
        >
          Remove Blend
        </button>
      </div>
    </section>
  );
}
