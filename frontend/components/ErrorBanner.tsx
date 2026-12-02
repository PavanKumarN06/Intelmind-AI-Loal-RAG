import { AlertTriangle, X } from "lucide-react";

export default function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss?: () => void;
}) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 animate-fade-in"
    >
      <AlertTriangle size={17} className="mt-0.5 shrink-0 text-rose-400" />
      <p className="flex-1 leading-relaxed">{message}</p>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss error"
          onClick={onDismiss}
          className="rounded p-0.5 text-rose-300/70 transition hover:text-white"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
