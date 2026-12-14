"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, RefreshCw, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  cn,
  formatRelativeTime,
  SERVICE_OPTIONS,
  shortIncidentId,
} from "@/lib/utils";
import { EditorialHeading, PageFade } from "@/components/ui/motion-primitives";
import { SeverityBadge, StatusBadge } from "@/components/ui/badges";
import { IncidentDetailDrawer } from "@/components/incidents/incident-detail-drawer";
import { CreateIncidentDialog } from "@/components/incidents/create-incident-dialog";

function IncidentsContent() {
  const searchParams = useSearchParams();
  const { environment } = useAuth();

  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const openParam = searchParams.get("open");
    if (openParam) setSelectedId(openParam);
    const svcParam = searchParams.get("service");
    if (svcParam) setServiceFilter(svcParam);
  }, [searchParams]);

  const { data: incidents = [], isFetching, refetch } = useQuery({
    queryKey: ["incidents", environment, statusFilter, severityFilter, serviceFilter, search],
    queryFn: () =>
      api.listIncidents({
        environment,
        status: statusFilter,
        severity: severityFilter,
        service: serviceFilter,
        search,
      }),
    refetchInterval: 10_000,
  });

  return (
    <PageFade className="divide-y divide-hairline">
      <section className="flex flex-wrap items-end justify-between gap-4 px-6 py-7 bg-canvas border-b border-hairline">
        <div>
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-lime-deep mb-2">
            {environment} · {incidents.length} records
          </p>
          <EditorialHeading className="text-[32px] font-light tracking-[-0.03em] text-ink">
            Incidents
          </EditorialHeading>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-hairline-strong bg-canvas text-ink-secondary hover:border-obsidian hover:text-ink transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="btn-lime-sheen inline-flex h-9 items-center gap-1.5 rounded-[2px] bg-lime-signal px-4 text-[12.5px] font-semibold text-obsidian hover:bg-lime-hover cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Report Incident
          </button>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-surface">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "open", "investigating", "resolved", "closed"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "h-8 px-3.5 rounded-[2px] text-[11.5px] font-medium capitalize transition-colors cursor-pointer",
                statusFilter === st
                  ? "bg-obsidian text-white"
                  : "bg-canvas border border-hairline text-ink-secondary hover:border-obsidian hover:text-ink"
              )}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="h-8 w-48 rounded-[2px] border border-hairline-strong bg-canvas pl-8 pr-3 text-[12px] text-ink placeholder:text-ink-muted focus:border-obsidian focus:outline-none"
            />
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Severity filter"
            className="h-8 rounded-[2px] border border-hairline-strong bg-canvas px-2.5 text-[12px] text-ink focus:border-obsidian focus:outline-none cursor-pointer"
          >
            <option value="all">Severity</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            aria-label="Service filter"
            className="h-8 rounded-[2px] border border-hairline-strong bg-canvas px-2.5 font-mono text-[11.5px] text-ink focus:border-obsidian focus:outline-none cursor-pointer"
          >
            <option value="all">Service</option>
            {SERVICE_OPTIONS.map((svc) => (
              <option key={svc} value={svc}>
                {svc}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="overflow-x-auto bg-canvas">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-surface/60 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              <th className="py-2.5 pl-6 pr-3">ID</th>
              <th className="py-2.5 px-3">Title</th>
              <th className="py-2.5 px-3">Service</th>
              <th className="py-2.5 px-3">Env</th>
              <th className="py-2.5 px-3">Severity</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Owner</th>
              <th className="py-2.5 px-3 text-right">Conf.</th>
              <th className="py-2.5 pl-3 pr-6 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline text-[12.5px]">
            {incidents.map((inc) => (
              <tr
                key={inc.id}
                onClick={() => setSelectedId(inc.id)}
                className="row-accent cursor-pointer"
              >
                <td className="py-3.5 pl-6 pr-3 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                  {shortIncidentId(inc.id)}
                </td>
                <td className="py-3.5 px-3 max-w-[340px]">
                  <p className="font-medium text-ink truncate">{inc.title}</p>
                </td>
                <td className="py-3.5 px-3 font-mono text-[11px] text-ink-secondary whitespace-nowrap">
                  {inc.service}
                </td>
                <td className="py-3.5 px-3 font-mono text-[10.5px] text-ink-muted">
                  {inc.environment}
                </td>
                <td className="py-3.5 px-3">
                  <SeverityBadge severity={inc.severity} />
                </td>
                <td className="py-3.5 px-3">
                  <StatusBadge status={inc.status} />
                </td>
                <td className="py-3.5 px-3 text-[12px] text-ink-secondary whitespace-nowrap">
                  {inc.assigned_to || "—"}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-[11.5px] tabular-nums">
                  {inc.confidence_score != null ? (
                    <span className="text-ink font-medium">{inc.confidence_score}%</span>
                  ) : (
                    <span className="text-lime-deep">Pending</span>
                  )}
                </td>
                <td className="py-3.5 pl-3 pr-6 text-right font-mono text-[11px] text-ink-muted whitespace-nowrap">
                  {formatRelativeTime(inc.created_at)}
                </td>
              </tr>
            ))}

            {incidents.length === 0 && (
              <tr>
                <td colSpan={9} className="py-14 text-center">
                  <p className="text-[13px] text-ink-muted">No matching incidents.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <IncidentDetailDrawer
        incidentId={selectedId}
        onClose={() => setSelectedId(null)}
      />

      <CreateIncidentDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(inc) => setSelectedId(inc.id)}
      />
    </PageFade>
  );
}

export default function IncidentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-[13px] text-ink-muted">Loading...</div>}>
      <IncidentsContent />
    </Suspense>
  );
}
