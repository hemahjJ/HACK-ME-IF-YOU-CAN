"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>("/v1/auth/password-reset/request", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[#111820] p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#F3F6F8]">Reset Password</h1>
        <p className="mt-1 text-sm text-[#98A6B4]">
          Enter your email address to request a password reset.
        </p>

        {message && (
          <div className="mt-4 rounded-md border border-[#B6F09C]/30 bg-[#B6F09C]/10 p-3 text-sm text-[#B6F09C]">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[#080B10] px-3 py-2 text-sm text-[#F3F6F8]"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#B6F09C] py-2.5 text-sm font-semibold text-[#080B10]"
          >
            {loading ? "Submitting..." : "Request Reset"}
          </button>
        </form>

        <div className="mt-5 text-center text-xs">
          <Link href="/login" className="text-[#83B2FF] hover:underline">
            Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
