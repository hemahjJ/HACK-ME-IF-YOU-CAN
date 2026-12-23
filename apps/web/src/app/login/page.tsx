"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch, setToken } from "@/lib/api";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/app";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ access_token: string }>("/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setToken(data.access_token);
      router.push(nextUrl);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#F3F6F8]">Sign in</h1>
        <p className="mt-1 text-sm text-[#98A6B4]">Access your learning paths, XP, and lab arena.</p>

        {error && (
          <div role="alert" className="mt-4 rounded-md border border-[#F87171]/40 bg-[#F87171]/10 p-3 text-sm text-[#F87171]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
              Password
            </label>
            <input
              id="password"
              type="password"
              required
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
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs text-[#98A6B4]">
          <Link href="/forgot-password" className="hover:text-[#F3F6F8]">
            Forgot password?
          </Link>
          <Link href="/register" className="text-[#83B2FF] hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#98A6B4]">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
