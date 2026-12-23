import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { HeroInteractive } from "@/components/HeroInteractive";
import { FadeSlideIn, InteractiveCard } from "@/components/MotionPrimitives";

const TRACKS = [
  {
    slug: "cyber-fundamentals",
    title: "Cyber Fundamentals",
    level: "Beginner",
    rooms: 3,
    summary: "Master TCP/IP, DNS, Linux shell navigation, and HTTP mechanics from scratch.",
  },
  {
    slug: "soc-blue-team",
    title: "SOC & Blue Team",
    level: "Beginner / Intermediate",
    rooms: 3,
    summary: "Investigate synthetic authentication logs, detect brute-force spikes, and triage phishing safely.",
  },
  {
    slug: "web-security-foundations",
    title: "Web Security Foundations",
    level: "Intermediate",
    rooms: 3,
    summary: "Analyze broken login flows, IDOR access-control flaws, SQL injection, and secure coding defenses.",
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
        <FadeSlideIn className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B6F09C]/30 bg-[#111820] px-3 py-1 text-xs font-medium text-[#B6F09C]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Beginner-First Cybersecurity Training & Isolated Cyber Range
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#F3F6F8] sm:text-5xl leading-tight">
            Learn defensive reasoning and real security investigation — safely.
          </h1>
          <p className="max-w-2xl text-base text-[#98A6B4] sm:text-lg leading-relaxed">
            Follow role-based learning paths, practice inside deterministic simulated sandboxes,
            verify your findings with server-side grading, and earn measurable XP and badges.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-md bg-[#B6F09C] px-5 py-2.5 text-sm font-semibold text-[#080B10] hover:bg-[#a3e387] transition-colors"
            >
              Start Learning Free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[#111820] px-5 py-2.5 text-sm font-medium text-[#F3F6F8] hover:border-[#83B2FF]/50 transition-colors"
            >
              Browse Paths & Rooms
            </Link>
          </div>
        </FadeSlideIn>

        <FadeSlideIn delay={0.12} className="lg:col-span-6">
          <HeroInteractive />
        </FadeSlideIn>
      </section>

      <section className="mt-20">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#F3F6F8]">Structured Learning Paths</h2>
            <p className="mt-1 text-sm text-[#98A6B4]">
              Three coherent tracks with 9 hands-on rooms and 29 verified tasks.
            </p>
          </div>
          <Link href="/learning-paths" className="text-sm font-medium text-[#83B2FF] hover:underline">
            View all paths →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {TRACKS.map((track, idx) => (
            <FadeSlideIn key={track.slug} delay={0.08 * idx}>
              <InteractiveCard className="h-full">
                <Link
                  href={`/learning-paths/${track.slug}`}
                  className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 transition-colors hover:border-[#B6F09C]/40"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#98A6B4] mb-3">
                      <span className="rounded bg-[#080B10] px-2.5 py-1 font-medium text-[#83B2FF]">
                        {track.level}
                      </span>
                      <span>{track.rooms} Rooms</span>
                    </div>
                    <h3 className="text-lg font-semibold text-[#F3F6F8] group-hover:text-[#B6F09C]">
                      {track.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#98A6B4] leading-relaxed">{track.summary}</p>
                  </div>
                  <div className="mt-4 text-xs font-mono text-[#83B2FF] group-hover:text-[#B6F09C]">
                    Open path →
                  </div>
                </Link>
              </InteractiveCard>
            </FadeSlideIn>
          ))}
        </div>
      </section>

      <section className="mt-20 rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-2">
            <Lock className="h-5 w-5 text-[#B6F09C]" />
            <h3 className="font-semibold text-[#F3F6F8]">Explicit Trust Boundaries</h3>
            <p className="text-sm text-[#98A6B4]">
              Zero arbitrary shell execution on the web/API server. Stage A runs deterministic simulations; Stage B separates lab hosts behind a session gateway.
            </p>
          </div>
          <div className="space-y-2">
            <CheckCircle2 className="h-5 w-5 text-[#83B2FF]" />
            <h3 className="font-semibold text-[#F3F6F8]">Server-Side Grading & Hints</h3>
            <p className="text-sm text-[#98A6B4]">
              Answer keys never leave the backend. Unlock progressive hints when stuck and build verified daily streaks.
            </p>
          </div>
          <div className="space-y-2">
            <ShieldCheck className="h-5 w-5 text-[#B6F09C]" />
            <h3 className="font-semibold text-[#F3F6F8]">Ethical & Defensive Focus</h3>
            <p className="text-sm text-[#98A6B4]">
              Built for legal education: log analysis, phishing triage, and secure coding mitigations against owned synthetic targets.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
