"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { labelClass } from "../_lib/dashboard-data";

const navItems = [
  { href: "/dashboard/calendar", label: "Calendar" },
  { href: "/dashboard/artists", label: "Artists" },
  { href: "/dashboard/events", label: "Events" },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, logout } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/");
    }
  }, [isLoading, router, user]);

  if (isLoading || !user) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-orange-500 via-amber-500 to-rose-500 p-8 text-white">
        <div className="mx-auto max-w-7xl">
          <div className="animate-pulse flex items-center justify-center h-screen">
            <div className="text-xl font-bold text-white">Loading...</div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-orange-600 via-amber-600 to-rose-600 text-white">
      <header className="border-b-2 border-orange-400 bg-white/95 backdrop-blur-md transition-all duration-300 hover:bg-white/98 hover:shadow-xl sticky top-0 z-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">
          <div className="group cursor-pointer transition-all duration-300">
            <p className={`text-xs font-bold uppercase text-orange-900 transition-all duration-200`}>Artist booking management</p>
            <h1 className="mt-1 text-4xl font-black tracking-tight text-orange-900 transition-all duration-300 group-hover:text-orange-700 group-hover:drop-shadow-lg">Booklist Spec</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right transition-all duration-300 rounded-lg bg-gradient-to-br from-orange-100 to-amber-100 px-4 py-2 border border-orange-400">
              <p className="text-sm font-bold text-zinc-900">{user.full_name || user.username}</p>
              <p className="text-xs text-orange-900 font-medium">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/");
              }}
              className="rounded-lg border-2 border-rose-500 bg-gradient-to-br from-rose-200 to-pink-200 px-5 py-2.5 text-sm font-bold text-rose-900 shadow-lg transition-all duration-200 hover:from-rose-300 hover:to-pink-300 hover:shadow-xl hover:scale-105 hover:border-rose-600"
            >
              Logout
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-3 px-6 pb-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-5 py-2.5 text-sm font-bold transition-all duration-200 ${
                  isActive
                    ? "card-3d bg-gradient-to-br from-orange-900 to-orange-900 text-white shadow-lg hover:shadow-xl hover:from-orange-900 hover:to-orange-900"
                    : "bg-gradient-to-br from-amber-200 to-yellow-200 text-zinc-900 hover:from-amber-300 hover:to-yellow-300 hover:shadow-lg border-2 border-amber-500 hover:border-amber-600 font-semibold"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-8 text-zinc-900">{children}</section>
    </main>
  );
}

export function Notice({ message, error }: { message: string; error: string }) {
  if (!message && !error) {
    return null;
  }

  return (
    <div
      className={`mb-6 rounded-lg border-2 px-5 py-4 text-sm font-semibold shadow-lg transition-all duration-300 ${
        error
          ? "border-rose-600 bg-gradient-to-r from-rose-300 to-pink-300 text-rose-900 hover:shadow-xl"
          : "border-emerald-600 bg-gradient-to-r from-emerald-300 to-green-300 text-emerald-900 hover:shadow-xl"
      }`}
    >
      {error ? "❌ " : "✅ "}{error || message}
    </div>
  );
}
