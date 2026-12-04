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
      {/* Colored Category Hero Banner */}
      <div
        className="relative overflow-hidden rounded-2xl border-2 border-[var(--border-ink)] p-6 sm:p-8"
        style={{
          backgroundColor: cat.badgeColor,
          color: cat.badgeText,
          boxShadow: "0 4px 0 0 var(--shadow-color)",
        }}
      >
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2">
            <span className="px-2 py-0.5 rounded border border-current/40 bg-white/60 text-[#111] font-mono text-[11px] font-bold">
              {cat.order}
            </span>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider opacity-80">
              Category
            </span>
          </div>
          <h1 className="font-black text-4xl sm:text-5xl uppercase tracking-tight leading-none">
            {cat.name} Tools
          </h1>
          <p className="text-sm sm:text-base font-medium opacity-90">{cat.description}</p>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <span className="px-3 py-1 rounded-md bg-[#111] text-white font-mono text-xs font-bold uppercase">
              {categoryTools.length} Tools
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wide opacity-85">
              <span className="w-2 h-2 rounded-full bg-[#111]" />
              Everything runs locally
            </span>
          </div>
        </div>
        <div className="pointer-events-none hidden sm:flex absolute right-6 top-1/2 -translate-y-1/2 opacity-15">
          <CategoryIcon category={cat.id} className="w-36 h-36" />
        </div>
      </div>

      {/* Featured Section */}
      {!filterText.trim() && inputFilter === "All" && categoryTools.length >= 2 && (
        <section className="space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="font-black text-base uppercase tracking-wider shrink-0">Featured</h2>
            <div className="h-[1.5px] flex-1 bg-[var(--border-ink)]/30" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categoryTools
              .filter((t) => t.popular)
              .concat(categoryTools.filter((t) => !t.popular))
              .slice(0, 2)
              .map((t) => (
                <Link
                  key={t.slug}
                  href={`/tools/${t.slug}`}
                  className="brutal-card overflow-hidden flex flex-col group hover:-translate-y-0.5 transition-transform"
                >
                  <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border-ink)]/20 bg-[var(--paper-2)]">
                    <span className="mono-label text-[10px] text-[var(--ink-muted)] uppercase">{cat.name}</span>
                    <span className="mono-label text-[10px] font-bold text-[var(--ink-muted)] uppercase">Featured</span>
                  </div>
                  <div
                    className="h-32 diagonal-stripes flex items-center justify-center border-b border-[var(--border-ink)]/20"
                    style={{ backgroundColor: `${cat.badgeColor}28` }}
                  >
                    <div className="px-4 py-3 rounded-xl bg-[var(--paper-2)] border-[1.5px] border-[var(--border-ink)] shadow-[0_3px_0_0_var(--shadow-color)] flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-lg border border-[var(--border-ink)] flex items-center justify-center"
                        style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
                      >
                        <CategoryIcon category={cat.id} className="w-4 h-4" />
                      </span>
                      <div className="text-left">
                        <div className="font-mono text-[10px] text-[var(--ink-muted)] uppercase">{t.inputKinds.join(" · ")}</div>
                        <div className="font-bold text-xs text-[var(--ink)]">{t.name}</div>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 flex items-start gap-3">
                    <span
                      className="w-8 h-8 rounded-lg border border-[var(--border-ink)] flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
                    >
                      <CategoryIcon category={cat.id} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-black text-base uppercase tracking-tight group-hover:underline">
                        {t.name}
                      </h3>
                      <p className="text-xs text-[var(--ink-muted)] mt-1 line-clamp-2">{t.description}</p>
                    </div>
                  </div>
                </Link>
              ))}
          </div>
        </section>
      )}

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
