"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import DocumentList from "@/components/DocumentList";
import ErrorBanner from "@/components/ErrorBanner";
import PageHeader from "@/components/PageHeader";
import UploadQueue, { type UploadTask } from "@/components/UploadQueue";
import UploadZone from "@/components/UploadZone";
import { deleteDocument, listDocuments, uploadDocument } from "@/lib/api";
import { createId } from "@/lib/conversations";
import type { DocumentInfo } from "@/lib/types";

const allowedExtensions = ["pdf", "txt", "docx"];
const maxBytes = 20 * 1024 * 1024;

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setDocuments(await listDocuments());
      setError(null);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load your documents.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleFiles(files: File[]) {
    const validated: File[] = [];
    const problems: string[] = [];

    for (const file of files) {
      const extension = file.name.split(".").pop()?.toLowerCase() || "";
      if (!allowedExtensions.includes(extension)) {
        problems.push(`${file.name}: only PDF, TXT and DOCX files are supported.`);
      } else if (file.size === 0) {
        problems.push(`${file.name}: the file is empty.`);
      } else if (file.size > maxBytes) {
        problems.push(`${file.name}: larger than the 20 MB limit.`);
      } else {
        validated.push(file);
      }
    }

    if (problems.length > 0) setError(problems.join(" "));
    if (validated.length === 0) return;

    for (const file of validated) {
      const taskId = createId();
      const task: UploadTask = {
        id: taskId,
        name: file.name,
        size: file.size,
        progress: 0,
        status: "uploading",
      };
      setTasks((current) => [task, ...current]);

      try {
        await uploadDocument(file, (progress) => {
          setTasks((current) =>
            current.map((item) =>
              item.id === taskId ? { ...item, progress } : item,
            ),
          );
        });

        setTasks((current) =>
          current.map((item) =>
            item.id === taskId
              ? { ...item, status: "done", message: "Processed and indexed successfully" }
              : item,
          ),
        );
        await refresh();
      } catch (requestError) {
        const message =
          requestError instanceof Error ? requestError.message : "Upload failed.";
        setTasks((current) =>
          current.map((item) =>
            item.id === taskId ? { ...item, status: "error", message } : item,
          ),
        );
      }
    }
  }

  async function handleDelete(document: DocumentInfo) {
    if (
      !window.confirm(
        `Delete "${document.filename}" and remove its ${document.chunk_count} indexed chunks?`,
      )
    ) {
      return;
    }
    setDeletingId(document.id);
    setError(null);
    try {
      await deleteDocument(document.id);
      await refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not delete this document.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const busy = tasks.some((task) => task.status === "uploading" || task.status === "processing");

  return (
    <div>
      <PageHeader
        eyebrow="Knowledge base"
        title="My Documents"
        description="Add the files you want IntelliMind AI to know about. Text is extracted locally and indexed in ChromaDB."
        action={
          <button type="button" onClick={() => void refresh()} className="btn-secondary">
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      <UploadZone onFiles={(files) => void handleFiles(files)} busy={busy} />
      <div className="mt-6">
        <UploadQueue tasks={tasks} />
      </div>

      <div className="mb-4 mt-8 flex items-center justify-between">
        <h2 className="text-base font-semibold text-white">
          Uploaded documents <span className="text-muted">({documents.length})</span>
        </h2>
      </div>
      <DocumentList
        documents={documents}
        loading={loading}
        deletingId={deletingId}
        onDelete={(document) => void handleDelete(document)}
      />
    </div>
  );
}
