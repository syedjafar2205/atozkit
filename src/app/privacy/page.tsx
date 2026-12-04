"use client";

import { ShieldCheck } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <ShieldCheck className="w-7 h-7 text-[var(--accent-mint)]" />
        <h1 className="font-black text-3xl uppercase tracking-tight">Privacy & Local Execution</h1>
      </div>

      <div className="brutal-card p-6 space-y-4 text-sm leading-relaxed">
        <p>
          <strong>AtoZ Kit</strong> is engineered so that every tool runs entirely inside your web browser. There is no file upload endpoint, no cloud queue, and no account system.
        </p>
        <ul className="list-disc pl-5 space-y-2 text-[var(--ink-muted)]">
          <li><strong>Images & Video Frames:</strong> Processed via HTML5 Canvas and Blob APIs.</li>
          <li><strong>PDFs:</strong> Parsed, merged, split, rotated, and watermarked in memory using <code>pdf-lib</code>.</li>
          <li><strong>ZIP Archives:</strong> Inspected and created locally using <code>JSZip</code>.</li>
          <li><strong>Cryptography & Hashing:</strong> Computed via <code>window.crypto.subtle</code> and <code>crypto.getRandomValues</code>.</li>
          <li><strong>Audio:</strong> Decoded and trimmed locally using the browser&apos;s Web Audio API.</li>
          <li><strong>Workspace State:</strong> Favorites, theme preference, and recent items live strictly in <code>localStorage</code>.</li>
        </ul>
      </div>
    </div>
  );
}
