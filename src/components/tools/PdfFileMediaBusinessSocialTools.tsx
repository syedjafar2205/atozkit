"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument, degrees, rgb, StandardFonts } from "pdf-lib";
import JSZip from "jszip";
import { Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { ToolProps } from "./DataTools";
import { downloadBlob, formatBytes } from "@/lib/fileUtils";
import { FilePickerButton } from "@/components/FilePickerButton";

// ---------------- PDF TOOLS ----------------
function PdfMergeTool({ onStatus, initialFile }: ToolProps) {
  const [files, setFiles] = useState<File[]>(initialFile ? [initialFile] : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    onStatus(`${files.length} PDF(s) queued`);
  }, [files.length, onStatus]);

  const merge = async () => {
    if (files.length < 2) return;
    setBusy(true);
    setError("");
    try {
      const merged = await PDFDocument.create();
      for (const f of files) {
        const bytes = await f.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const copied = await merged.copyPages(doc, doc.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "merged.pdf");
      onStatus(`Merged ${files.length} PDFs (${merged.getPageCount()} pages)`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to merge PDFs (file may be encrypted or invalid).";
      setError(msg);
      onStatus("PDF merge failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FilePickerButton
          label="Choose PDFs"
          accept="application/pdf"
          multiple
          selectedLabel={files.length > 0 ? `${files.length} PDF(s) selected` : "No files chosen"}
          onFiles={(added) => setFiles((prev) => [...prev, ...added])}
        />
        <button
          disabled={files.length < 2 || busy}
          onClick={merge}
          className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn disabled:opacity-40"
        >
          {busy ? "Merging..." : "Merge PDFs"}
        </button>
      </div>
      {error && (
        <div className="p-3 rounded-lg bg-[#ff7e6b]/15 border border-[#ff7e6b] text-xs font-mono text-[#ff7e6b]">
          {error}
        </div>
      )}
      <div className="space-y-2">
        {files.map((f, i) => (
          <div key={i} className="flex items-center justify-between p-2.5 bg-[var(--paper)] border border-[var(--border-ink)] text-xs">
            <span className="font-bold truncate">{f.name} ({formatBytes(f.size)})</span>
            <div className="flex items-center gap-1">
              <button
                disabled={i === 0}
                onClick={() =>
                  setFiles((prev) => {
                    const copy = [...prev];
                    [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
                    return copy;
                  })
                }
                className="p-1 disabled:opacity-30"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                disabled={i === files.length - 1}
                onClick={() =>
                  setFiles((prev) => {
                    const copy = [...prev];
                    [copy[i + 1], copy[i]] = [copy[i], copy[i + 1]];
                    return copy;
                  })
                }
                className="p-1 disabled:opacity-30"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                className="p-1 text-[#ff7e6b]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PdfSingleTool({ slug, onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [pageCount, setPageCount] = useState(0);
  const [ranges, setRanges] = useState("1");
  const [angle, setAngle] = useState(90);
  const [watermark, setWatermark] = useState("CONFIDENTIAL");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");

  useEffect(() => {
    if (!file) {
      onStatus("Drop or choose a PDF file");
      return;
    }
    file.arrayBuffer().then(async (buf) => {
      const doc = await PDFDocument.load(buf);
      setPageCount(doc.getPageCount());
      setRanges(`1-${doc.getPageCount()}`);
      setTitle(doc.getTitle() || "");
      setAuthor(doc.getAuthor() || "");
      onStatus(`${file.name} · ${doc.getPageCount()} pages`);
    });
  }, [file, onStatus]);

  const parseRanges = (str: string, max: number): number[] => {
    const set = new Set<number>();
    str.split(",").forEach((part) => {
      const p = part.trim();
      if (p.includes("-")) {
        const [a, b] = p.split("-").map((n) => parseInt(n.trim(), 10));
        if (!Number.isNaN(a) && !Number.isNaN(b)) {
          for (let i = Math.max(1, a); i <= Math.min(max, b); i++) set.add(i - 1);
        }
      } else {
        const n = parseInt(p, 10);
        if (!Number.isNaN(n) && n >= 1 && n <= max) set.add(n - 1);
      }
    });
    return Array.from(set);
  };

  const runAction = async () => {
    if (!file) return;
    const buf = await file.arrayBuffer();
    const doc = await PDFDocument.load(buf);

    if (slug === "pdf-split") {
      const indices = parseRanges(ranges, doc.getPageCount());
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(doc, indices);
      copied.forEach((p) => outDoc.addPage(p));
      const out = await outDoc.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "extracted.pdf");
      onStatus(`Extracted ${indices.length} page(s)`);
    } else if (slug === "pdf-rotate") {
      doc.getPages().forEach((p) => {
        p.setRotation(degrees((p.getRotation().angle + angle) % 360));
      });
      const out = await doc.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "rotated.pdf");
      onStatus(`Rotated all pages by ${angle}°`);
    } else if (slug === "pdf-watermark") {
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      doc.getPages().forEach((p) => {
        const { width, height } = p.getSize();
        p.drawText(watermark, {
          x: width * 0.2,
          y: height * 0.45,
          size: 42,
          font,
          color: rgb(0.8, 0.2, 0.2),
          opacity: 0.35,
          rotate: degrees(35),
        });
      });
      const out = await doc.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "watermarked.pdf");
      onStatus("Added watermark to all pages");
    } else if (slug === "pdf-compress") {
      doc.setTitle("");
      doc.setAuthor("");
      doc.setSubject("");
      doc.setKeywords([]);
      doc.setProducer("AtoZ Kit");
      const out = await doc.save({ useObjectStreams: true });
      const blob = new Blob([new Uint8Array(out)], { type: "application/pdf" });
      downloadBlob(blob, "compressed.pdf");
      const pct = Math.round(((file.size - blob.size) / file.size) * 100);
      onStatus(`${formatBytes(file.size)} → ${formatBytes(blob.size)} (${pct >= 0 ? `-${pct}%` : "optimized"})`);
    } else if (slug === "pdf-metadata") {
      if (title) doc.setTitle(title);
      if (author) doc.setAuthor(author);
      const out = await doc.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "updated-metadata.pdf");
      onStatus("Saved PDF metadata");
    }
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton
        label="Choose PDF"
        accept="application/pdf"
        selectedLabel={file ? file.name : "No file chosen"}
        onFiles={(list) => setFile(list[0] ?? null)}
      />
      {file && (
        <div className="space-y-4">
          <div className="text-xs font-mono text-[var(--ink-muted)]">
            {file.name} · {pageCount} page(s) · {formatBytes(file.size)}
          </div>

          {slug === "pdf-split" && (
            <label className="block text-xs font-bold">
              Pages to extract (e.g. 1-3, 5):
              <input
                value={ranges}
                onChange={(e) => setRanges(e.target.value)}
                className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono"
              />
            </label>
          )}

          {slug === "pdf-rotate" && (
            <div className="flex gap-2">
              {[90, 180, 270].map((a) => (
                <button
                  key={a}
                  onClick={() => setAngle(a)}
                  className={`px-3 py-1.5 text-xs font-bold border-2 ${
                    angle === a
                      ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                      : "bg-[var(--paper)] border-[var(--border-ink)]"
                  }`}
                >
                  {a}°
                </button>
              ))}
            </div>
          )}

          {slug === "pdf-watermark" && (
            <label className="block text-xs font-bold">
              Watermark Text:
              <input
                value={watermark}
                onChange={(e) => setWatermark(e.target.value)}
                className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono"
              />
            </label>
          )}

          {slug === "pdf-metadata" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
              <label>
                Title:
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]"
                />
              </label>
              <label>
                Author:
                <input
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]"
                />
              </label>
            </div>
          )}

          <button
            onClick={runAction}
            className="px-5 py-2.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn"
          >
            Process & Download PDF
          </button>
        </div>
      )}
    </div>
  );
}

function ImagesToPdfTool({ onStatus }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    onStatus(`${files.length} image(s) selected`);
  }, [files.length, onStatus]);

  const toPngBytes = (f: File): Promise<ArrayBuffer> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext("2d")?.drawImage(img, 0, 0);
        c.toBlob((blob) => {
          URL.revokeObjectURL(url);
          if (!blob) return reject(new Error("Canvas conversion failed"));
          blob.arrayBuffer().then(resolve, reject);
        }, "image/png");
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(`Could not load ${f.name}`));
      };
      img.src = url;
    });

  const convert = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.create();
      for (const f of files) {
        const isPng = f.type.includes("png") || f.name.toLowerCase().endsWith(".png");
        const isJpg = f.type.includes("jpeg") || /\.(jpe?g)$/i.test(f.name);
        const img = isPng
          ? await doc.embedPng(await f.arrayBuffer())
          : isJpg
          ? await doc.embedJpg(await f.arrayBuffer())
          : await doc.embedPng(await toPngBytes(f));
        const page = doc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      const out = await doc.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), "images.pdf");
      onStatus(`Created ${files.length}-page PDF`);
    } catch (e) {
      onStatus(e instanceof Error ? e.message : "Failed to create PDF");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton
        label="Choose Images"
        accept="image/png,image/jpeg,image/webp"
        multiple
        selectedLabel={files.length > 0 ? `${files.length} image(s)` : "No files chosen"}
        onFiles={(added) => setFiles((p) => [...p, ...added])}
      />
      <div className="text-xs font-mono text-[var(--ink-muted)]">
        {files.map((f) => f.name).join(", ") || "Select PNG, JPEG, or WebP images"}
      </div>
      <button
        disabled={files.length === 0 || busy}
        onClick={convert}
        className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn disabled:opacity-40"
      >
        {busy ? "Generating..." : "Generate PDF"}
      </button>
    </div>
  );
}

