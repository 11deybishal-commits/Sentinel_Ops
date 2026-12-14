"use client";

import React, { useRef, useState } from "react";
import {
  FileText,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { cn, formatBytes, formatRelativeTime, SERVICE_OPTIONS } from "@/lib/utils";
import type { KnowledgeDocument } from "@/lib/types";
import { EditorialHeading, PageFade } from "@/components/ui/motion-primitives";
import { CategoryTag } from "@/components/ui/badges";
import { MarkdownView } from "@/components/ui/markdown-view";

export default function KnowledgePage() {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [semanticQuery, setSemanticQuery] = useState("");
  const [selectedDoc, setSelectedDoc] = useState<KnowledgeDocument | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [docCategory, setDocCategory] = useState("runbook");
  const [docService, setDocService] = useState("platform");
  const [content, setContent] = useState("");
  const [uploadMsg, setUploadMsg] = useState("");

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["knowledge", category, search],
    queryFn: () => api.listKnowledge({ category, search }),
  });

  const { data: semanticHits = [], isFetching: searching } = useQuery({
    queryKey: ["knowledge-search", semanticQuery],
    queryFn: () => api.searchKnowledge(semanticQuery),
    enabled: semanticQuery.trim().length > 2,
  });

  const activeDoc = selectedDoc || docs[0] || null;

  const createMut = useMutation({
    mutationFn: api.createKnowledge,
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
      setTitle("");
      setContent("");
      setCreateOpen(false);
      setSelectedDoc(doc);
    },
  });

  const uploadMut = useMutation({
    mutationFn: api.uploadKnowledge,
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
      setUploadMsg(`Indexed "${doc.title}"`);
      setSelectedDoc(doc);
      setTimeout(() => setUploadMsg(""), 4000);
    },
    onError: (err: Error) => {
      setUploadMsg(err.message || "Upload failed");
    },
  });

  const deleteMut = useMutation({
    mutationFn: api.deleteKnowledge,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
      if (selectedDoc?.id === id) setSelectedDoc(null);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", "runbook");
    fd.append("service", "platform");
    uploadMut.mutate(fd);
    e.target.value = "";
  };

  return (
    <PageFade className="divide-y divide-hairline">
      <section className="flex flex-wrap items-end justify-between gap-4 px-6 py-7 bg-canvas border-b border-hairline">
        <div>
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-lime-deep mb-2">
            {docs.length} indexed
          </p>
          <EditorialHeading className="text-[32px] font-light tracking-[-0.03em] text-ink">
            Knowledge
          </EditorialHeading>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".md,.txt,.log,.json,.csv,.yaml,.yml"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploadMut.isPending}
            className="inline-flex h-9 items-center gap-1.5 rounded-[2px] border border-hairline-strong bg-canvas px-4 text-[12.5px] font-medium text-ink hover:border-obsidian transition-colors cursor-pointer"
          >
            {uploadMut.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Upload
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="btn-lime-sheen inline-flex h-9 items-center gap-1.5 rounded-[2px] bg-lime-signal px-4 text-[12.5px] font-semibold text-obsidian hover:bg-lime-hover cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            New Document
          </button>
        </div>
      </section>

      {uploadMsg && (
        <div className="bg-lime-wash px-6 py-2 font-mono text-[11.5px] text-lime-deep">
          {uploadMsg}
        </div>
      )}

      <section className="px-6 py-3 bg-surface flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1">
            {(["all", "runbook", "sop", "postmortem", "log"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "h-8 px-3 rounded-[2px] text-[11.5px] font-medium capitalize transition-colors cursor-pointer",
                  category === cat
                    ? "bg-obsidian text-white"
                    : "bg-canvas border border-hairline text-ink-secondary hover:border-obsidian hover:text-ink"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted" />
              <input
                value={semanticQuery}
                onChange={(e) => setSemanticQuery(e.target.value)}
                placeholder="Semantic search..."
                className="h-8 w-56 rounded-[2px] border border-hairline-strong bg-canvas pl-8 pr-3 text-[12px] text-ink placeholder:text-ink-muted focus:border-obsidian focus:outline-none"
              />
            </div>
            {searching && <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-muted" />}
          </div>
        </div>

        {semanticQuery.trim().length > 2 && semanticHits.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {semanticHits.slice(0, 3).map((hit, idx) => (
              <div key={idx} className="rounded-[2px] border border-hairline bg-canvas p-3">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <CategoryTag category={hit.category} />
                  <span className="font-mono text-[10.5px] font-semibold text-lime-deep">
                    {Math.round(hit.score * 100)}%
                  </span>
                </div>
                <p className="text-[12.5px] font-medium text-ink truncate">{hit.title}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline min-h-[480px]">
        <div className="lg:col-span-5 flex flex-col">
          <div className="border-b border-hairline px-5 py-2.5 bg-canvas">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter titles..."
              className="h-7 w-full bg-transparent text-[12px] text-ink placeholder:text-ink-muted focus:outline-none"
            />
          </div>

          <div className="divide-y divide-hairline flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-8 text-center text-[12.5px] text-ink-muted">Loading...</div>
            ) : docs.length === 0 ? (
              <div className="p-8 text-center text-[12.5px] text-ink-muted">No documents.</div>
            ) : (
              docs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedDoc(doc)}
                  className={cn(
                    "row-accent flex w-full flex-col gap-1.5 px-5 py-4 text-left cursor-pointer",
                    activeDoc?.id === doc.id && "bg-lime-wash shadow-[inset_2px_0_0_#7DD900]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <CategoryTag category={doc.category} />
                    <span className="font-mono text-[10px] text-ink-muted">
                      {formatRelativeTime(doc.created_at)}
                    </span>
                  </div>
                  <p className="text-[13px] font-medium text-ink">{doc.title}</p>
                  <div className="flex items-center gap-2 font-mono text-[10.5px] text-ink-muted">
                    <span>{doc.service}</span>
                    <span>·</span>
                    <span>{formatBytes(doc.size_bytes)}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-canvas p-6 sm:p-8 flex flex-col">
          {activeDoc ? (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4 mb-5">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <CategoryTag category={activeDoc.category} />
                    <span className="font-mono text-[11px] text-ink-muted">
                      {activeDoc.service}
                    </span>
                  </div>
                  <h2 className="text-[22px] font-light tracking-[-0.02em] text-ink">
                    {activeDoc.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Delete "${activeDoc.title}"?`)) {
                      deleteMut.mutate(activeDoc.id);
                    }
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-sev-critical-line bg-sev-critical-bg text-sev-critical hover:bg-sev-critical hover:text-white transition-colors cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="overflow-y-auto">
                <MarkdownView content={activeDoc.content} />
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center py-12">
              <FileText className="h-5 w-5 text-ink-muted mb-2" />
              <p className="text-[13px] text-ink-muted">No document selected.</p>
            </div>
          )}
        </div>
      </section>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/55 backdrop-blur-[2px] p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[2px] border border-obsidian-border bg-canvas shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
              <h2 className="text-[17px] font-light text-ink">New Document</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-[2px] border border-hairline text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !content.trim()) return;
                createMut.mutate({
                  title: title.trim(),
                  category: docCategory,
                  service: docService,
                  content: content.trim(),
                });
              }}
              className="divide-y divide-hairline"
            >
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                    Title
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Runbook title"
                    className="h-10 w-full rounded-[2px] border border-hairline-strong px-3 text-[13px] focus:border-obsidian focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                      Category
                    </label>
                    <select
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value)}
                      className="h-10 w-full rounded-[2px] border border-hairline-strong bg-canvas px-2.5 text-[12.5px] focus:border-obsidian focus:outline-none"
                    >
                      <option value="runbook">Runbook</option>
                      <option value="sop">SOP</option>
                      <option value="postmortem">Postmortem</option>
                      <option value="log">Log</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                      Service
                    </label>
                    <select
                      value={docService}
                      onChange={(e) => setDocService(e.target.value)}
                      className="h-10 w-full rounded-[2px] border border-hairline-strong bg-canvas px-2.5 font-mono text-[12px] focus:border-obsidian focus:outline-none"
                    >
                      <option value="platform">platform</option>
                      {SERVICE_OPTIONS.map((svc) => (
                        <option key={svc} value={svc}>
                          {svc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-secondary mb-1.5">
                    Content
                  </label>
                  <textarea
                    required
                    rows={7}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="# Heading&#10;..."
                    className="w-full rounded-[2px] border border-hairline-strong px-3 py-2 font-mono text-[12px] leading-relaxed focus:border-obsidian focus:outline-none resize-none"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 bg-surface px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-9 rounded-[2px] border border-hairline-strong bg-canvas px-4 text-[12px] font-medium text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMut.isPending}
                  className="btn-lime-sheen h-9 rounded-[2px] bg-lime-signal px-5 text-[12px] font-semibold text-obsidian hover:bg-lime-hover cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageFade>
  );
}
