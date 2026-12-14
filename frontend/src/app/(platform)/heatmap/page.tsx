"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { cn, splitNumberParts } from "@/lib/utils";
import { EditorialHeading, PageFade } from "@/components/ui/motion-primitives";

export default function HeatMapPage() {
  const { environment } = useAuth();

  const { data: stats } = useQuery({
    queryKey: ["stats", environment],
    queryFn: () => api.stats(environment),
    refetchInterval: 15_000,
  });

  const services = stats?.service_health || [];
  const uptime = splitNumberParts(stats?.fleet_uptime ?? 99.98, 2);

  return (
    <PageFade className="divide-y divide-hairline">
      <section className="flex flex-wrap items-end justify-between gap-6 px-6 py-7 bg-canvas border-b border-hairline">
        <div>
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-lime-deep mb-2">
            {environment}
          </p>
          <EditorialHeading className="text-[32px] font-light tracking-[-0.03em] text-ink">
            Heat Map
          </EditorialHeading>
        </div>

        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted mb-1">
            Composite SLA
          </p>
          <div className="flex items-baseline justify-end font-light tabular-nums tracking-[-0.04em]">
            <span className="text-[36px] leading-none font-normal text-ink">
              {uptime.whole}
            </span>
            <span className="text-[36px] leading-none text-ink-muted">
              {uptime.frac}%
            </span>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 px-6 py-2.5 bg-surface text-[11px] font-mono text-ink-secondary">
        <div className="flex flex-wrap items-center gap-5">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 bg-lime-signal rounded-[1px]" /> Nominal
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 bg-obsidian rounded-[1px]" /> Watch
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 bg-sev-high rounded-[1px]" /> Degraded
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 bg-sev-critical rounded-[1px]" /> Critical
          </span>
        </div>
        <span>{services.length} services</span>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-hairline gap-px">
        {services.map((svc, idx) => {
          const isCrit = svc.health === "critical";
          const isDeg = svc.health === "degraded";
          const isWatch = svc.health === "watch";
          const u = splitNumberParts(svc.uptime, 2);

          return (
            <motion.div
              key={svc.service}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.03 }}
            >
              <Link
                href={`/incidents?service=${encodeURIComponent(svc.service)}`}
                className={cn(
                  "group flex flex-col justify-between min-h-[188px] h-full p-6 transition-all duration-200",
                  isCrit
                    ? "bg-sev-critical-bg hover:bg-[#fde8ea] hover:shadow-[inset_0_2px_0_#C81E32]"
                    : isDeg
                    ? "bg-sev-high-bg hover:bg-[#fef3d0] hover:shadow-[inset_0_2px_0_#B45309]"
                    : isWatch
                    ? "bg-surface hover:bg-surface-muted hover:shadow-[inset_0_2px_0_#0C0E0D]"
                    : "bg-canvas hover:bg-lime-wash hover:shadow-[inset_0_2px_0_#7DD900]"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em]",
                        isCrit
                          ? "bg-sev-critical text-white"
                          : isDeg
                          ? "bg-sev-high text-white"
                          : isWatch
                          ? "bg-obsidian text-white"
                          : "bg-lime-signal text-obsidian"
                      )}
                    >
                      {svc.health}
                    </span>
                    <h2 className="mt-3 font-mono text-[14.5px] font-semibold text-ink">
                      {svc.service}
                    </h2>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-ink-muted group-hover:text-ink group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                </div>

                <div className="mt-5">
                  <div className="flex items-baseline font-light tabular-nums tracking-[-0.03em]">
                    <span className="text-[32px] leading-none text-ink font-normal">
                      {u.whole}
                    </span>
                    <span className="text-[24px] leading-none text-ink-muted">
                      {u.frac}%
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-2.5 font-mono text-[10.5px] text-ink-muted">
                    <span>{svc.active_incidents} active</span>
                    <span>{svc.total_incidents} total</span>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </section>
    </PageFade>
  );
}
