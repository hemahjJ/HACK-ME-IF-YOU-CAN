"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Lock } from "lucide-react";
import { apiFetch, getToken } from "@/lib/api";

interface Achievement {
  id: string;
  slug: string;
  title: string;
  description: string;
  badge_icon: string;
  awarded: boolean;
  awarded_at: string | null;
}

export default function AchievementsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login?next=/app/achievements");
      return;
    }
    apiFetch<Achievement[]>("/v1/achievements/me")
      .then(setItems)
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#F3F6F8]">Badges & Milestones</h1>
        <p className="mt-1 text-sm text-[#98A6B4]">
          Earned automatically when you complete verified tasks, rooms, and streaks.
        </p>
      </div>

      {loading ? (
        <div className="text-sm text-[#98A6B4]">Loading badges...</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((b) => (
            <div
              key={b.id}
              className={`rounded-xl border p-5 ${
                b.awarded
                  ? "border-[#B6F09C]/50 bg-[#111820]"
                  : "border-[var(--border-subtle)] bg-[#111820]/50 opacity-70"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                {b.awarded ? (
                  <Award className="h-6 w-6 text-[#B6F09C]" />
                ) : (
                  <Lock className="h-5 w-5 text-[#98A6B4]" />
                )}
                <span
                  className={`text-xs font-mono ${
                    b.awarded ? "text-[#B6F09C]" : "text-[#98A6B4]"
                  }`}
                >
                  {b.awarded ? "UNLOCKED" : "LOCKED"}
                </span>
              </div>
              <h2 className="font-semibold text-[#F3F6F8]">{b.title}</h2>
              <p className="mt-1 text-xs text-[#98A6B4]">{b.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
