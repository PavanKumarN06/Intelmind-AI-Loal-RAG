export default function LoadingDots({ label = "Thinking" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-slate-400">
      {label}
      <span className="flex gap-1">
        <span className="h-1.5 w-1.5 animate-dot-bounce rounded-full bg-indigo-400 [animation-delay:0ms]" />
        <span className="h-1.5 w-1.5 animate-dot-bounce rounded-full bg-purple-400 [animation-delay:160ms]" />
        <span className="h-1.5 w-1.5 animate-dot-bounce rounded-full bg-blue-400 [animation-delay:320ms]" />
      </span>
    </span>
  );
}
