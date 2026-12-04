"use client";

import Link from "next/link";
import { Clock } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getTool } from "@/data/catalog";
import { ToolCard } from "@/components/ToolCard";
import { formatBytes } from "@/lib/fileUtils";

export default function RecentPage() {
  const { recentTools, recentFiles } = useWorkspace();
  const tools = recentTools.map((s) => getTool(s)).filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <Clock className="w-6 h-6" />
        <h1 className="font-black text-3xl uppercase tracking-tight">Recent Activity</h1>
      </div>

      <section className="space-y-3">
        <h2 className="mono-label font-bold text-[var(--ink-muted)]">RECENT FILES</h2>
        {recentFiles.length === 0 ? (
          <div className="brutal-card p-6 text-sm text-[var(--ink-muted)]">
            No files opened yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentFiles.map((rf) => (
              <Link
                key={rf.id}
                href={`/tools/${rf.toolSlug}`}
                className="brutal-card-sm p-3.5 flex items-center justify-between hover:bg-[var(--paper-3)]"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{rf.name}</div>
                  <div className="mono-label text-[10px] text-[var(--ink-muted)] mt-0.5">
                    {formatBytes(rf.size)} · {rf.toolSlug}
                  </div>
                </div>
                <span className="mono-label text-[10px] font-bold">Open →</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="mono-label font-bold text-[var(--ink-muted)]">RECENTLY USED TOOLS</h2>
        {tools.length === 0 ? (
          <div className="brutal-card p-6 text-sm text-[var(--ink-muted)]">
            Open any tool to track it here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tools.map((t) => (t ? <ToolCard key={t.slug} tool={t} /> : null))}
          </div>
        )}
      </section>
    </div>
  );
}
