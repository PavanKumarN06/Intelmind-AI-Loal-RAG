import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

export type PillState = "ok" | "error" | "loading";

const styles: Record<PillState, string> = {
  ok: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  error: "border-rose-500/25 bg-rose-500/10 text-rose-300",
  loading: "border-indigo-500/25 bg-indigo-500/10 text-indigo-300",
};

export default function StatusPill({
  state,
  label,
  okLabel,
  errorLabel,
}: {
  state: boolean | null;
  label: string;
  okLabel?: string;
  errorLabel?: string;
}) {
  const resolved: PillState = state === null ? "loading" : state ? "ok" : "error";
  const Icon =
    resolved === "ok" ? CheckCircle2 : resolved === "error" ? AlertCircle : Loader2;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styles[resolved]}`}
    >
      <Icon size={12} className={resolved === "loading" ? "animate-spin" : ""} />
      {label}: {resolved === "ok" ? okLabel || "Online" : resolved === "error" ? errorLabel || "Offline" : "Checking"}
    </span>
  );
}
