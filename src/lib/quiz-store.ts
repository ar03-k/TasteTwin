import { useSyncExternalStore } from "react";
import { parseAnswers } from "./matching";

export const quizKey = "tastetwin-food-dna";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener("taste-change", refresh);

  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("taste-change", refresh);
  };
}

function read() {
  try {
    return localStorage.getItem(quizKey);
  } catch {
    return null;
  }
}

export function clearQuiz() {
  localStorage.removeItem(quizKey);

  window.dispatchEvent(
    new Event("taste-change")
  );
}

export function useQuiz() {
  const raw = useSyncExternalStore<
    string | null | undefined
  >(
    subscribe,
    read,
    () => undefined
  );

  if (raw === undefined) {
    return undefined;
  }

  try {
    return raw
      ? parseAnswers(JSON.parse(raw))
      : null;
  } catch {
    return null;
  }
}