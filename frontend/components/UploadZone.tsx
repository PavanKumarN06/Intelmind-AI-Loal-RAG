import { FileUp, UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

export default function UploadZone({
  onFiles,
  busy,
}: {
  onFiles: (files: File[]) => void;
  busy: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (busy) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFiles(files);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!busy) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`rounded-2xl border-2 border-dashed p-8 text-center transition sm:p-10 ${
        dragging
          ? "border-indigo-400 bg-indigo-500/10"
          : "border-line bg-[#0c1220]/60 hover:border-indigo-500/50"
      }`}
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 text-indigo-300">
        <UploadCloud size={24} />
      </div>
      <h3 className="text-base font-semibold text-slate-100">
        Drag and drop your documents here
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
        Upload a PDF, TXT or DOCX file. Everything is processed locally by Ollama.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt,.docx,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files || []);
          if (files.length > 0) onFiles(files);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="btn-primary mt-5"
      >
        <FileUp size={16} /> Browse files
      </button>
      <p className="mt-4 text-[11px] text-slate-600">
        Maximum 20 MB per file · Duplicate files are detected automatically
      </p>
    </div>
  );
}
