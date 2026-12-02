"use client";

import {
  ArrowRight,
  BotMessageSquare,
  Database,
  FileText,
  MessageSquareText,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ChatComposer from "@/components/ChatComposer";
import ErrorBanner from "@/components/ErrorBanner";
import PageHeader from "@/components/PageHeader";
import SourceList from "@/components/SourceList";
import StatusPill from "@/components/StatusPill";
import { askQuestion, getStatus, listDocuments } from "@/lib/api";
import { formatDate, truncate } from "@/lib/format";
import { getConversations } from "@/lib/conversations";
import type {
  ChatResponse,
  DocumentInfo,
  RecentConversation,
  StatusResponse,
} from "@/lib/types";

export default function DashboardPage() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [conversations, setConversations] = useState<RecentConversation[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<ChatResponse | null>(null);
  const [asking, setAsking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [statusResult, documentResult] = await Promise.allSettled([
        getStatus(),
        listDocuments(),
      ]);
      if (statusResult.status === "fulfilled") setStatus(statusResult.value);
      if (documentResult.status === "fulfilled") setDocuments(documentResult.value);

      const failures = [
        statusResult.status === "rejected" ? statusResult.reason : null,
        documentResult.status === "rejected" ? documentResult.reason : null,
      ].filter(Boolean) as Error[];
      setLoadError(failures.length > 0 ? failures[0].message : null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load dashboard data.");
    }
    setConversations(getConversations());
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleQuestion(question: string) {
    setAsking(true);
    setChatError(null);
    setAnswer(null);
    try {
      setAnswer(await askQuestion(question));
    } catch (error) {
      setChatError(
        error instanceof Error ? error.message : "The AI could not answer that question.",
      );
    } finally {
      setAsking(false);
    }
  }

  const ollamaOnline = status ? status.ollama.connected : null;
  const chromaOnline = status ? status.chroma.connected : null;

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title="Welcome to IntelliMind AI"
        description="Your private knowledge assistant. Upload documents, then ask questions and get answers grounded in your own files."
        action={
          <Link href="/documents" className="btn-primary">
            <Plus size={16} /> Upload document
          </Link>
        }
      />

      <ErrorBanner message={loadError} onDismiss={() => setLoadError(null)} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted">Documents</p>
            <FileText size={17} className="text-indigo-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">{documents.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">Ready to search</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted">Stored chunks</p>
            <Database size={17} className="text-purple-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {status?.chroma.chunks ?? "—"}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">In the local vector store</p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted">AI engine</p>
            <Sparkles size={17} className="text-blue-400" />
          </div>
          <div className="mt-3">
            <StatusPill
              state={ollamaOnline}
              label="Ollama"
              okLabel="Connected"
              errorLabel="Not running"
            />
          </div>
          <p className="mt-2 truncate text-[11px] text-slate-500">
            {status?.ollama.language_model || "llama3.2:3b"}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted">Vector database</p>
            <ShieldCheck size={17} className="text-emerald-400" />
          </div>
          <div className="mt-3">
            <StatusPill
              state={chromaOnline}
              label="ChromaDB"
              okLabel="Ready"
              errorLabel="Unavailable"
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">Persistent local storage</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="card p-5 sm:p-6 lg:col-span-3">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
              <BotMessageSquare size={18} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-white">Ask your knowledge base</h2>
              <p className="text-xs text-slate-500">
                Answers include the document and page used as a source.
              </p>
            </div>
          </div>

          <ErrorBanner message={chatError} onDismiss={() => setChatError(null)} />
          <ChatComposer onSend={handleQuestion} loading={asking} />

          {answer && (
            <div className="mt-4 animate-fade-in rounded-xl border border-line/70 bg-[#0c1220]/70 p-4">
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-indigo-300">
                <Sparkles size={13} /> IntelliMind AI
              </p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                {answer.answer}
              </p>
              {answer.has_context === false && (
                <p className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  No matching document content was found. Upload a relevant document or rephrase your question.
                </p>
              )}
              <SourceList sources={answer.sources} />
              <Link
                href="/chat"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 transition hover:text-indigo-200"
              >
                Continue in AI Chat <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </section>

        <section className="card p-5 sm:p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300">
                <MessageSquareText size={18} />
              </span>
              <h2 className="text-base font-semibold text-white">Recent conversations</h2>
            </div>
            <Link href="/chat" className="text-xs font-medium text-indigo-300 hover:text-indigo-200">
              Open chat
            </Link>
          </div>

          {conversations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center">
              <p className="text-sm text-slate-300">No conversations yet</p>
              <p className="mt-1 text-xs text-muted">
                Ask a question to start your first one.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {conversations.slice(0, 5).map((conversation) => (
                <Link
                  key={conversation.id}
                  href={`/chat?conversation=${encodeURIComponent(conversation.id)}`}
                  className="block rounded-xl border border-transparent px-3 py-2.5 transition hover:border-line hover:bg-surface"
                >
                  <p className="truncate text-sm font-medium text-slate-200">
                    {truncate(conversation.title, 52)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {formatDate(conversation.updatedAt)} · {conversation.messageCount} messages
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
