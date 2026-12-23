export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "/api-proxy";

export interface UserProfile {
  id: string;
  email: string;
  handle: string;
  display_name: string;
  role: string;
  tier: string;
  status: string;
  total_xp: number;
  current_streak: number;
  longest_streak: number;
}

export interface PathSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  level: string;
  estimated_hours: number;
  published_version: string;
  room_count: number;
  enrolled: boolean;
  progress_percent: number;
}

export interface RoomSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: string;
  estimated_minutes: number;
  release_state: string;
  has_lab: boolean;
  completed_tasks: number;
  total_tasks: number;
}

export interface PathDetail extends PathSummary {
  modules: {
    id: string;
    position: number;
    title: string;
    description: string;
    rooms: RoomSummary[];
  }[];
}

export interface HintItem {
  id: string;
  position: number;
  xp_cost: number;
  unlocked: boolean;
  content: string | null;
}

export interface QuestionItem {
  id: string;
  prompt: string;
  question_type: string;
  max_attempts: number;
  attempts_used: number;
  is_solved: boolean;
  hints: HintItem[];
}

export interface TaskItem {
  id: string;
  position: number;
  title: string;
  content_markdown: string;
  is_required: boolean;
  xp_reward: number;
  completed: boolean;
  questions: QuestionItem[];
}

export interface RoomDetail extends RoomSummary {
  version: string;
  learning_objectives: string[];
  prerequisites: string[];
  lab_profile_slug: string | null;
  tasks: TaskItem[];
}

export interface LabSession {
  id: string;
  room_id: string;
  room_slug: string;
  state: string;
  adapter_type: string;
  cleanup_state: string;
  started_at: string;
  expires_at: string;
  time_remaining_seconds: number;
  stopped_at: string | null;
  safety_notice: string;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("hmiyc_token");
}

export function setToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("hmiyc_token", token);
  else localStorage.removeItem("hmiyc_token");
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error(
      "Cannot reach backend API server (port 8000). Start the API or run start-dev.ps1."
    );
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) {
        message = typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail);
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}
