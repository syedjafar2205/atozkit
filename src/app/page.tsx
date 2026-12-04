"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Upload, ArrowRight, ShieldCheck, Star, Clock, Sparkles, Coffee } from "lucide-react";
import { CATEGORIES, TOOLS, getToolsForCategory, getTool, getCategory } from "@/data/catalog";
import { UI_STRINGS } from "@/data/i18n";
import { useWorkspace } from "@/context/WorkspaceContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { ToolCard } from "@/components/ToolCard";
import { detectBestToolForFile, formatBytes } from "@/lib/fileUtils";

export default function HomePage() {
  const router = useRouter();
  const { favorites, recentFiles, setPendingFile, setSearchOpen, setCoffeeModalOpen, lang } = useWorkspace();
  const t = UI_STRINGS[lang];
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileDrop = (file: File) => {
    const slug = detectBestToolForFile(file);
    setPendingFile(file);
    router.push(`/tools/${slug}`);
  };

  const quickActions = [
    "image-compress",
    "json-formatter",
    "pdf-merge",
    "regex-tester",
    "markdown-editor",
    "diff-checker",
    "jwt-decoder",
    "qr-generator",
    "password-generator",
    "color-tools",
    "zip-tool",
    "invoice-generator",
  ]
    .map((s) => getTool(s))
    .filter(Boolean);

  const mostUsed = TOOLS.filter((t) => t.mostUsedRank !== undefined).sort(
    (a, b) => (a.mostUsedRank ?? 99) - (b.mostUsedRank ?? 99)
  );

  const favoriteTools = favorites.map((s) => getTool(s)).filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-12">
      {/* HERO */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-ink)] bg-[var(--paper-2)] mono-label font-semibold">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-mint)]" />
              ATOZ KIT WORKBENCH · ZERO UPLOADS
            </span>
          </div>

          <h1 className="font-extrabold text-4xl sm:text-5xl lg:text-[clamp(38px,4.8vw,58px)] leading-[1.06] tracking-tight">
            {t.heroTitleA}{" "}
            <span className="bg-gradient-to-r from-[#f5c84c] via-[#ffa94d] to-[#4ade80] bg-clip-text text-transparent">
              {t.heroTitleB}
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[var(--ink-muted)] max-w-2xl leading-relaxed">
            {t.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() => setSearchOpen(true)}
              className="px-5 py-2.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-sm brutal-btn flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {t.exploreTools} {TOOLS.length} Tools
            </button>
            <Link
              href="/privacy"
              className="px-5 py-2.5 bg-[var(--paper-2)] font-semibold text-sm brutal-btn"
            >
              {t.privacyArch}
            </Link>
            <button
              onClick={() => setCoffeeModalOpen(true)}
              className="px-4 py-2.5 bg-[var(--paper-2)] font-semibold text-sm brutal-btn inline-flex items-center gap-2"
            >
              <Coffee className="w-4 h-4 text-[var(--accent-yellow)]" />
              Buy me a coffee
            </button>
          </div>

          {/* Summary Counters */}
          <div className="grid grid-cols-3 gap-3 pt-2 max-w-md">
            <div className="brutal-card-sm p-3.5">
              <div className="mono-label text-[var(--ink-muted)]">Tools</div>
              <div className="font-extrabold text-2xl mt-0.5">{TOOLS.length}</div>
            </div>
            <div className="brutal-card-sm p-3.5">
              <div className="mono-label text-[var(--ink-muted)]">Categories</div>
              <div className="font-extrabold text-2xl mt-0.5">{CATEGORIES.length}</div>
            </div>
            <div className="brutal-card-sm p-3.5">
              <div className="mono-label text-[var(--ink-muted)]">Server Uploads</div>
              <div className="font-extrabold text-2xl mt-0.5 text-[var(--accent-mint)]">0</div>
            </div>
          </div>
        </div>

        {/* SMART DROPZONE */}
        <div className="lg:col-span-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileDrop(file);
            }}
            className={`brutal-card striped-drop p-6 sm:p-8 flex flex-col items-center justify-center text-center min-h-[300px] transition-all ${
              dragging ? "ring-4 ring-[var(--accent-yellow)]/40 scale-[1.01]" : ""
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileDrop(file);
                e.target.value = "";
              }}
            />
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-yellow)]/15 text-[var(--accent-yellow)] border border-[var(--border-strong)]/40 flex items-center justify-center mb-4">
              <Upload className="w-6 h-6" />
            </div>
            <div className="font-bold text-lg tracking-tight">Smart File Dropzone</div>
            <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1 max-w-xs">
              Drop any image, PDF, JSON, CSV, ZIP, audio, or video — AtoZ Kit auto-opens the matching tool.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
              >
                Choose file
              </button>
              <span className="px-3 py-2 rounded-lg bg-[var(--paper-2)] border border-[var(--border-ink)] mono-label">
                Paste Ctrl V
              </span>
            </div>
            <div className="mt-5 inline-flex items-center gap-1.5 mono-label text-[10px] text-[var(--accent-mint)] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-mint)]" />
              Processed 100% in-browser
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="mono-label font-bold text-[var(--ink-muted)]">QUICK LAUNCH</h2>
          <button
            onClick={() => setSearchOpen(true)}
            className="mono-label text-xs hover:underline text-[var(--accent-yellow)]"
          >
            Search all (Ctrl K) →
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((t) =>
            t ? (
              <Link
                key={t.slug}
                href={`/tools/${t.slug}`}
                className="px-3.5 py-1.5 rounded-full bg-[var(--paper-2)] border border-[var(--border-ink)] text-xs font-semibold hover:border-[var(--border-strong)] hover:text-[var(--accent-yellow)] transition-colors"
              >
                {t.name}
              </Link>
            ) : null
          )}
        </div>
      </section>

      {/* YOUR WORKSPACE */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="brutal-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Clock className="w-4 h-4 text-[var(--accent-yellow)]" />
              Recent Files
            </div>
            <Link href="/recent" className="mono-label text-[10px] hover:underline">
              View all →
            </Link>
          </div>
          {recentFiles.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-4">
              No recent files yet. Drop or open any file in a tool and it will appear here locally.
            </p>
          ) : (
            <div className="space-y-2">
              {recentFiles.slice(0, 4).map((rf) => (
                <Link
                  key={rf.id}
                  href={`/tools/${rf.toolSlug}`}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)] hover:border-[var(--border-strong)] text-xs"
                >
                  <span className="font-semibold truncate">{rf.name}</span>
                  <span className="mono-label text-[10px] text-[var(--ink-muted)] shrink-0 ml-2">
                    {formatBytes(rf.size)} · {rf.toolSlug}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="brutal-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Star className="w-4 h-4 text-[var(--accent-yellow)]" />
              Pinned Tools
            </div>
            <Link href="/favorites" className="mono-label text-[10px] hover:underline">
              Manage →
            </Link>
          </div>
          {favoriteTools.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-4">
              Star any tool to pin it here for one-click access.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {favoriteTools.slice(0, 6).map((t) =>
                t ? (
                  <Link
                    key={t.slug}
                    href={`/tools/${t.slug}`}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)] hover:border-[var(--border-strong)] text-xs font-semibold"
                  >
                    <span className="truncate">{t.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 text-[var(--ink-muted)]" />
                  </Link>
                ) : null
              )}
            </div>
          )}
        </div>
      </section>

      {/* MOST USED */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-2xl tracking-tight">Popular Tools</h2>
          <span className="mono-label text-[var(--ink-muted)]">Top {mostUsed.length} tools</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {mostUsed.map((tool, i) => {
            const cat = getCategory(tool.category);
            return (
              <Link
                key={tool.slug}
                href={`/tools/${tool.slug}`}
                className="brutal-card-sm p-3.5 flex items-start gap-3 hover:border-[var(--border-strong)] transition-colors"
              >
                <span className="mono-label text-xs font-bold text-[var(--ink-muted)] pt-0.5">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm truncate">{tool.name}</div>
                  {cat && (
                    <span
                      className="inline-block mt-1 mono-label text-[9px] px-1.5 py-0.5 rounded font-bold"
                      style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
                    >
                      {cat.name}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* BROWSE CATEGORIES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-2xl tracking-tight">
            All {CATEGORIES.length} Categories
          </h2>
          <span className="mono-label text-[var(--ink-muted)]">{TOOLS.length} tools total</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {CATEGORIES.map((cat) => {
            const count = getToolsForCategory(cat.id).length;
            return (
              <Link
                key={cat.id}
                href={`/category/${cat.id}`}
                className="brutal-card p-4 flex flex-col justify-between gap-3 hover:border-[var(--border-strong)] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="p-2 rounded-lg"
                    style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
                  >
                    <CategoryIcon category={cat.id} className="w-4 h-4" />
                  </span>
                  <span className="mono-label text-xs font-bold text-[var(--ink-muted)]">
                    {count} tools
                  </span>
                </div>
                <div>
                  <div className="font-bold text-base">{cat.name}</div>
                  <p className="text-xs text-[var(--ink-muted)] mt-1 line-clamp-2">
                    {cat.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* NUMBERED CATEGORY SHOWCASES */}
      <section className="space-y-10">
        {CATEGORIES.map((cat) => {
          const catTools = getToolsForCategory(cat.id).slice(0, 4);
          return (
            <div key={cat.id} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-ink)] pb-2.5">
                <div className="flex items-center gap-3">
                  <span
                    className="mono-label px-2 py-0.5 rounded font-bold"
                    style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
                  >
                    {cat.order}
                  </span>
                  <h3 className="font-extrabold text-xl tracking-tight">{cat.name}</h3>
                </div>
                <Link
                  href={`/category/${cat.id}`}
                  className="mono-label text-xs font-bold hover:underline text-[var(--accent-yellow)]"
                >
                  View all ({getToolsForCategory(cat.id).length}) →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {catTools.map((t) => (
                  <ToolCard key={t.slug} tool={t} />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* SECURITY BANNER */}
      <section className="brutal-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-[var(--accent-mint-bg)] border border-[var(--accent-mint)]/30 text-[var(--accent-mint)]">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h2 className="font-extrabold text-xl tracking-tight">
              Your files stay on your device.
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1 max-w-xl">
              Zero server uploads. Zero accounts. Every image, PDF, CSV, hash, and audio clip is processed locally inside your browser tab.
            </p>
          </div>
        </div>
        <Link
          href="/privacy"
          className="px-4 py-2 bg-[var(--paper-3)] font-semibold text-xs brutal-btn shrink-0"
        >
          Read privacy architecture →
        </Link>
      </section>
    </div>
  );
}
