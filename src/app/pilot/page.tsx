import { Suspense } from "react";

import { ClerkProvider } from "@clerk/nextjs";
import { connection } from "next/server";
import { Brand } from "@/components/Brand";
import Login from "./Login";
async function Private() {
  await connection();
  if (
    !process.env.CLERK_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    !process.env.DATABASE_URL
  )
    return (
      <main className="wrap">
        <header>
          <Brand />
        </header>
        <section className="quiz">
          <h2>Sign-in is offline.</h2>
          <p>
            The organiser needs to configure Clerk and the database for this
            deployment.
          </p>
        </section>
      </main>
    );
  return (
    <ClerkProvider afterSignOutUrl="/">
      <Login />
    </ClerkProvider>
  );
}
export default function Pilot() {
  return (
    <Suspense fallback={<p className="quiz">Checking sign-in…</p>}>
      <Private />
    </Suspense>
  );
}
