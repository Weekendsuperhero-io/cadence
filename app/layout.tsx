import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cadence — Co-Pilot for Co-Parents",
  description:
    "Paste the week's chaos. Get a clean schedule, a fair settle-up, and a neutral message to send. Logistics, not advice.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
