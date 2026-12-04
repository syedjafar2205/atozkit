"use client";

import { Star } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { getTool } from "@/data/catalog";
import { ToolCard } from "@/components/ToolCard";

export default function FavoritesPage() {
  const { favorites } = useWorkspace();
  const tools = favorites.map((s) => getTool(s)).filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Star className="w-6 h-6 text-[var(--accent-yellow)]" fill="currentColor" />
        <h1 className="font-black text-3xl uppercase tracking-tight">Favorites</h1>
      </div>

      {tools.length === 0 ? (
        <div className="brutal-card p-8 text-sm text-[var(--ink-muted)]">
          No starred tools yet. Click the star icon on any tool card or tool header to pin it here.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tools.map((t) => (t ? <ToolCard key={t.slug} tool={t} /> : null))}
        </div>
      )}
    </div>
  );
}
