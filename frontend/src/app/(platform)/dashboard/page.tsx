"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  Send,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  cn,
  formatRelativeTime,
  SERVICE_OPTIONS,
  shortIncidentId,
  splitNumberParts,
} from "@/lib/utils";
import type { IncidentSeverity } from "@/lib/types";
import { LimeGlassCascade } from "@/components/ui/lime-glass-cascade";
import { EditorialHeading, PageFade } from "@/components/ui/motion-primitives";
import { SeverityBadge, StatusBadge } from "@/components/ui/badges";
import { MarkdownView } from "@/components/ui/markdown-view";
import { IncidentDetailDrawer } from "@/components/incidents/incident-detail-drawer";

type CommandTab = "dispatch" | "copilot" | "status";

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const { environment } = useAuth();

  const [tab, setTab] = useState<CommandTab>("dispatch");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [service, setService] = useState<string>("edge-gateway");
  const [severity, setSeverity] = useState<IncidentSeverity>("high");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dispatchNotice, setDispatchNotice] = useState("");

  const [copilotQuery, setCopilotQuery] = useState("");
  const [copilotResult, setCopilotResult] = useState<{
    answer: string;
    sources: { title: string; type: string; score: number }[];
    model: string;
  } | null>(null);

  const { data: stats, isFetching, refetch } = useQuery({
    queryKey: ["stats", environment],
    queryFn: () => api.stats(environment),
    refetchInterval: 15_000,
  });

  const dispatchMut = useMutation({
    mutationFn: api.createIncident,
    onSuccess: (inc) => {
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      setTitle("");
      setDescription("");
      setDispatchNotice(`Dispatched ${shortIncidentId(inc.id)}`);
      setSelectedId(inc.id);
      setTimeout(() => setDispatchNotice(""), 4500);
    },
  });

  const copilotMut = useMutation({
    mutationFn: (q: string) =>
      api.copilot({
        query: q,
        environment: environment === "ALL" ? undefined : environment,
      }),
    onSuccess: (res) => setCopilotResult(res),
  });

  const uptime = splitNumberParts(stats?.fleet_uptime ?? 99.98, 2);
  const mttr = splitNumberParts(stats?.mttr_minutes ?? 18.4, 1);
  const conf = splitNumberParts(stats?.avg_confidence ?? 0, 1);
  const coverage = splitNumberParts(stats?.ai_coverage ?? 100, 0);

  return (
    <PageFade className="divide-y divide-hairline">
      {/* Split Command Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-hairline">
        {/* Left — Text anchored cleanly inside white left zone */}
        <div className="relative lg:col-span-6 hero-lime-wash lg:border-r border-hairline overflow-hidden flex flex-col justify-between min-h-[390px] p-8 sm:p-10">
          <LimeGlassCascade className="absolute inset-0 h-full w-full" />

          <div className="relative z-10 max-w-[290px]">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-lime-deep mb-3">
              {environment}
            </p>
            <EditorialHeading className="text-[40px] sm:text-[48px] font-light leading-[1.04] tracking-[-0.035em] text-ink">
              SentinelOps
              <br />
              Intelligence
            </EditorialHeading>
          </div>

          <div className="relative z-10 mt-10 max-w-[260px]">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-secondary mb-1.5">
              Fleet Availability
            </p>
            <div className="flex items-baseline font-light tabular-nums tracking-[-0.04em]">
              <span className="text-[52px] leading-none text-ink font-normal">
                {uptime.whole}
              </span>
              <span className="text-[52px] leading-none text-ink-muted font-light">
                {uptime.frac}%
              </span>
            </div>
            <p className="mt-2 font-mono text-[11px] text-ink-secondary">
              {stats?.active_critical ?? 0} active critical
            </p>
          </div>
        </div>

        {/* Right — Command Module */}
        <div className="lg:col-span-6 bg-canvas flex flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-hairline px-6 sm:px-8 py-4">
            <div className="inline-flex items-center gap-1.5">
              {(
                [
                  { id: "dispatch", label: "Dispatch" },
                  { id: "copilot", label: "Ask Copilot" },
                  { id: "status", label: "Snapshot" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "relative h-8 px-4 rounded-[2px] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap",
                    tab === t.id
                      ? "text-white"
                      : "bg-surface-muted text-ink-secondary hover:text-ink"
                  )}
                >
                  {tab === t.id && (
                    <motion.span
                      layoutId="cmd-tab-bg"
                      transition={{ type: "spring", stiffness: 450, damping: 36 }}
                      className="absolute inset-0 rounded-[2px] bg-obsidian"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => refetch()}
                className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-hairline bg-canvas text-ink-secondary hover:border-obsidian hover:text-ink transition-colors cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
              </button>
              <Link
                href="/incidents"
                className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-hairline bg-canvas text-ink-secondary hover:border-obsidian hover:text-ink transition-colors"
                title="All incidents"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {tab === "dispatch" && (
              <motion.form
                key="dispatch"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!title.trim()) return;
                  dispatchMut.mutate({
                    title: title.trim(),
                    description: description.trim(),
                    service,
                    severity,
                    environment: environment === "ALL" ? "PROD" : environment,
                  });
                }}
                className="flex-1 flex flex-col divide-y divide-hairline"
              >
                <div className="p-6 sm:px-8 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <select
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                      aria-label="Target service"
                      className="h-8 rounded-[2px] border border-hairline-strong bg-canvas px-2.5 font-mono text-[12px] text-ink focus:border-obsidian focus:outline-none cursor-pointer transition-colors hover:border-obsidian"
                    >
                      {SERVICE_OPTIONS.map((svc) => (
                        <option key={svc} value={svc}>
                          {svc}
                        </option>
                      ))}
                    </select>
                    <span className="text-[11px] font-medium text-ink-muted">
                      Service
                    </span>
                  </div>

                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    placeholder="Incident title"
                    className="w-full bg-transparent text-[22px] sm:text-[26px] font-light tracking-[-0.02em] text-ink placeholder:text-ink-muted/55 focus:outline-none"
                  />
                </div>

                <div className="relative p-6 sm:px-8 space-y-4 flex-1">
                  <div className="hidden sm:flex absolute -top-3.5 left-1/2 -translate-x-1/2 h-7 w-7 items-center justify-center rounded-[2px] bg-obsidian text-white">
                    <ArrowRight className="h-3.5 w-3.5 rotate-90" />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="inline-flex items-center gap-1 flex-wrap">
                      {(["critical", "high", "medium", "low"] as const).map((sev) => (
                        <button
                          key={sev}
                          type="button"
                          onClick={() => setSeverity(sev)}
                          className={cn(
                            "h-7 px-2.5 rounded-[2px] border text-[10.5px] font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer",
                            severity === sev
                              ? "border-obsidian bg-obsidian text-white"
                              : "border-hairline bg-surface text-ink-secondary hover:border-obsidian hover:text-ink"
                          )}
                        >
                          {sev}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] text-ink-muted hidden sm:inline">
                      Severity
                    </span>
                  </div>

                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    placeholder="Symptoms, trace IDs, or log excerpt"
                    className="w-full bg-transparent text-[13px] leading-relaxed text-ink-secondary placeholder:text-ink-muted/65 focus:outline-none resize-none"
                  />
                </div>

                <div className="p-6 sm:px-8 pt-4 bg-canvas">
                  <button
                    type="submit"
                    disabled={dispatchMut.isPending}
                    className="btn-lime-sheen flex h-12 w-full items-center justify-center gap-2 rounded-[2px] bg-lime-signal text-[13.5px] font-semibold text-obsidian hover:bg-lime-hover disabled:opacity-60 cursor-pointer"
                  >
                    {dispatchMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Dispatch Incident
                  </button>
                  {dispatchNotice && (
                    <p className="mt-2 text-center font-mono text-[11px] text-lime-deep">
                      {dispatchNotice}
                    </p>
                  )}
                </div>
              </motion.form>
            )}

            {tab === "copilot" && (
              <motion.div
                key="copilot"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex-1 flex flex-col justify-between p-6 sm:px-8 gap-4"
              >
                <div className="space-y-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!copilotQuery.trim()) return;
                      copilotMut.mutate(copilotQuery.trim());
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      value={copilotQuery}
                      onChange={(e) => setCopilotQuery(e.target.value)}
                      placeholder="Ask about active incidents or runbooks..."
                      className="h-10 flex-1 rounded-[2px] border border-hairline-strong bg-canvas px-3 text-[13px] text-ink placeholder:text-ink-muted focus:border-obsidian focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={copilotMut.isPending}
                      className="btn-lime-sheen inline-flex h-10 items-center gap-1.5 rounded-[2px] bg-lime-signal px-4 text-[12.5px] font-semibold text-obsidian hover:bg-lime-hover disabled:opacity-60 cursor-pointer"
                    >
                      {copilotMut.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Ask
                    </button>
                  </form>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Active critical summary",
                      "Redis eviction fix",
                      "Postgres lag steps",
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => {
                          setCopilotQuery(prompt);
                          copilotMut.mutate(prompt);
                        }}
                        className="rounded-[2px] border border-hairline bg-surface px-2.5 py-1 text-[11px] text-ink-secondary hover:border-obsidian hover:text-ink transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 min-h-[160px] max-h-[240px] overflow-y-auto rounded-[2px] border border-hairline bg-surface p-4">
                  {copilotMut.isPending ? (
                    <div className="flex items-center gap-2 text-[12.5px] text-ink-secondary">
                      <Loader2 className="h-4 w-4 animate-spin text-lime-deep" />
                      Analyzing...
                    </div>
                  ) : copilotResult ? (
                    <div className="space-y-3">
                      <MarkdownView content={copilotResult.answer} />
                      {copilotResult.sources.length > 0 && (
                        <div className="border-t border-hairline pt-2.5 flex flex-wrap gap-1.5">
                          {copilotResult.sources.slice(0, 3).map((s, i) => (
                            <span
                              key={i}
                              className="rounded-[2px] border border-hairline bg-canvas px-2 py-0.5 font-mono text-[10px] text-ink-secondary"
                            >
                              {s.title}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-[12.5px] text-ink-muted">
                      Enter a query above.
                    </p>
                  )}
                </div>
              </motion.div>
            )}

            {tab === "status" && (
              <motion.div
                key="status"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex-1 grid grid-cols-2 divide-x divide-y divide-hairline"
              >
                <div className="p-6 sm:p-8 flex flex-col justify-between transition-colors hover:bg-surface">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    Open
                  </span>
                  <div className="font-light tabular-nums text-[44px] leading-none text-ink">
                    {stats?.open ?? 0}
                  </div>
                </div>
                <div className="p-6 sm:p-8 flex flex-col justify-between transition-colors hover:bg-surface">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-lime-deep">
                    Investigating
                  </span>
                  <div className="font-light tabular-nums text-[44px] leading-none text-ink">
                    {stats?.investigating ?? 0}
                  </div>
                </div>
                <div className="p-6 sm:p-8 flex flex-col justify-between transition-colors hover:bg-surface">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    Resolved
                  </span>
                  <div className="font-light tabular-nums text-[44px] leading-none text-ink">
                    {stats?.resolved ?? 0}
                  </div>
                </div>
                <Link
                  href="/heatmap"
                  className="group p-6 sm:p-8 flex flex-col justify-between bg-lime-wash/50 hover:bg-lime-wash transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-sev-critical">
                      Critical
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted group-hover:text-ink group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <div className="font-light tabular-nums text-[44px] leading-none text-ink">
                    {stats?.active_critical ?? 0}
                  </div>
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-hairline bg-canvas">
        <div className="px-6 py-5 transition-colors hover:bg-surface">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Total Incidents
          </p>
          <p className="mt-2 font-light tabular-nums text-[34px] leading-none tracking-[-0.03em] text-ink">
            {stats?.total ?? 0}
          </p>
        </div>

        <div className="px-6 py-5 transition-colors hover:bg-surface">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            MTTR
          </p>
          <p className="mt-2 font-light tabular-nums text-[34px] leading-none tracking-[-0.03em] text-ink">
            {mttr.whole}
            <span className="text-ink-muted">{mttr.frac}m</span>
          </p>
        </div>

        <div className="px-6 py-5 transition-colors hover:bg-surface">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            AI Coverage
          </p>
          <p className="mt-2 font-light tabular-nums text-[34px] leading-none tracking-[-0.03em] text-ink">
            {coverage.whole}
            <span className="text-ink-muted">%</span>
          </p>
        </div>

        <div className="px-6 py-5 transition-colors hover:bg-surface">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Confidence
          </p>
          <p className="mt-2 font-light tabular-nums text-[34px] leading-none tracking-[-0.03em] text-ink">
            {conf.whole}
            <span className="text-ink-muted">{conf.frac}%</span>
          </p>
        </div>
      </section>

      {/* Recent Incidents + Volume / Health */}
      <section className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
        <div className="lg:col-span-8 flex flex-col">
          <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
            <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
              Recent Incidents
            </h2>
            <Link
              href="/incidents"
              className="group inline-flex h-8 items-center gap-1.5 rounded-[2px] border border-hairline-strong px-3 text-[11.5px] font-medium text-ink hover:border-obsidian hover:bg-surface transition-colors"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-surface text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                  <th className="py-2.5 pl-6 pr-3">ID</th>
                  <th className="py-2.5 px-3">Title</th>
                  <th className="py-2.5 px-3">Service</th>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Conf.</th>
                  <th className="py-2.5 pl-3 pr-6 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-[12.5px]">
                {(stats?.recent || []).map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => setSelectedId(inc.id)}
                    className="row-accent cursor-pointer"
                  >
                    <td className="py-3 pl-6 pr-3 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {shortIncidentId(inc.id)}
                    </td>
                    <td className="py-3 px-3 font-medium text-ink max-w-[260px] truncate">
                      {inc.title}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-ink-secondary whitespace-nowrap">
                      {inc.service}
                    </td>
                    <td className="py-3 px-3">
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[11.5px] tabular-nums text-ink">
                      {inc.confidence_score != null ? `${inc.confidence_score}%` : "—"}
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right font-mono text-[11px] text-ink-muted whitespace-nowrap">
                      {formatRelativeTime(inc.created_at)}
                    </td>
                  </tr>
                ))}
                {(stats?.recent || []).length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[13px] text-ink-muted">
                      No incidents in {environment}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col divide-y divide-hairline">
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[13.5px] font-semibold text-ink">
                7-Day Volume
              </h3>
              <div className="flex items-center gap-3 font-mono text-[10px] text-ink-muted">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 bg-obsidian" /> Total
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 bg-lime-signal" /> Resolved
                </span>
              </div>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.trend || []} barGap={2}>
                  <CartesianGrid strokeDasharray="2 2" stroke="#EEF0EE" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "#848B86" }}
                    axisLine={{ stroke: "#E4E7E4" }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "#848B86" }}
                    axisLine={false}
                    tickLine={false}
                    width={24}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0A0B0A",
                      border: "1px solid #262926",
                      borderRadius: "2px",
                      fontSize: "11px",
                      color: "#FFFFFF",
                    }}
                  />
                  <Bar dataKey="total" name="Total" fill="#0C0E0D" radius={[1, 1, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#7DD900" radius={[1, 1, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-ink">
                Service Health
              </h3>
              <Link
                href="/heatmap"
                className="font-mono text-[10.5px] text-lime-deep hover:underline"
              >
                Heat Map →
              </Link>
            </div>
            <div className="divide-y divide-hairline border border-hairline">
              {(stats?.service_health || []).slice(0, 5).map((svc) => (
                <Link
                  key={svc.service}
                  href={`/incidents?service=${encodeURIComponent(svc.service)}`}
                  className="row-accent flex items-center justify-between px-3 py-2 text-[12px]"
                >
                  <span className="font-mono text-[11.5px] text-ink truncate">
                    {svc.service}
                  </span>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                      {svc.uptime.toFixed(2)}%
                    </span>
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        svc.health === "critical"
                          ? "bg-sev-critical"
                          : svc.health === "degraded"
                          ? "bg-sev-high"
                          : svc.health === "watch"
                          ? "bg-obsidian"
                          : "bg-lime-signal"
                      )}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <IncidentDetailDrawer
        incidentId={selectedId}
        onClose={() => setSelectedId(null)}
      />
    </PageFade>
  );
}
