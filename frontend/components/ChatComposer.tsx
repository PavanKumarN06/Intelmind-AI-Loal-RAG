import { ArrowUp, Loader2 } from "lucide-react";
import { useState, type FormEvent, type KeyboardEvent } from "react";
import LoadingDots from "./LoadingDots";

export default function ChatComposer({
  onSend,
  loading,
  placeholder = "Ask anything about your documents…",
}: {
  onSend: (question: string) => void;
  loading: boolean;
  placeholder?: string;
}) {
  const [question, setQuestion] = useState("");

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    onSend(trimmed);
    setQuestion("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form onSubmit={submit} className="card p-2.5">
      <div className="flex items-end gap-2">
        <textarea
          rows={2}
          maxLength={4000}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label="Your question"
          className="max-h-40 min-h-[52px] flex-1 resize-none bg-transparent px-3 py-2.5 text-sm leading-relaxed text-slate-100 outline-none placeholder:text-slate-500"
        />
        <button
          type="submit"
          disabled={loading || question.trim().length === 0}
          aria-label="Send question"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent-blue to-accent text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? <Loader2 size={17} className="animate-spin" /> : <ArrowUp size={18} />}
        </button>
      </div>
      <div className="flex items-center justify-between px-3 pb-1 pt-1.5">
        {loading ? (
          <LoadingDots label="Searching documents and generating answer" />
        ) : (
          <span className="text-[11px] text-slate-600">
            Enter to send · Shift + Enter for a new line
          </span>
        )}
        <span className="text-[11px] text-slate-600">{question.length}/4000</span>
      </div>
    </form>
  );
}
