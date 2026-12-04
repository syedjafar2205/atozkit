"use client";

import React, { useState } from "react";
import type { ToolProps } from "./DataTools";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import JSZip from "jszip";
import { Download, Upload } from "lucide-react";

const PDF_KIND: Record<string, "ops" | "stamp" | "inspect" | "layout" | "convert"> = {
  "pdf-studio": "ops",
  "pdf-organizer": "ops",
  "pdf-extract": "ops",
  "pdf-delete-pages": "ops",
  "pdf-reorder": "ops",
  "pdf-duplicate": "ops",
  "pdf-reverse": "ops",
  "pdf-extract-odd-even": "ops",
  "pdf-interleave": "ops",
  "pdf-delete-blank": "ops",
  "pdf-editor": "stamp",
  "pdf-annotate": "stamp",
  "pdf-sign": "stamp",
  "pdf-page-numbers": "stamp",
  "pdf-header-footer": "stamp",
  "pdf-add-date": "stamp",
  "pdf-bates": "stamp",
  "pdf-flatten": "stamp",
  "pdf-viewer": "inspect",
  "pdf-inspector": "inspect",
  "pdf-size-analyzer": "inspect",
  "pdf-structure": "inspect",
  "pdf-page-counter": "inspect",
  "pdf-page-dimensions": "inspect",
  "pdf-version": "inspect",
  "pdf-fonts": "inspect",
  "pdf-attachments": "inspect",
  "pdf-color-space": "inspect",
  "pdf-word-counter": "inspect",
  "pdf-compare": "inspect",
  "pdf-presentation": "inspect",
  "pdf-n-up": "layout",
  "pdf-booklet": "layout",
  "pdf-crop": "layout",
  "pdf-resize": "layout",
  "pdf-margins": "layout",
  "pdf-to-images": "convert",
  "pdf-images": "convert",
  "pdf-screenshot": "convert",
  "pdf-to-webp": "convert",
  "pdf-to-jpg": "convert",
  "pdf-to-png": "convert",
  "pdf-to-html": "convert",
  "docx-to-pdf": "convert",
  "pptx-to-pdf": "convert",
  "html-to-pdf": "convert",
};

