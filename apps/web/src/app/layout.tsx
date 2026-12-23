import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Hack Me If You Can — Cybersecurity Learning & Isolated Cyber Range",
  description:
    "Structured, beginner-first cybersecurity learning platform with deterministic assessments, safe simulated labs, and isolated cyber-range architecture.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen flex flex-col bg-[#080B10] text-[#F3F6F8]">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[var(--border-subtle)] bg-[#080B10] py-8 text-xs text-[#98A6B4]">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>
              HACK ME IF YOU CAN — Legal, isolated cybersecurity training. Never test systems without authorization.
            </p>
            <div className="flex gap-4">
              <a href="/about" className="hover:text-[#F3F6F8]">Safety & Acceptable Use</a>
              <a href="/pricing" className="hover:text-[#F3F6F8]">Plans</a>
              <a href="/explore" className="hover:text-[#F3F6F8]">Catalog</a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
