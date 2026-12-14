"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bell,
  ChevronDown,
  Globe,
  LogOut,
  Plus,
  Search,
  Settings,
  User as UserIcon,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { EnvironmentFilter } from "@/lib/types";
import { BrandMark } from "@/components/ui/brand-mark";
import { SeverityBadge } from "@/components/ui/badges";

const NAV_ITEMS = [
  { href: "/heatmap", label: "Heat Map" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/incidents", label: "Incidents" },
  { href: "/knowledge", label: "Knowledge" },
  { href: "/analytics", label: "Analytics" },
  { href: "/settings", label: "Settings" },
];

const ENV_OPTIONS: { value: EnvironmentFilter; label: string }[] = [
  { value: "ALL", label: "ALL" },
  { value: "PROD", label: "PROD" },
  { value: "STAGE", label: "STAGE" },
  { value: "DEV", label: "DEV" },
];

export function TopBar({
  onOpenCommand,
  onOpenCreateIncident,
}: {
  onOpenCommand: () => void;
  onOpenCreateIncident: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, environment, setEnvironment } = useAuth();

  const [envOpen, setEnvOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const envRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const { data: stats } = useQuery({
    queryKey: ["stats", environment],
    queryFn: () => api.stats(environment),
    refetchInterval: 15_000,
  });

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (envRef.current && !envRef.current.contains(e.target as Node)) setEnvOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const alerts = (stats?.recent || []).filter(
    (inc) => inc.status !== "resolved" && !dismissedIds.includes(inc.id)
  );

  return (
    <header className="sticky top-0 z-40 h-14 w-full bg-obsidian border-b border-obsidian-border">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-5">
        {/* Left: Brand Mark + Nav */}
        <div className="flex items-center gap-7 min-w-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 shrink-0 focus:outline-none group"
          >
            <BrandMark size={24} />
            <span className="hidden sm:inline text-[13px] font-semibold tracking-[-0.01em] text-white whitespace-nowrap">
              SentinelOps
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-5" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative py-1 text-[12.5px] whitespace-nowrap shrink-0 transition-colors",
                    active
                      ? "font-medium text-white"
                      : "font-normal text-obsidian-muted hover:text-white"
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="topbar-active-line"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                      className="absolute -bottom-[17px] left-0 right-0 h-[2px] bg-lime-signal"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Search + Env Selector + Notifications + Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Search Trigger Box matching reference */}
          <button
            type="button"
            onClick={onOpenCommand}
            className="flex h-8 w-36 sm:w-52 items-center justify-between rounded-[2px] border border-obsidian-border bg-obsidian-soft px-2.5 text-[12px] text-obsidian-muted hover:border-[#3c413c] hover:text-white transition-colors"
            title="Search incidents and runbooks (Ctrl+K)"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Search</span>
            </span>
            <kbd className="hidden sm:inline-flex items-center rounded-[2px] border border-obsidian-border px-1 font-mono text-[10px] text-obsidian-muted">
              ⌘K
            </kbd>
          </button>

          {/* Quick Report Button */}
          <button
            type="button"
            onClick={onOpenCreateIncident}
            className="hidden lg:inline-flex h-8 items-center gap-1.5 rounded-[2px] bg-lime-signal px-3 text-[12px] font-semibold text-obsidian hover:bg-lime-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Report
          </button>

          {/* Environment Dropdown matching USD selector box */}
          <div className="relative" ref={envRef}>
            <button
              type="button"
              onClick={() => setEnvOpen((v) => !v)}
              className="flex h-8 items-center gap-1.5 rounded-[2px] border border-obsidian-border bg-obsidian px-2.5 text-[11.5px] font-medium tracking-[0.04em] text-white hover:border-[#3c413c] transition-colors cursor-pointer"
              aria-label="Select environment"
            >
              <Globe className="h-3.5 w-3.5 text-obsidian-muted" />
              <span>{environment}</span>
              <ChevronDown className="h-3 w-3 text-obsidian-muted" />
            </button>
            {envOpen && (
              <div className="absolute right-0 mt-1.5 w-32 rounded-[2px] border border-obsidian-border bg-obsidian py-1 shadow-xl">
                {ENV_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setEnvironment(opt.value);
                      setEnvOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between px-3 py-1.5 text-left font-mono text-[11px] transition-colors cursor-pointer",
                      environment === opt.value
                        ? "bg-obsidian-soft text-lime-signal"
                        : "text-obsidian-muted hover:bg-obsidian-soft hover:text-white"
                    )}
                  >
                    <span>{opt.label}</span>
                    {environment === opt.value && (
                      <span className="h-1.5 w-1.5 rounded-full bg-lime-signal" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications Square Button */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative flex h-8 w-8 items-center justify-center rounded-[2px] border border-obsidian-border bg-obsidian text-white hover:border-[#3c413c] transition-colors cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-3.5 w-3.5" />
              {alerts.length > 0 && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-lime-signal" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-1.5 w-80 rounded-[2px] border border-hairline-strong bg-canvas shadow-xl">
                <div className="flex items-center justify-between border-b border-hairline px-3.5 py-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
                    Active Alerts ({alerts.length})
                  </span>
                  {alerts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDismissedIds(alerts.map((a) => a.id))}
                      className="text-[11px] text-ink-muted hover:text-ink transition-colors cursor-pointer"
                    >
                      Dismiss all
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-hairline">
                  {alerts.length === 0 ? (
                    <div className="px-4 py-8 text-center text-[12px] text-ink-muted">
                      No active alerts in {environment}.
                    </div>
                  ) : (
                    alerts.map((inc) => (
                      <button
                        key={inc.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          router.push(`/incidents?open=${inc.id}`);
                        }}
                        className="flex w-full flex-col gap-1 px-3.5 py-2.5 text-left hover:bg-surface transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <SeverityBadge severity={inc.severity} />
                          <span className="font-mono text-[10px] text-ink-muted">
                            {formatRelativeTime(inc.created_at)}
                          </span>
                        </div>
                        <p className="text-[12.5px] font-medium text-ink truncate">
                          {inc.title}
                        </p>
                        <span className="font-mono text-[10.5px] text-ink-muted">
                          {inc.service} · {inc.environment}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Square Button matching reference */}
          <div className="relative" ref={userRef}>
            <button
              type="button"
              onClick={() => setUserOpen((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-obsidian-border bg-obsidian text-white hover:border-[#3c413c] transition-colors cursor-pointer"
              aria-label="Account menu"
            >
              <UserIcon className="h-3.5 w-3.5" />
            </button>

            {userOpen && (
              <div className="absolute right-0 mt-1.5 w-56 rounded-[2px] border border-hairline-strong bg-canvas py-1 shadow-xl">
                <div className="border-b border-hairline px-3.5 py-2.5">
                  <p className="text-[12.5px] font-semibold text-ink truncate">
                    {user?.full_name || "Operator"}
                  </p>
                  <p className="font-mono text-[10.5px] text-ink-muted truncate">
                    {user?.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUserOpen(false);
                    router.push("/settings");
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-[12px] text-ink-secondary hover:bg-surface hover:text-ink transition-colors cursor-pointer"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Settings & Engine
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUserOpen(false);
                    logout();
                    router.push("/");
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-[12px] text-sev-critical hover:bg-sev-critical-bg transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <div className="flex md:hidden overflow-x-auto border-t border-obsidian-border bg-obsidian px-4 gap-5">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "py-2 text-[12px] whitespace-nowrap shrink-0 border-b-2 transition-colors",
                active
                  ? "border-lime-signal text-white font-medium"
                  : "border-transparent text-obsidian-muted"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