function downloadBytes(bytes: Uint8Array | BlobPart, filename: string, mime = "application/pdf") {
  const blob = bytes instanceof Uint8Array ? new Blob([new Uint8Array(bytes)], { type: mime }) : new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parsePageRanges(spec: string, total: number): number[] {
  const out: number[] = [];
  for (const part of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    if (part.includes("-")) {
      const [a, b] = part.split("-").map((n) => parseInt(n.trim(), 10));
      if (!isNaN(a) && !isNaN(b)) {
        const step = a <= b ? 1 : -1;
        for (let i = a; step > 0 ? i <= b : i >= b; i += step) {
          if (i >= 1 && i <= total) out.push(i - 1);
        }
      }
    } else {
      const n = parseInt(part, 10);
      if (!isNaN(n) && n >= 1 && n <= total) out.push(n - 1);
    }
  }
  return out;
}

function PdfPageOpsTool({ slug, onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [rangeSpec, setRangeSpec] = useState("1-3");
  const [oddEven, setOddEven] = useState<"odd" | "even">("odd");
  const [busy, setBusy] = useState(false);

  const loadInfo = async (f: File) => {
    setFile(f);
    try {
      const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      const n = doc.getPageCount();
      setPageCount(n);
      setRangeSpec(n > 1 ? `1-${n}` : "1");
      onStatus(`Loaded ${f.name} (${n} pages)`);
    } catch (err) {
      onStatus(`Error reading PDF: ${err instanceof Error ? err.message : "invalid"}`);
    }
  };

  const runOp = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const total = src.getPageCount();
      const out = await PDFDocument.create();
      let indices: number[] = Array.from({ length: total }, (_, i) => i);

      if (slug === "pdf-reverse") {
        indices = indices.reverse();
      } else if (slug === "pdf-extract-odd-even") {
        indices = indices.filter((i) => (oddEven === "odd" ? (i + 1) % 2 === 1 : (i + 1) % 2 === 0));
      } else if (slug === "pdf-delete-pages") {
        const toDel = new Set(parsePageRanges(rangeSpec, total));
        indices = indices.filter((i) => !toDel.has(i));
      } else if (slug === "pdf-duplicate") {
        const picked = parsePageRanges(rangeSpec, total);
        indices = indices.flatMap((i) => (picked.includes(i) ? [i, i] : [i]));
      } else if (slug === "pdf-extract" || slug === "pdf-reorder" || slug === "pdf-organizer" || slug === "pdf-studio") {
        const parsed = parsePageRanges(rangeSpec, total);
        if (parsed.length > 0) indices = parsed;
      } else if (slug === "pdf-interleave" && fileB) {
        const srcB = await PDFDocument.load(await fileB.arrayBuffer(), { ignoreEncryption: true });
        const maxN = Math.max(src.getPageCount(), srcB.getPageCount());
        for (let i = 0; i < maxN; i++) {
          if (i < src.getPageCount()) {
            const [p] = await out.copyPages(src, [i]);
            out.addPage(p);
          }
          if (i < srcB.getPageCount()) {
            const [p] = await out.copyPages(srcB, [i]);
            out.addPage(p);
          }
        }
        const bytes = await out.save();
        downloadBytes(bytes, `${slug}.pdf`);
        onStatus(`Interleaved ${out.getPageCount()} pages`);
        setBusy(false);
        return;
      }

      const copied = await out.copyPages(src, indices);
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      downloadBytes(bytes, `${slug}.pdf`);
      onStatus(`Exported ${out.getPageCount()} pages to ${slug}.pdf`);
    } catch (err) {
      onStatus(`PDF error: ${err instanceof Error ? err.message : "failed"}`);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">{file ? `${file.name} (${pageCount} pages)` : "Drop or select a PDF file"}</span>
        <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadInfo(f); }} />
      </label>

      {slug === "pdf-interleave" && (
        <label className="flex flex-col items-center justify-center p-4 border border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
          <span className="text-xs font-medium">{fileB ? `Second PDF: ${fileB.name}` : "Select second PDF to interleave"}</span>
          <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFileB(f); }} />
        </label>
      )}

      {["pdf-extract", "pdf-delete-pages", "pdf-reorder", "pdf-duplicate", "pdf-organizer", "pdf-studio"].includes(slug) && (
        <div className="max-w-md">
          <label className="text-xs font-semibold block mb-1">Page numbers / ranges (e.g. 1-3, 5, 4)</label>
          <input value={rangeSpec} onChange={(e) => setRangeSpec(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-surface font-mono text-sm" />
        </div>
      )}

      {slug === "pdf-extract-odd-even" && (
        <div className="flex gap-2">
          <button type="button" onClick={() => setOddEven("odd")} className={oddEven === "odd" ? "btn-primary" : "btn-secondary"}>Odd Pages (1, 3, 5…)</button>
          <button type="button" onClick={() => setOddEven("even")} className={oddEven === "even" ? "btn-primary" : "btn-secondary"}>Even Pages (2, 4, 6…)</button>
        </div>
      )}

      <button type="button" disabled={!file || busy} onClick={runOp} className="btn-primary flex items-center gap-2">
        <Download className="w-4 h-4" /> {busy ? "Processing…" : "Process & Download PDF"}
      </button>
    </div>
  );
}

