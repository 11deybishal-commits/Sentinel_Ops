"use client";

import React, { useState } from "react";
import { Check, Cpu, Database, Loader2, Shield } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { EditorialHeading, PageFade } from "@/components/ui/motion-primitives";

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [profileMsg, setProfileMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwError, setPwError] = useState("");

  const { data: sys } = useQuery({
    queryKey: ["system-status"],
    queryFn: api.systemStatus,
  });

  const profileMut = useMutation({
    mutationFn: () => api.updateMe({ full_name: fullName }),
    onSuccess: async () => {
      await refreshUser();
      setProfileMsg("Saved");
      setTimeout(() => setProfileMsg(""), 3000);
    },
  });

  const passwordMut = useMutation({
    mutationFn: () => api.changePassword({ current_password: currentPassword, new_password: newPassword }),
    onSuccess: (res) => {
      setPwError("");
      setPwMsg(res.message);
      setCurrentPassword("");
      setNewPassword("");
      setTimeout(() => setPwMsg(""), 4000);
    },
    onError: (err: Error) => {
      setPwMsg("");
      setPwError(err.message);
    },
  });

  return (
    <PageFade className="divide-y divide-hairline">
      <section className="px-6 py-7 bg-canvas border-b border-hairline">
        <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-lime-deep mb-2">
          System
        </p>
        <EditorialHeading className="text-[32px] font-light tracking-[-0.03em] text-ink">
          Settings
        </EditorialHeading>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-hairline bg-canvas">
        <div className="p-6 transition-colors hover:bg-surface">
          <div className="flex items-center justify-between mb-3">
            <Cpu className="h-4 w-4 text-ink-secondary" />
            <span className="inline-flex items-center gap-1.5 rounded-[2px] bg-lime-wash border border-lime-mist px-2 py-0.5 font-mono text-[10px] font-semibold text-lime-deep">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-signal" />
              {sys?.ai_engine.configured ? "CONNECTED" : "OFFLINE"}
            </span>
          </div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Model
          </p>
          <p className="mt-1 text-[16px] font-medium text-ink">
            {sys?.ai_engine.provider || "Google Gemini"}
          </p>
          <p className="mt-0.5 font-mono text-[11.5px] text-ink-secondary">
            {sys?.ai_engine.model || "gemini-2.5-flash"}
          </p>
        </div>

        <div className="p-6 transition-colors hover:bg-surface">
          <div className="flex items-center justify-between mb-3">
            <Database className="h-4 w-4 text-ink-secondary" />
            <span className="inline-flex items-center gap-1.5 rounded-[2px] bg-lime-wash border border-lime-mist px-2 py-0.5 font-mono text-[10px] font-semibold text-lime-deep">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-signal" />
              HEALTHY
            </span>
          </div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Database
          </p>
          <p className="mt-1 text-[16px] font-medium text-ink">
            {sys?.database.engine || "SQLite"}
          </p>
          <p className="mt-0.5 font-mono text-[11.5px] text-ink-secondary">
            {sys?.counts.incidents ?? 0} incidents · {sys?.counts.knowledge_docs ?? 0} docs
          </p>
        </div>

        <div className="p-6 transition-colors hover:bg-surface">
          <div className="flex items-center justify-between mb-3">
            <Shield className="h-4 w-4 text-ink-secondary" />
            <span className="inline-flex items-center gap-1.5 rounded-[2px] bg-lime-wash border border-lime-mist px-2 py-0.5 font-mono text-[10px] font-semibold text-lime-deep">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-signal" />
              READY
            </span>
          </div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Index
          </p>
          <p className="mt-1 text-[16px] font-medium text-ink">
            {sys?.vector_index.engine || "Hybrid TF-IDF"}
          </p>
          <p className="mt-0.5 font-mono text-[11.5px] text-ink-secondary">
            {sys?.vector_index.documents ?? 0} docs · {sys?.vector_index.chunks ?? 0} chunks
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
        <div className="p-6 sm:p-8">
          <h2 className="text-[15px] font-medium text-ink mb-5">Profile</h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              profileMut.mutate();
            }}
            className="space-y-4 max-w-md"
          >
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                Email
              </label>
              <input
                disabled
                value={user?.email || ""}
                className="h-10 w-full rounded-[2px] border border-hairline bg-surface px-3 font-mono text-[12.5px] text-ink-muted"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                Full Name
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded-[2px] border border-hairline-strong bg-canvas px-3 text-[13px] text-ink focus:border-obsidian focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={profileMut.isPending}
                className="btn-lime-sheen inline-flex h-9 items-center gap-2 rounded-[2px] bg-lime-signal px-5 text-[12.5px] font-semibold text-obsidian hover:bg-lime-hover cursor-pointer"
              >
                {profileMut.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save
              </button>
              {profileMsg && (
                <span className="inline-flex items-center gap-1 text-[12px] text-lime-deep font-medium">
                  <Check className="h-3.5 w-3.5" /> {profileMsg}
                </span>
              )}
            </div>
          </form>
        </div>

        <div className="p-6 sm:p-8">
          <h2 className="text-[15px] font-medium text-ink mb-5">Password</h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              passwordMut.mutate();
            }}
            className="space-y-4 max-w-md"
          >
            {pwError && (
              <div className="rounded-[2px] border border-sev-critical-line bg-sev-critical-bg px-3 py-2 text-[12px] text-sev-critical">
                {pwError}
              </div>
            )}
            {pwMsg && (
              <div className="rounded-[2px] border border-lime-mist bg-lime-wash px-3 py-2 text-[12px] text-lime-deep">
                {pwMsg}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-10 w-full rounded-[2px] border border-hairline-strong bg-canvas px-3 text-[13px] focus:border-obsidian focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-10 w-full rounded-[2px] border border-hairline-strong bg-canvas px-3 text-[13px] focus:border-obsidian focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={passwordMut.isPending}
              className="inline-flex h-9 items-center gap-2 rounded-[2px] bg-obsidian px-5 text-[12.5px] font-medium text-white hover:bg-obsidian-soft transition-colors cursor-pointer"
            >
              {passwordMut.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Update Password
            </button>
          </form>
        </div>
      </section>
    </PageFade>
  );
}
