"use client";

import { BotMessageSquare, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ChatComposer from "@/components/ChatComposer";
import ChatMessageBubble from "@/components/ChatMessageBubble";
import ErrorBanner from "@/components/ErrorBanner";
import LoadingDots from "@/components/LoadingDots";
import PageHeader from "@/components/PageHeader";
import { askQuestion } from "@/lib/api";
import {
  createId,
  deleteConversation,
  getConversationMessages,
  saveConversation,
} from "@/lib/conversations";
import type { ChatMessage } from "@/lib/types";

const suggestions = [
  "Summarize my uploaded documents",
  "What are the key points in my documents?",
  "Find anything about pricing",
];

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("conversation");
    if (id) {
      setConversationId(id);
      setMessages(getConversationMessages(id));
    }
    setRestoring(false);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function startNewChat() {
    setConversationId(null);
    setMessages([]);
    setError(null);
    window.history.replaceState({}, "", "/chat");
  }

  async function handleSend(question: string) {
    setError(null);
    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      content: question,
      createdAt: Date.now(),
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setLoading(true);

    const id = conversationId || createId();
    setConversationId(id);

    try {
      const response = await askQuestion(question);
      const assistantMessage: ChatMessage = {
        id: createId(),
        role: "assistant",
        content: response.answer,
        sources: response.sources,
        hasContext: response.has_context,
        createdAt: Date.now(),
      };
      const complete = [...nextMessages, assistantMessage];
      setMessages(complete);
      saveConversation(id, complete);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The AI could not answer that question. Please try again.",
      );
      saveConversation(id, nextMessages);
    } finally {
      setLoading(false);
    }
  }

  function removeConversation() {
    if (conversationId) deleteConversation(conversationId);
    startNewChat();
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col">
      <PageHeader
        eyebrow="AI Assistant"
        title="AI Chat"
        description="Ask natural-language questions. IntelliMind searches your documents first, then answers using the local language model."
        action={
          <div className="flex gap-2">
            {conversationId && (
              <button
                type="button"
                onClick={removeConversation}
                className="btn-secondary"
                title="Delete this conversation"
              >
                <Trash2 size={15} /> <span className="hidden sm:inline">Delete chat</span>
              </button>
            )}
            <button type="button" onClick={startNewChat} className="btn-secondary">
              <Plus size={15} /> New chat
            </button>
          </div>
        }
      />

      <div className="card flex flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-line/60 px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <BotMessageSquare size={16} className="text-indigo-300" />
            Conversation
          </div>
          <span className="text-[11px] text-slate-500">
            grounded in your documents · llama3.2:3b
          </span>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-6 sm:px-6">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />

          {restoring ? (
            <div className="flex justify-center py-12 text-sm text-muted">Loading conversation…</div>
          ) : messages.length === 0 ? (
            <div className="mx-auto max-w-xl py-10 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 text-indigo-300">
                <BotMessageSquare size={26} />
              </div>
              <h2 className="text-lg font-semibold text-white">How can I help you today?</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                Upload documents first, then ask anything. Answers always show the source file and page when document content is used.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void handleSend(suggestion)}
                    className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-slate-300 transition hover:border-indigo-500/50 hover:text-white"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
              <p className="mt-6 text-xs text-slate-600">
                Need something to ask about?{" "}
                <Link href="/documents" className="text-indigo-300 hover:underline">
                  Upload a document
                </Link>
              </p>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <ChatMessageBubble key={message.id} message={message} />
              ))}
              {loading && (
                <div className="flex animate-fade-in gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-slate-300">
                    <BotMessageSquare size={16} />
                  </span>
                  <div className="rounded-2xl rounded-tl-sm border border-line/70 bg-card px-4 py-3">
                    <LoadingDots label="Reading your documents" />
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-line/60 p-3 sm:p-4">
          <ChatComposer onSend={handleSend} loading={loading} />
        </div>
      </div>
    </div>
  );
}
