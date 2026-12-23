"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Compass, Clock, Layers } from "lucide-react";
import { apiFetch, PathSummary } from "@/lib/api";

export default function LearningPathsPage() {
  const [paths, setPaths] = useState<PathSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<PathSummary[]>("/v1/paths")
      .then(setPaths)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#F3F6F8]">Learning Paths</h1>
        <p className="mt-1 text-sm text-[#98A6B4]">
          Role-based tracks ordered from foundational concepts to practical investigation.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-md border border-[#F87171]/40 bg-[#F87171]/10 p-4 text-sm text-[#F87171]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[#111820]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {paths.map((path) => (
            <Link
              key={path.id}
              href={`/learning-paths/${path.slug}`}
              className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 transition-colors hover:border-[#B6F09C]/40"
            >
              <div>
                <div className="mb-4 flex items-center justify-between text-xs">
                  <span className="rounded bg-[#080B10] px-2.5 py-1 capitalize text-[#83B2FF]">
                    {path.level}
                  </span>
                  {path.enrolled && (
                    <span className="font-mono text-[#B6F09C]">
                      Enrolled ({path.progress_percent}%)
                    </span>
                  )}
                </div>
                <h2 className="flex items-center gap-2 text-xl font-semibold text-[#F3F6F8]">
                  <Compass className="h-5 w-5 text-[#B6F09C]" />
                  {path.title}
                </h2>
                <p className="mt-2 text-sm text-[#98A6B4] leading-relaxed">{path.description}</p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[#98A6B4]">
                <span className="inline-flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5" />
                  {path.room_count} Rooms
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  ~{path.estimated_hours}h
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
