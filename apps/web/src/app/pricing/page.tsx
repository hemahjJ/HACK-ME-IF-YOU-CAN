import Link from "next/link";
import { Check } from "lucide-react";

const PLANS = [
  {
    name: "Free Learner",
    price: "₹0",
    period: "forever",
    features: [
      "Full access to Cyber Fundamentals & SOC Basics",
      "1 concurrent isolated simulated lab session",
      "Progressive hints, XP ledger & daily streaks",
      "Public leaderboard & achievement badges",
    ],
    cta: "Start Free",
    href: "/register",
    highlight: false,
  },
  {
    name: "Pro Cyber Range",
    price: "₹499",
    period: "/ month (planned)",
    features: [
      "Up to 3 concurrent isolated lab sessions",
      "Extended 60-minute lab TTL & priority queue",
      "Full Web Security & Stage B dedicated labs",
      "Downloadable completion records",
    ],
    cta: "Join Waitlist / Free Tier",
    href: "/register",
    highlight: true,
  },
  {
    name: "Institution / College",
    price: "Custom",
    period: "per cohort (Phase 2)",
    features: [
      "Instructor classrooms & assignment rubrics",
      "Cohort progress & completion reports",
      "Dedicated isolated lab capacity quotas",
      "Audit logs & SSO readiness",
    ],
    cta: "View Safety & Architecture",
    href: "/about",
    highlight: false,
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <h1 className="text-3xl font-bold text-[#F3F6F8]">Transparent Access Plans</h1>
        <p className="mt-2 text-sm text-[#98A6B4]">
          Start learning for free. Lab concurrency quotas keep compute safe and sustainable.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col justify-between rounded-xl border p-6 bg-[#111820] ${
              plan.highlight ? "border-[#B6F09C]/60" : "border-[var(--border-subtle)]"
            }`}
          >
            <div>
              <h2 className="text-lg font-semibold text-[#F3F6F8]">{plan.name}</h2>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold text-[#F3F6F8]">{plan.price}</span>
                <span className="text-xs text-[#98A6B4]">{plan.period}</span>
              </div>
              <ul className="mt-6 space-y-2.5 text-sm text-[#98A6B4]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-[#B6F09C] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href={plan.href}
              className={`mt-8 block rounded-md py-2.5 text-center text-sm font-semibold ${
                plan.highlight
                  ? "bg-[#B6F09C] text-[#080B10] hover:bg-[#a3e387]"
                  : "border border-[var(--border-subtle)] bg-[#080B10] text-[#F3F6F8] hover:border-[#83B2FF]/50"
              }`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
