"use client";
import { SignInButton, SignUpButton, useAuth, UserButton } from "@clerk/nextjs";
import { rememberEntry } from "@/lib/session";
import { useEffect } from "react";
import { Brand, Mark } from "@/components/Brand";
import { Clubhouse } from "@/components/Clubhouse";
export default function Login() {
  const { isLoaded, userId } = useAuth();
  useEffect(() => {
    if (userId) return;
    function rememberInvite() {
      try {
        rememberEntry();
      } catch {
        /* The dashboard explains blocked storage. */
      }
    }
    rememberInvite();
    window.addEventListener("hashchange", rememberInvite);
    return () => window.removeEventListener("hashchange", rememberInvite);
  }, [userId]);
  if (!isLoaded) return <p className="quiz">Checking sign-in…</p>;
  if (userId) return <Clubhouse key={userId} account={<UserButton />} />;
  return (
    <main className="wrap">
      <header>
        <Brand />
        <Mark />
      </header>
      <section className="split">
        <div>
          <span className="micro">Private pilot • 18+</span>
          <h2>Pull up a chair.</h2>
          <p>
            Sign in to find your exact TasteTwin or compare tastes with a
            friend. If you opened a Blend invite, it stays in this tab while you
            sign in.
          </p>
          <div className="actions">
            <SignInButton mode="modal" forceRedirectUrl="/pilot">
              <button className="btn dark">Sign in</button>
            </SignInButton>
            <SignUpButton mode="modal" forceRedirectUrl="/pilot">
              <button className="btn orange">Create account</button>
            </SignUpButton>
          </div>
        </div>
        <div className="mascots" />
      </section>
    </main>
  );
}
