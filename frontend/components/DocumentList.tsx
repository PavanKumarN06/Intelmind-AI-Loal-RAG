import { FileText, Loader2, Trash2 } from "lucide-react";
import type { DocumentInfo } from "@/lib/types";
import { formatBytes, formatDate } from "@/lib/format";

const typeLabels: Record<string, string> = {
  pdf: "PDF",
  txt: "Text",
  docx: "Word",
};

export default function DocumentList({
  documents,
  loading,
  deletingId,
  onDelete,
}: {
  documents: DocumentInfo[];
  loading: boolean;
  deletingId: string | null;
  onDelete: (document: DocumentInfo) => void;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-line/70 bg-card/60 py-14 text-sm text-muted">
        <Loader2 size={16} className="animate-spin" /> Loading documents…
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-card/40 px-6 py-12 text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-slate-500">
          <FileText size={19} />
        </div>
        <p className="text-sm font-medium text-slate-300">No documents yet</p>
        <p className="mt-1 text-xs text-muted">
          Upload a file above to start asking questions about it.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line/70 bg-card/70">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line/70 bg-[#0d1422]/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3 sm:px-5">Document</th>
            <th className="hidden px-3 py-3 md:table-cell">Type</th>
            <th className="hidden px-3 py-3 sm:table-cell">Chunks / Pages</th>
            <th className="hidden px-3 py-3 lg:table-cell">Uploaded</th>
            <th className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/50">
          {documents.map((document) => (
            <tr key={document.id} className="transition hover:bg-white/[0.02]">
              <td className="px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-300">
                    <FileText size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-200" title={document.filename}>
                      {document.filename}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {formatBytes(document.size_bytes)}
                    </p>
                  </div>
                </div>
              </td>
              <td className="hidden px-3 py-3.5 md:table-cell">
                <span className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] text-slate-300">
                  {typeLabels[document.file_type] || document.file_type.toUpperCase()}
                </span>
              </td>
              <td className="hidden px-3 py-3.5 text-slate-400 sm:table-cell">
                {document.chunk_count} / {document.page_count}
              </td>
              <td className="hidden px-3 py-3.5 text-xs text-slate-500 lg:table-cell">
                {formatDate(document.uploaded_at)}
              </td>
              <td className="px-3 py-3.5 text-right">
                <button
                  type="button"
                  onClick={() => onDelete(document)}
                  disabled={deletingId === document.id}
                  aria-label={`Delete ${document.filename}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"
                >
                  {deletingId === document.id ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Trash2 size={13} />
                  )}
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
