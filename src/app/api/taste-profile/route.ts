import { auth, currentUser } from "@clerk/nextjs/server";
import { connection } from "next/server";
import { profileRequest, AccessError } from "@/lib/profiles";
import { Problem } from "@/lib/club";
const response = (body: object, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const error = (message: string, status: number) =>
  response({ success: false, message }, status);
async function handle(req: Request) {
  await connection();
  if (
    !process.env.DATABASE_URL ||
    !process.env.CLERK_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  )
    return error("Sign-in needs a database and Clerk keys.", 503);
  const writing = req.method !== "GET";
  if (
    writing &&
    (req.headers.get("origin") !==
      (process.env.APP_ORIGIN?.replace(/\/$/, "") ||
        new URL(req.url).protocol + "//" + req.headers.get("host")) ||
      req.headers.get("x-tastetwin") !== "pilot")
  )
    return error("Use the pilot page to make changes.", 403);
  try {
    const { userId } = await auth();
    if (!userId) return error("Sign in first.", 401);
    const approved = (process.env.PILOT_USER_IDS || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    if (req.method === "DELETE")
      return response(await profileRequest(userId, approved, { op: "delete" }));
    if (writing && Number(req.headers.get("content-length")) > 8192)
      return error("Request too large.", 413);
    const action = writing ? await req.json().catch(() => null) : undefined;
    if (
      writing &&
      (!action ||
        typeof action.op !== "string" ||
        action.op === "delete" ||
        (action.id !== undefined && typeof action.id !== "string"))
    )
      return error("Invalid action.", 400);
    // Sessions authenticate reads. Check the verified address before any write to avoid a Clerk admin call on every poll.
    if (writing) {
      const user = await currentUser();
      if (user?.primaryEmailAddress?.verification?.status !== "verified")
        return error("Verify your primary email in Clerk.", 403);
    }
    const incoming = req.headers.get("x-tastetwin-invite") || undefined;
    if (incoming && !/^[a-f0-9-]{36}$/i.test(incoming))
      return error("Invalid invite.", 400);
    const localCheck =
      !process.env.VERCEL &&
      !process.env.APP_ORIGIN &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
        new URL(req.url).origin,
      ) &&
      /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.get("host") || "");
    return response(
      await profileRequest(
        userId,
        approved,
        action,
        Date.now(),
        incoming,
        localCheck,
      ),
    );
  } catch (e) {
    if (e instanceof AccessError) return error(e.message, 403);
    if (e instanceof Problem) return error(e.message, 400);
    console.error(
      "Pilot request failed",
      e instanceof Error ? e.name : "Unknown error",
    );
    return error(
      "Could not confirm the update. Refresh and check your database connection and migrations.",
      503,
    );
  }
}
export { handle as GET, handle as POST, handle as DELETE };
