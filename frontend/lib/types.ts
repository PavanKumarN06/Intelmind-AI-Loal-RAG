export interface HealthResponse {
  status: string;
  service: string;
  version: string;
}

export interface OllamaStatus {
  connected: boolean;
  url: string;
  language_model: string;
  embedding_model: string;
  language_model_available: boolean;
  embedding_model_available: boolean;
  available_models: string[];
  message: string;
}

export interface ChromaStatus {
  connected: boolean;
  collection: string;
  chunks: number;
  documents: number;
  message: string;
}

export interface BackendStatus {
  connected: boolean;
  url: string;
  message: string;
}

export interface StatusResponse {
  backend: BackendStatus;
  ollama: OllamaStatus;
  chroma: ChromaStatus;
}

export interface DocumentInfo {
  id: string;
  filename: string;
  size_bytes: number;
  file_type: string;
  uploaded_at: string;
  chunk_count: number;
  page_count: number;
  sha256: string;
}

export interface ChatSource {
  document_id: string;
  filename: string;
  page: number;
  chunk_index: number;
  similarity: number;
  excerpt: string;
}

export interface ChatResponse {
  answer: string;
  sources: ChatSource[];
  model: string;
  has_context: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: ChatSource[];
  hasContext?: boolean;
  createdAt: number;
}

export interface RecentConversation {
  id: string;
  title: string;
  preview: string;
  updatedAt: number;
  messageCount: number;
}
