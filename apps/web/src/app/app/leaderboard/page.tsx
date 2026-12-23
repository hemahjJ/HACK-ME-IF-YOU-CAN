"use client";

import { useEffect, useState } from "react";
import { Trophy, Flame } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface LeaderboardEntry {
  rank: number;
  handle: string;
  display_name: string;
  total_xp: number;
  current_streak: number;
  rooms_completed: number;
}

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<LeaderboardEntry[]>("/v1/leaderboard")
      .then(setEntries)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex items-center gap-3">
        <Trophy className="h-7 w-7 text-[#B6F09C]" />
        <div>
          <h1 className="text-3xl font-bold text-[#F3F6F8]">Leaderboard</h1>
          <p className="text-sm text-[#98A6B4]">Rankings computed from the append-only server XP ledger.</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#111820]">
        {loading ? (
          <div className="p-6 text-sm text-[#98A6B4]">Loading leaderboard...</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[#080B10] text-xs font-mono text-[#98A6B4]">
              <tr>
                <th className="px-4 py-3">RANK</th>
                <th className="px-4 py-3">LEARNER</th>
                <th className="px-4 py-3">STREAK</th>
                <th className="px-4 py-3">ROOMS</th>
                <th className="px-4 py-3 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {entries.map((row) => (
                <tr key={row.handle}>
                  <td className="px-4 py-3 font-mono text-[#83B2FF]">#{row.rank}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#F3F6F8]">{row.display_name}</div>
                    <div className="text-xs text-[#98A6B4]">@{row.handle}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#98A6B4]">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-[#B6F09C]" />
                      {row.current_streak}d
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#98A6B4]">{row.rooms_completed}</td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-[#B6F09C]">
                    {row.total_xp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
