import { useState } from "react";
import { ArrowRight, ArrowLeft, Sparkles, RotateCcw, Star } from "lucide-react";
import { getPersonality } from "@/lib/personality";

import type { Dashboard } from "@/lib/club";
export function Recap({
  data,

  finish,
}: {
  data: Dashboard;

  finish: () => void;
}) {
  const [step, set] = useState(0);
  const { year, open } = data.season;
  const food = data.profile!.preferences,
    name = getPersonality(food).name;

  const pages = [
    {
      title: "Your year in bites.",
      desc: "A look back at your Food DNA, based on your quiz. Your TasteTwin reveal opens each December.",
      button: "Open my recap",
    },
    {
      title:
        food.dish === "Other"
          ? "A taste of your own."
          : food.dish + " on repeat.",
      desc:
        "You chose " +
        food.cuisine.toLowerCase() +
        " as your go-to cuisine and " +
        food.spice.toLowerCase() +
        " for spice. Your ideal outing? " +
        food.experience +
        ".",
      button: "See my food personality",
    },
    {
      title: name,
      desc:
        "Your favourite food moment is " +
        food.time.toLowerCase() +
        ". You picked " +
        food.budget +
        " as your usual budget.",
      button: open ? "Reveal my TasteTwin" : "Finish recap",
    },
  ];
  const card = pages[step];
  return (
    <section
      className={"annual chapter" + step}
      aria-label="Annual TasteTwin recap"
    >
      <div className="progress" aria-label={"Chapter " + (step + 1) + " of 3"}>
        {pages.map((p, i) => (
          <i className={i <= step ? "lit" : ""} key={i} />
        ))}
      </div>
      <div className="storyGrid enter" key={step}>
        <div aria-live="polite">
          <span className="micro">
            <Sparkles size={19} />
            TasteTwin · December {year} edition
          </span>
          <h2>{card.title}</h2>
          <p>{card.desc}</p>
          <div className="actions">
            {step > 0 && (
              <button
                aria-label="Previous chapter"
                className="circle"
                onClick={() => set(step - 1)}
              >
                <ArrowLeft />
              </button>
            )}
            <button
              className="btn green"
              onClick={() => (step < 2 ? set(step + 1) : finish())}
            >
              {card.button}
              <ArrowRight />
            </button>
          </div>
          <div className="storyNote">
            Quiz recap · Based on your eight answers
          </div>
        </div>
        <div className={"poster poster" + step} aria-hidden="true">
          <Star className="star" />
          <span className="display">
            {step === 0 ? String(year).slice(0, 2) : step === 1 ? "GO" : "FOOD"}
            <br />
            {step === 0 ? String(year).slice(2) : step === 1 ? "TO" : "DNA"}
          </span>
          <Sparkles className="spark" />
        </div>
      </div>
    </section>
  );
}
export function Replay({ replay }: { replay: () => void }) {
  return (
    <button className="textlink row replay" onClick={replay}>
      <RotateCcw size={15} /> Replay my year
    </button>
  );
}
