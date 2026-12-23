"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Plus, CheckCircle2, Trash2 } from "lucide-react";
import { apiFetch, getToken } from "@/lib/api";

interface Overview {
  users_count: number;
  rooms_count: number;
  published_rooms: number;
  active_labs: number;
  total_submissions: number;
  total_completions: number;
}

interface AdminRoom {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  release_state: string;
  version: string;
}

interface AdminLab {
  id: string;
  user_id: string;
  room_id: string;
  state: string;
  adapter_type: string;
  cleanup_state: string;
}

interface AuditRow {
  id: string;
  action: string;
  object_ref: string;
  created_at: string;
}

export default function AdminConsolePage() {
  const router = useRouter();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [rooms, setRooms] = useState<AdminRoom[]>([]);
  const [labs, setLabs] = useState<AdminLab[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [difficulty, setDifficulty] = useState("beginner");

  const loadAll = async () => {
    try {
      const ov = await apiFetch<Overview>("/v1/admin/overview");
      setOverview(ov);
      const rm = await apiFetch<AdminRoom[]>("/v1/admin/rooms");
      setRooms(rm);
      try {
        const lb = await apiFetch<AdminLab[]>("/v1/admin/labs");
        setLabs(lb);
        const au = await apiFetch<AuditRow[]>("/v1/admin/audit");
        setAudit(au);
      } catch {
        // content_admin may not have platform_admin endpoints
      }
    } catch (e: any) {
      setError(e.message);
    }
  };

  useEffect(() => {
    if (!getToken()) {
      router.push("/login?next=/admin");
      return;
    }
    loadAll();
  }, [router]);

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/v1/admin/rooms", {
        method: "POST",
        body: JSON.stringify({ slug, title, summary, difficulty, estimated_minutes: 30 }),
      });
      setSlug("");
      setTitle("");
      setSummary("");
      loadAll();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handlePublish = async (roomId: string) => {
    await apiFetch(`/v1/admin/rooms/${roomId}/publish`, { method: "POST" });
    loadAll();
  };

  const handleKillLab = async (sessionId: string) => {
    await apiFetch(`/v1/admin/labs/${sessionId}/kill`, { method: "POST" });
    loadAll();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex items-center gap-3">
        <ShieldAlert className="h-7 w-7 text-[#83B2FF]" />
        <div>
          <h1 className="text-3xl font-bold text-[#F3F6F8]">Admin & Content Operations</h1>
          <p className="text-sm text-[#98A6B4]">RBAC-protected room publishing, lab kill-switch, and audit trail.</p>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-[#F87171]/40 bg-[#F87171]/10 p-4 text-sm text-[#F87171]">
          {error}
        </div>
      )}

      {overview && (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Users", overview.users_count],
            ["Total Rooms", overview.rooms_count],
            ["Published", overview.published_rooms],
            ["Active Labs", overview.active_labs],
            ["Submissions", overview.total_submissions],
            ["Completions", overview.total_completions],
          ].map(([label, val]) => (
            <div key={String(label)} className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-4">
              <div className="text-xs text-[#98A6B4]">{label}</div>
              <div className="mt-1 text-xl font-bold font-mono text-[#F3F6F8]">{val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#F3F6F8]">Create Draft Room</h2>
          <form onSubmit={handleCreateDraft} className="space-y-3">
            <input
              required
              pattern="^[a-z0-9-]+$"
              placeholder="slug (e.g. dns-tunneling)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm text-[#F3F6F8]"
            />
            <input
              required
              placeholder="Room title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm text-[#F3F6F8]"
            />
            <textarea
              required
              minLength={10}
              placeholder="Summary..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm text-[#F3F6F8]"
            />
            <div className="flex gap-3">
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm text-[#F3F6F8]"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#B6F09C] px-4 py-2 text-sm font-semibold text-[#080B10]"
              >
                <Plus className="h-4 w-4" /> Create Draft
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 space-y-3">
          <h2 className="text-lg font-semibold text-[#F3F6F8]">Content Release States</h2>
          <div className="max-h-72 overflow-y-auto space-y-2">
            {rooms.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-xs"
              >
                <div>
                  <div className="font-medium text-[#F3F6F8]">{r.title}</div>
                  <div className="font-mono text-[#98A6B4]">{r.slug}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono uppercase text-[#83B2FF]">{r.release_state}</span>
                  {r.release_state !== "published" && (
                    <button
                      onClick={() => handlePublish(r.id)}
                      className="inline-flex items-center gap-1 rounded bg-[#B6F09C] px-2.5 py-1 font-semibold text-[#080B10]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Publish
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {labs.length > 0 && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 space-y-3">
          <h2 className="text-lg font-semibold text-[#F3F6F8]">Recent Lab Sessions</h2>
          <div className="space-y-2">
            {labs.slice(0, 10).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-xs font-mono"
              >
                <span>
                  {s.id.slice(0, 8)} · {s.adapter_type} ·{" "}
                  <span className="text-[#B6F09C]">{s.state}</span>
                </span>
                {s.state === "ACTIVE" && (
                  <button
                    onClick={() => handleKillLab(s.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#F87171]/50 px-2 py-1 text-[#F87171]"
                  >
                    <Trash2 className="h-3 w-3" /> Kill
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {audit.length > 0 && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 space-y-3">
          <h2 className="text-lg font-semibold text-[#F3F6F8]">Audit Trail (Latest)</h2>
          <div className="max-h-56 overflow-y-auto space-y-1.5 font-mono text-xs text-[#98A6B4]">
            {audit.slice(0, 20).map((a) => (
              <div key={a.id} className="flex justify-between border-b border-[var(--border-subtle)] py-1">
                <span>
                  <span className="text-[#83B2FF]">{a.action}</span> → {a.object_ref}
                </span>
                <span>{a.created_at.slice(0, 19)}Z</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
