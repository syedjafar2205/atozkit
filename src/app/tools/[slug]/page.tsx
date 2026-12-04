"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Star, ArrowLeft, CheckCircle2 } from "lucide-react";
import { getTool, getCategory, getRelatedTools } from "@/data/catalog";
import { useWorkspace } from "@/context/WorkspaceContext";
import { CategoryIcon } from "@/components/CategoryIcon";
import { ToolCard } from "@/components/ToolCard";
import { DataToolRenderer } from "@/components/tools/DataTools";
import { ImageStudiosProRenderer } from "@/components/tools/ImageStudiosPro";
import { StudioProBatch2Renderer } from "@/components/tools/StudioProBatch2";
import { StudioProBatch3Renderer } from "@/components/tools/StudioProBatch3";
import { StudioProBatch4Renderer } from "@/components/tools/StudioProBatch4";
import { DeveloperToolRenderer } from "@/components/tools/DeveloperTools";
import { TextSecurityUtilityRenderer } from "@/components/tools/TextSecurityUtilityTools";
import { ImageDesignRenderer } from "@/components/tools/ImageDesignTools";
import { PdfFileMediaBusinessSocialRenderer } from "@/components/tools/PdfFileMediaBusinessSocialTools";
import { ExtraToolRenderer } from "@/components/tools/ExtraTools";
import { FilesParityRenderer } from "@/components/tools/FilesParityTools";
import { SocialParityRenderer } from "@/components/tools/SocialParityTools";
import { BusinessParityRenderer } from "@/components/tools/BusinessParityTools";
import { SecurityParityRenderer } from "@/components/tools/SecurityParityTools";
import { DataParityRenderer } from "@/components/tools/DataParityTools";
import { DesignParityRenderer } from "@/components/tools/DesignParityTools";
import { MediaParityRenderer } from "@/components/tools/MediaParityTools";
import { TextParityRenderer } from "@/components/tools/TextParityTools";
import { PdfParityRenderer } from "@/components/tools/PdfParityTools";
import { ImagesParityRenderer } from "@/components/tools/ImagesParityTools";
import { UtilitiesParityRenderer } from "@/components/tools/UtilitiesParityTools";
import { DeveloperParityRenderer } from "@/components/tools/DeveloperParityTools";

