// The fragment is never sent to Next.js. Carry the invitation through sign-in
// and the quiz in this tab only. A GET previews it, a deliberate POST claims it.
export const draftKey = "tastetwin-food-dna";
export const inviteKey = "tt-invite";
export const tabKey = "tt-tab";
export function rememberEntry() {
  const hash = location.hash.slice(1);
  const tab = new URLSearchParams(location.search).get("tab");
  if (tab === "blend" || tab === "twin") sessionStorage.setItem(tabKey, tab);
  if (hash && !hash.startsWith("__clerk")) {
    if (/^[a-f0-9-]{36}$/i.test(hash)) sessionStorage.setItem(inviteKey, hash);
    else sessionStorage.setItem(inviteKey, "invalid");
  }
  if (tab || hash) {
    const clean = new URL(location.href);
    clean.searchParams.delete("tab");
    if (!hash.startsWith("__clerk")) clean.hash = "";
    window.history.replaceState(window.history.state, "", clean.href);
  }
}
