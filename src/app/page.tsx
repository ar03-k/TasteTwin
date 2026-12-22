import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  LockKeyhole,
  Fingerprint,
  Blend,
  HeartHandshake,
} from "lucide-react";
import { Brand, Mark } from "@/components/Brand";
export default function Home() {
  return (
    <main className="wrap">
      <header>
        <Brand />
        <a className="navlink" href="#how">
          How it works
        </a>
        <Link href="/pilot" className="btn dark small">
          Sign in <ArrowUpRight size={17} />
        </Link>
      </header>
      <section className="hero">
        <div>
          <Mark />
          <h1>
            Good food.
            <br />
            Better
            <br />
            <em>company.</em>
          </h1>
          <p>
            Swap favourite food spots with friends all year. In December, unwrap
            your year in food and find your exact TasteTwin.
          </p>
          <div className="actions">
            <Link className="btn orange" href="/pilot">
              Open TasteTwin <ArrowRight />
            </Link>
            <Link className="btn line" href="/food-dna">
              Take the quiz
            </Link>
          </div>
        </div>
        <div className="art">
          <div
            className="mascots"
            role="img"
            aria-label="A smiling tomato and dumpling holding hands on a plate"
          />
          <span className="ticket">Made to share ✦</span>
        </div>
      </section>
      <section id="how" className="tiles">
        {[
          [
            Fingerprint,
            "Food DNA",
            "See what your favourite meals say about you.",
          ],
          [
            Blend,
            "Taste Blend",
            "Compare tastes and save a friend’s go-to order anytime.",
          ],
          [
            HeartHandshake,
            "TasteTwin",
            "A December recap with an exact 8/8 match.",
          ],
        ].map(([Icon, name, txt], i) => {
          const Glyph = Icon as typeof Blend;
          return (
            <Link
              href={["/food-dna", "/blend", "/twins"][i]}
              key={String(name)}
              className="tile"
            >
              <Glyph />
              <h3>
                {String(name)} <ArrowUpRight size={20} />
              </h3>
              <p>{String(txt)}</p>
            </Link>
          );
        })}
      </section>
      <footer>
        <LockKeyhole size={16} />
        Private student prototype for Swiggy Food for Thought 2.0
      </footer>
    </main>
  );
}