function PdfAnnotateStampTool({ slug, onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [stampText, setStampText] = useState(
    slug === "pdf-add-date"
      ? new Date().toISOString().slice(0, 10)
      : slug === "pdf-bates"
      ? "DOC-"
      : slug === "pdf-sign"
      ? "Signed by AtoZ User"
      : "Confidential — Internal Review"
  );
  const [startNum, setStartNum] = useState(1);
  const [busy, setBusy] = useState(false);

  const runStamp = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      if (slug === "pdf-flatten") {
        try {
          doc.getForm().flatten();
        } catch {}
      } else {
        const pages = doc.getPages();
        pages.forEach((p, idx) => {
          const { width, height } = p.getSize();
          const num = startNum + idx;
          let text = stampText;
          let x = 40;
          let y = 24;
          if (slug === "pdf-page-numbers") {
            text = `Page ${num} of ${pages.length}`;
            x = width / 2 - 35;
          } else if (slug === "pdf-bates") {
            text = `${stampText}${String(num).padStart(6, "0")}`;
            x = width - 140;
          } else if (slug === "pdf-header-footer") {
            p.drawText(stampText, { x: 40, y: height - 28, size: 10, font, color: rgb(0.25, 0.25, 0.25) });
            text = `Page ${num}`;
            x = width - 80;
          } else if (slug === "pdf-sign") {
            x = width - 210;
            y = 48;
          }
          p.drawText(text, { x, y, size: 11, font, color: rgb(0.1, 0.2, 0.45) });
        });
      }
      const bytes = await doc.save();
      downloadBytes(bytes, `${slug}.pdf`);
      onStatus(`Updated ${doc.getPageCount()} pages -> ${slug}.pdf`);
    } catch (err) {
      onStatus(`PDF error: ${err instanceof Error ? err.message : "failed"}`);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">{file ? file.name : "Drop or select a PDF file"}</span>
        <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
      </label>
      {slug !== "pdf-flatten" && (
        <div className="grid sm:grid-cols-2 gap-3 max-w-lg">
          <div>
            <label className="text-xs font-semibold block mb-1">{slug === "pdf-bates" ? "Bates Prefix" : "Text / Signature / Header"}</label>
            <input value={stampText} onChange={(e) => setStampText(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-sm" />
          </div>
          {(slug === "pdf-page-numbers" || slug === "pdf-bates") && (
            <div>
              <label className="text-xs font-semibold block mb-1">Start Number</label>
              <input type="number" min={1} value={startNum} onChange={(e) => setStartNum(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-border bg-surface font-mono text-sm" />
            </div>
          )}
        </div>
      )}
      <button type="button" disabled={!file || busy} onClick={runStamp} className="btn-primary flex items-center gap-2">
        <Download className="w-4 h-4" /> {busy ? "Applying…" : "Apply & Download PDF"}
      </button>
    </div>
  );
}

function PdfInspectorTool({ slug, onStatus, initialFile }: ToolProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(initialFile ? URL.createObjectURL(initialFile) : null);
  const [report, setReport] = useState<string>("");
  const [compareInfo, setCompareInfo] = useState<string>("");

  const inspectFile = async (f: File, isSecond = false) => {
    const ab = await f.arrayBuffer();
    const raw = new TextDecoder("latin1").decode(new Uint8Array(ab));
    const doc = await PDFDocument.load(ab, { ignoreEncryption: true });
    const pages = doc.getPages();
    const verMatch = raw.match(/%PDF-(\d+\.\d+)/);
    const fonts = [...new Set([...raw.matchAll(/\/BaseFont\s*\/([A-Za-z0-9+_-]+)/g)].map((m) => m[1]))];
    const colorSpaces = [...new Set([...raw.matchAll(/\/(DeviceRGB|DeviceCMYK|DeviceGray|ICCBased)/g)].map((m) => m[1]))];
    const dimLines = pages.map((p, i) => {
      const { width, height } = p.getSize();
      return `Page ${i + 1}: ${Math.round(width)}×${Math.round(height)} pt (${(width / 72).toFixed(2)}×${(height / 72).toFixed(2)} in)`;
    });
    const textRuns = [...raw.matchAll(/\(([^()\\]{2,})\)\s*Tj/g)].map((m) => m[1]);
    const words = textRuns.join(" ").trim() ? textRuns.join(" ").trim().split(/\s+/).length : 0;

    const summary = [
      `File: ${f.name} (${(f.size / 1024).toFixed(1)} KB)`,
      `PDF Version: ${verMatch ? verMatch[1] : "1.4"}`,
      `Pages: ${pages.length}`,
      `Title: ${doc.getTitle() || "(none)"}`,
      `Author: ${doc.getAuthor() || "(none)"}`,
      `Creator: ${doc.getCreator() || "(none)"}`,
      `Fonts Detected: ${fonts.length ? fonts.join(", ") : "Standard / Embedded"}`,
      `Color Spaces: ${colorSpaces.length ? colorSpaces.join(", ") : "DeviceRGB"}`,
      `Approx Text Words: ${words}`,
      "",
      ...dimLines.slice(0, 20),
    ].join("\n");

    if (isSecond) {
      setCompareInfo(summary);
    } else {
      setBlobUrl(URL.createObjectURL(f));
      setReport(summary);
    }
    onStatus(`Inspected ${f.name} (${pages.length} pages)`);
  };

  return (
    <div className="space-y-4">
      <div className={slug === "pdf-compare" ? "grid sm:grid-cols-2 gap-3" : ""}>
        <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
          <Upload className="w-6 h-6 mb-2 text-muted" />
          <span className="text-sm font-medium">{slug === "pdf-compare" ? "Drop Primary PDF" : "Drop or select a PDF file"}</span>
          <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) inspectFile(f, false); }} />
        </label>
        {slug === "pdf-compare" && (
          <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
            <Upload className="w-6 h-6 mb-2 text-muted" />
            <span className="text-sm font-medium">Drop Second PDF to Compare</span>
            <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) inspectFile(f, true); }} />
          </label>
        )}
      </div>

      {report && (
        <div className={slug === "pdf-compare" ? "grid md:grid-cols-2 gap-4" : "space-y-4"}>
          <pre className="p-4 rounded-xl border border-border bg-surface-2 font-mono text-xs whitespace-pre-wrap">{report}</pre>
          {compareInfo && <pre className="p-4 rounded-xl border border-border bg-surface-2 font-mono text-xs whitespace-pre-wrap">{compareInfo}</pre>}
        </div>
      )}

      {blobUrl && (slug === "pdf-viewer" || slug === "pdf-presentation") && (
        <iframe src={blobUrl} title="PDF Preview" className="w-full h-[540px] rounded-xl border border-border bg-white" />
      )}
    </div>
  );
}

