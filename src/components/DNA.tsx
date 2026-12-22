import { getPersonality } from "@/lib/personality";
import type { FoodAnswers } from "@/data/questions";
import { Fingerprint } from "lucide-react";
export function DNA({ food }: { food: FoodAnswers }) {
  const p = getPersonality(food);
  return (
    <article className="dna enter" style={{ background: p.color }}>
      <span className="micro">
        <Fingerprint size={21} />
        Your Food DNA
      </span>
      <div className="graphic" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <h2>{p.name}</h2>
      <p>{p.description}</p>
      <div className="tags">
        {Object.values(food).map((x, i) => (
          <span key={i}>{x}</span>
        ))}
      </div>
    </article>
  );
}
