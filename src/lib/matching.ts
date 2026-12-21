import { questions, type FoodAnswers } from "@/data/questions";
import { getPersonality } from "@/lib/personality";

export function parseAnswers(
  input: unknown
): FoodAnswers | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return null;
  }

  const data = input as Record<string, unknown>;

  const clean: FoodAnswers = {};

  for (const question of questions) {
    const answer = data[question.id];

    if (
      typeof answer !== "string" ||
      !question.options.includes(answer)
    ) {
      return null;
    }

    clean[question.id] = answer;
  }

  return clean;
}

export const weights = {
  dish: 25,
  cuisine: 20,
  budget: 15,
  spice: 10,
  time: 10,
  experience: 10,
  exploration: 10,
};

const labels = {
  dish: "Comfort food",
  cuisine: "Cuisine",
  budget: "Budget",
  spice: "Spice level",
  time: "Craving time",
  experience: "Dining experience",
  exploration: "Food exploration",
};

type Factor = keyof typeof weights;

const factors = Object.keys(weights) as Factor[];

function similarity(
  key: Factor,
  first: string,
  second: string
) {
  const options = questions.find(
    (question) => question.id === key
  )!.options;

  const firstIndex = options.indexOf(first);
  const secondIndex = options.indexOf(second);

  if (
    firstIndex < 0 ||
    secondIndex < 0 ||
    first === "Other" ||
    second === "Other"
  ) {
    return 0;
  }

  if (first === second) {
    return 1;
  }

  if (
    (key === "spice" || key === "budget") &&
    Math.abs(firstIndex - secondIndex) === 1
  ) {
    return 0.5;
  }

  return 0;
}

export function calculateCompatibility(
  user: FoodAnswers,
  peer: FoodAnswers
) {
  const breakdown = factors.map((key) => {
    const fraction = similarity(
      key,
      user[key],
      peer[key]
    );

    return {
      label: labels[key],
      points: weights[key] * fraction,
      max: weights[key],

      shared:
        fraction === 1
          ? user[key]
          : fraction === 0.5
            ? "Nearby range"
            : "",
    };
  });

  const reasons = breakdown
    .filter((item) => item.points > 0)
    .map((item) => `${item.label} · ${item.shared}`);

  const score = Math.round(
    breakdown.reduce(
      (total, item) => total + item.points,
      0
    )
  );

  return {
    score,
    reasons,
    breakdown,
  };
}

export type Candidate = {
  alias: string;
  preferences: FoodAnswers;
};

export function findTasteTwins(
  user: FoodAnswers,
  candidates: Candidate[]
) {
  return candidates
    .map(({ alias, preferences }) => ({
      alias,
      personality: getPersonality(preferences).name,
      ...calculateCompatibility(user, preferences),
    }))
    .filter((match) => match.score >= 30)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.alias.localeCompare(b.alias)
    )
    .slice(0, 3);
}

export type Match = ReturnType<
  typeof findTasteTwins
>[number];