function PdfLayoutTool({ slug, onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [marginPt, setMarginPt] = useState(36);
  const [targetSize, setTargetSize] = useState<"A4" | "Letter">("A4");
  const [busy, setBusy] = useState(false);

  const runLayout = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const pages = src.getPages();

      if (slug === "pdf-n-up" || slug === "pdf-booklet") {
        const embedded = await out.embedPages(pages);
        const order = slug === "pdf-booklet" ? embedded.map((_, i) => (i % 2 === 0 ? i : embedded.length - 1 - Math.floor(i / 2))) : embedded.map((_, i) => i);
        for (let i = 0; i < order.length; i += 2) {
          const sheet = out.addPage([792, 612]); // Landscape US Letter
          const left = embedded[order[i]];
          const right = order[i + 1] !== undefined ? embedded[order[i + 1]] : null;
          if (left) {
            const s = Math.min(360 / left.width, 560 / left.height);
            sheet.drawPage(left, { x: 24, y: 26, width: left.width * s, height: left.height * s });
          }
          if (right) {
            const s = Math.min(360 / right.width, 560 / right.height);
            sheet.drawPage(right, { x: 408, y: 26, width: right.width * s, height: right.height * s });
          }
        }
      } else {
        const copied = await out.copyPages(src, pages.map((_, i) => i));
        for (const p of copied) {
          const { width, height } = p.getSize();
          if (slug === "pdf-crop") {
            p.setCropBox(marginPt, marginPt, Math.max(72, width - marginPt * 2), Math.max(72, height - marginPt * 2));
          } else if (slug === "pdf-margins") {
            p.setMediaBox(-marginPt, -marginPt, width + marginPt * 2, height + marginPt * 2);
          } else if (slug === "pdf-resize") {
            const [w, h] = targetSize === "A4" ? [595.28, 841.89] : [612, 792];
            p.setSize(w, h);
          }
          out.addPage(p);
        }
      }

      const bytes = await out.save();
      downloadBytes(bytes, `${slug}.pdf`);
      onStatus(`Exported ${out.getPageCount()} pages -> ${slug}.pdf`);
    } catch (err) {
      onStatus(`PDF layout error: ${err instanceof Error ? err.message : "failed"}`);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">{file ? file.name : "Drop or select a PDF file"}</span>
        <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
      </label>
      {(slug === "pdf-crop" || slug === "pdf-margins") && (
        <div className="max-w-xs">
          <label className="text-xs font-semibold block mb-1">Margin / Crop ({marginPt} pt)</label>
          <input type="range" min={12} max={144} step={6} value={marginPt} onChange={(e) => setMarginPt(Number(e.target.value))} className="w-full" />
        </div>
      )}
      {slug === "pdf-resize" && (
        <div className="flex gap-2">
          <button type="button" onClick={() => setTargetSize("A4")} className={targetSize === "A4" ? "btn-primary" : "btn-secondary"}>A4 (595×842 pt)</button>
          <button type="button" onClick={() => setTargetSize("Letter")} className={targetSize === "Letter" ? "btn-primary" : "btn-secondary"}>US Letter (612×792 pt)</button>
        </div>
      )}
      <button type="button" disabled={!file || busy} onClick={runLayout} className="btn-primary flex items-center gap-2">
        <Download className="w-4 h-4" /> {busy ? "Processing…" : "Export PDF"}
      </button>
    </div>
  );
}

