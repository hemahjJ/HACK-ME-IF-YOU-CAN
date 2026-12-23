"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Award, CheckCircle2, Flame, Terminal } from "lucide-react";
import { apiFetch, getToken } from "@/lib/api";

interface ProgressDashboard {
  total_xp: number;
  completed_tasks: number;
  badges_earned: number;
  current_streak: number;
  longest_streak: number;
  enrolled_paths: {
    path_id: string;
    slug: string;
    title: string;
    progress_percent: number;
    completed_tasks: number;
    total_tasks: number;
  }[];
  next_recommended: {
    room_slug: string;
    room_title: string;
    task_title: string;
  } | null;
  recent_activity: {
    room_slug: string;
    room_title: string;
    task_title: string;
    completed_at: string;
  }[];
}

export default function LearnerDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<ProgressDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login?next=/app");
      return;
    }
    apiFetch<ProgressDashboard>("/v1/progress/me")
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#98A6B4]">Loading dashboard...</div>;
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#F87171]">
        {error || "Unable to load dashboard."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#F3F6F8]">Learner Dashboard</h1>
          <p className="mt-1 text-sm text-[#98A6B4]">
            Track your active paths, verified task completions, and daily streak.
          </p>
        </div>
        {data.next_recommended && (
          <Link
            href={`/app/arena/${data.next_recommended.room_slug}`}
            className="inline-flex items-center gap-2 rounded-md bg-[#B6F09C] px-5 py-2.5 text-sm font-semibold text-[#080B10] hover:bg-[#a3e387]"
          >
            Continue: {data.next_recommended.room_title}
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-5">
          <div className="flex items-center justify-between text-xs text-[#98A6B4]">
            <span>TOTAL XP</span>
            <Terminal className="h-4 w-4 text-[#B6F09C]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#F3F6F8]">{data.total_xp}</div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-5">
          <div className="flex items-center justify-between text-xs text-[#98A6B4]">
            <span>TASKS COMPLETED</span>
            <CheckCircle2 className="h-4 w-4 text-[#83B2FF]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#F3F6F8]">{data.completed_tasks}</div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-5">
          <div className="flex items-center justify-between text-xs text-[#98A6B4]">
            <span>CURRENT STREAK</span>
            <Flame className="h-4 w-4 text-[#B6F09C]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#F3F6F8]">
            {data.current_streak}d <span className="text-xs text-[#98A6B4]">(best {data.longest_streak}d)</span>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-5">
          <div className="flex items-center justify-between text-xs text-[#98A6B4]">
            <span>BADGES EARNED</span>
            <Award className="h-4 w-4 text-[#83B2FF]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#F3F6F8]">{data.badges_earned}</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#F3F6F8]">Enrolled Learning Paths</h2>
            <Link href="/learning-paths" className="text-xs text-[#83B2FF] hover:underline">
              Browse paths
            </Link>
          </div>
          {data.enrolled_paths.length === 0 ? (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[#080B10] p-6 text-center text-sm text-[#98A6B4]">
              You haven&apos;t enrolled in a path yet.{" "}
              <Link href="/learning-paths" className="text-[#B6F09C] hover:underline">
                Pick a starting path →
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {data.enrolled_paths.map((p) => (
                <Link
                  key={p.path_id}
                  href={`/learning-paths/${p.slug}`}
                  className="block rounded-lg border border-[var(--border-subtle)] bg-[#080B10] p-4 hover:border-[#B6F09C]/40"
                >
                  <div className="flex items-center justify-between text-sm font-medium text-[#F3F6F8]">
                    <span>{p.title}</span>
                    <span className="font-mono text-[#B6F09C]">{p.progress_percent}%</span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-[#111820]">
                    <div
                      className="h-2 rounded-full bg-[#B6F09C]"
                      style={{ width: `${p.progress_percent}%` }}
                    />
                  </div>
                  <div className="mt-1.5 text-xs text-[#98A6B4]">
                    {p.completed_tasks} of {p.total_tasks} tasks completed
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6">
          <h2 className="text-lg font-semibold text-[#F3F6F8] mb-4">Recent Activity</h2>
          {data.recent_activity.length === 0 ? (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[#080B10] p-6 text-center text-sm text-[#98A6B4]">
              Complete your first task to see your verified activity timeline.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.recent_activity.map((item, idx) => (
                <Link
                  key={idx}
                  href={`/app/arena/${item.room_slug}`}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[#080B10] px-4 py-2.5 text-sm hover:border-[#83B2FF]/40"
                >
                  <div>
                    <div className="font-medium text-[#F3F6F8]">{item.task_title}</div>
                    <div className="text-xs text-[#98A6B4]">{item.room_title}</div>
                  </div>
                  <span className="text-xs font-mono text-[#B6F09C]">COMPLETED</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
