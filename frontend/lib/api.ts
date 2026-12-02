import type {
  ChatResponse,
  DocumentInfo,
  HealthResponse,
  StatusResponse,
} from "./types";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

export const apiUrl = API_URL;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function friendlyNetworkError(): ApiError {
  return new ApiError(
    "Cannot reach the IntelliMind backend. Make sure the FastAPI server is running on " +
      API_URL +
      ".",
    0,
  );
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      return data.detail
        .map((item: { msg?: string }) => item.msg || "Invalid request")
        .join("; ");
    }
    if (typeof data?.message === "string") return data.message;
  } catch {
    // The response was not JSON; fall through to the generic message.
  }
  return `The server returned an error (${response.status}).`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { ...(init?.headers || {}) },
    });
  } catch {
    throw friendlyNetworkError();
  }

  if (!response.ok) {
    throw new ApiError(await parseError(response), response.status);
  }

  return (await response.json()) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>("/health");
}

export function getStatus(): Promise<StatusResponse> {
  return request<StatusResponse>("/api/status");
}

export function listDocuments(): Promise<DocumentInfo[]> {
  return request<DocumentInfo[]>("/api/documents");
}

export function deleteDocument(documentId: string): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/documents/${encodeURIComponent(documentId)}`, {
    method: "DELETE",
  });
}

export function askQuestion(question: string): Promise<ChatResponse> {
  return request<ChatResponse>("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
}

/**
 * Uploads a file with real progress reporting. The backend processes the file
 * before it responds, so 100% upload progress is followed by a "processing"
 * state on the caller side until the promise resolves.
 */
export function uploadDocument(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<DocumentInfo> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/api/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onerror = () => reject(friendlyNetworkError());

    xhr.onload = () => {
      let payload: unknown = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        // Handled below with a generic message.
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve(payload as DocumentInfo);
        return;
      }

      const record = payload as { detail?: unknown } | null;
      let message = `Upload failed (${xhr.status}).`;
      if (typeof record?.detail === "string") {
        message = record.detail;
      }
      reject(new ApiError(message, xhr.status));
    };

    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}
