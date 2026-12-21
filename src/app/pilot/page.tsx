import Link from "next/link";
import SaveFoodDNA from "@/components/SaveFoodDNA";

import { Suspense } from "react";

import {
  ClerkProvider,
  SignInButton,
  SignUpButton,
  UserButton,
  Show,
} from "@clerk/nextjs";

import {
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

export default function PilotPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>

      <ClerkProvider afterSignOutUrl="/">

        <main className="min-h-screen bg-cream">

          {/* Navbar */}

          <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">

            <Link
              href="/"
              className="text-3xl font-black tracking-tighter"
            >
              taste<span className="text-primary">twin.</span>
            </Link>

            <Show when="signed-in">

  <h1 className="text-5xl font-black tracking-tighter md:text-7xl">

    Welcome to
    <br />

    <span className="text-primary">
      TasteTwin.
    </span>

  </h1>

  <p className="mt-6 text-lg text-neutral-500">
    You are successfully logged in.
  </p>

  {/* Save Food DNA Component */}

  <SaveFoodDNA />

  <Link
    href="/food-dna"
    className="mt-8 flex items-center gap-2 rounded-full bg-dark px-8 py-4 font-bold text-white"
  >

    Discover my Food DNA

    <ArrowUpRight size={18} />

  </Link>

  <a
    href="/api/taste-profile"
    target="_blank"
    rel="noopener noreferrer"
    className="mt-6 text-sm font-semibold underline"
  >
    Test authentication
  </a>

</Show>

          </nav>

          {/* Main Content */}

          <section className="mx-auto flex min-h-[75vh] max-w-3xl flex-col items-center justify-center px-6 text-center">

            <div className="mb-6 flex items-center gap-2 rounded-full bg-orange-100 px-5 py-2 text-sm font-semibold text-orange-700">

              <Sparkles size={16} />

              Your food journey starts here

            </div>

            {/* Logged Out */}

            <Show when="signed-out">

              <h1 className="text-5xl font-black leading-tight tracking-tighter md:text-7xl">
                Good food.
                <br />
                Better
                <span className="text-primary"> company.</span>
              </h1>

              <p className="mt-6 max-w-md text-lg leading-relaxed text-neutral-500">
                Discover your food personality, blend
                tastes with friends and find your
                TasteTwin on campus.
              </p>

              <div className="mt-10 flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row">

                <SignUpButton
                  mode="modal"
                  forceRedirectUrl="/pilot"
                >

                  <button className="flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-4 font-bold text-dark transition hover:scale-105">

                    Create account

                    <ArrowUpRight size={18} />

                  </button>

                </SignUpButton>

                <SignInButton
                  mode="modal"
                  forceRedirectUrl="/pilot"
                >

                  <button className="rounded-full bg-dark px-8 py-4 font-bold text-white transition hover:scale-105">

                    Sign in

                  </button>

                </SignInButton>

              </div>

            </Show>

            {/* Logged In */}

            <Show when="signed-in">

              <h1 className="text-5xl font-black tracking-tighter md:text-7xl">

                Welcome to
                <br />

                <span className="text-primary">
                  TasteTwin.
                </span>

              </h1>

              <p className="mt-6 text-lg text-neutral-500">

                You are successfully logged in.

              </p>

              <Link
                href="/food-dna"
                className="mt-8 flex items-center gap-2 rounded-full bg-dark px-8 py-4 font-bold text-white"
              >

                Discover my Food DNA

                <ArrowUpRight size={18} />

              </Link>

              <a
                href="/api/taste-profile"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 text-sm font-semibold underline"
              >

                Test authentication

              </a>

            </Show>

          </section>

        </main>

      </ClerkProvider>

    </Suspense>
  );
}