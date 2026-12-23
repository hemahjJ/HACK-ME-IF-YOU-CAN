import { ShieldAlert, Lock, Server, FileCheck } from "lucide-react";

export default function AboutSafetyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#F3F6F8]">Mission, Isolation & Acceptable Use</h1>
        <p className="mt-2 text-sm text-[#98A6B4]">
          Hack Me If You Can is engineered with explicit trust boundaries between the web application, control plane, and lab execution plane.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 space-y-2">
          <Lock className="h-5 w-5 text-[#B6F09C]" />
          <h2 className="font-semibold text-[#F3F6F8]">Legal & Defensive Training</h2>
          <p className="text-sm text-[#98A6B4]">
            All exercises target synthetic datasets and project-owned scenarios. Unauthorized scanning or testing of third-party systems is strictly prohibited.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 space-y-2">
          <Server className="h-5 w-5 text-[#83B2FF]" />
          <h2 className="font-semibold text-[#F3F6F8]">Two-Stage Lab Strategy</h2>
          <p className="text-sm text-[#98A6B4]">
            Stage A runs deterministic simulated sandboxes with zero host shell execution. Stage B isolates real workloads on dedicated hosts with default-deny egress.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 space-y-2">
          <FileCheck className="h-5 w-5 text-[#B6F09C]" />
          <h2 className="font-semibold text-[#F3F6F8]">Server-Side Integrity</h2>
          <p className="text-sm text-[#98A6B4]">
            Answer keys, XP calculations, concurrency quotas, and lab lifecycle transitions are enforced exclusively on the backend.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 space-y-2">
          <ShieldAlert className="h-5 w-5 text-[#F87171]" />
          <h2 className="font-semibold text-[#F3F6F8]">Automated Cleanup & Audit</h2>
          <p className="text-sm text-[#98A6B4]">
            Every lab session has a strict TTL, ownership check, and orphan reconciler. Security-critical actions are recorded in an append-only audit log.
          </p>
        </div>
      </div>
    </div>
  );
}