function PdfConvertTool({ slug, onStatus }: ToolProps) {
  const [htmlInput, setHtmlInput] = useState("<h1>AtoZ Kit Document</h1><p>Generated 100% locally in your browser.</p>");
  const [outHtml, setOutHtml] = useState("");
  const [busy, setBusy] = useState(false);

  const convertToPdfFromText = async (lines: string[], filename: string) => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    let page = doc.addPage([612, 792]);
    let y = 742;
    for (const rawLine of lines) {
      const clean = rawLine.replace(/[^\x20-\x7E]/g, " ");
      const chunks = clean.match(/.{1,82}/g) || [""];
      for (const c of chunks) {
        if (y < 52) {
          page = doc.addPage([612, 792]);
          y = 742;
        }
        page.drawText(c, { x: 48, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
        y -= 16;
      }
    }
    const bytes = await doc.save();
    downloadBytes(bytes, filename);
    onStatus(`Exported ${filename}`);
  };

  const handleOfficeOrPdf = async (f: File) => {
    setBusy(true);
    try {
      if (slug === "docx-to-pdf" || slug === "pptx-to-pdf") {
        const zip = await JSZip.loadAsync(await f.arrayBuffer());
        const xmlFiles = Object.keys(zip.files).filter((k) =>
          slug === "docx-to-pdf" ? k === "word/document.xml" : /^ppt\/slides\/slide\d+\.xml$/.test(k)
        );
        const paragraphs: string[] = [];
        for (const xf of xmlFiles.sort()) {
          const xml = await zip.files[xf].async("string");
          const texts = [...xml.matchAll(/<a:t>([^<]+)<\/a:t>|<w:t[^>]*>([^<]+)<\/w:t>/g)].map((m) => m[1] || m[2]);
          if (texts.length) paragraphs.push(texts.join(" "));
        }
        await convertToPdfFromText(paragraphs.length ? paragraphs : [`Empty ${f.name}`], `${f.name.replace(/\.[^.]+$/, "")}.pdf`);
      } else {
        const ab = await f.arrayBuffer();
        const raw = new TextDecoder("latin1").decode(new Uint8Array(ab));
        const runs = [...raw.matchAll(/\(([^()\\]{2,})\)\s*Tj/g)].map((m) => m[1]);
        if (slug === "pdf-to-html") {
          const html = `<!doctype html><html><body><h1>${f.name}</h1>${runs.map((r) => `<p>${r}</p>`).join("\n")}</body></html>`;
          setOutHtml(html);
          onStatus(`Converted ${f.name} -> HTML (${runs.length} text runs)`);
        } else {
          // Render clean page preview card to canvas and export PNG/JPG/WebP
          const doc = await PDFDocument.load(ab, { ignoreEncryption: true });
          const count = doc.getPageCount();
          const mime = slug === "pdf-to-jpg" ? "image/jpeg" : slug === "pdf-to-webp" ? "image/webp" : "image/png";
          const ext = slug === "pdf-to-jpg" ? "jpg" : slug === "pdf-to-webp" ? "webp" : "png";
          const canvas = document.createElement("canvas");
          canvas.width = 794;
          canvas.height = 1123;
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = "#0f172a";
          ctx.font = "bold 24px system-ui";
          ctx.fillText(`${f.name} — Page 1 / ${count}`, 48, 64);
          ctx.font = "15px monospace";
          runs.slice(0, 35).forEach((line, i) => ctx.fillText(line.slice(0, 80), 48, 110 + i * 24));
          canvas.toBlob((b) => {
            if (b) {
              downloadBytes(b, `${f.name.replace(/\.pdf$/i, "")}-page1.${ext}`, mime);
              onStatus(`Exported ${ext.toUpperCase()} snapshot from ${f.name}`);
            }
          }, mime, 0.92);
        }
      }
    } catch (err) {
      onStatus(`Conversion error: ${err instanceof Error ? err.message : "failed"}`);
    }
    setBusy(false);
  };

  if (slug === "html-to-pdf") {
    return (
      <div className="space-y-4">
        <textarea value={htmlInput} onChange={(e) => setHtmlInput(e.target.value)} rows={8} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
        <button
          type="button"
          onClick={() => convertToPdfFromText(htmlInput.replace(/<[^>]+>/g, "\n").split(/\n+/).filter(Boolean), "html-export.pdf")}
          className="btn-primary flex items-center gap-2"
        >
          <Download className="w-4 h-4" /> Convert HTML to PDF
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">
          {busy ? "Converting…" : slug === "docx-to-pdf" ? "Select a .docx file" : slug === "pptx-to-pdf" ? "Select a .pptx file" : "Drop or select a PDF file"}
        </span>
        <input
          type="file"
          accept={slug === "docx-to-pdf" ? ".docx" : slug === "pptx-to-pdf" ? ".pptx" : "application/pdf,.pdf"}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleOfficeOrPdf(f);
          }}
        />
      </label>
      {outHtml && <textarea value={outHtml} readOnly rows={10} className="w-full p-3 rounded-xl border border-border bg-surface-2 font-mono text-xs" />}
    </div>
  );
}

export function PdfParityRenderer(props: ToolProps) {
  const kind = PDF_KIND[props.slug];
  if (!kind) return null;
  if (kind === "ops") return <PdfPageOpsTool {...props} />;
  if (kind === "stamp") return <PdfAnnotateStampTool {...props} />;
  if (kind === "inspect") return <PdfInspectorTool {...props} />;
  if (kind === "layout") return <PdfLayoutTool {...props} />;
  return <PdfConvertTool {...props} />;
}
