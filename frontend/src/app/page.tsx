"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/ui/brand-mark";
import { LimeGlassCascade } from "@/components/ui/lime-glass-cascade";
import { EditorialHeading } from "@/components/ui/motion-primitives";

export default function AuthPage() {
  const router = useRouter();
  const { user, loading, login, register } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password, fullName);
      }
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError("");
    setEmail("ops@sentinelops.io");
    setPassword("SentinelOps!2026");
    setSubmitting(true);
    try {
      await login("ops@sentinelops.io", "SentinelOps!2026");
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Loader2 className="h-5 w-5 animate-spin text-ink-muted" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="h-14 w-full bg-obsidian border-b border-obsidian-border px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandMark size={24} />
          <span className="text-[13px] font-semibold tracking-[-0.01em] text-white">
            SentinelOps
          </span>
        </div>
        <span className="inline-flex items-center gap-2 font-mono text-[11px] text-obsidian-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-lime-signal" />
          LIVE
        </span>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-3.5rem)]">
        {/* Left Hero — Text strictly on clean white left safe-zone */}
        <section className="relative lg:col-span-7 hero-lime-wash border-b lg:border-b-0 lg:border-r border-hairline overflow-hidden flex flex-col justify-between min-h-[340px] lg:min-h-full">
          <LimeGlassCascade className="absolute inset-0 h-full w-full" />

          <div className="relative z-10 p-8 sm:p-12 lg:p-16 max-w-md">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-lime-deep mb-4">
              Incident Platform
            </p>
            <EditorialHeading className="text-[46px] sm:text-[56px] lg:text-[64px] font-light leading-[1.03] tracking-[-0.035em] text-ink">
              SentinelOps
              <br />
              Command
            </EditorialHeading>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 p-8 sm:p-12 lg:p-16 pt-0 max-w-[300px]"
          >
            <p className="text-[13px] leading-relaxed text-ink-secondary">
              Real-time incident triage, service health monitoring, and root-cause diagnostics.
            </p>
          </motion.div>
        </section>

        {/* Right Crisp Auth Panel */}
        <section className="lg:col-span-5 bg-canvas flex items-center justify-center p-8 sm:p-12 lg:p-14">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-sm"
          >
            <div className="flex items-center justify-between gap-4 mb-9">
              <div className="inline-flex items-center gap-1.5">
                {(["login", "register"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMode(m);
                      setError("");
                    }}
                    className={cn(
                      "relative h-9 px-5 rounded-[2px] text-[12.5px] font-medium transition-colors cursor-pointer",
                      mode === m ? "text-white" : "bg-surface-muted text-ink-secondary hover:text-ink"
                    )}
                  >
                    {mode === m && (
                      <motion.span
                        layoutId="auth-mode-bg"
                        transition={{ type: "spring", stiffness: 450, damping: 36 }}
                        className="absolute inset-0 rounded-[2px] bg-obsidian"
                      />
                    )}
                    <span className="relative z-10">
                      {m === "login" ? "Sign In" : "Register"}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-hairline text-ink-secondary">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>

            <div className="mb-7">
              <h2 className="text-[24px] font-light tracking-[-0.025em] text-ink">
                {mode === "login" ? "Sign in" : "Create account"}
              </h2>
            </div>

            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mb-4 rounded-[2px] border border-sev-critical-line bg-sev-critical-bg px-3.5 py-2.5 text-[12.5px] text-sev-critical"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence initial={false}>
                {mode === "register" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-secondary mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Priya Nair"
                      className="h-11 w-full rounded-[2px] border border-hairline-strong bg-canvas px-3.5 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-obsidian focus:outline-none transition-colors"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-secondary mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ops@sentinelops.io"
                  className="h-11 w-full rounded-[2px] border border-hairline-strong bg-canvas px-3.5 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-obsidian focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-secondary mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="h-11 w-full rounded-[2px] border border-hairline-strong bg-canvas px-3.5 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-obsidian focus:outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-lime-sheen mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-[2px] bg-lime-signal text-[13.5px] font-semibold text-obsidian hover:bg-lime-hover disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {mode === "login" ? "Continue" : "Create Account"}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 border-t border-hairline pt-5 flex items-center justify-between gap-4">
              <div className="font-mono text-[11px] text-ink-muted truncate">
                ops@sentinelops.io
              </div>
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={submitting}
                className="h-8 shrink-0 rounded-[2px] border border-hairline-strong bg-surface px-3 text-[11.5px] font-medium text-ink hover:border-obsidian hover:bg-surface-muted transition-colors cursor-pointer"
              >
                Demo Sign In
              </button>
            </div>
          </motion.div>
        </section>
      </main>
    </div>
  );
}
