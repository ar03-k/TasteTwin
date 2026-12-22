import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "TasteTwin • Good food, better company",
  description:
    "Swap food picks in Taste Blend all year. Discover your exact TasteTwin each December.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