// ---------------- FILES TOOLS ----------------
function FileInspectorTool({ onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [sha256, setSha256] = useState("");
  const [hexHead, setHexHead] = useState("");

  useEffect(() => {
    if (!file) {
      onStatus("Drop any file to inspect");
      return;
    }
    file.arrayBuffer().then(async (buf) => {
      const head = Array.from(new Uint8Array(buf.slice(0, 16)))
        .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
        .join(" ");
      setHexHead(head);
      const digest = await crypto.subtle.digest("SHA-256", buf);
      setSha256(
        Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("")
      );
      onStatus(`${file.name} · ${formatBytes(file.size)}`);
    });
  }, [file, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton
        label="Choose File"
        selectedLabel={file ? file.name : "No file chosen"}
        onFiles={(list) => setFile(list[0] ?? null)}
      />
      {file && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
          <div className="p-3 bg-[var(--paper)] border border-[var(--border-ink)]"><strong>Name:</strong> {file.name}</div>
          <div className="p-3 bg-[var(--paper)] border border-[var(--border-ink)]"><strong>Size:</strong> {formatBytes(file.size)} ({file.size} B)</div>
          <div className="p-3 bg-[var(--paper)] border border-[var(--border-ink)]"><strong>MIME:</strong> {file.type || "unknown"}</div>
          <div className="p-3 bg-[var(--paper)] border border-[var(--border-ink)]"><strong>Magic Bytes:</strong> {hexHead}</div>
          <div className="sm:col-span-2 p-3 bg-[var(--paper)] border border-[var(--border-ink)] break-all">
            <strong>SHA-256:</strong> {sha256}
          </div>
        </div>
      )}
    </div>
  );
}

function ZipExtractTool({ onStatus, initialFile }: ToolProps) {
  const [entries, setEntries] = useState<{ name: string; dir: boolean; obj: JSZip.JSZipObject }[]>([]);
  const [zipErr, setZipErr] = useState("");

  const loadZip = async (f: File) => {
    setZipErr("");
    try {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const list = Object.values(zip.files).map((obj) => ({
        name: obj.name,
        dir: obj.dir,
        obj,
      }));
      setEntries(list);
      onStatus(`${f.name} · ${list.length} entries`);
    } catch (e) {
      setEntries([]);
      setZipErr(e instanceof Error ? e.message : "Invalid or corrupted ZIP archive.");
      onStatus("Failed to read ZIP");
    }
  };

  useEffect(() => {
    if (initialFile) loadZip(initialFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton
        label="Choose ZIP"
        accept=".zip,application/zip"
        selectedLabel={entries.length > 0 ? `${entries.length} entries` : "No file chosen"}
        onFiles={(list) => list[0] && loadZip(list[0])}
      />
      {zipErr && (
        <div className="p-3 rounded-lg bg-[#ff7e6b]/15 border border-[#ff7e6b] text-xs font-mono text-[#ff7e6b]">
          {zipErr}
        </div>
      )}
      <div className="space-y-1.5 max-h-72 overflow-auto">
        {entries.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between p-2 bg-[var(--paper)] border border-[var(--border-ink)] text-xs font-mono">
            <span className="truncate">{entry.name}</span>
            {!entry.dir && (
              <button
                onClick={async () => {
                  const blob = await entry.obj.async("blob");
                  downloadBlob(blob, entry.name.split("/").pop() || "file");
                }}
                className="mono-label px-2 py-0.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold"
              >
                Extract
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ZipCreateTool({ onStatus }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [zipName, setZipName] = useState("archive.zip");

  useEffect(() => {
    onStatus(`${files.length} file(s) ready to archive`);
  }, [files.length, onStatus]);

  const createZip = async () => {
    const zip = new JSZip();
    for (const f of files) {
      zip.file(f.name, await f.arrayBuffer());
    }
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, zipName || "archive.zip");
    onStatus(`Created ${zipName} (${formatBytes(blob.size)})`);
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <FilePickerButton
          label="Add Files"
          multiple
          selectedLabel={files.length > 0 ? `${files.length} file(s)` : "No files chosen"}
          onFiles={(added) => setFiles((p) => [...p, ...added])}
        />
        <input
          value={zipName}
          onChange={(e) => setZipName(e.target.value)}
          className="px-3 py-1.5 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono text-xs"
        />
        <button
          disabled={files.length === 0}
          onClick={createZip}
          className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn disabled:opacity-40"
        >
          Create ZIP
        </button>
      </div>
      <div className="text-xs font-mono text-[var(--ink-muted)]">
        {files.map((f) => `${f.name} (${formatBytes(f.size)})`).join(" · ") || "Add files to bundle"}
      </div>
    </div>
  );
}

// ---------------- BUSINESS TOOLS ----------------
function InvoiceReceiptTool({ slug, onStatus }: ToolProps) {
  const [seller, setSeller] = useState("AtoZ Kit Studio");
  const [client, setClient] = useState("Acme Corp");
  const [docNo, setDocNo] = useState(slug === "invoice-generator" ? "INV-2026-001" : "RCPT-2026-001");
  const [items, setItems] = useState([{ desc: "Design & Engineering", qty: 1, price: 1200 }]);
  const [tax, setTax] = useState(10);

  const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
  const total = subtotal * (1 + tax / 100);

  useEffect(() => {
    onStatus(`${docNo} · Total $${total.toFixed(2)}`);
  }, [docNo, total, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
          <label>From<input value={seller} onChange={(e) => setSeller(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" /></label>
          <label>To<input value={client} onChange={(e) => setClient(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" /></label>
          <label>Number<input value={docNo} onChange={(e) => setDocNo(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" /></label>
        </div>

        <div className="space-y-2">
          {items.map((it, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 text-xs">
              <input
                value={it.desc}
                onChange={(e) =>
                  setItems((p) => p.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))
                }
                className="col-span-6 p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]"
              />
              <input
                type="number"
                value={it.qty}
                onChange={(e) =>
                  setItems((p) => p.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x)))
                }
                className="col-span-2 p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]"
              />
              <input
                type="number"
                value={it.price}
                onChange={(e) =>
                  setItems((p) => p.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x)))
                }
                className="col-span-4 p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]"
              />
            </div>
          ))}
          <button
            onClick={() => setItems((p) => [...p, { desc: "New item", qty: 1, price: 100 }])}
            className="px-3 py-1 bg-[var(--paper-3)] border border-[var(--border-ink)] text-xs font-bold"
          >
            + Add Line Item
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t-2 border-[var(--border-ink)]">
          <label className="text-xs font-bold flex items-center gap-2">
            Tax (%):
            <input type="number" value={tax} onChange={(e) => setTax(Number(e.target.value))} className="w-16 p-1.5 bg-[var(--paper)] border-2 border-[var(--border-ink)]" />
          </label>
          <div className="font-black text-xl">Total: ${total.toFixed(2)}</div>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn"
          >
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}

function ProfitMarginTool({ onStatus }: ToolProps) {
  const [cost, setCost] = useState(40);
  const [price, setPrice] = useState(100);
  const profit = price - cost;
  const margin = price > 0 ? (profit / price) * 100 : 0;
  const markup = cost > 0 ? (profit / cost) * 100 : 0;

  useEffect(() => {
    onStatus(`Margin: ${margin.toFixed(1)}% · Markup: ${markup.toFixed(1)}%`);
  }, [margin, markup, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 grid grid-cols-2 gap-4 text-xs font-bold">
        <label>Cost ($)<input type="number" value={cost} onChange={(e) => setCost(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" /></label>
        <label>Selling Price ($)<input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" /></label>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="brutal-card p-4"><div className="mono-label text-[var(--ink-muted)]">PROFIT</div><div className="font-black text-2xl">${profit.toFixed(2)}</div></div>
        <div className="brutal-card p-4"><div className="mono-label text-[var(--ink-muted)]">MARGIN</div><div className="font-black text-2xl text-[var(--accent-mint)]">{margin.toFixed(1)}%</div></div>
        <div className="brutal-card p-4"><div className="mono-label text-[var(--ink-muted)]">MARKUP</div><div className="font-black text-2xl text-[var(--accent-yellow)]">{markup.toFixed(1)}%</div></div>
      </div>
    </div>
  );
}

// ---------------- SOCIAL TOOLS ----------------
function SocialImageMakerTool({ onStatus }: ToolProps) {
  const [title, setTitle] = useState("Everything you need. Right in your browser.");
  const [handle, setHandle] = useState("atozkit.app");
  const [bg, setBg] = useState("#101010");
  const [accent, setAccent] = useState("#f5d90a");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    onStatus("1200×630 Open Graph canvas ready");
  }, [onStatus]);

  const exportOg = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = 1200;
    c.height = 630;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 630);
    ctx.fillStyle = accent;
    ctx.fillRect(60, 60, 180, 14);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 56px system-ui, sans-serif";
    ctx.fillText(title.slice(0, 42), 60, 260);
    ctx.fillStyle = accent;
    ctx.font = "700 28px monospace";
    ctx.fillText(handle, 60, 540);
    c.toBlob((b) => b && downloadBlob(b, "og-image.png"), "image/png");
  };

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className="hidden" />
      <div className="brutal-card p-8 border-2" style={{ backgroundColor: bg }}>
        <div className="w-24 h-2 mb-6" style={{ backgroundColor: accent }} />
        <div className="font-black text-3xl text-white">{title}</div>
        <div className="font-mono text-sm mt-8" style={{ color: accent }}>{handle}</div>
      </div>
      <div className="brutal-card p-4 flex flex-wrap gap-3 items-center text-xs font-bold">
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1 p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" />
        <input value={handle} onChange={(e) => setHandle(e.target.value)} className="w-40 p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" />
        <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
        <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
        <button onClick={exportOg} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black uppercase brutal-btn">
          Export 1200×630 PNG
        </button>
      </div>
    </div>
  );
}

function SocialCounterTool({ onStatus }: ToolProps) {
  const [text, setText] = useState("Shipping 100% browser-based tools with zero uploads!");
  const limits = [
    ["X / Twitter", 280],
    ["Bluesky", 300],
    ["Threads", 500],
    ["Instagram", 2200],
    ["LinkedIn", 3000],
  ] as const;

  useEffect(() => {
    onStatus(`${text.length} characters`);
  }, [text.length, onStatus]);

  return (
    <div className="space-y-4">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full h-40 brutal-card p-4 text-sm outline-none"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {limits.map(([name, max]) => {
          const pct = Math.min(100, Math.round((text.length / max) * 100));
          const over = text.length > max;
          return (
            <div key={name} className="brutal-card-sm p-3 space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span>{name}</span>
                <span className={over ? "text-[#ff7e6b]" : ""}>{text.length} / {max}</span>
              </div>
              <div className="h-2 bg-[var(--paper)] border border-[var(--border-ink)]">
                <div
                  className="h-full"
                  style={{ width: `${pct}%`, backgroundColor: over ? "#ff7e6b" : "#3dd68c" }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CaptionFormatterTool({ onStatus }: ToolProps) {
  const [text, setText] = useState("New launch!\n\nRunning locally in the browser.\n\n#webdev #privacy #tools");
  const formatted = useMemo(() => text.replace(/\n{3,}/g, "\n\n").trim(), [text]);

  useEffect(() => {
    onStatus(`${formatted.length} chars formatted`);
  }, [formatted, onStatus]);

  return (
    <div className="space-y-3">
      <textarea value={text} onChange={(e) => setText(e.target.value)} className="w-full h-48 brutal-card p-4 text-sm outline-none" />
      <button onClick={() => navigator.clipboard.writeText(formatted)} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn">
        Copy Clean Caption
      </button>
    </div>
  );
}

// ---------------- MEDIA TOOLS ----------------
function AudioTools({ slug, onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [info, setInfo] = useState<{ duration: number; sampleRate: number; channels: number } | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(5);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);

  useEffect(() => {
    if (!file) {
      onStatus("Drop an audio file (MP3, WAV, OGG)");
      return;
    }
    const url = URL.createObjectURL(file);
    setAudioUrl(url);

    file.arrayBuffer().then(async (arr) => {
      const ctx = new AudioContext();
      try {
        const decoded = await ctx.decodeAudioData(arr);
        bufferRef.current = decoded;
        setInfo({
          duration: decoded.duration,
          sampleRate: decoded.sampleRate,
          channels: decoded.numberOfChannels,
        });
        setEndSec(Math.min(10, Number(decoded.duration.toFixed(1))));
        onStatus(`${file.name} · ${decoded.duration.toFixed(1)}s · ${decoded.sampleRate}Hz`);

        const c = canvasRef.current;
        if (c) {
          const g = c.getContext("2d");
          if (g) {
            g.fillStyle = "#0b0f17";
            g.fillRect(0, 0, c.width, c.height);
            g.fillStyle = "#22d3ee";
            const data = decoded.getChannelData(0);
            const step = Math.ceil(data.length / c.width);
            for (let x = 0; x < c.width; x++) {
              let max = 0;
              for (let j = 0; j < step; j++) {
                const v = Math.abs(data[x * step + j] || 0);
                if (v > max) max = v;
              }
              const h = max * c.height;
              g.fillRect(x, (c.height - h) / 2, 1, Math.max(1, h));
            }
          }
        }
      } catch {
        setInfo(null);
        onStatus("Unsupported or corrupted audio file");
      } finally {
        ctx.close();
      }
    });

    return () => URL.revokeObjectURL(url);
  }, [file, onStatus]);

  const exportWav = () => {
    const buf = bufferRef.current;
    if (!buf) return;
    const sr = buf.sampleRate;
    const sIdx = Math.max(0, Math.floor(startSec * sr));
    const eIdx = Math.min(buf.length, Math.floor(endSec * sr));
    const len = Math.max(1, eIdx - sIdx);
    const wavBuf = new ArrayBuffer(44 + len * 2);
    const view = new DataView(wavBuf);
    const writeStr = (off: number, s: string) => {
      for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
    };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + len * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, len * 2, true);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const sample = Math.max(-1, Math.min(1, ch[sIdx + i]));
      view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }
    downloadBlob(new Blob([wavBuf], { type: "audio/wav" }), "trimmed.wav");
    onStatus(`Exported trimmed.wav (${(len / sr).toFixed(2)}s)`);
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton
        label="Choose Audio File"
        accept="audio/*"
        selectedLabel={file ? file.name : "No file chosen"}
        onFiles={(list) => setFile(list[0] ?? null)}
      />
      {audioUrl && <audio controls src={audioUrl} className="w-full" />}
      <canvas ref={canvasRef} width={720} height={120} className="w-full h-28 border-2 border-[var(--border-ink)]" />
      {info && (
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
          <span>Duration: {info.duration.toFixed(2)}s</span>
          <span>Sample Rate: {info.sampleRate} Hz</span>
          <span>Channels: {info.channels}</span>
        </div>
      )}
      {slug === "audio-trimmer" && info && (
        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          <label>Start (s): <input type="number" step="0.1" value={startSec} onChange={(e) => setStartSec(Number(e.target.value))} className="w-20 p-1.5 bg-[var(--paper)] border-2 border-[var(--border-ink)]" /></label>
          <label>End (s): <input type="number" step="0.1" value={endSec} onChange={(e) => setEndSec(Number(e.target.value))} className="w-20 p-1.5 bg-[var(--paper)] border-2 border-[var(--border-ink)]" /></label>
          <button onClick={exportWav} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black uppercase brutal-btn">
            Export Trimmed WAV
          </button>
        </div>
      )}
    </div>
  );
}

function VideoFramesTool({ onStatus, initialFile }: ToolProps) {
  const [videoUrl, setVideoUrl] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (initialFile) {
      const u = URL.createObjectURL(initialFile);
      setVideoUrl(u);
      onStatus(`${initialFile.name} loaded`);
      return () => URL.revokeObjectURL(u);
    } else {
      onStatus("Drop an MP4 or WebM video");
    }
  }, [initialFile, onStatus]);

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    c.toBlob((b) => b && downloadBlob(b, `frame-${v.currentTime.toFixed(2)}s.png`), "image/png");
    onStatus(`Captured frame at ${v.currentTime.toFixed(2)}s`);
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton
        label="Choose Video File"
        accept="video/*"
        onFiles={(list) => {
          const f = list[0];
          if (f) {
            setVideoUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return URL.createObjectURL(f);
            });
            onStatus(`${f.name} loaded`);
          }
        }}
      />
      {videoUrl && (
        <>
          <video ref={videoRef} controls src={videoUrl} className="w-full max-h-[380px] border-2 border-[var(--border-ink)] bg-black" />
          <button onClick={capture} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn">
            Capture Current Frame (PNG)
          </button>
        </>
      )}
    </div>
  );
}

export function PdfFileMediaBusinessSocialRenderer(props: ToolProps) {
  switch (props.slug) {
    case "pdf-merge":
      return <PdfMergeTool {...props} />;
    case "pdf-compress":
    case "pdf-split":
    case "pdf-rotate":
    case "pdf-watermark":
    case "pdf-metadata":
      return <PdfSingleTool {...props} />;
    case "images-to-pdf":
      return <ImagesToPdfTool {...props} />;
    case "file-inspector":
      return <FileInspectorTool {...props} />;
    case "zip-tool":
      return <ZipExtractTool {...props} />;
    case "zip-create":
      return <ZipCreateTool {...props} />;
    case "invoice-generator":
    case "receipt-generator":
      return <InvoiceReceiptTool {...props} />;
    case "profit-margin":
      return <ProfitMarginTool {...props} />;
    case "social-image-maker":
      return <SocialImageMakerTool {...props} />;
    case "social-character-counter":
      return <SocialCounterTool {...props} />;
    case "caption-formatter":
      return <CaptionFormatterTool {...props} />;
    case "audio-inspector":
    case "audio-trimmer":
      return <AudioTools {...props} />;
    case "video-frames":
      return <VideoFramesTool {...props} />;
    default:
      return null;
  }
}
