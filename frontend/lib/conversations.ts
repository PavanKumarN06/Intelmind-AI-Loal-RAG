import type { ChatMessage, RecentConversation } from "./types";
import { truncate } from "./format";

const INDEX_KEY = "intellimind.conversations";
const MESSAGES_PREFIX = "intellimind.conversation.";

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getConversations(): RecentConversation[] {
  const store = storage();
  if (!store) return [];
  try {
    const raw = store.getItem(INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.id === "string")
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function getConversationMessages(id: string): ChatMessage[] {
  const store = storage();
  if (!store || !id) return [];
  try {
    const raw = store.getItem(`${MESSAGES_PREFIX}${id}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveConversation(id: string, messages: ChatMessage[]): RecentConversation | null {
  const store = storage();
  if (!store || messages.length === 0) return null;

  const firstUserMessage = messages.find((message) => message.role === "user");
  const lastMessage = messages[messages.length - 1];
  const entry: RecentConversation = {
    id,
    title: truncate(firstUserMessage?.content || "New conversation", 48),
    preview: truncate(lastMessage?.content || "", 90),
    updatedAt: Date.now(),
    messageCount: messages.length,
  };

  try {
    store.setItem(`${MESSAGES_PREFIX}${id}`, JSON.stringify(messages));
    const existing = getConversations().filter((item) => item.id !== id);
    store.setItem(INDEX_KEY, JSON.stringify([entry, ...existing].slice(0, 20)));
    return entry;
  } catch {
    return null;
  }
}

export function deleteConversation(id: string): void {
  const store = storage();
  if (!store) return;
  store.removeItem(`${MESSAGES_PREFIX}${id}`);
  store.setItem(
    INDEX_KEY,
    JSON.stringify(getConversations().filter((item) => item.id !== id)),
  );
}
