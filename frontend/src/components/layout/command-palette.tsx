"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Plus, Search, ShieldAlert, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { shortIncidentId } from "@/lib/utils";
import { SeverityBadge } from "@/components/ui/badges";

export function CommandPalette({
  open,
  onClose,
  onCreateIncident,
}: {
  open: boolean;
  onClose: () => void;
  onCreateIncident: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) onClose();
      }
      if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const { data: incidents = [] } = useQuery({
    queryKey: ["cmd-incidents", query],
    queryFn: () => api.listIncidents({ search: query }),
    enabled: open,
  });

  const { data: docs = [] } = useQuery({
    queryKey: ["cmd-knowledge", query],
    queryFn: () => api.listKnowledge({ search: query }),
    enabled: open,
  });

  if (!open) return null;

  const navActions = [
    { label: "Dashboard Overview", href: "/dashboard" },
    { label: "Service Heat Map", href: "/heatmap" },
    { label: "All Incidents", href: "/incidents" },
    { label: "Knowledge Base", href: "/knowledge" },
    { label: "Analytics", href: "/analytics" },
    { label: "Settings", href: "/settings" },
  ].filter((n) => !query || n.label.toLowerCase().includes(query.toLowerCase()));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-obsidian/55 backdrop-blur-[2px] pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-[2px] border border-obsidian-border bg-canvas shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
          <Search className="h-4 w-4 text-ink-muted shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search incidents, runbooks, services, or navigate..."
            className="w-full bg-transparent text-[13.5px] text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-hairline text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y divide-hairline">
          {/* Quick Action */}
          <div className="p-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateIncident();
              }}
              className="flex w-full items-center justify-between rounded-[2px] px-3 py-2 text-left text-[12.5px] font-medium text-ink hover:bg-lime-wash transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-[2px] bg-lime-signal text-obsidian">
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                </span>
                Report New Incident (Trigger Gemini AI)
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
            </button>
          </div>

          {/* Matching Incidents */}
          {incidents.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Incidents
              </div>
              {incidents.slice(0, 5).map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/incidents?open=${inc.id}`);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-[2px] px-3 py-2 text-left hover:bg-surface transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ShieldAlert className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                    <span className="font-mono text-[10.5px] text-ink-muted shrink-0">
                      {shortIncidentId(inc.id)}
                    </span>
                    <span className="truncate text-[12.5px] text-ink">{inc.title}</span>
                  </div>
                  <SeverityBadge severity={inc.severity} />
                </button>
              ))}
            </div>
          )}

          {/* Matching Knowledge */}
          {docs.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Runbooks & SOPs
              </div>
              {docs.slice(0, 4).map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push("/knowledge");
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-[2px] px-3 py-2 text-left hover:bg-surface transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                    <span className="truncate text-[12.5px] text-ink">{doc.title}</span>
                  </div>
                  <span className="font-mono text-[10px] uppercase text-ink-muted">
                    {doc.category}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Navigation */}
          {navActions.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Navigate
              </div>
              <div className="grid grid-cols-2 gap-1">
                {navActions.map((nav) => (
                  <button
                    key={nav.href}
                    type="button"
                    onClick={() => {
                      onClose();
                      router.push(nav.href);
                    }}
                    className="flex items-center justify-between rounded-[2px] px-3 py-1.5 text-[12px] text-ink-secondary hover:bg-surface hover:text-ink transition-colors cursor-pointer"
                  >
                    <span>{nav.label}</span>
                    <ArrowRight className="h-3 w-3 text-ink-muted" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline bg-surface px-4 py-2 text-[10.5px] font-mono text-ink-muted">
          <span>ESC to close</span>
          <span>Powered by SentinelOps Index</span>
        </div>
      </div>
    </div>
  );
}
