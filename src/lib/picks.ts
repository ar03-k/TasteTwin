export type PickInfo = {
  dish: string;
  place: string;
  order: string;
  key: string;
};
export function seasonAt(now: number) {
  const date = new Date(now + 330 * 60000);
  return { year: date.getUTCFullYear(), open: date.getUTCMonth() === 11 };
}
// Keep the existing text columns and distinguish two dishes at the same restaurant.
export function pickAt(key?: string | null): PickInfo | undefined {
  if (!key) return;
  if (!key.startsWith("["))
    return {
      place: key,
      order: "Saved in the earlier pilot",
      dish: "Previous pick",
      key,
    };
  try {
    const [place, dish] = JSON.parse(key);
    if (typeof place === "string" && typeof dish === "string")
      return { place, dish, order: dish, key };
  } catch {}
}
export function label(value: unknown, limit = 64) {
  if (typeof value !== "string") return "";
  const x = value.trim().replace(/ +/g, " ");
  if (
    x.length > limit ||
    x.length < 2 ||
    !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} &'.’,()+-]*$/u.test(x) ||
    /\d(?:[ .-]*\d){6}/.test(x)
  )
    return "";
  return x;
}
export function maxPrice(budget: string) {
  return (
    (
      {
        "Under ₹150": 149,
        "₹150–299": 299,
        "₹300–499": 499,
        "₹500 or more": null,
      } as Record<string, number | null>
    )[budget] ?? null
  );
}
export function mealTime(slot: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(slot)) return NaN;
  const wall = Date.parse(slot + "Z");
  return Number.isFinite(wall) &&
    new Date(wall).toISOString().slice(0, 16) === slot
    ? wall - 330 * 60000
    : NaN;
}
export function indiaDate(now: number) {
  return new Date(now + 330 * 60000).toISOString().slice(0, 16);
}
export function mealLabel(when: number) {
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(when) + " IST"
  );
}
