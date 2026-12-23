"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, ArrowRight, Layers, Clock } from "lucide-react";
import { apiFetch, getToken, PathDetail } from "@/lib/api";

export default function PathDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [path, setPath] = useState<PathDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPath = () => {
    apiFetch<PathDetail>(`/v1/paths/${slug}`)
      .then(setPath)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPath();
  }, [slug]);

  const handleEnroll = async () => {
    if (!path) return;
    if (!getToken()) {
      router.push(`/login?next=/learning-paths/${slug}`);
      return;
    }
    setEnrolling(true);
    try {
      await apiFetch("/v1/enrollments", {
        method: "POST",
        body: JSON.stringify({ path_id: path.id }),
      });
      loadPath();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#98A6B4]">Loading path...</div>;
  }

  if (error || !path) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#F87171]">
        {error || "Path not found."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3 text-xs">
              <span className="rounded bg-[#080B10] px-2.5 py-1 capitalize text-[#83B2FF]">
                {path.level}
              </span>
              <span className="inline-flex items-center gap-1 text-[#98A6B4]">
                <Layers className="h-3.5 w-3.5" /> {path.room_count} Rooms
              </span>
              <span className="inline-flex items-center gap-1 text-[#98A6B4]">
                <Clock className="h-3.5 w-3.5" /> ~{path.estimated_hours}h
              </span>
            </div>
            <h1 className="text-3xl font-bold text-[#F3F6F8]">{path.title}</h1>
            <p className="max-w-2xl text-sm text-[#98A6B4]">{path.description}</p>
          </div>

          <div>
            {path.enrolled ? (
              <div className="text-right space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-md border border-[#B6F09C]/30 bg-[#B6F09C]/10 px-4 py-2 text-sm font-medium text-[#B6F09C]">
                  <CheckCircle2 className="h-4 w-4" />
                  Enrolled · {path.progress_percent}%
                </div>
              </div>
            ) : (
              <button
                onClick={handleEnroll}
                disabled={enrolling}
                className="inline-flex items-center gap-2 rounded-md bg-[#B6F09C] px-5 py-2.5 text-sm font-semibold text-[#080B10] hover:bg-[#a3e387] disabled:opacity-60"
              >
                {enrolling ? "Enrolling..." : "Enroll in Path"}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {path.modules.map((mod) => (
          <div key={mod.id} className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6">
            <div className="mb-4">
              <span className="text-xs font-mono text-[#83B2FF]">MODULE {mod.position}</span>
              <h2 className="text-lg font-semibold text-[#F3F6F8]">{mod.title}</h2>
              <p className="text-sm text-[#98A6B4]">{mod.description}</p>
            </div>
            <div className="space-y-3">
              {mod.rooms.map((room) => (
                <Link
                  key={room.id}
                  href={`/rooms/${room.slug}`}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[#080B10] px-4 py-3 hover:border-[#B6F09C]/40"
                >
                  <div>
                    <h3 className="font-medium text-[#F3F6F8]">{room.title}</h3>
                    <p className="text-xs text-[#98A6B4]">{room.summary}</p>
                  </div>
                  <div className="text-right text-xs font-mono text-[#98A6B4] shrink-0 ml-4">
                    <div>
                      {room.completed_tasks}/{room.total_tasks} tasks
                    </div>
                    <div className="text-[#83B2FF]">{room.estimated_minutes}m</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