export default function ToolPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const tool = getTool(slug);
  const cat = tool ? getCategory(tool.category) : undefined;
  const {
    isFavorite,
    toggleFavorite,
    recordToolUse,
    recordFileUse,
    setLocalModalOpen,
    pendingFile,
    setPendingFile,
    pendingText,
    setPendingText,
    showToast,
  } = useWorkspace();

  const [status, setStatus] = useState("Ready · runs locally in your browser");
  const [handoffFile, setHandoffFile] = useState<File | null>(null);
  const [handoffText, setHandoffText] = useState<string | null>(null);

  useEffect(() => {
    if (!tool) return;
    recordToolUse(tool.slug);
    if (pendingFile) {
      setHandoffFile(pendingFile);
      recordFileUse(pendingFile, tool.slug);
      setPendingFile(null);
    }
    if (pendingText) {
      setHandoffText(pendingText);
      setPendingText(null);
    }
  }, [tool, recordToolUse, pendingFile, setPendingFile, pendingText, setPendingText, recordFileUse]);

  const handleStatus = useCallback((msg: string) => {
    setStatus(msg);
  }, []);

  if (!tool || !cat) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-black text-3xl uppercase">Tool not found</h1>
        <Link
          href="/"
          className="inline-block px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold brutal-btn"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const fav = isFavorite(tool.slug);
  const related = getRelatedTools(tool, 4);

  const rendererProps = {
    slug: tool.slug,
    onStatus: handleStatus,
    initialFile: handoffFile,
    initialText: handoffText,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-8">
      {/* Tool Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[var(--border-ink)] pb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Link
              href={`/category/${cat.id}`}
              className="inline-flex items-center gap-1.5 mono-label px-2 py-0.5 border border-[var(--border-ink)] font-bold"
              style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
            >
              <CategoryIcon category={cat.id} className="w-3 h-3" />
              {cat.name}
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 mono-label text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <ArrowLeft className="w-3 h-3" /> Home
            </Link>
          </div>
          <h1 className="font-black text-2xl sm:text-3xl uppercase tracking-tight">
            {tool.name}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1">{tool.description}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              toggleFavorite(tool.slug);
              showToast(fav ? `Removed ${tool.name} from favorites` : `Pinned ${tool.name} to favorites`);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--border-ink)] text-xs font-bold brutal-btn ${
              fav
                ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)]"
                : "bg-[var(--paper-2)]"
            }`}
          >
            <Star className="w-3.5 h-3.5" fill={fav ? "currentColor" : "none"} />
            {fav ? "Starred" : "Add to favorites"}
          </button>
          <button
            onClick={() => setLocalModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border-2 border-[var(--border-ink)] bg-[var(--accent-mint-bg)] text-[var(--accent-mint)] mono-label font-bold"
          >
            <span className="w-2 h-2 rounded-full bg-[var(--accent-mint)]" />
            LOCAL
          </button>
        </div>
      </div>

      {/* Live Tool Workspace */}
      <div>
        {ImageStudiosProRenderer(rendererProps) ||
          StudioProBatch2Renderer(rendererProps) ||
          StudioProBatch3Renderer(rendererProps) ||
          StudioProBatch4Renderer(rendererProps) ||
          DataToolRenderer(rendererProps) ||
          DeveloperToolRenderer(rendererProps) ||
          TextSecurityUtilityRenderer(rendererProps) ||
          ImageDesignRenderer(rendererProps) ||
          PdfFileMediaBusinessSocialRenderer(rendererProps) ||
          ExtraToolRenderer(rendererProps) ||
          FilesParityRenderer(rendererProps) ||
          SocialParityRenderer(rendererProps) ||
          BusinessParityRenderer(rendererProps) ||
          SecurityParityRenderer(rendererProps) ||
          DataParityRenderer(rendererProps) ||
          DesignParityRenderer(rendererProps) ||
          MediaParityRenderer(rendererProps) ||
          TextParityRenderer(rendererProps) ||
          PdfParityRenderer(rendererProps) ||
          ImagesParityRenderer(rendererProps) ||
          UtilitiesParityRenderer(rendererProps) ||
          DeveloperParityRenderer(rendererProps) || (
            <div className="brutal-card p-8 text-center text-sm text-[var(--ink-muted)]">
              Tool workspace unavailable.
            </div>
          )}
      </div>

      {/* Bottom Status Bar */}
      <div className="brutal-card-sm px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 mono-label text-[11px]">
        <span className="font-bold text-[var(--ink)]">{status}</span>
        <span className="text-[var(--accent-mint)]">
          Runs in this browser · nothing uploaded
        </span>
      </div>

      {/* Below-the-fold How-To & FAQ (AtoZ Kit Parity Guide) */}
      <section className="brutal-card p-6 md:p-8 space-y-6 mt-4">
        <div className="space-y-2">
          <div className="mono-label text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            {tool.category.toUpperCase()} TOOLS · FREE · NO UPLOAD · NO SIGN UP
          </div>
          <h2 className="font-black text-2xl md:text-3xl tracking-tight">
            How to use {tool.name} for free, with no upload
          </h2>
          <p className="text-sm text-[var(--ink-muted)] max-w-3xl">
            {tool.description} AtoZ Kit&apos;s {tool.name} is free and works in your browser: your files are processed on your device and never uploaded.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tool.howTo.slice(0, 3).map((step, i) => (
            <div key={i} className="brutal-card-sm p-4 bg-[var(--paper)] space-y-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border border-[var(--border-ink)] font-mono text-xs font-black">
                {i + 1}
              </span>
              <p className="text-sm leading-relaxed">{step}</p>
            </div>
          ))}
        </div>

        <div className="text-xs text-[var(--ink-muted)]">
          <span className="font-bold text-[var(--ink)]">Also useful for: </span>
          {tool.keywords.join(" · ")}
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[var(--accent-mint)] font-bold pt-1">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Free, with no sign-up or watermark
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Files never leave your device
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Works offline after the first visit
          </span>
        </div>

        <div className="pt-4 space-y-4">
          <h3 className="font-black text-lg uppercase tracking-tight">
            Frequently Asked Questions
          </h3>
          <div className="divide-y divide-[var(--border-ink)]/40 border-t border-[var(--border-ink)]/40">
            {tool.faq.map((item, i) => (
              <div key={i} className="py-4 space-y-1.5">
                <div className="font-bold text-sm">{item.q}</div>
                <div className="text-xs md:text-sm text-[var(--ink-muted)] leading-relaxed">{item.a}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Related Tools */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-black text-xl uppercase tracking-tight">Related Tools</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((rt) => (
              <ToolCard key={rt.slug} tool={rt} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
