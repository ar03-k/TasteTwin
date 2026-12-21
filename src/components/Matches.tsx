"use client";

import { useState } from "react";

import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Utensils,
} from "lucide-react";

import type { Match } from "@/lib/matching";

import { students } from "@/data/students";

import {
  questions,
  type FoodAnswers,
} from "@/data/questions";

function Plan({
  me,
  match,
}: {
  me: FoodAnswers;
  match: Match;
}) {
  const [step, setStep] = useState(0);

  const [slot, setSlot] = useState("5 pm");

  const peer = students.find(
    (student) => student.alias === match.alias
  )!.preferences;

  const budgets = questions.find(
    (question) => question.id === "budget"
  )!.options;

  const band = Math.min(
    budgets.indexOf(me.budget),
    budgets.indexOf(peer.budget)
  );

  const options = [
    ["Street food stop", "Aloo chaat", 85],
    ["Momo counter", "Steamed veg momos", 165],
    ["Courtyard café", "Veg pizza & lime soda", 325],
    ["Market kitchen", "Seasonal tasting plate", 525],
  ] as const;

  const [place, fallback, price] = options[band];

  const sharedDish =
    me.dish === peer.dish && me.dish !== "Other"
      ? me.dish
      : null;

  const diets = [me.diet, peer.diet];

  const menu = diets.includes("Other dietary preference")
    ? "Check dietary requirements together"
    : diets.includes("Vegan")
      ? "Ask about a vegan option"
      : sharedDish
        ? `${sharedDish} for two`
        : fallback;

  if (step === 0) {
    return (
      <button
        onClick={() => setStep(1)}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-dark p-4 font-bold text-white transition hover:bg-cocoa"
      >
        Preview Twin Table
        <ArrowUpRight size={18} />
      </button>
    );
  }

  return (
    <section className="mt-6 rounded-3xl bg-orange-50 p-5">

      <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-orange-900">
        <Utensils size={16} />
        TWIN TABLE · SIMULATION
      </p>

      <h3 className="mt-3 text-2xl font-black">
        {place}
      </h3>

      <p className="mt-2 text-sm">
        {menu}
      </p>

      <p className="mt-2 font-bold">
        ₹{price} each · ₹{price * 2} total
      </p>

      <p className="mt-2 text-xs text-neutral-600">
        Sample menu and prices based on your lower
        budget range. Verify ingredients with the venue.
      </p>

      {step === 1 ? (
        <>
          <p className="mt-5 text-sm font-bold">
            Pick a time for Saturday
          </p>

          <div className="my-3 flex gap-2">
            {["1 pm", "5 pm", "7 pm"].map((time) => (
              <button
                key={time}
                onClick={() => setSlot(time)}
                aria-pressed={slot === time}
                className="flex-1 rounded-xl border border-orange-200 py-3 text-sm font-semibold aria-pressed:bg-primary"
              >
                {time}
              </button>
            ))}
          </div>

          <button
            onClick={() => setStep(2)}
            className="w-full rounded-full bg-dark px-4 py-3 font-bold text-white"
          >
            Preview plan
          </button>
        </>
      ) : (
        <div aria-live="polite">

          <p className="mt-5 font-bold">
            Saturday at {slot} · Party of 2
          </p>

          <p className="mt-2 text-sm">
            Draft only. No invitation or booking was sent.
          </p>

          <button
            onClick={() => setStep(1)}
            className="mt-4 text-sm font-bold underline"
          >
            Edit time
          </button>

        </div>
      )}
    </section>
  );
}

export default function Matches({
  matches,
  demoAnswers,
}: {
  matches: Match[];
  demoAnswers?: FoodAnswers;
}) {
  const [selected, setSelected] = useState("");

  const match =
    matches.find(
      (item) => item.alias === selected
    ) ?? matches[0];

  if (!match) {
    return (
      <div className="rounded-3xl bg-white p-8">
        <h2 className="text-2xl font-black">
          No close matches yet.
        </h2>

        <p className="mt-3 text-neutral-500">
          {demoAnswers
            ? "None of our 12 demo profiles reached 30% compatibility."
            : "Check again when more students join."}
        </p>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[0.8fr_1.2fr]">

      {/* Match list */}

      <div>

        <h2 className="mb-4 text-sm font-bold text-neutral-500">
          Top matches · {matches.length}
        </h2>

        <div className="space-y-3">

          {matches.map((item, index) => (
            <button
              key={item.alias}
              onClick={() => setSelected(item.alias)}
              aria-pressed={match.alias === item.alias}
              className="flex w-full items-center gap-3 rounded-2xl border-2 border-transparent bg-white p-5 text-left transition hover:border-orange-200 aria-pressed:border-primary"
            >

              <span className="text-xs font-bold text-orange-700">
                0{index + 1}
              </span>

              <span className="flex-1">

                <strong className="block text-base tracking-tight">
                  {item.personality}
                </strong>

                <span className="text-xs text-neutral-500">
                  {item.alias}
                </span>

              </span>

              <strong className="text-xl font-black">
                {item.score}%
              </strong>

            </button>
          ))}

        </div>

        <p className="mt-5 max-w-sm text-xs leading-relaxed text-neutral-500">
          Your percentage measures shared food preferences.
          It does not measure romantic compatibility or
          dietary suitability.
        </p>

      </div>

      {/* Selected match */}

      <article
        className="overflow-hidden rounded-[2rem] bg-white shadow-sm"
        aria-live="polite"
      >

        <div className="relative overflow-hidden bg-dark p-7 text-white sm:p-9">

          <div
            aria-hidden="true"
            className="absolute -right-12 -top-10 size-52 rounded-full border-[24px] border-primary/15 outline-2 outline-offset-8 outline-primary/20"
          />

          <p className="relative text-xs font-bold tracking-[0.15em] text-primary">
            {demoAnswers ? "DEMO" : "CAMPUS"} / {match.alias}
          </p>

          <div className="relative mt-6 flex flex-wrap items-end gap-4">

            <strong className="text-7xl font-black leading-none tracking-tighter text-primary">
              {match.score}%
            </strong>

            <p className="max-w-48 pb-1 text-xl font-bold leading-tight">
              {match.personality}
            </p>

          </div>

        </div>

        <div className="p-6 sm:p-8">

          <h3 className="text-2xl font-black tracking-tight">
            What you share
          </h3>

          <ul className="my-5 space-y-3">

            {match.reasons.map((reason) => (
              <li
                key={reason}
                className="flex items-center gap-3 text-sm"
              >
                <Check
                  size={17}
                  className="shrink-0 text-orange-700"
                />

                {reason}
              </li>
            ))}

          </ul>

          <details className="border-t border-orange-100 pt-4">

            <summary className="flex cursor-pointer items-center justify-between text-sm font-semibold">
              How we calculated your score
              <ChevronDown size={17} />
            </summary>

            {match.breakdown.map((item) => (
              <div
                key={item.label}
                className="mt-4 flex items-center justify-between text-sm"
              >
                <span>{item.label}</span>

                <span className="font-mono">
                  {item.points} / {item.max}
                </span>
              </div>
            ))}

            <p className="mt-4 text-xs text-neutral-500">
              Nearby spice and budget choices earn
              half points. The final score is rounded.
            </p>

          </details>

          {demoAnswers && (
            <Plan
              key={match.alias + JSON.stringify(demoAnswers)}
              match={match}
              me={demoAnswers}
            />
          )}

        </div>

      </article>

    </div>
  );
}