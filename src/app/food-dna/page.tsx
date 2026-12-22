"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, LockKeyhole } from "lucide-react";
import { questions, type FoodAnswers } from "@/data/questions";
import { Brand } from "@/components/Brand";
import { draftKey } from "@/lib/session";
import { DNA } from "@/components/DNA";
export default function Quiz() {
  const [step, set] = useState(0),
    [answers, save] = useState<FoodAnswers>({}),
    [error, fail] = useState(false);
  const q = questions[step];
  function next() {
    if (step === 7)
      try {
        sessionStorage.setItem(draftKey, JSON.stringify(answers));
        fail(false);
      } catch {
        fail(true);
        return;
      }
    set(step + 1);
  }
  return (
    <main className="wrap">
      <header>
        <Brand />
        <Link href="/" className="textlink">
          Exit quiz
        </Link>
      </header>
      {q ? (
        <section key={q.id} className="quiz enter">
          <div className="row justify-between">
            <button
              aria-label="Previous question"
              className="circle"
              disabled={!step}
              onClick={() => set(step - 1)}
            >
              <ArrowLeft />
            </button>
            <span className="micro">Food DNA / {step + 1} of 8</span>
          </div>
          <div className="steps">
            {questions.map((x, i) => (
              <i key={x.id} className={i <= step ? "orange" : ""} />
            ))}
          </div>
          <h2>{q.title}</h2>
          <p>{q.subtitle}</p>
          <div className="choices">
            {q.options.map((o) => (
              <button
                key={o}
                aria-pressed={answers[q.id] === o}
                onClick={() => save({ ...answers, [q.id]: o })}
              >
                {o}
                {answers[q.id] === o && <Check size={19} />}
              </button>
            ))}
          </div>
          <button
            className="btn dark w-full"
            disabled={!answers[q.id]}
            onClick={next}
          >
            {step === 7 ? "Reveal my Food DNA" : "Continue"}
            <ArrowRight />
          </button>
          {error && <p role="alert">Enable browser storage and try again.</p>}
          <p className="note mt-4">
            Answers stay in this tab until you choose to save them to your
            account. A new quiz replaces your local answers.
          </p>
        </section>
      ) : (
        <section className="split enter">
          <DNA food={answers} />
          <div>
            <span className="micro">
              <LockKeyhole size={16} /> Private draft in this tab
            </span>
            <h2>Who’s hungry?</h2>
            <p>
              Save your Food DNA privately to compare tastes. If you came through a link, you’ll review it before joining.
            </p>
            <div className="actions">
              <Link href="/pilot" className="btn dark">
                Save to my profile
              </Link>
            </div>
            <button className="textlink mt-6" onClick={() => set(0)}>
              Review answers
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
