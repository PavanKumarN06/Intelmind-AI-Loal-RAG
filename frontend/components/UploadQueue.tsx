import { CheckCircle2, FileText, Loader2, XCircle } from "lucide-react";
import { formatBytes } from "@/lib/format";

export interface UploadTask {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: "uploading" | "processing" | "done" | "error";
  message?: string;
}

export default function UploadQueue({ tasks }: { tasks: UploadTask[] }) {
  if (tasks.length === 0) return null;

  return (
    <div className="mb-6 space-y-2">
      {tasks.map((task) => (
        <div
          key={task.id}
          className="animate-fade-in rounded-xl border border-line/70 bg-surface/70 px-4 py-3"
        >
          <div className="flex items-center gap-3">
            <FileText size={16} className="shrink-0 text-indigo-300" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-medium text-slate-200">{task.name}</p>
                <span className="shrink-0 text-[11px] text-slate-500">
                  {formatBytes(task.size)}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#1b2639]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    task.status === "error"
                      ? "bg-rose-500"
                      : task.status === "done"
                        ? "bg-emerald-500"
                        : "bg-gradient-to-r from-blue-500 to-purple-500"
                  }`}
                  style={{
                    width:
                      task.status === "processing" || task.status === "done"
                        ? "100%"
                        : `${task.progress}%`,
                  }}
                />
              </div>
              <p
                className={`mt-1.5 flex items-center gap-1.5 text-[11px] ${
                  task.status === "error"
                    ? "text-rose-300"
                    : task.status === "done"
                      ? "text-emerald-300"
                      : "text-slate-400"
                }`}
              >
                {task.status === "uploading" && <Loader2 size={11} className="animate-spin" />}
                {task.status === "processing" && <Loader2 size={11} className="animate-spin" />}
                {task.status === "done" && <CheckCircle2 size={11} />}
                {task.status === "error" && <XCircle size={11} />}
                {task.message ||
                  (task.status === "uploading"
                    ? `Uploading… ${task.progress}%`
                    : task.status === "processing"
                      ? "Extracting text and creating embeddings…"
                      : "Ready to use")}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
