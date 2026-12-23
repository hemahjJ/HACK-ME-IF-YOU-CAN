"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock, Shield, Terminal } from "lucide-react";
import { apiFetch, getToken, RoomDetail } from "@/lib/api";

export default function RoomDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [room, setRoom] = useState<RoomDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<RoomDetail>(`/v1/rooms/${slug}`)
      .then(setRoom)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleEnterArena = () => {
    if (!getToken()) {
      router.push(`/login?next=/app/arena/${slug}`);
      return;
    }
    router.push(`/app/arena/${slug}`);
  };

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#98A6B4]">Loading room...</div>;
  }

  if (error || !room) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#F87171]">
        {error || "Room not found."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-6">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-[#080B10] px-2.5 py-1 capitalize text-[#83B2FF]">
                {room.difficulty}
              </span>
              <span className="inline-flex items-center gap-1 text-[#98A6B4]">
                <Clock className="h-3.5 w-3.5" /> {room.estimated_minutes} min
              </span>
              {room.has_lab && (
                <span className="inline-flex items-center gap-1 rounded bg-[#B6F09C]/10 px-2 py-0.5 font-mono text-[#B6F09C]">
                  <Terminal className="h-3.5 w-3.5" /> Simulated Lab Included
                </span>
              )}
            </div>
            <h1 className="text-3xl font-bold text-[#F3F6F8]">{room.title}</h1>
            <p className="max-w-2xl text-sm text-[#98A6B4]">{room.summary}</p>
          </div>

          <button
            onClick={handleEnterArena}
            className="inline-flex items-center gap-2 rounded-md bg-[#B6F09C] px-5 py-2.5 text-sm font-semibold text-[#080B10] hover:bg-[#a3e387]"
          >
            Enter Room Workspace
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 grid gap-6 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#83B2FF] mb-2">
              Learning Objectives
            </h2>
            <ul className="space-y-1.5 text-sm text-[#F3F6F8]">
              {room.learning_objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#B6F09C] shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#83B2FF] mb-2">
              Prerequisites & Safety
            </h2>
            <p className="text-sm text-[#98A6B4] mb-3">
              Prerequisites: {room.prerequisites.length ? room.prerequisites.join(", ") : "None"}
            </p>
            <div className="flex items-start gap-2 rounded-md border border-[var(--border-subtle)] bg-[#080B10] p-3 text-xs text-[#98A6B4]">
              <Shield className="h-4 w-4 text-[#B6F09C] shrink-0 mt-0.5" />
              <span>
                All exercises use synthetic datasets and isolated Stage A simulations. Do not test external targets.
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6">
        <h2 className="text-lg font-semibold text-[#F3F6F8] mb-4">
          Room Tasks ({room.completed_tasks}/{room.total_tasks} completed)
        </h2>
        <div className="space-y-2.5">
          {room.tasks.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[#080B10] px-4 py-3 text-sm"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-[#98A6B4]">#{t.position}</span>
                <span className="font-medium text-[#F3F6F8]">{t.title}</span>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-[#83B2FF]">+{t.xp_reward} XP</span>
                {t.completed && <span className="text-[#B6F09C]">DONE</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
