"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Terminal, Clock, Filter } from "lucide-react";
import { apiFetch, RoomSummary } from "@/lib/api";

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [difficulty, setDifficulty] = useState(searchParams.get("difficulty") || "");
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (difficulty) params.set("difficulty", difficulty);
    const qs = params.toString();
    router.replace(qs ? `/explore?${qs}` : "/explore", { scroll: false });

    setLoading(true);
    setError(null);
    apiFetch<RoomSummary[]>(`/v1/rooms${qs ? `?${qs}` : ""}`)
      .then(setRooms)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, difficulty, router]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#F3F6F8]">Explore Rooms</h1>
        <p className="mt-1 text-sm text-[#98A6B4]">
          Filter hands-on cybersecurity rooms by topic, keyword, and difficulty.
        </p>
      </div>

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#98A6B4]" />
          <input
            type="text"
            aria-label="Search rooms"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search rooms (e.g. phishing, log, linux, login)..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[#111820] py-2 pl-9 pr-3 text-sm text-[#F3F6F8] placeholder-[#98A6B4]"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-[#98A6B4]" />
          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[#111820] px-3 py-2 text-sm text-[#F3F6F8]"
          >
            <option value="">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-md border border-[#F87171]/40 bg-[#F87171]/10 p-4 text-sm text-[#F87171]">
          Error loading catalog: {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[#111820]" />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-10 text-center text-sm text-[#98A6B4]">
          No rooms match your current filters.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
            <Link
              key={room.id}
              href={`/rooms/${room.slug}`}
              className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-5 transition-colors hover:border-[#B6F09C]/40"
            >
              <div>
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="rounded bg-[#080B10] px-2 py-0.5 capitalize text-[#83B2FF]">
                    {room.difficulty}
                  </span>
                  {room.has_lab && (
                    <span className="inline-flex items-center gap-1 font-mono text-[#B6F09C]">
                      <Terminal className="h-3.5 w-3.5" />
                      Lab
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-semibold text-[#F3F6F8]">{room.title}</h2>
                <p className="mt-2 text-sm text-[#98A6B4] line-clamp-3">{room.summary}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[#98A6B4]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {room.estimated_minutes}m
                </span>
                <span>{room.total_tasks} tasks</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 text-sm text-[#98A6B4]">Loading catalog...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
