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
      {/* RETRO NEO-BRUTAL HERO */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Headline + CTAs + Yellow Universal Dropzone */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 mono-label font-bold text-[var(--ink-muted)]">
              <span className="w-2.5 h-2.5 rounded-full border border-[var(--border-ink)] bg-[#8be26b]" />
              ATOZ KIT · RUNS IN YOUR BROWSER
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[1.5px] border-[var(--border-ink)] shadow-[0_2px_0_0_var(--shadow-color)] mono-label text-[10px] font-bold">
              {TOOLS.length}+ FREE TOOLS
            </span>
          </div>

          <h1 className="font-black text-4xl sm:text-5xl lg:text-[52px] uppercase leading-[0.96] tracking-tight">
            EVERYTHING
            <br />
            YOU NEED.
            <span className="mt-2 flex flex-wrap items-center gap-2.5 text-2xl sm:text-3xl">
              <span>RIGHT IN YOUR</span>
              <span className="inline-block px-2.5 py-0.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-2 border-[var(--border-ink)] shadow-[0_3px_0_0_var(--shadow-color)] -rotate-1">
                BROWSER.
              </span>
            </span>
          </h1>

          <p className="text-sm sm:text-base text-[var(--ink-muted)] max-w-xl leading-relaxed">
            Images. PDFs. Data. Code. Files.{" "}
            <strong className="text-[var(--ink)]">All processed directly inside your browser</strong>, your files never leave this device.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setCoffeeModalOpen(true)}
              className="px-4 py-2.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-sm brutal-btn inline-flex items-center gap-2"
            >
              <Coffee className="w-4 h-4" />
              Buy me a coffee
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="px-4 py-2.5 bg-[var(--paper-2)] font-bold text-sm brutal-btn inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              {t.exploreTools} {TOOLS.length} Tools
            </button>
          </div>

          {/* Yellow Diagonal-Striped Universal Dropzone */}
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
            className={`relative rounded-2xl border-2 border-[var(--border-ink)] bg-[#f5df78] text-[#111111] diagonal-stripes p-6 shadow-[0_5px_0_0_var(--shadow-color)] transition-transform ${
              dragging ? "scale-[1.01] ring-4 ring-[#111111]/20" : ""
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
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="w-14 h-14 rounded-xl bg-white border-2 border-[#111111] shadow-[0_3px_0_0_#111111] -rotate-3 flex items-center justify-center">
                <Upload className="w-6 h-6 text-[#111111]" />
              </div>
              <span className="px-2.5 py-1 rounded bg-white border-[1.5px] border-[#111111] font-mono text-[10px] font-bold uppercase tracking-wider">
                UNIVERSAL DROP
              </span>
            </div>
            <h2 className="font-black text-2xl sm:text-3xl uppercase tracking-tight">DROP ANYTHING</h2>
            <p className="text-sm font-medium text-[#27272a] mt-0.5">We&apos;ll figure out what it is.</p>
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg bg-[#111111] text-white font-bold text-xs border-[1.5px] border-[#111111] shadow-[0_2px_0_0_rgba(0,0,0,0.4)] hover:brightness-110 cursor-pointer"
              >
                Choose file
              </button>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border-[1.5px] border-[#111111] shadow-[0_2px_0_0_#111111] font-mono text-xs font-bold">
                Paste
                <kbd className="px-1 py-0.5 bg-[#f3f0e8] border border-[#111111] rounded text-[10px]">Ctrl</kbd>
                <kbd className="px-1 py-0.5 bg-[#f3f0e8] border border-[#111111] rounded text-[10px]">V</kbd>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wide ml-auto">
                <span className="w-2 h-2 rounded-full bg-[#16a34a] border border-[#111111]" />
                NOTHING LEAVES THIS DEVICE
              </span>
            </div>
          </div>

          {/* Editorial Stat Strip */}
          <div className="grid grid-cols-3 border-t-[1.5px] border-[var(--border-ink)] pt-4">
            <div className="pr-4 border-r border-[var(--border-ink)]/30">
              <div className="mono-label text-[10px] text-[var(--ink-muted)]">TOOLS</div>
              <div className="font-black text-2xl mt-0.5">{TOOLS.length}</div>
            </div>
            <div className="px-4 border-r border-[var(--border-ink)]/30">
              <div className="mono-label text-[10px] text-[var(--ink-muted)]">CATEGORIES</div>
              <div className="font-black text-2xl mt-0.5">{CATEGORIES.length}</div>
            </div>
            <div className="pl-4">
              <div className="mono-label text-[10px] text-[var(--ink-muted)]">UPLOADS</div>
              <div className="font-black text-2xl mt-0.5 text-[var(--accent-mint)]">0</div>
            </div>
          </div>
        </div>

        {/* Right Column: Bento Category Directory */}
        <div className="lg:col-span-6 space-y-3">
          <div className="brutal-card px-4 py-2.5 flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold">
              100% CLIENT-SIDE · <span className="text-[var(--ink-muted)] font-normal">Zero servers, works offline as a PWA</span>
            </span>
          </div>

          <div className="mono-label text-[10px] font-bold text-[var(--ink-muted)] pt-1">BROWSE CATEGORIES</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CATEGORIES.slice(0, 8).map((cat) => {
              const count = getToolsForCategory(cat.id).length;
              return (
                <Link
                  key={cat.id}
                  href={`/category/${cat.id}`}
                  className="brutal-card-sm p-3.5 flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-lg border-[1.5px] border-[var(--border-ink)] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
                    >
                      <CategoryIcon category={cat.id} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate group-hover:underline">{cat.name}</div>
                      <div className="mono-label text-[10px] text-[var(--ink-muted)]">{count} tools</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[var(--ink-muted)] group-hover:translate-x-0.5 transition-transform shrink-0" />
                </Link>
              );
            })}
          </div>

          <div className="rounded-xl border-2 border-[var(--border-ink)] bg-[#f5df78] text-[#111111] p-4 shadow-[0_3px_0_0_var(--shadow-color)] flex items-center justify-between gap-3">
            <div>
              <div className="mono-label text-[10px] font-bold opacity-80">CREATED &amp; DEVELOPED BY</div>
              <div className="font-black text-xl tracking-tight">@syed_Jafar</div>
              <div className="text-xs font-medium opacity-80 mt-0.5">All {TOOLS.length} tools free forever · No sign-up</div>
            </div>
            <button
              onClick={() => setCoffeeModalOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-[#111111] text-white font-bold text-xs shrink-0 cursor-pointer hover:brightness-110"
            >
              Support ♥
            </button>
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
