"use client";

import React from "react";
import { Loader2, RefreshCw, Trash2, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatShortDate, shortIncidentId, splitNumberParts } from "@/lib/utils";
import type { IncidentSeverity, IncidentStatus } from "@/lib/types";
import { SeverityBadge, StatusBadge } from "@/components/ui/badges";
import { MarkdownView } from "@/components/ui/markdown-view";

export function IncidentDetailDrawer({
  incidentId,
  onClose,
}: {
  incidentId: string | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  const { data: incident, isLoading } = useQuery({
    queryKey: ["incident", incidentId],
    queryFn: () => api.getIncident(incidentId!),
    enabled: Boolean(incidentId),
    refetchInterval: (query) => {
      const inc = query.state.data;
      if (inc && !inc.ai_analysis) return 2500;
      return false;
    },
  });

  const updateMut = useMutation({
    mutationFn: (payload: { status?: IncidentStatus; severity?: IncidentSeverity }) =>
      api.updateIncident(incidentId!, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["incident", incidentId] });
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  const analyzeMut = useMutation({
    mutationFn: () => api.reanalyzeIncident(incidentId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["incident", incidentId] });
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: () => api.deleteIncident(incidentId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      onClose();
    },
  });

  if (!incidentId) return null;

  const conf = incident?.confidence_score != null ? splitNumberParts(incident.confidence_score, 0) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-obsidian/45 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-2xl flex-col border-l border-obsidian-border bg-canvas shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-6 py-4 bg-obsidian text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] text-obsidian-muted">
              <span className="text-lime-signal font-medium">
                {shortIncidentId(incidentId)}
              </span>
              {incident && (
                <>
                  <span>/</span>
                  <span>{incident.service}</span>
                  <span>/</span>
                  <span>{incident.environment}</span>
                </>
              )}
            </div>
            <h2 className="mt-1.5 text-[19px] font-light leading-snug tracking-[-0.02em] text-white">
              {incident?.title || "Loading incident..."}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-obsidian-border text-obsidian-muted hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading || !incident ? (
          <div className="flex flex-1 items-center justify-center text-ink-muted">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Loading record...
          </div>
        ) : (
          <>
            {/* Status / Control Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-hairline divide-x divide-hairline bg-surface">
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1">
                  Status
                </p>
                <select
                  value={incident.status}
                  onChange={(e) => updateMut.mutate({ status: e.target.value as IncidentStatus })}
                  className="w-full bg-transparent text-[12px] font-semibold uppercase tracking-[0.04em] text-ink focus:outline-none cursor-pointer"
                >
                  <option value="open">OPEN</option>
                  <option value="investigating">INVESTIGATING</option>
                  <option value="resolved">RESOLVED</option>
                  <option value="closed">CLOSED</option>
                </select>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1">
                  Severity
                </p>
                <select
                  value={incident.severity}
                  onChange={(e) => updateMut.mutate({ severity: e.target.value as IncidentSeverity })}
                  className="w-full bg-transparent text-[12px] font-semibold uppercase tracking-[0.04em] text-ink focus:outline-none cursor-pointer"
                >
                  <option value="critical">CRITICAL</option>
                  <option value="high">HIGH</option>
                  <option value="medium">MEDIUM</option>
                  <option value="low">LOW</option>
                </select>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1">
                  AI Confidence
                </p>
                <p className="font-mono text-[14px] font-semibold text-ink tabular-nums">
                  {conf ? (
                    <>
                      {conf.whole}
                      <span className="text-ink-muted font-normal">%</span>
                    </>
                  ) : (
                    <span className="text-ink-muted font-normal">Pending</span>
                  )}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1">
                  Reported
                </p>
                <p className="font-mono text-[11px] text-ink-secondary tabular-nums">
                  {formatShortDate(incident.created_at)}
                </p>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto divide-y divide-hairline">
              {/* Summary Row */}
              <div className="px-6 py-5 space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <SeverityBadge severity={incident.severity} />
                  <StatusBadge status={incident.status} />
                  {incident.assigned_to && (
                    <span className="rounded-[2px] border border-hairline bg-surface px-2 py-0.5 text-[11px] text-ink-secondary">
                      Owner: <strong className="text-ink">{incident.assigned_to}</strong>
                    </span>
                  )}
                </div>
                <p className="text-[13px] leading-relaxed text-ink-secondary">
                  {incident.description || "No symptom description provided."}
                </p>
              </div>

              {/* AI Diagnostic Report */}
              <div className="px-6 py-5">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-lime-deep">
                      Root Cause Diagnostic
                    </p>
                    <h3 className="text-[14px] font-medium text-ink">
                      AI Analysis
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => analyzeMut.mutate()}
                    disabled={analyzeMut.isPending}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[2px] border border-hairline-strong bg-canvas px-3 text-[11.5px] font-medium text-ink hover:bg-surface disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${analyzeMut.isPending ? "animate-spin" : ""}`}
                    />
                    Re-run Analysis
                  </button>
                </div>

                {!incident.ai_analysis ? (
                  <div className="rounded-[2px] border border-lime-mist bg-lime-wash p-5">
                    <div className="flex items-center gap-2.5 text-[12.5px] font-medium text-ink">
                      <Loader2 className="h-4 w-4 animate-spin text-lime-deep" />
                      Agent investigating historical incidents and runbooks...
                    </div>
                    <p className="mt-1.5 text-[11.5px] text-ink-secondary">
                      This panel refreshes automatically once Gemini completes root cause synthesis.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-[2px] border border-hairline bg-canvas p-5">
                    <MarkdownView content={incident.ai_analysis} />
                  </div>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between border-t border-hairline bg-surface px-6 py-3.5">
              <button
                type="button"
                onClick={() => {
                  if (confirm("Delete this incident permanently?")) {
                    deleteMut.mutate();
                  }
                }}
                disabled={deleteMut.isPending}
                className="inline-flex h-8 items-center gap-1.5 rounded-[2px] border border-sev-critical-line bg-sev-critical-bg px-3 text-[12px] font-medium text-sev-critical hover:bg-sev-critical hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>

              <div className="flex items-center gap-2">
                {incident.status !== "resolved" && (
                  <button
                    type="button"
                    onClick={() => updateMut.mutate({ status: "resolved" })}
                    className="h-8 rounded-[2px] bg-lime-signal px-4 text-[12px] font-semibold text-obsidian hover:bg-lime-hover transition-colors cursor-pointer"
                  >
                    Mark Resolved
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="h-8 rounded-[2px] border border-hairline-strong bg-canvas px-4 text-[12px] font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
