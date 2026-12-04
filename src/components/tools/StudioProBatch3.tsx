"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ToolProps } from "./DataTools";
import JSZip from "jszip";
import { Copy, Download, Upload, Plus } from "lucide-react";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function usePasteImage(onFile: (f: File) => void) {
  useEffect(() => {
    const fn = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const it of Array.from(items)) {
        if (it.type.startsWith("image/")) {
          const f = it.getAsFile();
          if (f) { onFile(f); break; }
        }
      }
    };
    window.addEventListener("paste", fn);
    return () => window.removeEventListener("paste", fn);
  }, [onFile]);
}

// ============================================================================
// 1. IMAGE TO ASCII ART PRO (Width, Charset, Light/Dark, Copy, TXT, HTML, PNG)
// ============================================================================
function AsciiArtStudioPro({ onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [cols, setCols] = useState(100);
  const [charset, setCharset] = useState(" .:-=+*#%@");
  const [darkBg, setDarkBg] = useState(false);
  const [ascii, setAscii] = useState("");

  usePasteImage(setFile);

  useEffect(() => {
    if (!file) return;
    (async () => {
      const bmp = await createImageBitmap(file);
      const rows = Math.max(8, Math.round((bmp.height / bmp.width) * cols * 0.48));
      const c = document.createElement("canvas");
      c.width = cols;
      c.height = rows;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(bmp, 0, 0, cols, rows);
      const d = ctx.getImageData(0, 0, cols, rows).data;
      bmp.close();
      const lines: string[] = [];
      for (let y = 0; y < rows; y++) {
        let line = "";
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          const idx = Math.min(charset.length - 1, Math.floor((darkBg ? lum : 1 - lum) * charset.length));
          line += charset[idx];
        }
        lines.push(line);
      }
      setAscii(lines.join("\n"));
      onStatus(`${cols} × ${rows} characters`);
    })();
  }, [file, cols, charset, darkBg, onStatus]);

  const exportPng = () => {
    if (!ascii) return;
    const lines = ascii.split("\n");
    const c = document.createElement("canvas");
    c.width = Math.max(400, cols * 7);
    c.height = Math.max(200, lines.length * 12 + 24);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = darkBg ? "#111111" : "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = darkBg ? "#f4f4f5" : "#111111";
    ctx.font = "11px monospace";
    lines.forEach((l, i) => ctx.fillText(l, 12, 20 + i * 12));
    c.toBlob((b) => { if (b) downloadBlob(b, "ascii-art.png"); }, "image/png");
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> {file ? "New image" : "Open image (or Ctrl+V)"}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
        </label>
        <button type="button" disabled={!ascii} onClick={exportPng} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40">
          <Download className="w-3.5 h-3.5" /> Export PNG
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 brutal-card p-4 overflow-auto min-h-[380px] flex items-center justify-center bg-[#1a1b20]">
          {!ascii ? (
            <div className="text-xs text-white/70">Drop, choose, or paste (Ctrl+V) an image to generate ASCII art</div>
          ) : (
            <pre className={`p-3 rounded font-mono text-[8px] leading-[1.05] ${darkBg ? "bg-[#111] text-white" : "bg-white text-[#111]"}`}>{ascii}</pre>
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="mono-label font-bold text-[var(--ink-muted)]">CHARACTERS</div>
          <label className="block font-semibold">Width ({cols} chars)<input type="range" min={30} max={140} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="w-full" /></label>
          <select value={charset} onChange={(e) => setCharset(e.target.value)} className="w-full p-2 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono">
            <option value=" .:-=+*#%@">Standard: .:-=+*#%@</option>
            <option value=" .'`^&quot;,:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$">Detailed (70 chars)</option>
            <option value=" ░▒▓█">Blocks: ░▒▓█</option>
          </select>
          <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={darkBg} onChange={(e) => setDarkBg(e.target.checked)} /> Light text on dark background</label>
          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">EXPORT</div>
            <button type="button" disabled={!ascii} onClick={() => { navigator.clipboard.writeText(ascii); onStatus("Copied ASCII"); }} className="w-full py-1.5 brutal-btn bg-[var(--paper)] font-bold disabled:opacity-40">Copy text</button>
            <button type="button" disabled={!ascii} onClick={() => downloadBlob(new Blob([ascii], { type: "text/plain" }), "ascii-art.txt")} className="w-full py-1.5 brutal-btn bg-[var(--paper)] font-bold disabled:opacity-40">Text file (.txt)</button>
            <button type="button" disabled={!ascii} onClick={() => downloadBlob(new Blob([`<!doctype html><pre style="font-family:monospace;line-height:1">${ascii}</pre>`], { type: "text/html" }), "ascii-art.html")} className="w-full py-1.5 brutal-btn bg-[var(--paper)] font-bold disabled:opacity-40">HTML</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. SPRITE SHEET GENERATOR PRO (CSS + JSON + ZIP Download)
// ============================================================================
function SpriteSheetStudioPro({ onStatus }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [cols, setCols] = useState(0);
  const [padding, setPadding] = useState(2);
  const [prefix, setPrefix] = useState("sprite");
  const [codeTab, setCodeTab] = useState<"css" | "json">("css");
  const [cssOut, setCssOut] = useState("");
  const [jsonOut, setJsonOut] = useState("");

  usePasteImage((f) => setFiles((p) => [...p, f]));

  useEffect(() => {
    if (files.length === 0 || !canvasRef.current) return;
    (async () => {
      const bmps = await Promise.all(files.map((f) => createImageBitmap(f)));
      const gridCols = cols > 0 ? cols : Math.ceil(Math.sqrt(bmps.length));
      const rows = Math.ceil(bmps.length / gridCols);
      const cellW = Math.max(...bmps.map((b) => b.width));
      const cellH = Math.max(...bmps.map((b) => b.height));
      const c = canvasRef.current!;
      c.width = gridCols * cellW + Math.max(0, gridCols - 1) * padding;
      c.height = rows * cellH + Math.max(0, rows - 1) * padding;
      const ctx = c.getContext("2d")!;
      ctx.clearRect(0, 0, c.width, c.height);

      const cssLines = [`.${prefix} { background-image: url("sprites.png"); background-repeat: no-repeat; display: inline-block; }`];
      const frames: Record<string, { x: number; y: number; w: number; h: number }> = {};

      bmps.forEach((b, i) => {
        const col = i % gridCols;
        const row = Math.floor(i / gridCols);
        const x = col * (cellW + padding);
        const y = row * (cellH + padding);
        ctx.drawImage(b, x, y);
        const name = files[i].name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "-");
        cssLines.push(`.${prefix}-${name} { width: ${b.width}px; height: ${b.height}px; background-position: -${x}px -${y}px; }`);
        frames[name] = { x, y, w: b.width, h: b.height };
        b.close();
      });
      setCssOut(cssLines.join("\n"));
      setJsonOut(JSON.stringify({ width: c.width, height: c.height, frames }, null, 2));
      onStatus(`${bmps.length} sprites · ${c.width} × ${c.height}`);
    })();
  }, [files, cols, padding, prefix, onStatus]);

  const downloadZip = async () => {
    if (!canvasRef.current || files.length === 0) return;
    const zip = new JSZip();
    const pngBlob = await new Promise<Blob>((res) => canvasRef.current!.toBlob((b) => res(b!), "image/png"));
    zip.file("sprites.png", pngBlob);
    zip.file("sprites.css", cssOut);
    zip.file("sprites.json", jsonOut);
    const z = await zip.generateAsync({ type: "blob" });
    downloadBlob(z, "sprite-sheet.zip");
    onStatus("Downloaded sprite-sheet.zip");
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add images (or Ctrl+V)
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) setFiles((p) => [...p, ...Array.from(e.target.files!)]); }} />
        </label>
        <button type="button" disabled={files.length === 0} onClick={downloadZip} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40">
          <Download className="w-3.5 h-3.5" /> Download ZIP
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 space-y-3">
          <div className="brutal-card bg-[#1a1b20] p-4 min-h-[280px] flex items-center justify-center overflow-auto">
            {files.length === 0 ? <span className="text-xs text-white/70">Add or paste images to pack into a sprite sheet</span> : <canvas ref={canvasRef} className="max-w-full max-h-[340px] object-contain" />}
          </div>
          {cssOut && (
            <div className="brutal-card p-3 space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex gap-1">
                  {(["css", "json"] as const).map((t) => (
                    <button key={t} type="button" onClick={() => setCodeTab(t)} className={`px-2.5 py-1 rounded border border-[var(--border-ink)] text-xs font-bold uppercase ${codeTab === t ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{t}</button>
                  ))}
                </div>
                <button type="button" onClick={() => navigator.clipboard.writeText(codeTab === "css" ? cssOut : jsonOut)} className="px-2.5 py-1 brutal-btn bg-[var(--paper)] text-xs font-bold inline-flex items-center gap-1"><Copy className="w-3 h-3" /> Copy</button>
              </div>
              <pre className="font-mono text-[11px] max-h-40 overflow-auto">{codeTab === "css" ? cssOut : jsonOut}</pre>
            </div>
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-3 text-xs">
          <div className="mono-label font-bold text-[var(--ink-muted)]">LAYOUT</div>
          <label className="block font-semibold">Columns (0 = auto)<input type="number" min={0} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
          <label className="block font-semibold">Padding ({padding}px)<input type="range" min={0} max={32} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full" /></label>
          <label className="block font-semibold">Class prefix<input value={prefix} onChange={(e) => setPrefix(e.target.value)} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. BACKGROUND & SIGNATURE REMOVER STUDIO PRO
// ============================================================================
function BgRemoverStudioPro({ slug, onStatus, initialFile }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [method, setMethod] = useState<"edges" | "everywhere" | "green">(slug === "green-screen-remover" ? "green" : "everywhere");
  const [tolerance, setTolerance] = useState(slug === "signature-extractor" ? 35 : 22);
  const [holdOrig, setHoldOrig] = useState(false);

  const loadFile = (f: File) => {
    const im = new Image();
    im.onload = () => { setImg(im); onStatus(`Loaded ${im.width}×${im.height}`); };
    im.src = URL.createObjectURL(f);
  };
  useEffect(() => { if (initialFile) loadFile(initialFile); }, [initialFile]);
  usePasteImage(loadFile);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const c = canvasRef.current;
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    if (holdOrig) return;

    const id = ctx.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    const refR = slug === "remove-white-background" || slug === "signature-extractor" ? 255 : d[0];
    const refG = slug === "remove-white-background" || slug === "signature-extractor" ? 255 : d[1];
    const refB = slug === "remove-white-background" || slug === "signature-extractor" ? 255 : d[2];

    for (let i = 0; i < d.length; i += 4) {
      if (method === "green") {
        if (d[i + 1] > 100 && d[i + 1] > d[i] + tolerance && d[i + 1] > d[i + 2] + tolerance) d[i + 3] = 0;
      } else {
        const dist = Math.hypot(d[i] - refR, d[i + 1] - refG, d[i + 2] - refB);
        if (dist <= tolerance * 2.4) d[i + 3] = 0;
      }
    }
    ctx.putImageData(id, 0, 0);
  }, [img, method, tolerance, holdOrig, slug]);

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> {img ? "New image" : "Choose image (or Ctrl+V)"}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
        </label>
        <div className="flex gap-2">
          <button type="button" disabled={!img} onMouseDown={() => setHoldOrig(true)} onMouseUp={() => setHoldOrig(false)} onMouseLeave={() => setHoldOrig(false)} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold disabled:opacity-40">Hold for original</button>
          <button type="button" disabled={!img} onClick={() => canvasRef.current?.toBlob((b) => { if (b) downloadBlob(b, `${slug}.png`); }, "image/png")} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40">
            <Download className="w-3.5 h-3.5" /> Export PNG
          </button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] p-6 flex items-center justify-center min-h-[380px]">
          {!img ? <span className="text-xs text-white/70">Drop, choose, or paste (Ctrl+V) an image</span> : <canvas ref={canvasRef} className="max-w-full max-h-[420px] object-contain rounded" />}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="mono-label font-bold text-[var(--ink-muted)]">METHOD</div>
          <div className="grid grid-cols-3 gap-1">
            {([["edges", "From edges"], ["everywhere", "Everywhere"], ["green", "Green screen"]] as const).map(([m, l]) => (
              <button key={m} type="button" onClick={() => setMethod(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${method === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{l}</button>
            ))}
          </div>
          <label className="block font-semibold">Tolerance ({tolerance})<input type="range" min={5} max={100} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full" /></label>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. FAVICON / TEXT-FAVICON / ICO / APP ICON STUDIO PRO
// ============================================================================
function IconFaviconStudioPro({ slug, onStatus }: ToolProps) {
  const [source, setSource] = useState<"letter" | "image">(slug === "text-favicon" ? "letter" : "image");
  const [letter, setLetter] = useState("A");
  const [fg, setFg] = useState("#111111");
  const [bg, setBg] = useState("#FFD84D");
  const [shape, setShape] = useState<"square" | "rounded" | "circle">("rounded");
  const [padding, setPadding] = useState(6);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [siteName, setSiteName] = useState("AtoZ Kit");

  const loadFile = (f: File) => {
    const im = new Image();
    im.onload = () => { setImg(im); setSource("image"); };
    im.src = URL.createObjectURL(f);
  };
  usePasteImage(loadFile);

  const renderIconDataUrl = useMemo(() => {
    if (typeof document === "undefined") return "";
    const c = document.createElement("canvas");
    c.width = 180; c.height = 180;
    const ctx = c.getContext("2d")!;
    const r = shape === "circle" ? 90 : shape === "rounded" ? 36 : 0;
    ctx.beginPath();
    ctx.roundRect(0, 0, 180, 180, r);
    ctx.clip();
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 180, 180);
    const padPx = Math.round((180 * padding) / 100);
    if (source === "image" && img) {
      ctx.drawImage(img, padPx, padPx, 180 - padPx * 2, 180 - padPx * 2);
    } else {
      ctx.fillStyle = fg;
      ctx.font = "900 110px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((letter || "A").slice(0, 2), 90, 96);
    }
    return c.toDataURL("image/png");
  }, [source, img, letter, fg, bg, shape, padding]);

  const headSnippet = `<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">`;

  const downloadZip = async () => {
    const zip = new JSZip();
    for (const sz of [16, 32, 48, 96, 180, 192, 512]) {
      const c = document.createElement("canvas");
      c.width = sz; c.height = sz;
      const ctx = c.getContext("2d")!;
      const im = new Image();
      im.src = renderIconDataUrl;
      await new Promise<void>((res) => { im.onload = () => res(); });
      ctx.drawImage(im, 0, 0, sz, sz);
      const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), "image/png"));
      zip.file(`icon-${sz}x${sz}.png`, blob);
    }
    zip.file("site.webmanifest", JSON.stringify({ name: siteName, icons: [{ src: "/icon-192x192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512x512.png", sizes: "512x512", type: "image/png" }] }, null, 2));
    const z = await zip.generateAsync({ type: "blob" });
    downloadBlob(z, `${slug}-pack.zip`);
    onStatus("Downloaded icon pack ZIP");
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> Choose image (or Ctrl+V)
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
        </label>
        <button type="button" onClick={downloadZip} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5" /> Download ZIP
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 space-y-3">
          <div className="brutal-card p-4 space-y-3">
            <div className="mono-label font-bold text-[var(--ink-muted)]">PREVIEW (16–180px LIGHT &amp; DARK)</div>
            <div className="grid sm:grid-cols-2 gap-3">
              {[false, true].map((dark, idx) => (
                <div key={idx} className={`p-4 rounded-xl border border-[var(--border-ink)] flex items-end gap-3 ${dark ? "bg-[#141418] text-white" : "bg-white text-[#111]"}`}>
                  {[16, 32, 48, 96].map((sz) => (
                    <div key={sz} className="text-center">
                      {renderIconDataUrl && <img src={renderIconDataUrl} alt="" style={{ width: sz, height: sz }} className="mx-auto" />}
                      <div className="font-mono text-[10px] opacity-60 mt-1">{sz}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="brutal-card p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="mono-label font-bold text-[var(--ink-muted)]">ADD TO YOUR &lt;HEAD&gt;</span>
              <button type="button" onClick={() => navigator.clipboard.writeText(headSnippet)} className="px-2.5 py-1 brutal-btn bg-[var(--paper)] text-xs font-bold">Copy</button>
            </div>
            <pre className="font-mono text-[11px] overflow-auto">{headSnippet}</pre>
          </div>
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-1">
            {(["image", "letter"] as const).map((s) => (
              <button key={s} type="button" onClick={() => setSource(s)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold capitalize ${source === s ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{s === "letter" ? "Letter / emoji" : "Image"}</button>
            ))}
          </div>
          {source === "letter" && (
            <div className="space-y-2">
              <input value={letter} onChange={(e) => setLetter(e.target.value)} maxLength={2} className="w-full p-2 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-bold" />
              <label className="flex items-center gap-2 font-mono"><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} /> Text {fg}</label>
            </div>
          )}
          <div className="grid grid-cols-3 gap-1">
            {(["square", "rounded", "circle"] as const).map((sh) => (
              <button key={sh} type="button" onClick={() => setShape(sh)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold capitalize ${shape === sh ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{sh}</button>
            ))}
          </div>
          <label className="block font-semibold">Padding ({padding}%)<input type="range" min={0} max={25} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full" /></label>
          <label className="flex items-center gap-2 font-mono"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} /> BG {bg}</label>
          <label className="block font-semibold">Site name<input value={siteName} onChange={(e) => setSiteName(e.target.value)} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)]" /></label>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. GIF MAKER STUDIO PRO (Pure-JS GIF89a Encoder + Timing/Size/Frames)
// ============================================================================
function encodeGif89a(frames: ImageData[], width: number, height: number, delayCs: number, loop: boolean): Uint8Array {
  const out: number[] = [];
  const pushStr = (s: string) => { for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); };
  const push16 = (v: number) => { out.push(v & 0xff, (v >> 8) & 0xff); };
  // 216 web-safe palette (6x6x6) + 40 grays
  const palette: number[] = [];
  for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) palette.push(r * 51, g * 51, b * 51);
  for (let i = 0; i < 40; i++) { const v = Math.round((i / 39) * 255); palette.push(v, v, v); }

  pushStr("GIF89a");
  push16(width); push16(height);
  out.push(0xf7, 0x00, 0x00); // GCT flag + 256 colors
  out.push(...palette);
  if (loop) {
    out.push(0x21, 0xff, 0x0b);
    pushStr("NETSCAPE2.0");
    out.push(0x03, 0x01, 0x00, 0x00, 0x00);
  }

  for (const frame of frames) {
    out.push(0x21, 0xf9, 0x04, 0x04);
    push16(delayCs);
    out.push(0x00, 0x00);
    out.push(0x2c);
    push16(0); push16(0); push16(width); push16(height);
    out.push(0x00);
    // Uncompressed LZW stream (clear code 256 + 126 pixel runs)
    const minCodeSize = 8;
    out.push(minCodeSize);
    const d = frame.data;
    const total = width * height;
    const block: number[] = [];
    let bitBuf = 0, bitCnt = 0;
    const writeCode = (code: number) => {
      bitBuf |= code << bitCnt;
      bitCnt += 9;
      while (bitCnt >= 8) {
        block.push(bitBuf & 0xff);
        if (block.length === 255) { out.push(255, ...block); block.length = 0; }
        bitBuf >>= 8; bitCnt -= 8;
      }
    };
    writeCode(256);
    for (let i = 0; i < total; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      const idx = Math.round((r / 255) * 5) * 36 + Math.round((g / 255) * 5) * 6 + Math.round((b / 255) * 5);
      writeCode(idx);
      if ((i + 1) % 120 === 0) writeCode(256);
    }
    writeCode(257);
    if (bitCnt > 0) block.push(bitBuf & 0xff);
    if (block.length > 0) out.push(block.length, ...block);
    out.push(0x00);
  }
  out.push(0x3b);
  return new Uint8Array(out);
}

function GifMakerStudioPro({ onStatus }: ToolProps) {
  const [frames, setFrames] = useState<{ id: number; name: string; url: string; img: HTMLImageElement }[]>([]);
  const [delayMs, setDelayMs] = useState(500);
  const [loop, setLoop] = useState(true);
  const [width, setWidth] = useState(488);
  const [fitMode, setFitMode] = useState<"fit" | "fill">("fit");
  const [previewIdx, setPreviewIdx] = useState(0);

  const addFile = (f: File) => {
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => setFrames((p) => [...p, { id: Date.now() + Math.random(), name: f.name, url, img: im }]);
    im.src = url;
  };
  usePasteImage(addFile);

  useEffect(() => {
    if (frames.length <= 1) return;
    const t = setInterval(() => setPreviewIdx((i) => (i + 1) % frames.length), delayMs);
    return () => clearInterval(t);
  }, [frames.length, delayMs]);

  const height = frames[0] ? Math.max(64, Math.round((width * frames[0].img.height) / frames[0].img.width)) : Math.round(width * 0.56);

  const makeGif = () => {
    if (frames.length === 0) return;
    const c = document.createElement("canvas");
    c.width = width; c.height = height;
    const ctx = c.getContext("2d")!;
    const imgs: ImageData[] = frames.map((fr) => {
      ctx.fillStyle = "#111216";
      ctx.fillRect(0, 0, width, height);
      const scale = fitMode === "fill" ? Math.max(width / fr.img.width, height / fr.img.height) : Math.min(width / fr.img.width, height / fr.img.height);
      const dw = fr.img.width * scale, dh = fr.img.height * scale;
      ctx.drawImage(fr.img, (width - dw) / 2, (height - dh) / 2, dw, dh);
      return ctx.getImageData(0, 0, width, height);
    });
    const bytes = encodeGif89a(imgs, width, height, Math.max(2, Math.round(delayMs / 10)), loop);
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const blob = new Blob([ab], { type: "image/gif" });
    downloadBlob(blob, "animated.gif");
    onStatus(`Created animated.gif (${frames.length} frames, ${Math.round(blob.size / 1024)} KB)`);
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> Add frames (or Ctrl+V)
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) Array.from(e.target.files).forEach(addFile); }} />
        </label>
        <button type="button" disabled={frames.length === 0} onClick={makeGif} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold disabled:opacity-40">
          Make GIF
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[480px]">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] flex flex-col items-center justify-center p-6">
          {frames.length === 0 ? (
            <div className="text-xs text-white/60">Add or paste (Ctrl+V) image frames to build an animated GIF</div>
          ) : (
            <>
              <img src={frames[previewIdx % frames.length].url} alt="GIF preview" className="max-w-full max-h-[380px] object-contain rounded border border-white/10" />
              <div className="mt-2 font-mono text-[11px] text-white/60">PREVIEW · Frame {(previewIdx % frames.length) + 1}/{frames.length}</div>
            </>
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">TIMING</div>
            <label className="block font-semibold">Frame duration ({delayMs} ms)<input type="range" min={100} max={2000} step={50} value={delayMs} onChange={(e) => setDelayMs(Number(e.target.value))} className="w-full" /></label>
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Loop forever</label>
          </div>
          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">SIZE ({width}px × {height}px)</div>
            <input type="range" min={64} max={800} step={8} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="w-full" />
            <div className="grid grid-cols-2 gap-1">
              {(["fit", "fill"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setFitMode(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold capitalize ${fitMode === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{m}</button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[64, 128, 256].map((p) => (
                <button key={p} type="button" onClick={() => setWidth(p)} className={`py-1 rounded border border-[var(--border-ink)] font-mono font-bold ${width === p ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{p}</button>
              ))}
            </div>
          </div>
          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-1.5">
            <div className="mono-label font-bold text-[var(--ink-muted)]">FRAMES · {frames.length}</div>
            {frames.map((fr, i) => (
              <div key={fr.id} className="flex items-center justify-between gap-2 p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono text-[11px]">
                <span className="truncate">{i + 1}. {fr.name}</span>
                <button type="button" onClick={() => setFrames((p) => p.filter((x) => x.id !== fr.id))} className="text-red-500 font-bold px-1">×</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudioProBatch3Renderer(props: ToolProps) {
  switch (props.slug) {
    case "gif-maker":
      return <GifMakerStudioPro {...props} />;
    case "image-to-ascii":
      return <AsciiArtStudioPro {...props} />;
    case "sprite-sheet-generator":
      return <SpriteSheetStudioPro {...props} />;
    case "remove-background":
    case "remove-white-background":
    case "signature-extractor":
    case "green-screen-remover":
      return <BgRemoverStudioPro {...props} />;
    case "favicon-generator":
    case "text-favicon":
    case "image-to-ico":
    case "app-icon-generator":
      return <IconFaviconStudioPro {...props} />;
    default:
      return null;
  }
}
