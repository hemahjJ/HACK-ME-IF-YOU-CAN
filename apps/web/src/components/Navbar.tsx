"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Shield, Terminal, Flame, LogOut, Menu, X } from "lucide-react";
import { apiFetch, getToken, setToken, UserProfile } from "@/lib/api";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setUser(null);
      return;
    }
    apiFetch<UserProfile>("/v1/auth/me")
      .then(setUser)
      .catch(() => {
        setToken(null);
        setUser(null);
      });
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await apiFetch("/v1/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setToken(null);
    setUser(null);
    router.push("/");
  };

  const navLinks = [
    { href: "/explore", label: "Explore" },
    { href: "/learning-paths", label: "Paths" },
    { href: "/rooms", label: "Rooms" },
    { href: "/pricing", label: "Pricing" },
    { href: "/about", label: "Safety" },
  ];

  const appLinks = user
    ? [
        { href: "/app", label: "Dashboard" },
        { href: "/app/achievements", label: "Badges" },
        { href: "/app/leaderboard", label: "Leaderboard" },
      ]
    : [];

  const isAdmin = user && (user.role === "platform_admin" || user.role === "content_admin");

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[#080B10]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 text-[#F3F6F8] font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#B6F09C]/30 bg-[#111820] text-[#B6F09C]">
              <Shield className="h-4 w-4" />
            </span>
            <span className="text-sm sm:text-base">HACK ME IF YOU CAN</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {[...navLinks, ...appLinks].map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                    active
                      ? "bg-[#111820] text-[#B6F09C] font-medium"
                      : "text-[#98A6B4] hover:text-[#F3F6F8] hover:bg-[#111820]/60"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                  pathname.startsWith("/admin")
                    ? "bg-[#111820] text-[#83B2FF] font-medium"
                    : "text-[#83B2FF]/80 hover:text-[#83B2FF] hover:bg-[#111820]/60"
                }`}
              >
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-3 rounded-md border border-[var(--border-subtle)] bg-[#111820] px-3 py-1.5 text-xs">
                <span className="flex items-center gap-1 text-[#B6F09C] font-mono">
                  <Terminal className="h-3.5 w-3.5" />
                  {user.total_xp} XP
                </span>
                <span className="text-[#98A6B4]">|</span>
                <span className="flex items-center gap-1 text-[#83B2FF] font-mono">
                  <Flame className="h-3.5 w-3.5" />
                  {user.current_streak}d
                </span>
              </div>
              <span className="text-xs text-[#98A6B4]">@{user.handle}</span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[#98A6B4] hover:text-[#F3F6F8] hover:bg-[#111820]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 text-sm text-[#98A6B4] hover:text-[#F3F6F8]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-[#B6F09C] px-3.5 py-1.5 text-sm font-semibold text-[#080B10] hover:bg-[#a3e387]"
              >
                Start Free
              </Link>
            </>
          )}
        </div>

        <button
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden rounded-md border border-[var(--border-subtle)] p-2 text-[#98A6B4]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border-subtle)] bg-[#080B10] px-4 py-3 space-y-2">
          {[...navLinks, ...appLinks].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-md px-3 py-2 text-sm text-[#F3F6F8] hover:bg-[#111820]"
            >
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="block rounded-md px-3 py-2 text-sm text-[#83B2FF] hover:bg-[#111820]"
            >
              Admin Console
            </Link>
          )}
          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-3">
            {user ? (
              <button
                onClick={handleLogout}
                className="w-full rounded-md border border-[var(--border-subtle)] px-3 py-2 text-sm text-[#98A6B4]"
              >
                Logout (@{user.handle})
              </button>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center rounded-md border border-[var(--border-subtle)] py-2 text-sm">
                  Sign in
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center rounded-md bg-[#B6F09C] py-2 text-sm font-semibold text-[#080B10]">
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
