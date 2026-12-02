import { FileText, Quote } from "lucide-react";
import type { ChatSource } from "@/lib/types";

export default function SourceList({ sources }: { sources: ChatSource[] }) {
  if (sources.length === 0) return null;

  return (
    <div className="mt-4 border-t border-line/60 pt-3">
      <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        <Quote size={13} /> Sources used by the AI
      </p>
      <div className="flex flex-wrap gap-2">
        {sources.map((source, index) => (
          <div
            key={`${source.document_id}-${source.chunk_index}-${index}`}
            title={source.excerpt}
            className="group flex max-w-full items-center gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-1.5 text-[11px] text-indigo-200"
          >
            <FileText size={12} className="shrink-0 text-indigo-400" />
            <span className="max-w-[190px] truncate font-medium">{source.filename}</span>
            <span className="text-indigo-300/60">·</span>
            <span className="shrink-0 text-indigo-300/80">Page {source.page}</span>
            <span className="shrink-0 text-indigo-300/50">
              {Math.round(source.similarity * 100)}% match
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
