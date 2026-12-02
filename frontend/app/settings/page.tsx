"use client";

import { CheckCircle2, Cpu, Database, RefreshCw, Server, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import ErrorBanner from "@/components/ErrorBanner";
import PageHeader from "@/components/PageHeader";
import StatusPill from "@/components/StatusPill";
import { apiUrl, getHealth, getStatus } from "@/lib/api";
import type { HealthResponse, StatusResponse } from "@/lib/types";

function StateIcon({ ok }: { ok: boolean | null }) {
  if (ok === null) return <RefreshCw size={17} className="animate-spin text-indigo-300" />;
  return ok ? (
    <CheckCircle2 size={17} className="text-emerald-400" />
  ) : (
    <XCircle size={17} className="text-rose-400" />
  );
}

export default function SettingsPage() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    setChecking(true);
    setError(null);
    try {
      const [statusResult, healthResult] = await Promise.allSettled([
        getStatus(),
        getHealth(),
      ]);
      if (statusResult.status === "fulfilled") setStatus(statusResult.value);
      if (healthResult.status === "fulfilled") setHealth(healthResult.value);
      const failure =
        statusResult.status === "rejected"
          ? statusResult.reason
          : healthResult.status === "rejected"
            ? healthResult.reason
            : null;
      if (failure) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Could not check all connection statuses.",
        );
      }
      setLastChecked(new Date());
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const rows = [
    {
      icon: Server,
      title: "Backend connection",
      description: `FastAPI server at ${apiUrl}`,
      state: status ? status.backend.connected : null,
      detail: status?.backend.message || "Checking the backend…",
    },
    {
      icon: Cpu,
      title: "Ollama engine",
      description: `Language model: ${status?.ollama.language_model || "llama3.2:3b"}`,
      state: status ? status.ollama.connected : null,
      detail: status?.ollama.message || "Checking the local AI engine…",
    },
    {
      icon: Database,
      title: "Vector database",
      description: `Collection "${status?.chroma.collection || "documents"}" · ${status?.chroma.chunks ?? "—"} chunks`,
      state: status ? status.chroma.connected : null,
      detail: status?.chroma.message || "Checking ChromaDB…",
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Monitor your local AI stack. No cloud keys or paid services are used — everything runs on this machine."
        action={
          <button type="button" onClick={() => void refresh()} disabled={checking} className="btn-primary">
            <RefreshCw size={15} className={checking ? "animate-spin" : ""} />
            Refresh status
          </button>
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="mb-1 text-base font-semibold text-white">System status</h2>
          <p className="mb-5 text-xs text-muted">
            {lastChecked
              ? `Last checked ${lastChecked.toLocaleTimeString()}`
              : "Checking services…"}
          </p>

          <div className="space-y-3">
            {rows.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.title}
                  className="flex items-start gap-3 rounded-xl border border-line/60 bg-[#0c1220]/60 p-4"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface text-indigo-300">
                    <Icon size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-slate-100">{row.title}</p>
                      <StateIcon ok={row.state} />
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{row.description}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{row.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="mb-1 text-base font-semibold text-white">AI models</h2>
          <p className="mb-5 text-xs text-muted">Both models are served by Ollama locally.</p>

          <dl className="space-y-3 text-sm">
            <div className="rounded-xl border border-line/60 bg-[#0c1220]/60 p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Language model
              </dt>
              <dd className="mt-1 font-mono text-sm text-indigo-200">
                {status?.ollama.language_model || "llama3.2:3b"}
              </dd>
              <dd className="mt-2">
                <StatusPill
                  state={status ? status.ollama.language_model_available : null}
                  label="Model"
                  okLabel="Installed"
                  errorLabel="Not installed"
                />
              </dd>
            </div>
            <div className="rounded-xl border border-line/60 bg-[#0c1220]/60 p-4">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Embedding model
              </dt>
              <dd className="mt-1 font-mono text-sm text-purple-200">
                {status?.ollama.embedding_model || "nomic-embed-text"}
              </dd>
              <dd className="mt-2">
                <StatusPill
                  state={status ? status.ollama.embedding_model_available : null}
                  label="Model"
                  okLabel="Installed"
                  errorLabel="Not installed"
                />
              </dd>
            </div>
          </dl>

          <div className="mt-5 rounded-xl border border-line/60 bg-[#0c1220]/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Models detected by Ollama
            </p>
            {status && status.ollama.available_models.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {status.ollama.available_models.map((model) => (
                  <span
                    key={model}
                    className="rounded-md border border-line bg-surface px-2 py-1 font-mono text-[11px] text-slate-300"
                  >
                    {model}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                {status ? "No models detected. Start Ollama and pull the models." : "Checking…"}
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="card mt-6 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-white">Backend details</h2>
        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-line/60 bg-[#0c1220]/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              API address
            </p>
            <p className="mt-1.5 break-all font-mono text-slate-300">{apiUrl}</p>
          </div>
          <div className="rounded-xl border border-line/60 bg-[#0c1220]/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Service version
            </p>
            <p className="mt-1.5 font-mono text-slate-300">
              {health ? `${health.service} v${health.version} (${health.status})` : "Unknown"}
            </p>
          </div>
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
          If Ollama shows “Not running”, open the Ollama app and keep it running in the
          background. If the backend is offline, start it with{" "}
          <code className="rounded bg-surface px-1.5 py-0.5 text-slate-300">
            uvicorn app.main:app --reload
          </code>{" "}
          from the backend folder.
        </p>
      </section>
    </div>
  );
}
