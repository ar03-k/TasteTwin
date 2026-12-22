import { students } from "./students";
import type { Club } from "../../src/lib/club";
import type { FoodAnswers } from "@/data/questions";

// Synthetic, annotated order lines. Dietary restrictions always require confirmation.
export const history = [
  [
    "Chinese",
    "Momos",
    "Spicy",
    "Late night",
    "Street food",
    186,
    "Steam Society",
  ],
  [
    "Italian",
    "Pizza",
    "Medium",
    "Dinner",
    "Casual restaurants",
    312,
    "Slice House",
  ],
  [
    "Chinese",
    "Momos",
    "Spicy",
    "Late night",
    "Street food",
    194,
    "Steam Society",
  ],
  [
    "North Indian",
    "Biryani",
    "Spicy",
    "Lunch",
    "Casual restaurants",
    220,
    "Dum Club",
  ],
  [
    "Chinese",
    "Noodles",
    "Medium",
    "Late night",
    "Street food",
    178,
    "Wok & Walk",
  ],
  [
    "Chinese",
    "Momos",
    "Spicy",
    "Late night",
    "Street food",
    175,
    "Steam Society",
  ],
  [
    "Chinese",
    "Momos",
    "Spicy",
    "Late night",
    "Street food",
    204,
    "Little Dumpling",
  ],
  [
    "South Indian",
    "Dosa",
    "Mild",
    "Breakfast",
    "Street food",
    139,
    "Paper Dosa",
  ],
] as const;
export const spend = history.reduce((n, x) => n + x[5], 0) / history.length;
export function fromHistory(): FoodAnswers {
  function mode(index: 0 | 1 | 2 | 3 | 4) {
    const counts = new Map<string, number>();
    history.forEach((row) =>
      counts.set(row[index], (counts.get(row[index]) || 0) + 1),
    );
    return Array.from(counts).sort((a, b) => b[1] - a[1])[0][0];
  }
  return {
    cuisine: mode(0),
    dish: mode(1),
    spice: mode(2),
    diet: "Non-vegetarian",
    budget:
      spend < 150
        ? "Under ₹150"
        : spend < 300
          ? "₹150–299"
          : spend < 500
            ? "₹300–499"
            : "₹500 or more",
    time: mode(3),
    experience: mode(4),
    exploration:
      new Set(history.map((x) => x[6])).size >= 6
        ? "Always exploring"
        : "Occasionally try new dishes",
  };
}
export function seed(): Club {
  return {
    members: students
      .map(({ preferences }, i) => ({
        id: "m" + i,
        alias: i === 0 ? "Kabir" : "Foodie " + i,
        visible: true,
        food: preferences,
      }))
      .concat([
        {
          id: "second",
          alias: "Arjun",
          visible: false,
          food: students[2].preferences,
        },
        {
          id: "friend",
          alias: "Riya",
          visible: false,
          food: { ...students[0].preferences, spice: "Extra spicy" },
        },
      ]),
    pairs: [],
  };
}

