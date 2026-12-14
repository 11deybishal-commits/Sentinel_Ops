"use client";

import React, { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { SERVICE_OPTIONS } from "@/lib/utils";
import type { Incident, IncidentSeverity } from "@/lib/types";

export function CreateIncidentDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (inc: Incident) => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<IncidentSeverity>("high");
  const [service, setService] = useState<string>("edge-gateway");
  const [environment, setEnvironment] = useState("PROD");
  const [error, setError] = useState("");

  const createMut = useMutation({
    mutationFn: api.createIncident,
    onSuccess: (inc) => {
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      setTitle("");
      setDescription("");
      setSeverity("high");
      setError("");
      onClose();
      onCreated?.(inc);
    },
    onError: (err: Error) => {
      setError(err.message || "Failed to report incident");
    },
  });

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Incident title is required.");
      return;
    }
    createMut.mutate({
      title: title.trim(),
      description: description.trim(),
      severity,
      service,
      environment,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[2px] border border-obsidian-border bg-canvas shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-lime-deep">
              New Incident Dispatch
            </p>
            <h2 className="mt-0.5 text-[18px] font-light tracking-[-0.02em] text-ink">
              Report operational incident
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-hairline text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="divide-y divide-hairline">
          <div className="p-5 space-y-4">
            {error && (
              <div className="rounded-[2px] border border-sev-critical-line bg-sev-critical-bg px-3 py-2 text-[12px] text-sev-critical">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Checkout API returning HTTP 504 spikes in EU-West"
                className="w-full rounded-[2px] border border-hairline-strong bg-canvas px-3 py-2 text-[13px] text-ink placeholder:text-ink-muted focus:border-obsidian focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                  Severity
                </label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                  className="w-full rounded-[2px] border border-hairline-strong bg-canvas px-2.5 py-2 text-[12.5px] text-ink focus:border-obsidian focus:outline-none"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                  Service
                </label>
                <select
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="w-full rounded-[2px] border border-hairline-strong bg-canvas px-2.5 py-2 text-[12.5px] font-mono text-ink focus:border-obsidian focus:outline-none"
                >
                  {SERVICE_OPTIONS.map((svc) => (
                    <option key={svc} value={svc}>
                      {svc}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                  Environment
                </label>
                <select
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value)}
                  className="w-full rounded-[2px] border border-hairline-strong bg-canvas px-2.5 py-2 text-[12.5px] font-mono text-ink focus:border-obsidian focus:outline-none"
                >
                  <option value="PROD">PROD</option>
                  <option value="STAGE">STAGE</option>
                  <option value="DEV">DEV</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                Diagnostic Symptoms & Logs
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Symptoms, error rates, or log excerpts"
                className="w-full rounded-[2px] border border-hairline-strong bg-canvas px-3 py-2 text-[12.5px] leading-relaxed text-ink placeholder:text-ink-muted focus:border-obsidian focus:outline-none resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 bg-surface px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-[2px] border border-hairline-strong bg-canvas px-4 text-[12.5px] font-medium text-ink-secondary hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMut.isPending}
              className="inline-flex h-9 items-center gap-2 rounded-[2px] bg-lime-signal px-5 text-[12.5px] font-semibold text-obsidian hover:bg-lime-hover disabled:opacity-60 transition-colors cursor-pointer"
            >
              {createMut.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Dispatch & Analyze
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
