"use client";

import {
  BotMessageSquare,
  FileText,
  LayoutDashboard,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/chat", label: "AI Chat", icon: BotMessageSquare },
  { href: "/documents", label: "My Documents", icon: FileText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line/60 bg-[#0b111c]/95 backdrop-blur-xl transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="flex h-16 items-center justify-between border-b border-line/60 px-6">
        <Link href="/" onClick={onClose} className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent-blue to-accent-purple shadow-lg shadow-indigo-500/20">
            <Sparkles size={18} className="text-white" />
          </span>
          <span className="text-base font-bold tracking-tight text-white">
            IntelliMind <span className="text-accent">AI</span>
          </span>
        </Link>
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-white lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-6">
        <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
          Workspace
        </p>
        {links.map((link) => {
          const active =
            link.href === "/"
              ? pathname === "/"
              : pathname.startsWith(link.href);
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={onClose}
              aria-current={active ? "page" : undefined}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "border border-accent/30 bg-accent/15 text-white shadow-inner shadow-indigo-500/10"
                  : "border border-transparent text-slate-400 hover:bg-surface hover:text-slate-100"
              }`}
            >
              <Icon
                size={18}
                className={active ? "text-indigo-300" : "text-slate-500 group-hover:text-slate-300"}
              />
              {link.label}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-indigo-400" />}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line/60 p-4">
        <div className="rounded-xl border border-line/60 bg-surface/70 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-40" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Private by design
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            Your documents and answers stay on this machine.
          </p>
        </div>
      </div>
    </aside>
  );
}
