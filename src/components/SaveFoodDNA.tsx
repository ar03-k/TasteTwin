"use client";

import { useState } from "react";

import Link from "next/link";

import {
  Check,
  Database,
  LoaderCircle,
} from "lucide-react";

import { useQuiz } from "@/lib/quiz-store";

export default function SaveFoodDNA() {

  const answers = useQuiz();

  const [loading, setLoading] = useState(false);

  const [saved, setSaved] = useState(false);

  const [error, setError] = useState("");

  const [adult, setAdult] = useState(false);

  const [consent, setConsent] = useState(false);

  async function handleSave() {

    if (!answers || !adult || !consent || loading) {
      return;
    }

    try {

      setLoading(true);

      setError("");

      const response = await fetch(
        "/api/taste-profile",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            "X-TasteTwin": "pilot",
          },

          body: JSON.stringify({
            preferences: answers,
            adult,
            consent,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save profile"
        );
      }

      setSaved(true);

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );

    } finally {

      setLoading(false);

    }
  }

  // Loading quiz answers

  if (answers === undefined) {
    return (
      <p className="mt-6 text-neutral-500">
        Loading your Food DNA...
      </p>
    );
  }

  // Quiz hasn't been completed

  if (!answers) {
    return (
      <div className="mt-8">

        <p className="text-neutral-500">
          Complete your Food DNA quiz first.
        </p>

        <Link
          href="/food-dna"
          className="mt-5 inline-block rounded-full bg-primary px-7 py-4 font-bold"
        >
          Take the quiz
        </Link>

      </div>
    );
  }

  // Successfully saved

  if (saved) {
    return (
      <div className="mt-8 w-full max-w-lg rounded-3xl bg-green-50 p-8">

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100">

          <Check
            size={28}
            className="text-green-700"
          />

        </div>

        <h2 className="mt-4 text-2xl font-black text-green-800">
          Food DNA saved!
        </h2>

        <p className="mt-3 text-sm text-green-700">
          Your preferences have been saved to your account.
        </p>

      </div>
    );
  }

  return (
    <div className="mt-10 w-full max-w-lg rounded-[32px] bg-white p-7 text-left shadow-sm">

      <h2 className="text-2xl font-black tracking-tight">
        Your Food DNA
      </h2>

      <p className="mt-2 text-sm text-neutral-500">
        Review your preferences before saving.
      </p>

      {/* Food Preferences */}

      <div className="mt-6 flex flex-wrap gap-2">

        {Object.entries(answers).map(
          ([key, value]) => (
            <span
              key={key}
              className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700"
            >
              {value}
            </span>
          )
        )}

      </div>

      {/* Age confirmation */}

      <label className="mt-7 flex cursor-pointer items-start gap-3 text-sm">

        <input
          type="checkbox"
          checked={adult}
          onChange={(e) =>
            setAdult(e.target.checked)
          }
          className="mt-1 size-4 accent-orange-500"
        />

        I confirm that I am 18 years or older.

      </label>

      {/* Consent */}

      <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm">

        <input
          type="checkbox"
          checked={consent}
          onChange={(e) =>
            setConsent(e.target.checked)
          }
          className="mt-1 size-4 accent-orange-500"
        />

        I confirm these are my answers and agree
        to save my food preferences to my account.

      </label>

      {/* Save Button */}

      <button
        onClick={handleSave}
        disabled={loading || !adult || !consent}
        className="mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-dark px-6 py-4 font-bold text-white transition hover:bg-cocoa disabled:cursor-not-allowed disabled:opacity-40"
      >

        {loading ? (
          <>
            <LoaderCircle
              size={20}
              className="animate-spin"
            />
            Saving...
          </>
        ) : (
          <>
            <Database size={20} />
            Save my Food DNA
          </>
        )}

      </button>

      {error && (
        <p
          role="alert"
          className="mt-4 text-center text-sm text-red-600"
        >
          {error}
        </p>
      )}

    </div>
  );
}