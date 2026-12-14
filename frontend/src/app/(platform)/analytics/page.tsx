"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { splitNumberParts } from "@/lib/utils";
import { EditorialHeading, PageFade } from "@/components/ui/motion-primitives";

export default function AnalyticsPage() {
  const { environment } = useAuth();
  const { data: stats } = useQuery({
    queryKey: ["stats", environment],
    queryFn: () => api.stats(environment),
  });

  const severitySeries = [
    { name: "Critical", value: stats?.by_severity.critical ?? 0, color: "#C81E32" },
    { name: "High", value: stats?.by_severity.high ?? 0, color: "#B45309" },
    { name: "Medium", value: stats?.by_severity.medium ?? 0, color: "#0C0E0D" },
    { name: "Low", value: stats?.by_severity.low ?? 0, color: "#7DD900" },
  ];

  const statusSeries = [
    { name: "Open", value: stats?.by_status.open ?? 0, color: "#C81E32" },
    { name: "Investigating", value: stats?.by_status.investigating ?? 0, color: "#7DD900" },
    { name: "Resolved", value: stats?.by_status.resolved ?? 0, color: "#0C0E0D" },
    { name: "Closed", value: stats?.by_status.closed ?? 0, color: "#848B86" },
  ];

  const conf = splitNumberParts(stats?.avg_confidence ?? 0, 1);
  const cov = splitNumberParts(stats?.ai_coverage ?? 100, 1);
  const mttr = splitNumberParts(stats?.mttr_minutes ?? 18.4, 1);

  return (
    <PageFade className="divide-y divide-hairline">
      <section className="px-6 py-7 bg-canvas border-b border-hairline">
        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-lime-deep mb-2">
          {environment}
        </p>
        <EditorialHeading className="text-[32px] font-light tracking-[-0.03em] text-ink">
          Analytics
        </EditorialHeading>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-canvas">
        <div className="p-6 transition-colors hover:bg-surface">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            AI Coverage
          </p>
          <p className="mt-2 font-light tabular-nums text-[42px] leading-none tracking-[-0.04em] text-ink">
            {cov.whole}
            <span className="text-ink-muted">{cov.frac}%</span>
          </p>
        </div>
        <div className="p-6 transition-colors hover:bg-surface">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Mean Confidence
          </p>
          <p className="mt-2 font-light tabular-nums text-[42px] leading-none tracking-[-0.04em] text-ink">
            {conf.whole}
            <span className="text-ink-muted">{conf.frac}%</span>
          </p>
        </div>
        <div className="p-6 transition-colors hover:bg-surface">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            MTTR
          </p>
          <p className="mt-2 font-light tabular-nums text-[42px] leading-none tracking-[-0.04em] text-ink">
            {mttr.whole}
            <span className="text-ink-muted">{mttr.frac}m</span>
          </p>
        </div>
      </section>

      <section className="p-6 sm:p-8 bg-canvas">
        <h2 className="text-[14px] font-semibold text-ink mb-4">7-Day Trajectory</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats?.trend || []}>
              <defs>
                <linearGradient id="limeArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7DD900" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#7DD900" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="2 2" stroke="#EEF0EE" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "#848B86" }}
                axisLine={{ stroke: "#E4E7E4" }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#848B86" }}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0A0B0A",
                  border: "1px solid #262926",
                  borderRadius: "2px",
                  fontSize: "12px",
                  color: "#FFFFFF",
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                name="Total"
                stroke="#0C0E0D"
                strokeWidth={2}
                fill="none"
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#6FC200"
                strokeWidth={2}
                fill="url(#limeArea)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
        <div className="p-6 sm:p-8">
          <h3 className="text-[14px] font-semibold text-ink mb-4">By Severity</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severitySeries}>
                <CartesianGrid strokeDasharray="2 2" stroke="#EEF0EE" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#505652" }}
                  axisLine={{ stroke: "#E4E7E4" }}
                  tickLine={false}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#848B86" }} axisLine={false} tickLine={false} width={28} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0A0B0A",
                    border: "1px solid #262926",
                    borderRadius: "2px",
                    fontSize: "12px",
                    color: "#FFFFFF",
                  }}
                />
                <Bar dataKey="value" name="Incidents" radius={[1, 1, 0, 0]}>
                  {severitySeries.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <h3 className="text-[14px] font-semibold text-ink mb-4">By Status</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusSeries}>
                <CartesianGrid strokeDasharray="2 2" stroke="#EEF0EE" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#505652" }}
                  axisLine={{ stroke: "#E4E7E4" }}
                  tickLine={false}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#848B86" }} axisLine={false} tickLine={false} width={28} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0A0B0A",
                    border: "1px solid #262926",
                    borderRadius: "2px",
                    fontSize: "12px",
                    color: "#FFFFFF",
                  }}
                />
                <Bar dataKey="value" name="Incidents" radius={[1, 1, 0, 0]}>
                  {statusSeries.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </PageFade>
  );
}
