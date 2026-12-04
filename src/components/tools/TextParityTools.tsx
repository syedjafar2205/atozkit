"use client";

import React, { useMemo, useState } from "react";
import type { ToolProps } from "./DataTools";
import { Copy, Download, Upload } from "lucide-react";

const TEXT_KIND: Record<string, "stats" | "transform" | "case" | "diff" | "markdown" | "ascii" | "pdf2text"> = {
  "text-analyzer": "stats",
  "character-counter": "stats",
  "reading-time": "stats",
  "sentence-counter": "stats",
  "paragraph-counter": "stats",
  "line-counter": "stats",
  "duplicate-word-finder": "stats",
  "repeated-phrase-finder": "stats",
  "remove-duplicate-lines": "transform",
  "sort-lines": "transform",
  "reverse-lines": "transform",
  "remove-empty-lines": "transform",
  "shuffle-lines": "transform",
  "line-numbers": "transform",
  "trim-whitespace": "transform",
  "remove-extra-spaces": "transform",
  "strip-html-tags": "transform",
  "smart-quotes": "transform",
  "whitespace-visualizer": "transform",
  "extract-urls": "transform",
  "extract-emails": "transform",
  "extract-numbers": "transform",
  "extract-phone-numbers": "transform",
  "fancy-to-plain-text": "transform",
  "unicode-inspector": "transform",
  "case-converter": "case",
  "camel-case": "case",
  "pascal-case": "case",
  "snake-case": "case",
  "kebab-case": "case",
  "constant-case": "case",
  "dot-case": "case",
  "path-case": "case",
  "lowercase": "case",
  "uppercase": "case",
  "title-case": "case",
  "sentence-case": "case",
  "text-diff": "diff",
  "markdown-diff": "diff",
  "find-replace": "diff",
  "markdown-preview": "markdown",
  "markdown-to-html": "markdown",
  "html-to-markdown": "markdown",
  "markdown-toc": "markdown",
  "markdown-link-extractor": "markdown",
  "markdown-formatter": "markdown",
  "text-to-pdf": "markdown",
  "markdown-to-pdf": "markdown",
  "image-to-ascii": "ascii",
  "pdf-to-text": "pdf2text",
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Clean pure-JS PDF writer for plain text / markdown lines (Helvetica, US Letter 612x792)
function buildSimpleTextPdf(text: string): Blob {
  const clean = text.replace(/\r\n/g, "\n").replace(/[^\x20-\x7E\n]/g, "?");
  const rawLines = clean.split("\n");
  const wrapped: string[] = [];
  for (const line of rawLines) {
    if (line.length <= 85) wrapped.push(line);
    else {
      for (let i = 0; i < line.length; i += 85) wrapped.push(line.slice(i, i + 85));
    }
  }
  const linesPerPage = 46;
  const pages: string[][] = [];
  for (let i = 0; i < Math.max(1, wrapped.length); i += linesPerPage) {
    pages.push(wrapped.slice(i, i + linesPerPage));
  }

  const objects: string[] = [];
  const addObj = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const fontId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const pageIds: number[] = [];
  const pagesObjPlaceholderIndex = objects.length;
  objects.push(""); // placeholder for /Pages

  for (const pageLines of pages) {
    const streamLines = ["BT", "/F1 11 Tf", "50 742 Td", "15 TL"];
    for (const l of pageLines) {
      const esc = l.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
      streamLines.push(`(${esc}) Tj T*`);
    }
    streamLines.push("ET");
    const stream = streamLines.join("\n");
    const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesObjPlaceholderIndex + 1} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[pagesObjPlaceholderIndex] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesObjPlaceholderIndex + 1} 0 R >>`);

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-./\\]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function TextStatsTool({ slug, onStatus, initialText }: ToolProps) {
  const [text, setText] = useState(
    initialText ||
      "AtoZ Kit runs every text tool locally in your browser.\n\nNo uploads, no tracking, just instant client-side processing. Browser tools should be fast and private."
  );

  const stats = useMemo(() => {
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, "").length;
    const words = text.trim() ? text.trim().split(/\s+/) : [];
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    const lines = text ? text.split(/\r?\n/) : [];
    const readMin = Math.max(1, Math.ceil(words.length / 225));
    const speakMin = Math.max(1, Math.ceil(words.length / 130));

    const freq = new Map<string, number>();
    for (const w of words) {
      const clean = w.toLowerCase().replace(/[^a-z0-9']/g, "");
      if (clean) freq.set(clean, (freq.get(clean) || 0) + 1);
    }
    const duplicates = [...freq.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]);

    const phrases = new Map<string, number>();
    const cleanWords = words.map((w) => w.toLowerCase().replace(/[^a-z0-9']/g, "")).filter(Boolean);
    for (let i = 0; i < cleanWords.length - 1; i++) {
      const bg = `${cleanWords[i]} ${cleanWords[i + 1]}`;
      phrases.set(bg, (phrases.get(bg) || 0) + 1);
    }
    const repeatedPhrases = [...phrases.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]);

    return { chars, charsNoSpace, wordCount: words.length, sentences: sentences.length, paragraphs: paragraphs.length, lines: lines.length, readMin, speakMin, duplicates, repeatedPhrases };
  }, [text]);

  return (
    <div className="space-y-4">
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onStatus(`${e.target.value.length} chars`);
        }}
        rows={8}
        className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-sm"
        placeholder="Paste or type text here…"
      />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          ["Words", stats.wordCount],
          ["Characters", stats.chars],
          ["No Spaces", stats.charsNoSpace],
          ["Sentences", stats.sentences],
          ["Paragraphs", stats.paragraphs],
          ["Lines", stats.lines],
          ["Read Time", `~${stats.readMin} min`],
          ["Speak Time", `~${stats.speakMin} min`],
        ].map(([label, val]) => (
          <div key={String(label)} className="p-3 rounded-xl border border-border bg-surface-2">
            <div className="text-[11px] uppercase tracking-wider text-muted">{label}</div>
            <div className="text-xl font-bold font-mono mt-0.5">{val}</div>
          </div>
        ))}
      </div>
      {(slug === "duplicate-word-finder" || slug === "text-analyzer") && stats.duplicates.length > 0 && (
        <div className="p-4 rounded-xl border border-border bg-surface-2 space-y-2">
          <div className="text-xs font-bold uppercase">Repeated Words</div>
          <div className="flex flex-wrap gap-2">
            {stats.duplicates.slice(0, 20).map(([w, c]) => (
              <span key={w} className="px-2.5 py-1 rounded-md border border-border bg-surface text-xs font-mono">
                {w} × {c}
              </span>
            ))}
          </div>
        </div>
      )}
      {slug === "repeated-phrase-finder" && (
        <div className="p-4 rounded-xl border border-border bg-surface-2 space-y-2">
          <div className="text-xs font-bold uppercase">Repeated 2-Word Phrases</div>
          {stats.repeatedPhrases.length === 0 ? (
            <p className="text-xs text-muted">No repeated 2-word phrases detected yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {stats.repeatedPhrases.slice(0, 20).map(([p, c]) => (
                <span key={p} className="px-2.5 py-1 rounded-md border border-border bg-surface text-xs font-mono">
                  &ldquo;{p}&rdquo; × {c}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TextTransformTool({ slug, onStatus, initialText }: ToolProps) {
  const [input, setInput] = useState(
    initialText ||
      "  Hello   world!  \nContact support@atozkit.app or visit https://atozkit-seven.vercel.app\nCall +1 (555) 234-5678 · Order #4209\n  Hello   world!  "
  );
  const [sortDesc, setSortDesc] = useState(false);

  const output = useMemo(() => {
    const lines = input.split(/\r?\n/);
    switch (slug) {
      case "remove-duplicate-lines":
        return [...new Set(lines)].join("\n");
      case "sort-lines":
        return [...lines].sort((a, b) => (sortDesc ? b.localeCompare(a) : a.localeCompare(b))).join("\n");
      case "reverse-lines":
        return [...lines].reverse().join("\n");
      case "remove-empty-lines":
        return lines.filter((l) => l.trim().length > 0).join("\n");
      case "shuffle-lines": {
        const arr = [...lines];
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr.join("\n");
      }
      case "line-numbers":
        return lines.map((l, i) => `${String(i + 1).padStart(3, " ")} | ${l}`).join("\n");
      case "trim-whitespace":
        return lines.map((l) => l.trim()).join("\n");
      case "remove-extra-spaces":
        return input.replace(/[^\S\r\n]+/g, " ").replace(/^ +| +$/gm, "");
      case "strip-html-tags":
        return input.replace(/<[^>]+>/g, "");
      case "smart-quotes":
        return input
          .replace(/(^|[-\u2014\s(\["])'/g, "$1\u2018")
          .replace(/'/g, "\u2019")
          .replace(/(^|[-\u2014\s(\[])"/g, "$1\u201C")
          .replace(/"/g, "\u201D")
          .replace(/--/g, "\u2014");
      case "whitespace-visualizer":
        return input.replace(/ /g, "·").replace(/\t/g, "→   ").replace(/\n/g, "↵\n");
      case "extract-urls":
        return (input.match(/https?:\/\/[^\s"'<>]+/gi) || []).join("\n");
      case "extract-emails":
        return (input.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).join("\n");
      case "extract-numbers":
        return (input.match(/-?\d+(?:\.\d+)?/g) || []).join("\n");
      case "extract-phone-numbers":
        return (input.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g) || []).join("\n");
      case "fancy-to-plain-text":
        return input.normalize("NFKC");
      case "unicode-inspector":
        return [...input]
          .slice(0, 200)
          .map((ch) => {
            const cp = ch.codePointAt(0) || 0;
            return `${ch === "\n" ? "\\n" : ch}\tU+${cp.toString(16).toUpperCase().padStart(4, "0")}\tDEC ${cp}`;
          })
          .join("\n");
      default:
        return input;
    }
  }, [input, slug, sortDesc]);

  return (
    <div className="space-y-4">
      {slug === "sort-lines" && (
        <label className="inline-flex items-center gap-2 text-xs font-semibold">
          <input type="checkbox" checked={sortDesc} onChange={(e) => setSortDesc(e.target.checked)} />
          Reverse (Z → A)
        </label>
      )}
      <div className="grid md:grid-cols-2 gap-4">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={10} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
        <textarea value={output} readOnly rows={10} className="w-full p-3 rounded-xl border border-border bg-surface-2 font-mono text-xs" />
      </div>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(output);
          onStatus("Copied output");
        }}
        className="btn-primary flex items-center gap-2"
      >
        <Copy className="w-4 h-4" /> Copy Output
      </button>
    </div>
  );
}

function CaseConverterTool({ slug, onStatus, initialText }: ToolProps) {
  const [input, setInput] = useState(initialText || "hello world from atoz kit");

  const convert = (mode: string, txt: string): string => {
    const words = splitWords(txt);
    const cap = (w: string) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : "");
    switch (mode) {
      case "camel-case":
        return words.map((w, i) => (i === 0 ? w.toLowerCase() : cap(w))).join("");
      case "pascal-case":
        return words.map(cap).join("");
      case "snake-case":
        return words.map((w) => w.toLowerCase()).join("_");
      case "kebab-case":
        return words.map((w) => w.toLowerCase()).join("-");
      case "constant-case":
        return words.map((w) => w.toUpperCase()).join("_");
      case "dot-case":
        return words.map((w) => w.toLowerCase()).join(".");
      case "path-case":
        return words.map((w) => w.toLowerCase()).join("/");
      case "lowercase":
        return txt.toLowerCase();
      case "uppercase":
        return txt.toUpperCase();
      case "title-case":
        return words.map(cap).join(" ");
      case "sentence-case":
        return txt.toLowerCase().replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (m) => m.toUpperCase());
      default:
        return words.map(cap).join(" ");
    }
  };

  const modes = [
    ["camelCase", "camel-case"],
    ["PascalCase", "pascal-case"],
    ["snake_case", "snake-case"],
    ["kebab-case", "kebab-case"],
    ["CONSTANT_CASE", "constant-case"],
    ["dot.case", "dot-case"],
    ["path/case", "path-case"],
    ["lowercase", "lowercase"],
    ["UPPERCASE", "uppercase"],
    ["Title Case", "title-case"],
    ["Sentence case", "sentence-case"],
  ];

  const primaryOut = slug === "case-converter" ? convert("title-case", input) : convert(slug, input);

  return (
    <div className="space-y-4">
      <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={4} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-sm" />
      {slug !== "case-converter" ? (
        <div className="p-4 rounded-xl border border-border bg-surface-2 flex items-center justify-between gap-3">
          <code className="font-mono text-sm break-all">{primaryOut}</code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(primaryOut);
              onStatus("Copied converted text");
            }}
            className="btn-primary shrink-0"
          >
            Copy
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {modes.map(([label, m]) => {
            const val = convert(m, input);
            return (
              <div key={m} className="p-3 rounded-xl border border-border bg-surface-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-muted">{label}</div>
                  <div className="font-mono text-xs truncate">{val}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(val);
                    onStatus(`Copied ${label}`);
                  }}
                  className="btn-secondary text-xs shrink-0"
                >
                  Copy
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DiffAndReplaceTool({ slug, onStatus }: ToolProps) {
  const [left, setLeft] = useState("line one\nline two\nline three");
  const [right, setRight] = useState("line one\nline two updated\nline four");
  const [findStr, setFindStr] = useState("line");
  const [replaceStr, setReplaceStr] = useState("row");
  const [useRegex, setUseRegex] = useState(false);

  if (slug === "find-replace") {
    let replaced = left;
    let count = 0;
    try {
      const re = new RegExp(useRegex ? findStr : findStr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
      const matches = left.match(re);
      count = matches ? matches.length : 0;
      replaced = findStr ? left.replace(re, replaceStr) : left;
    } catch {}
    return (
      <div className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <input value={findStr} onChange={(e) => setFindStr(e.target.value)} placeholder="Find…" className="px-3 py-2 rounded-lg border border-border bg-surface font-mono text-sm" />
          <input value={replaceStr} onChange={(e) => setReplaceStr(e.target.value)} placeholder="Replace with…" className="px-3 py-2 rounded-lg border border-border bg-surface font-mono text-sm" />
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} />
            Regex ({count} matches)
          </label>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <textarea value={left} onChange={(e) => setLeft(e.target.value)} rows={8} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
          <textarea value={replaced} readOnly rows={8} className="w-full p-3 rounded-xl border border-border bg-surface-2 font-mono text-xs" />
        </div>
        <button type="button" onClick={() => { navigator.clipboard.writeText(replaced); onStatus(`Replaced ${count} matches`); }} className="btn-primary">
          Copy Result
        </button>
      </div>
    );
  }

  const aLines = left.split(/\r?\n/);
  const bLines = right.split(/\r?\n/);
  // LCS line diff so insertions/deletions stay aligned
  const m = aLines.length, n = bLines.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = aLines[i] === bLines[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const diffRows: { type: "same" | "del" | "add"; line: string }[] = [];
  let i = 0, j = 0;
  while (i < m && j < n) {
    if (aLines[i] === bLines[j]) { diffRows.push({ type: "same", line: aLines[i++] }); j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) diffRows.push({ type: "del", line: aLines[i++] });
    else diffRows.push({ type: "add", line: bLines[j++] });
  }
  while (i < m) diffRows.push({ type: "del", line: aLines[i++] });
  while (j < n) diffRows.push({ type: "add", line: bLines[j++] });

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <textarea value={left} onChange={(e) => setLeft(e.target.value)} rows={7} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
        <textarea value={right} onChange={(e) => setRight(e.target.value)} rows={7} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
      </div>
      <div className="rounded-xl border border-border overflow-hidden font-mono text-xs">
        {diffRows.map((r, idx) => (
          <div
            key={idx}
            className={`px-3 py-1 ${
              r.type === "del"
                ? "bg-red-500/15 text-red-500"
                : r.type === "add"
                ? "bg-emerald-500/15 text-emerald-500"
                : "bg-surface text-muted"
            }`}
          >
            {r.type === "del" ? "- " : r.type === "add" ? "+ " : "  "}
            {r.line}
          </div>
        ))}
      </div>
    </div>
  );
}

function MarkdownSuiteTool({ slug, onStatus, initialText }: ToolProps) {
  const [input, setInput] = useState(
    initialText ||
      (slug === "html-to-markdown"
        ? "<h1>AtoZ Kit</h1><p>Fast <strong>private</strong> tools. Visit <a href=\"https://atozkit-seven.vercel.app\">AtoZ Kit</a>.</p>"
        : "# AtoZ Kit\n\n## Features\n\n- **100% Client-Side** processing\n- Works offline as a [PWA](https://atozkit-seven.vercel.app)\n\n### Usage\n\nPaste Markdown and convert instantly.")
  );

  const output = useMemo(() => {
    if (slug === "html-to-markdown") {
      return input
        .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n\n")
        .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n\n")
        .replace(/<h3[^>]*>(.*?)<\/h3>/gi, "### $1\n\n")
        .replace(/<(?:strong|b)[^>]*>(.*?)<\/(?:strong|b)>/gi, "**$1**")
        .replace(/<(?:em|i)[^>]*>(.*?)<\/(?:em|i)>/gi, "*$1*")
        .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, "[$2]($1)")
        .replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n")
        .replace(/<p[^>]*>(.*?)<\/p>/gi, "$1\n\n")
        .replace(/<[^>]+>/g, "")
        .trim();
    }
    if (slug === "markdown-toc") {
      return input
        .split(/\r?\n/)
        .map((l) => l.match(/^(#{1,6})\s+(.+)$/))
        .filter((m): m is RegExpMatchArray => Boolean(m))
        .map((m) => {
          const indent = "  ".repeat(m[1].length - 1);
          const anchor = m[2].toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
          return `${indent}- [${m[2]}](#${anchor})`;
        })
        .join("\n");
    }
    if (slug === "markdown-link-extractor") {
      return [...input.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)]+|#[^)]+)\)/g)].map((m) => `${m[1]} -> ${m[2]}`).join("\n");
    }
    if (slug === "markdown-formatter") {
      return input
        .split(/\r?\n/)
        .map((l) => l.replace(/^(#{1,6})([^\s#])/, "$1 $2").trimEnd())
        .join("\n")
        .replace(/\n{3,}/g, "\n\n");
    }
    // markdown-to-html / markdown-preview
    return input
      .replace(/^### (.+)$/gm, "<h3>$1</h3>")
      .replace(/^## (.+)$/gm, "<h2>$1</h2>")
      .replace(/^# (.+)$/gm, "<h1>$1</h1>")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="underline text-accent">$1</a>')
      .replace(/^- (.+)$/gm, "<li>$1</li>")
      .replace(/\n\n/g, "<br/><br/>");
  }, [input, slug]);

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={10} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
        {slug === "markdown-preview" ? (
          <div className="p-4 rounded-xl border border-border bg-surface-2 prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: output }} />
        ) : (
          <textarea value={output} readOnly rows={10} className="w-full p-3 rounded-xl border border-border bg-surface-2 font-mono text-xs" />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {(slug === "text-to-pdf" || slug === "markdown-to-pdf") && (
          <button
            type="button"
            onClick={() => {
              const blob = buildSimpleTextPdf(input);
              downloadBlob(blob, `${slug}.pdf`);
              onStatus(`Exported ${slug}.pdf`);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> Download PDF
          </button>
        )}
        <button type="button" onClick={() => { navigator.clipboard.writeText(output); onStatus("Copied output"); }} className="btn-secondary flex items-center gap-2">
          <Copy className="w-4 h-4" /> Copy Output
        </button>
      </div>
    </div>
  );
}

function ImageToAsciiTool({ onStatus }: ToolProps) {
  const [ascii, setAscii] = useState("");
  const [cols, setCols] = useState(80);
  const [file, setFile] = useState<File | null>(null);

  const renderAscii = async (f: File, widthCols: number) => {
    const bmp = await createImageBitmap(f);
    const rows = Math.max(8, Math.round((bmp.height / bmp.width) * widthCols * 0.5));
    const canvas = document.createElement("canvas");
    canvas.width = widthCols;
    canvas.height = rows;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0, widthCols, rows);
    const data = ctx.getImageData(0, 0, widthCols, rows).data;
    const ramp = "@%#*+=-:. ";
    const lines: string[] = [];
    for (let y = 0; y < rows; y++) {
      let line = "";
      for (let x = 0; x < widthCols; x++) {
        const i = (y * widthCols + x) * 4;
        const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        line += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
      }
      lines.push(line);
    }
    bmp.close();
    setAscii(lines.join("\n"));
    onStatus(`Rendered ${widthCols}×${rows} ASCII art`);
  };

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <label className="text-xs font-semibold block mb-1">Width ({cols} chars)</label>
        <input
          type="range"
          min={30}
          max={140}
          value={cols}
          onChange={(e) => {
            const v = Number(e.target.value);
            setCols(v);
            if (file) renderAscii(file, v);
          }}
          className="w-full"
        />
      </div>
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">{file ? file.name : "Drop or select an image"}</span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              setFile(f);
              renderAscii(f, cols);
            }
          }}
        />
      </label>
      {ascii && (
        <>
          <pre className="p-3 rounded-xl border border-border bg-black text-emerald-400 font-mono text-[9px] leading-[1.05] overflow-auto">{ascii}</pre>
          <button type="button" onClick={() => { navigator.clipboard.writeText(ascii); onStatus("Copied ASCII art"); }} className="btn-primary">
            Copy ASCII
          </button>
        </>
      )}
    </div>
  );
}

function PdfToTextTool({ onStatus }: ToolProps) {
  const [text, setText] = useState("");

  const handleFile = async (f: File) => {
    const buf = new Uint8Array(await f.arrayBuffer());
    const raw = new TextDecoder("latin1").decode(buf);
    const extracted: string[] = [];
    // Extract literal strings from PDF text operators Tj / TJ
    for (const m of raw.matchAll(/\(([^()\\]{2,}|(?:\\.[^()\\]*)+)\)\s*Tj/g)) {
      extracted.push(m[1].replace(/\\([()\\])/g, "$1"));
    }
    if (extracted.length === 0) {
      // Fallback: printable ASCII runs from uncompressed objects
      for (const m of raw.matchAll(/[A-Za-z0-9][A-Za-z0-9 ,.;:'"!?-]{12,}/g)) {
        if (!m[0].includes("endobj") && !m[0].includes("Type")) extracted.push(m[0]);
      }
    }
    const out = extracted.join("\n");
    setText(out || "No uncompressed text objects found (compressed PDF streams require PDFium/worker).");
    onStatus(`Extracted ${extracted.length} text runs from ${f.name}`);
  };

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">Drop or select a PDF file</span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
      </label>
      {text && (
        <>
          <textarea value={text} readOnly rows={10} className="w-full p-3 rounded-xl border border-border bg-surface-2 font-mono text-xs" />
          <button type="button" onClick={() => { navigator.clipboard.writeText(text); onStatus("Copied extracted text"); }} className="btn-primary">
            Copy Text
          </button>
        </>
      )}
    </div>
  );
}

export function TextParityRenderer(props: ToolProps) {
  const kind = TEXT_KIND[props.slug];
  if (!kind) return null;
  if (kind === "stats") return <TextStatsTool {...props} />;
  if (kind === "transform") return <TextTransformTool {...props} />;
  if (kind === "case") return <CaseConverterTool {...props} />;
  if (kind === "diff") return <DiffAndReplaceTool {...props} />;
  if (kind === "markdown") return <MarkdownSuiteTool {...props} />;
  if (kind === "ascii") return <ImageToAsciiTool {...props} />;
  return <PdfToTextTool {...props} />;
}
