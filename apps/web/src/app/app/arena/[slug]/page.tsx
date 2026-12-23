"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Play,
  Square,
  Terminal,
} from "lucide-react";
import { apiFetch, getToken, LabSession, RoomDetail } from "@/lib/api";
import { LabLifecycleStepper } from "@/components/MotionPrimitives";

interface SubmissionResult {
  status: string;
  xp_awarded: number;
  newly_awarded_badges: string[];
  feedback: {
    summary: string;
    explanation: string;
    next_action: string;
  };
}

export default function RoomArenaPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();

  const [room, setRoom] = useState<RoomDetail | null>(null);
  const [activeTaskIdx, setActiveTaskIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, SubmissionResult>>({});
  const [submitting, setSubmitting] = useState<string | null>(null);

  const [session, setSession] = useState<LabSession | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [labLoading, setLabLoading] = useState(false);
  const [cmdInput, setCmdInput] = useState("");
  const [terminalLog, setTerminalLog] = useState<string[]>([
    "Stage A Simulated Lab ready. Click 'Start Lab' to launch an isolated session.",
  ]);
  const [error, setError] = useState<string | null>(null);

  const loadRoom = () => {
    apiFetch<RoomDetail>(`/v1/rooms/${slug}`)
      .then(setRoom)
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    if (!getToken()) {
      router.push(`/login?next=/app/arena/${slug}`);
      return;
    }
    loadRoom();
  }, [slug, router]);

  const handleSubmitAnswer = async (questionId: string) => {
    const val = (answers[questionId] || "").trim();
    if (!val) return;
    setSubmitting(questionId);
    setError(null);
    try {
      const res = await apiFetch<SubmissionResult>("/v1/submissions", {
        method: "POST",
        body: JSON.stringify({ question_id: questionId, answer: val }),
      });
      setFeedback((prev) => ({ ...prev, [questionId]: res }));
      loadRoom();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(null);
    }
  };

  const handleUnlockHint = async (hintId: string) => {
    setError(null);
    try {
      await apiFetch(`/v1/hints/${hintId}/unlock`, { method: "POST" });
      loadRoom();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleStartLab = async () => {
    if (!room) return;
    setLabLoading(true);
    setError(null);
    try {
      const s = await apiFetch<LabSession>("/v1/lab-sessions", {
        method: "POST",
        body: JSON.stringify({ room_id: room.id }),
      });
      setSession(s);
      setTerminalLog((prev) => [
        ...prev,
        `[SYSTEM] Session ${s.id.slice(0, 8)} is ACTIVE (TTL ${Math.floor(s.time_remaining_seconds / 60)}m). Type 'help' to begin.`,
      ]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLabLoading(false);
    }
  };

  const handleStopLab = async () => {
    if (!session) return;
    setLabLoading(true);
    try {
      const s = await apiFetch<LabSession>(`/v1/lab-sessions/${session.id}/stop`, {
        method: "POST",
      });
      setSession(s);
      setTerminalLog((prev) => [...prev, `[SYSTEM] Session stopped and cleaned up (${s.state}).`]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLabLoading(false);
    }
  };

  useEffect(() => {
    if (!session || session.state !== "ACTIVE") return;
    setSecondsLeft(session.time_remaining_seconds);
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [session?.id, session?.state]);

  const executeCommand = async (cmd: string) => {
    if (!session || session.state !== "ACTIVE" || !cmd.trim()) return;
    try {
      const res = await apiFetch<{ stdout: string; exit_code: number; time_remaining_seconds: number }>(
        `/v1/lab-sessions/${session.id}/execute`,
        {
          method: "POST",
          body: JSON.stringify({ command: cmd }),
        }
      );
      setSecondsLeft(res.time_remaining_seconds);
      setTerminalLog((prev) => [...prev, `$ ${cmd}`, res.stdout]);
    } catch (e: any) {
      setTerminalLog((prev) => [...prev, `$ ${cmd}`, `[ERROR] ${e.message}`]);
    }
  };

  const handleRunCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdInput.trim()) return;
    const cmd = cmdInput.trim();
    setCmdInput("");
    await executeCommand(cmd);
  };

  if (!room) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#98A6B4]">
        {error ? <span className="text-[#F87171]">{error}</span> : "Loading room workspace..."}
      </div>
    );
  }

  const currentTask = room.tasks[activeTaskIdx];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <Link href={`/rooms/${room.slug}`} className="text-xs text-[#83B2FF] hover:underline">
            ← Back to {room.title}
          </Link>
          <h1 className="text-2xl font-bold text-[#F3F6F8]">{room.title}</h1>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="rounded border border-[var(--border-subtle)] bg-[#111820] px-3 py-1.5 text-[#B6F09C]">
            Progress: {room.completed_tasks}/{room.total_tasks} tasks
          </span>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-md border border-[#F87171]/40 bg-[#F87171]/10 p-3 text-sm text-[#F87171]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Pane: Task Navigator + Learning Panel + Answer Panel */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-2">
            {room.tasks.map((t, idx) => (
              <button
                key={t.id}
                onClick={() => setActiveTaskIdx(idx)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                  idx === activeTaskIdx
                    ? "border-[#B6F09C] bg-[#B6F09C]/10 text-[#B6F09C]"
                    : "border-[var(--border-subtle)] bg-[#111820] text-[#98A6B4] hover:text-[#F3F6F8]"
                }`}
              >
                {t.completed && <CheckCircle2 className="h-3.5 w-3.5 text-[#B6F09C]" />}
                <span>
                  Task {t.position}: {t.title}
                </span>
              </button>
            ))}
          </div>

          {currentTask && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-[#F3F6F8]">
                  Task {currentTask.position}: {currentTask.title}
                </h2>
                <span className="rounded bg-[#080B10] px-2.5 py-1 text-xs font-mono text-[#83B2FF]">
                  +{currentTask.xp_reward} XP
                </span>
              </div>

              <div className="whitespace-pre-wrap rounded-lg border border-[var(--border-subtle)] bg-[#080B10] p-4 text-sm leading-relaxed text-[#F3F6F8]">
                {currentTask.content_markdown}
              </div>

              {currentTask.questions.map((q) => {
                const fb = feedback[q.id];
                return (
                  <div key={q.id} className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                    <p className="text-sm font-medium text-[#F3F6F8]">{q.prompt}</p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        aria-label="Answer input"
                        value={answers[q.id] || ""}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder={q.is_solved ? "Task completed" : "Enter your answer..."}
                        className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm font-mono text-[#F3F6F8]"
                      />
                      <button
                        onClick={() => handleSubmitAnswer(q.id)}
                        disabled={submitting === q.id}
                        className="rounded-md bg-[#B6F09C] px-4 py-2 text-sm font-semibold text-[#080B10] hover:bg-[#a3e387] disabled:opacity-60"
                      >
                        {submitting === q.id ? "Checking..." : "Submit"}
                      </button>
                    </div>

                    {fb && (
                      <div
                        className={`rounded-md border p-3 text-xs ${
                          fb.status === "correct"
                            ? "border-[#B6F09C]/40 bg-[#B6F09C]/10 text-[#B6F09C]"
                            : "border-[#F87171]/40 bg-[#F87171]/10 text-[#F87171]"
                        }`}
                      >
                        <div className="font-semibold">
                          {fb.feedback.summary} {fb.xp_awarded > 0 && `(+${fb.xp_awarded} XP)`}
                        </div>
                        <div className="mt-1 text-[#F3F6F8]">{fb.feedback.explanation}</div>
                        {fb.newly_awarded_badges.length > 0 && (
                          <div className="mt-1 font-mono text-[#83B2FF]">
                            Badge unlocked: {fb.newly_awarded_badges.join(", ")}
                          </div>
                        )}
                      </div>
                    )}

                    {q.hints.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <div className="text-xs font-medium text-[#98A6B4]">Progressive Hints</div>
                        <div className="flex flex-wrap gap-2">
                          {q.hints.map((h) =>
                            h.unlocked && h.content ? (
                              <div
                                key={h.id}
                                className="w-full rounded-md border border-[#83B2FF]/30 bg-[#080B10] p-2.5 text-xs text-[#F3F6F8]"
                              >
                                <span className="font-mono text-[#83B2FF]">Hint {h.position}: </span>
                                {h.content}
                              </div>
                            ) : (
                              <button
                                key={h.id}
                                onClick={() => handleUnlockHint(h.id)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-1.5 text-xs text-[#98A6B4] hover:border-[#83B2FF]/50 hover:text-[#F3F6F8]"
                              >
                                <HelpCircle className="h-3.5 w-3.5 text-[#83B2FF]" />
                                Unlock Hint {h.position} (-{h.xp_cost} XP)
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
                <button
                  disabled={activeTaskIdx === 0}
                  onClick={() => setActiveTaskIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[#98A6B4] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <button
                  disabled={activeTaskIdx >= room.tasks.length - 1}
                  onClick={() => setActiveTaskIdx((i) => Math.min(room.tasks.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[#98A6B4] disabled:opacity-40"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Pane: Isolated Lab Control & Stage A Terminal */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F3F6F8]">
                <Terminal className="h-4 w-4 text-[#B6F09C]" />
                <span>Lab Workspace</span>
              </div>
              <span className="rounded bg-[#080B10] px-2 py-0.5 text-[11px] font-mono text-[#83B2FF]">
                {session ? session.state : "NOT_STARTED"}
              </span>
            </div>

            <LabLifecycleStepper state={session ? session.state : "NOT_STARTED"} />

            <div className="rounded-md border border-[var(--border-subtle)] bg-[#080B10] p-2.5 text-[11px] text-[#98A6B4]">
              {session?.safety_notice ||
                "Stage A Simulated Lab: deterministic sandbox with zero host shell or external internet access."}
            </div>

            <div className="flex items-center gap-2">
              {!session || session.state === "DESTROYED" ? (
                <button
                  onClick={handleStartLab}
                  disabled={labLoading || !room.has_lab}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#B6F09C] px-4 py-2 text-xs font-semibold text-[#080B10] hover:bg-[#a3e387] disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  {labLoading ? "Starting..." : "Start Lab"}
                </button>
              ) : (
                <button
                  onClick={handleStopLab}
                  disabled={labLoading}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#F87171]/50 bg-[#F87171]/10 px-4 py-2 text-xs font-semibold text-[#F87171]"
                >
                  <Square className="h-3.5 w-3.5" />
                  Stop & Clean Up
                </button>
              )}
              {session && session.state === "ACTIVE" && (
                <span className="text-xs font-mono text-[#B6F09C]">
                  TTL: {Math.floor(secondsLeft / 60)}m {String(secondsLeft % 60).padStart(2, "0")}s
                </span>
              )}
            </div>

            {session && session.state === "ACTIVE" && (
              <div className="flex flex-wrap gap-1.5">
                {["help", "whoami", "ls -la /home/analyst/evidence", "logs --filter failed", "dig corp.internal"].map(
                  (quickCmd) => (
                    <button
                      key={quickCmd}
                      type="button"
                      onClick={() => executeCommand(quickCmd)}
                      className="rounded border border-[var(--border-subtle)] bg-[#080B10] px-2 py-1 text-[10px] font-mono text-[#83B2FF] hover:border-[#B6F09C]/50 hover:text-[#B6F09C]"
                    >
                      $ {quickCmd}
                    </button>
                  )
                )}
              </div>
            )}

            <div
              aria-label="Simulated lab terminal output"
              className="h-72 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-[#080B10] p-3 font-mono text-xs text-[#F3F6F8] space-y-1.5"
            >
              {terminalLog.map((line, i) => (
                <pre key={i} className="whitespace-pre-wrap break-words">
                  {line}
                </pre>
              ))}
            </div>

            <form onSubmit={handleRunCommand} className="flex gap-2">
              <input
                type="text"
                aria-label="Simulated terminal command"
                disabled={!session || session.state !== "ACTIVE"}
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                placeholder={
                  session?.state === "ACTIVE" ? "Type command (e.g. help, logs --filter failed)..." : "Start lab to run commands"
                }
                className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-xs font-mono text-[#F3F6F8] disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!session || session.state !== "ACTIVE"}
                className="rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-xs font-mono text-[#B6F09C] hover:border-[#B6F09C]/50 disabled:opacity-40"
              >
                Run
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
