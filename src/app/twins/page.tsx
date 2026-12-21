"use client";

import Link from "next/link";
import { useState } from "react";

import { students } from "@/data/students";

import { findTasteTwins } from "@/lib/matching";

import {
  useQuiz,
  clearQuiz,
} from "@/lib/quiz-store";

import Matches from "@/components/Matches";

export default function TwinsPage() {
  const answers = useQuiz();

  const [error, setError] = useState(false);

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-7 sm:px-8">

      <nav className="mb-12 flex items-center justify-between">

        <Link
          href="/"
          className="text-3xl font-black tracking-tighter"
        >
          taste<span className="text-primary">twin.</span>
        </Link>

        <Link
          href="/food-dna"
          className="text-sm font-semibold underline underline-offset-4"
        >
          Retake quiz
        </Link>

      </nav>

      {answers === undefined ? (
        <p>Reading your Food DNA...</p>
      ) : !answers ? (
        <>

          <h1 className="text-4xl font-black tracking-tight">
            Start with your Food DNA.
          </h1>

          <p className="mt-4 text-neutral-600">
            Complete the quiz to discover your TasteTwins.
          </p>

          <Link
            href="/food-dna"
            className="mt-6 inline-block rounded-full bg-primary px-6 py-4 font-bold"
          >
            Take the quiz
          </Link>

        </>
      ) : (
        <>

          <p className="text-xs font-bold tracking-widest text-orange-800">
            KIIT / INTERACTIVE DEMO
          </p>

          <h1 className="my-4 text-5xl font-black tracking-tighter sm:text-7xl">
            Meet your{" "}
            <span className="text-primary">
              TasteTwins.
            </span>
          </h1>

          <p className="mb-10 text-neutral-600">
            Your Food DNA compared with 12 fictional
            student profiles.
          </p>

          <Matches
            matches={findTasteTwins(
              answers,
              students
            )}
            demoAnswers={answers}
          />

          <footer className="mt-10 flex flex-wrap justify-between gap-4 border-t border-orange-200 py-6 text-sm font-semibold">

            <Link
              href="/pilot"
              className="underline underline-offset-4"
            >
              Private campus pilot
            </Link>

            <button
              onClick={() => {
                try {
                  clearQuiz();
                } catch {
                  setError(true);
                }
              }}
            >
              Clear saved answers
            </button>

            {error && (
              <p role="alert">
                Could not clear browser storage.
              </p>
            )}

          </footer>

        </>
      )}

    </main>
  );
}