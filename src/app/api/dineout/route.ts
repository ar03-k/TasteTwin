import { type NextRequest, NextResponse, connection } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { liveSearch } from "@/lib/dineout";
import { questions } from "@/data/questions";
const root = "https://mcp.swiggy.com/auth/";
const nonce = () => randomBytes(32).toString("base64url");
const settings = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/api/dineout",
};
const json = (message: string, status: number) =>
  NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
async function oauth(path: string, body: object) {
  const res = await fetch(root + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    redirect: "error",
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error("Authorisation failed");
  return res.json();
}
// Loopback-only preview. No shared Swiggy credential, persistent refresh token or transaction calls.
export async function GET(req: NextRequest) {
  await connection();
  const host = req.headers.get("host") || "";
  if (
    process.env.ENABLE_LOCAL_DINEOUT !== "1" ||
    !/^localhost(:\d+)?$/.test(host) ||
    req.nextUrl.protocol !== "http:"
  )
    return json(
      "Live search is off. For an optional local test see the README. You can enter your own venue.",
      503,
    );
  const p = req.nextUrl.searchParams,
    redirect_uri = "http://" + host + "/api/dineout";
  try {
    if (p.get("connect") === "1") {
      const { client_id } = await oauth("register", {
        client_name: "TasteTwin local preview",
        redirect_uris: [redirect_uri],
        grant_types: ["authorization_code"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      });
      if (!client_id) throw Error();
      const code_verifier = nonce(),
        state = nonce();
      const params = new URLSearchParams({
        response_type: "code",
        client_id,
        redirect_uri,
        state,
        scope: "mcp:tools",
        code_challenge: createHash("sha256")
          .update(code_verifier)
          .digest("base64url"),
        code_challenge_method: "S256",
      });
      const r = NextResponse.redirect(root + "authorize?" + params);
      r.cookies.set(
        "tt-pkce",
        JSON.stringify({ code_verifier, state, client_id }),
        { ...settings, maxAge: 600 },
      );
      return r;
    }
    if (p.has("code") || p.has("error")) {
      const temp = JSON.parse(req.cookies.get("tt-pkce")?.value || "{}");
      if (!temp.state || p.get("state") !== temp.state || !p.get("code"))
        return json("Reopen Dineout and start again.", 400);
      const result = await oauth("token", {
        grant_type: "authorization_code",
        client_id: temp.client_id,
        code: p.get("code"),
        code_verifier: temp.code_verifier,
        redirect_uri,
      });
      if (!result.access_token) throw Error();
      const r = new NextResponse(
        "<p>Connected for 15 minutes. Close this tab and select Check live places again.</p>",
        {
          headers: {
            "Content-Type": "text/html",
            "Referrer-Policy": "no-referrer",
            "Cache-Control": "no-store",
          },
        },
      );
      r.cookies.set("tt-pkce", "", { ...settings, maxAge: 0 });
      r.cookies.set("tt-dine", result.access_token, {
        ...settings,
        maxAge: 900,
      });
      return r;
    }
    if (req.headers.get("x-tastetwin") !== "pilot")
      return json("Use the search button.", 403);
    const token = req.cookies.get("tt-dine")?.value;
    if (!token)
      return json("Connect your Swiggy account for live search.", 401);
    const query = p.get("query") || "";
    if (![...questions[0].options, "Cafe"].includes(query))
      return json("Invalid cuisine", 400);
    return NextResponse.json(
      { places: await liveSearch(token, query) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return e instanceof Error && e.message === "reauth"
      ? json("Reconnect Swiggy to search.", 401)
      : json(
          "Swiggy could not complete the request. You can enter your own venue.",
          502,
        );
  }
}
