"use client";

import Link from "next/link";
import { Star, ArrowUpRight } from "lucide-react";
import { ToolMeta, getCategory } from "@/data/catalog";
import { useWorkspace } from "@/context/WorkspaceContext";

export function ToolCard({ tool }: { tool: ToolMeta }) {
  const cat = getCategory(tool.category);
  const { isFavorite, toggleFavorite } = useWorkspace();
  const fav = isFavorite(tool.slug);

  return (
    <div className="brutal-card-sm p-3.5 flex flex-col justify-between gap-2.5 hover:border-[var(--border-strong)]">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          {cat && (
            <span
              className="mono-label px-2 py-0.5 rounded font-bold text-[10px]"
              style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
            >
              {cat.name}
            </span>
          )}
          <button
            onClick={(e) => {
              e.preventDefault();
              toggleFavorite(tool.slug);
            }}
            title={fav ? "Remove from favorites" : "Add to favorites"}
            className={`p-1 rounded hover:bg-[var(--paper-3)] ${
              fav ? "text-[var(--accent-yellow)]" : "text-[var(--ink-muted)]"
            }`}
          >
            <Star className="w-3.5 h-3.5" fill={fav ? "currentColor" : "none"} />
          </button>
        </div>

        <Link href={`/tools/${tool.slug}`} className="group block">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-[13px] leading-snug group-hover:text-[var(--accent-yellow)] transition-colors">
              {tool.name}
            </h3>
            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--ink-muted)] group-hover:text-[var(--accent-yellow)] shrink-0" />
          </div>
          <p className="text-xs text-[var(--ink-muted)] mt-1 line-clamp-2 leading-relaxed">
            {tool.description}
          </p>
        </Link>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-[var(--border-ink)]/60">
        <div className="flex flex-wrap gap-1">
          {tool.inputKinds.map((k) => (
            <span
              key={k}
              className="mono-label text-[9px] px-1.5 py-0.5 rounded bg-[var(--paper-3)] text-[var(--ink-muted)]"
            >
              {k}
            </span>
          ))}
        </div>
        <Link
          href={`/tools/${tool.slug}`}
          className="mono-label text-[10px] font-bold text-[var(--ink-muted)] hover:text-[var(--accent-yellow)]"
        >
          Open →
        </Link>
      </div>
    </div>
  );
}
