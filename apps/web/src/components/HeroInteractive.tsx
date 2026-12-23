"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Box, Terminal } from "lucide-react";

const CyberRangeScene = dynamic(
  () => import("@/components/CyberRangeScene").then((m) => m.CyberRangeScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] w-full items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#111820] text-xs font-mono text-[#98A6B4]">
        Initializing 3D Cyber-Range Topology...
      </div>
    ),
  }
);

export function HeroInteractive() {
  const [tab, setTab] = useState<"3d" | "terminal">("3d");

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[#111820] p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("3d")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
              tab === "3d"
                ? "bg-[#080B10] text-[#B6F09C]"
                : "text-[#98A6B4] hover:text-[#F3F6F8]"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            3D Range Topology
          </button>
          <button
            type="button"
            onClick={() => setTab("terminal")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
              tab === "terminal"
                ? "bg-[#080B10] text-[#83B2FF]"
                : "text-[#98A6B4] hover:text-[#F3F6F8]"
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            Sandbox Preview
          </button>
        </div>
      </div>

      {tab === "3d" ? (
        <CyberRangeScene />
      ) : (
        <div className="h-[340px] rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-5 shadow-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 mb-4">
              <div className="flex items-center gap-2 text-xs font-mono text-[#98A6B4]">
                <Terminal className="h-4 w-4 text-[#B6F09C]" />
                <span>stage-a-sandbox :: log-hunter</span>
              </div>
              <span className="rounded bg-[#B6F09C]/15 px-2 py-0.5 text-[11px] font-mono text-[#B6F09C]">
                ISOLATED
              </span>
            </div>
            <pre className="overflow-x-auto text-xs font-mono leading-relaxed text-[#F3F6F8]">
{`$ logs --filter failed
2026-12-09T03:14:06Z sshd LOGIN_FAILED user=svc_backup ip=198.51.100.44
2026-12-09T03:14:18Z sshd LOGIN_FAILED user=svc_backup ip=198.51.100.44

$ logs --ip 198.51.100.44
2026-12-09T03:14:22Z sshd LOGIN_SUCCESS user=svc_backup ip=198.51.100.44

> Answer validated server-side (+25 XP)`}
            </pre>
          </div>
          <div className="text-[11px] font-mono text-[#98A6B4] border-t border-[var(--border-subtle)] pt-3">
            Zero host command execution · Deterministic grading · Auto-TTL cleanup
          </div>
        </div>
      )}
    </div>
  );
}
