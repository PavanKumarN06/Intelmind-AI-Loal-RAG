import { Bot, CircleHelp, User } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { formatDate } from "@/lib/format";
import SourceList from "./SourceList";

export default function ChatMessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex animate-fade-in gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
          isUser
            ? "border-accent/25 bg-accent/15 text-indigo-200"
            : "border-line bg-surface text-slate-300"
        }`}
      >
        {isUser ? <User size={15} /> : <Bot size={16} />}
      </div>

      <div className={`max-w-[85%] min-w-0 sm:max-w-[75%] ${isUser ? "text-right" : ""}`}>
        <div
          className={`inline-block rounded-2xl px-4 py-3 text-left text-sm leading-relaxed ${
            isUser
              ? "rounded-tr-sm bg-gradient-to-br from-indigo-600 to-blue-600 text-white"
              : "rounded-tl-sm border border-line/70 bg-card text-slate-200"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
          {!isUser && message.hasContext === false && (
            <p className="mt-2 flex items-center gap-1.5 border-t border-line/60 pt-2 text-xs text-amber-300/90">
              <CircleHelp size={13} /> No matching document content was found for this question.
            </p>
          )}
          {!isUser && message.sources && message.sources.length > 0 && (
            <SourceList sources={message.sources} />
          )}
        </div>
        <p className="mt-1 px-1 text-[10px] text-slate-600">
          {isUser ? "You" : "IntelliMind AI"} · {formatDate(message.createdAt)}
        </p>
      </div>
    </div>
  );
}
