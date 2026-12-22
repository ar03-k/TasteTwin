import Link from "next/link";
import { HeartHandshake } from "lucide-react";
export function Brand() {
  return (
    <Link className="brand" href="/">
      taste<span>twin.</span>
    </Link>
  );
}
export function Mark() {
  return (
    <span className="micro">
      <HeartHandshake size={17} /> Student edition
    </span>
  );
}
