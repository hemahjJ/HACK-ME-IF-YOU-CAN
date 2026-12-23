"use client";

import { motion, useReducedMotion } from "framer-motion";
import React from "react";

export function FadeSlideIn({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.35, delay, ease: [0.4, 0, 0.2, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function InteractiveCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -3 }}
      transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const LAB_STAGES = ["REQUESTED", "AUTHORIZED", "PROVISIONING", "ACTIVE"] as const;

export function LabLifecycleStepper({ state }: { state: string }) {
  const activeIdx =
    state === "DESTROYED"
      ? -1
      : LAB_STAGES.indexOf(state as (typeof LAB_STAGES)[number]);

  return (
    <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono">
      {LAB_STAGES.map((stage, idx) => {
        const done = activeIdx >= idx;
        const isCurrent = state === stage;
        return (
          <div
            key={stage}
            className={`rounded border px-2 py-1 text-center transition-colors ${
              isCurrent
                ? "border-[#B6F09C] bg-[#B6F09C]/15 text-[#B6F09C]"
                : done
                  ? "border-[#83B2FF]/40 bg-[#83B2FF]/10 text-[#83B2FF]"
                  : "border-[var(--border-subtle)] bg-[#080B10] text-[#98A6B4]"
            }`}
          >
            {stage}
          </div>
        );
      })}
    </div>
  );
}
