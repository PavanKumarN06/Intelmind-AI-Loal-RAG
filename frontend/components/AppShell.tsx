"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";
import Sidebar from "./Sidebar";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line/60 bg-canvas/80 px-4 backdrop-blur-xl sm:px-8 lg:hidden">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg border border-line bg-surface p-2 text-slate-200 transition hover:border-accent/50"
          >
            <Menu size={18} />
          </button>
          <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-base font-bold text-transparent">
            IntelliMind AI
          </span>
          <span className="w-9" />
        </header>

        {mobileOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          >
            <X className="sr-only" />
          </button>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8 sm:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
