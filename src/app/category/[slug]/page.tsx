"use client";

import React, { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Search, ArrowLeft } from "lucide-react";
import {
  getCategory,
  getToolsForCategory,
  CategoryId,
  InputKind,
} from "@/data/catalog";
import { ToolCard } from "@/components/ToolCard";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useWorkspace } from "@/context/WorkspaceContext";

type SortMode = "recommended" | "popular" | "recent" | "az";

export default function CategoryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug as CategoryId;
  const cat = getCategory(slug);
  const { recentTools } = useWorkspace();

  const [filterText, setFilterText] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("recommended");
  const [inputFilter, setInputFilter] = useState<InputKind | "All">("All");

  const categoryTools = useMemo(() => {
    if (!cat) return [];
    return getToolsForCategory(cat.id);
  }, [cat]);

  const inputCounts = useMemo(() => {
    const map = new Map<InputKind, number>();
    categoryTools.forEach((t) => {
      t.inputKinds.forEach((k) => map.set(k, (map.get(k) ?? 0) + 1));
    });
    return Array.from(map.entries());
  }, [categoryTools]);

  const displayed = useMemo(() => {
    let list = [...categoryTools];
    if (filterText.trim()) {
      const q = filterText.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.keywords.some((k) => k.toLowerCase().includes(q))
      );
    }
    if (inputFilter !== "All") {
      list = list.filter((t) => t.inputKinds.includes(inputFilter));
    }
    if (sortMode === "az") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortMode === "popular") {
      list.sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0));
    } else if (sortMode === "recent") {
      list.sort((a, b) => {
        const ia = recentTools.indexOf(a.slug);
        const ib = recentTools.indexOf(b.slug);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });
    }
    return list;
  }, [categoryTools, filterText, inputFilter, sortMode, recentTools]);

  if (!cat) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-black text-3xl uppercase">Category not found</h1>
        <Link href="/" className="inline-block px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold brutal-btn">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 mono-label text-[var(--ink-muted)] hover:text-[var(--ink)] mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Categories
        </Link>
        <div className="flex items-start gap-4">
          <div
            className="p-3 border-2 border-[var(--border-ink)] shrink-0"
            style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
          >
            <CategoryIcon category={cat.id} className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="mono-label text-[var(--ink-muted)]">{cat.order}</span>
              <h1 className="font-black text-3xl sm:text-4xl uppercase tracking-tight">
                {cat.name}
              </h1>
            </div>
            <p className="text-sm text-[var(--ink-muted)] mt-1">{cat.description}</p>
          </div>
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="brutal-card p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={`Filter ${categoryTools.length} ${cat.name} tools...`}
              className="w-full pl-9 pr-3 py-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] text-sm outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["recommended", "Recommended"],
                ["popular", "Popular"],
                ["recent", "Recently used"],
                ["az", "A–Z"],
              ] as [SortMode, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                onClick={() => setSortMode(mode)}
                className={`px-3 py-1.5 text-xs font-bold border-2 ${
                  sortMode === mode
                    ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                    : "bg-[var(--paper)] border-[var(--border-ink)] hover:bg-[var(--paper-3)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-ink)]/50">
          <button
            onClick={() => setInputFilter("All")}
            className={`mono-label px-2.5 py-1 border ${
              inputFilter === "All"
                ? "bg-[var(--ink)] text-[var(--paper)] border-[var(--border-ink)] font-bold"
                : "border-[var(--border-ink)] text-[var(--ink-muted)]"
            }`}
          >
            All ({categoryTools.length})
          </button>
          {inputCounts.map(([kind, count]) => (
            <button
              key={kind}
              onClick={() => setInputFilter(kind)}
              className={`mono-label px-2.5 py-1 border ${
                inputFilter === kind
                  ? "bg-[var(--ink)] text-[var(--paper)] border-[var(--border-ink)] font-bold"
                  : "border-[var(--border-ink)] text-[var(--ink-muted)]"
              }`}
            >
              Works with {kind} ({count})
            </button>
          ))}
        </div>
      </div>

      {/* Tool Grid */}
      {displayed.length === 0 ? (
        <div className="brutal-card p-10 text-center text-sm text-[var(--ink-muted)]">
          No tools match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayed.map((t) => (
            <ToolCard key={t.slug} tool={t} />
          ))}
        </div>
      )}
    </div>
  );
}
