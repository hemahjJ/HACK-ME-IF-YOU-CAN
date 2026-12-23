"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, setToken } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ access_token: string }>("/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, handle, display_name: displayName, password }),
      });
      setToken(data.access_token);
      router.push("/app");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#F3F6F8]">Create Learner Account</h1>
        <p className="mt-1 text-sm text-[#98A6B4]">Start your first cybersecurity path in under a minute.</p>

        {error && (
          <div role="alert" className="mt-4 rounded-md border border-[#F87171]/40 bg-[#F87171]/10 p-3 text-sm text-[#F87171]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="displayName" className="block text-xs font-medium text-[#98A6B4] mb-1.5">
              Display Name
            </label>
            <input
              id="displayName"
              type="text"
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Alex Mercer"
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm text-[#F3F6F8]"
            />
          </div>
          <div>
            <label htmlFor="handle" className="block text-xs font-medium text-[#98A6B4] mb-1.5">
              Handle
            </label>
            <input
              id="handle"
              type="text"
              required
              minLength={3}
              pattern="^[a-zA-Z0-9_-]+$"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="alex_cyber"
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm text-[#F3F6F8]"
            />
          </div>
          <div>
            <label htmlFor="email" className="block text-xs font-medium text-[#98A6B4] mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm text-[#F3F6F8]"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-medium text-[#98A6B4] mb-1.5">
              Password (min 8 chars)
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm text-[#F3F6F8]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#B6F09C] py-2.5 text-sm font-semibold text-[#080B10] hover:bg-[#a3e387] disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#98A6B4]">
          Already registered?{" "}
          <Link href="/login" className="text-[#83B2FF] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
