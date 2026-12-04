"use client";

import React, { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import { Upload } from "lucide-react";

interface ToolProps {
  slug: string;
  onStatus: (msg: string) => void;
  initialFile?: File | null;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function usePasteImage(onFile: (f: File) => void) {
  const cb = useRef(onFile);
  cb.current = onFile;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const it of Array.from(items)) {
        if (it.type.startsWith("image/")) {
          const f = it.getAsFile();
          if (f) {
            cb.current(f);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);
}

// ============================================================================
// 1. IMAGE WATERMARK STUDIO PRO
// ============================================================================
function ImageWatermarkStudioPro({ onStatus, initialFile }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [text, setText] = useState("© Your Name");
  const [color, setColor] = useState("#FFFFFF");
  const [sizePct, setSizePct] = useState(5);
  const [opacity, setOpacity] = useState(60);
  const [weight, setWeight] = useState<"400" | "700" | "900">("700");
  const [shadow, setShadow] = useState(true);
  const [place, setPlace] = useState<"top-left" | "center" | "top-right" | "bottom-left" | "tile" | "bottom-right">("bottom-right");
  const [fmt, setFmt] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");

  const loadFile = (f: File) => {
    const im = new Image();
    im.onload = () => { setImg(im); onStatus(`Loaded ${f.name}`); };
    im.src = URL.createObjectURL(f);
  };
  usePasteImage(loadFile);
  useEffect(() => { if (initialFile) loadFile(initialFile); }, [initialFile]);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const c = canvasRef.current;
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    if (!text.trim()) return;
    const fs = Math.max(14, Math.round((img.width * sizePct) / 100));
    ctx.save();
    ctx.globalAlpha = opacity / 100;
    ctx.font = `${weight} ${fs}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = color;
    if (shadow) {
      ctx.shadowColor = "rgba(0,0,0,0.65)";
      ctx.shadowBlur = Math.max(4, Math.round(fs * 0.18));
      ctx.shadowOffsetY = Math.max(2, Math.round(fs * 0.06));
    }
    const pad = Math.round(fs * 0.8);
    if (place === "tile") {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const stepX = Math.max(160, ctx.measureText(text).width + fs * 2);
      const stepY = Math.max(110, fs * 3.5);
      for (let y = stepY / 2; y < img.height; y += stepY) {
        for (let x = stepX / 2; x < img.width; x += stepX) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(-0.45);
          ctx.fillText(text, 0, 0);
          ctx.restore();
        }
      }
    } else {
      const isLeft = place.endsWith("left");
      const isRight = place.endsWith("right");
      const isTop = place.startsWith("top");
      const isBottom = place.startsWith("bottom");
      ctx.textAlign = isLeft ? "left" : isRight ? "right" : "center";
      ctx.textBaseline = isTop ? "top" : isBottom ? "bottom" : "middle";
      const x = isLeft ? pad : isRight ? img.width - pad : img.width / 2;
      const y = isTop ? pad : isBottom ? img.height - pad : img.height / 2;
      ctx.fillText(text, x, y);
    }
    ctx.restore();
  }, [img, text, color, sizePct, opacity, weight, shadow, place]);

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <button type="button" onClick={() => setImg(null)} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold">Clear</button>
        <button type="button" disabled={!img} onClick={() => canvasRef.current?.toBlob((b) => { if (b) { downloadBlob(b, `watermarked.${fmt === "image/jpeg" ? "jpg" : fmt === "image/webp" ? "webp" : "png"}`); onStatus("Downloaded watermarked image"); } }, fmt, 0.92)} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold disabled:opacity-40">Download</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[480px]">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] flex items-center justify-center p-6">
          {!img ? (
            <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-white/25 rounded-2xl cursor-pointer text-white/80">
              <Upload className="w-8 h-8 mb-3" />
              <span className="font-bold text-sm">Drop, choose, or paste (Ctrl+V) an image</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
            </label>
          ) : (
            <canvas ref={canvasRef} className="max-w-full max-h-[440px] object-contain" />
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">TEXT</div>
            <input value={text} onChange={(e) => setText(e.target.value)} className="w-full p-2 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-semibold" />
            <label className="flex items-center gap-2 font-mono"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} /> {color}</label>
            <label className="block font-semibold">Size ({sizePct}%)<input type="range" min={1} max={20} value={sizePct} onChange={(e) => setSizePct(Number(e.target.value))} className="w-full" /></label>
            <label className="block font-semibold">Opacity ({opacity}%)<input type="range" min={5} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full" /></label>
            <div className="grid grid-cols-3 gap-1">
              {([["400", "Regular"], ["700", "Bold"], ["900", "Black"]] as const).map(([w, l]) => (
                <button key={w} type="button" onClick={() => setWeight(w)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${weight === w ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{l}</button>
              ))}
            </div>
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={shadow} onChange={(e) => setShadow(e.target.checked)} /> Drop shadow</label>
          </div>
          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">PLACEMENT</div>
            <div className="grid grid-cols-3 gap-1">
              {(["top-left", "center", "top-right", "bottom-left", "tile", "bottom-right"] as const).map((p) => (
                <button key={p} type="button" onClick={() => setPlace(p)} className={`py-1.5 px-1 rounded border border-[var(--border-ink)] font-bold capitalize text-[11px] ${place === p ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{p.replace("-", " ")}</button>
              ))}
            </div>
          </div>
          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">OUTPUT</div>
            <div className="grid grid-cols-3 gap-1">
              {([["image/png", "PNG"], ["image/jpeg", "JPEG"], ["image/webp", "WebP"]] as const).map(([m, l]) => (
                <button key={m} type="button" onClick={() => setFmt(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${fmt === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{l}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. IMAGE COMPARE STUDIO PRO (Slider / Side-by-Side / Pixel Difference)
// ============================================================================
function ImageCompareStudioPro({ onStatus }: ToolProps) {
  const [imgA, setImgA] = useState<{ name: string; url: string; img: HTMLImageElement; size: number } | null>(null);
  const [imgB, setImgB] = useState<{ name: string; url: string; img: HTMLImageElement; size: number } | null>(null);
  const [mode, setMode] = useState<"slider" | "side" | "diff">("side");
  const [split, setSplit] = useState(50);
  const [diffPct, setDiffPct] = useState<number | null>(null);
  const diffRef = useRef<HTMLCanvasElement | null>(null);

  const loadSlot = (slot: "A" | "B", f: File) => {
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => {
      const obj = { name: f.name, url, img: im, size: f.size };
      if (slot === "A") setImgA(obj);
      else setImgB(obj);
      onStatus(`Loaded image ${slot}: ${f.name}`);
    };
    im.src = url;
  };
  usePasteImage((f) => loadSlot(imgA ? "B" : "A", f));

  useEffect(() => {
    if (!imgA || !imgB) { setDiffPct(null); return; }
    const w = Math.min(800, imgA.img.width);
    const h = Math.round((w * imgA.img.height) / imgA.img.width);
    const c1 = document.createElement("canvas"); c1.width = w; c1.height = h;
    const c2 = document.createElement("canvas"); c2.width = w; c2.height = h;
    const ctx1 = c1.getContext("2d")!; ctx1.drawImage(imgA.img, 0, 0, w, h);
    const ctx2 = c2.getContext("2d")!; ctx2.drawImage(imgB.img, 0, 0, w, h);
    const d1 = ctx1.getImageData(0, 0, w, h).data;
    const d2 = ctx2.getImageData(0, 0, w, h).data;
    const out = ctx1.createImageData(w, h);
    let changed = 0;
    for (let i = 0; i < d1.length; i += 4) {
      const dr = Math.abs(d1[i] - d2[i]);
      const dg = Math.abs(d1[i + 1] - d2[i + 1]);
      const db = Math.abs(d1[i + 2] - d2[i + 2]);
      if (dr + dg + db > 18) {
        changed++;
        out.data[i] = 255; out.data[i + 1] = 107; out.data[i + 2] = 53; out.data[i + 3] = 255;
      } else {
        out.data[i] = d1[i] * 0.25; out.data[i + 1] = d1[i + 1] * 0.25; out.data[i + 2] = d1[i + 2] * 0.25; out.data[i + 3] = 255;
      }
    }
    setDiffPct(Number(((changed / (w * h)) * 100).toFixed(2)));
    if (diffRef.current && mode === "diff") {
      diffRef.current.width = w; diffRef.current.height = h;
      diffRef.current.getContext("2d")!.putImageData(out, 0, 0);
    }
  }, [imgA, imgB, mode]);

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex gap-1">
          {(["slider", "side", "diff"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={`px-3 py-1.5 rounded border border-[var(--border-ink)] capitalize ${mode === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>
              {m === "side" ? "Side by side" : m === "diff" ? "Difference" : "Slider"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {diffPct !== null && (
            <span className="px-3 py-1 rounded-lg bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border border-[var(--border-ink)] font-mono">
              CHANGED PIXELS: {diffPct}%
            </span>
          )}
          <button type="button" onClick={() => { setImgA(imgB); setImgB(imgA); }} className="px-3 py-1.5 brutal-btn bg-[var(--paper)]">Swap</button>
          <button type="button" onClick={() => { setImgA(null); setImgB(null); }} className="px-3 py-1.5 brutal-btn bg-[var(--paper)]">Reset</button>
        </div>
      </div>

      {mode === "diff" && imgA && imgB ? (
        <div className="brutal-card bg-[#1a1b20] p-6 flex items-center justify-center min-h-[380px]">
          <canvas ref={diffRef} className="max-w-full max-h-[420px] object-contain" />
        </div>
      ) : mode === "slider" && imgA && imgB ? (
        <div className="brutal-card bg-[#1a1b20] p-6 space-y-3">
          <div className="relative mx-auto max-w-3xl overflow-hidden rounded border border-white/10">
            <img src={imgB.url} alt="B" className="w-full max-h-[420px] object-contain block" />
            <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
              <img src={imgA.url} alt="A" className="w-full max-h-[420px] object-contain block" />
            </div>
          </div>
          <input type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} className="w-full accent-[var(--accent-yellow)]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {([["A", imgA], ["B", imgB]] as const).map(([slot, item]) => (
            <label key={slot} className="brutal-card bg-[#1a1b20] p-6 min-h-[320px] flex flex-col items-center justify-center cursor-pointer text-white/80">
              {item ? (
                <>
                  <img src={item.url} alt={slot} className="max-h-[260px] object-contain rounded" />
                  <div className="mt-2 font-mono text-[11px] text-white/60">{slot} · {item.name} · {formatBytes(item.size)} · {item.img.width}×{item.img.height}</div>
                </>
              ) : (
                <>
                  <Upload className="w-7 h-7 mb-2" />
                  <span className="font-bold text-xs">Drop, choose, or paste Image {slot}</span>
                </>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadSlot(slot, f); }} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. IMAGE DIMENSIONS & METADATA STRIPPER PRO
// ============================================================================
function ImageDimensionsStudioPro({ onStatus, initialFile }: ToolProps) {
  const [info, setInfo] = useState<{ name: string; url: string; w: number; h: number; size: number; type: string; img: HTMLImageElement } | null>(null);
  const loadFile = (f: File) => {
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => {
      setInfo({ name: f.name, url, w: im.width, h: im.height, size: f.size, type: f.type || "image/png", img: im });
      onStatus(`${im.width} × ${im.height} px · ${formatBytes(f.size)}`);
    };
    im.src = url;
  };
  usePasteImage(loadFile);
  useEffect(() => { if (initialFile) loadFile(initialFile); }, [initialFile]);

  const stripAndDownload = () => {
    if (!info) return;
    const c = document.createElement("canvas");
    c.width = info.w; c.height = info.h;
    c.getContext("2d")!.drawImage(info.img, 0, 0);
    c.toBlob((b) => { if (b) { downloadBlob(b, `clean-${info.name}`); onStatus("Downloaded metadata-stripped image"); } }, info.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.94);
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <button type="button" onClick={() => setInfo(null)} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold">Close</button>
        <button type="button" disabled={!info} onClick={stripAndDownload} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold disabled:opacity-40">
          Remove metadata &amp; download
        </button>
      </div>
      {!info ? (
        <label className="brutal-card p-12 flex flex-col items-center justify-center cursor-pointer min-h-[300px]">
          <Upload className="w-8 h-8 mb-3 text-[var(--ink-muted)]" />
          <div className="font-bold text-sm">Drop, choose, or paste (Ctrl+V) an image</div>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
        </label>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 space-y-3">
            <div className="brutal-card p-4 bg-[#1a1b20] flex justify-center">
              <img src={info.url} alt={info.name} className="max-h-[260px] object-contain rounded" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="brutal-card p-4">
                <div className="mono-label text-[10px] text-[var(--ink-muted)]">DIMENSIONS</div>
                <div className="font-mono font-black text-xl">{info.w} × {info.h}</div>
                <div className="text-xs text-[var(--ink-muted)]">{((info.w * info.h) / 1e6).toFixed(2)} MP · {(info.w / info.h).toFixed(3)}</div>
              </div>
              <div className="brutal-card p-4">
                <div className="mono-label text-[10px] text-[var(--ink-muted)]">FILE</div>
                <div className="font-mono font-black text-xl">{formatBytes(info.size)}</div>
                <div className="text-xs text-[var(--ink-muted)]">{info.type}</div>
              </div>
            </div>
          </div>
          <div className="lg:col-span-6 space-y-3">
            <div className="brutal-card p-5 border-emerald-500/40 bg-emerald-500/10">
              <div className="font-black text-sm uppercase text-emerald-400">Browser-Safe Clean Re-encode Ready</div>
              <p className="text-xs text-[var(--ink-muted)] mt-1">Click &quot;Remove metadata &amp; download&quot; to strip EXIF, GPS, camera, and software headers locally.</p>
            </div>
            <div className="brutal-card p-4 text-xs font-mono space-y-1">
              <div className="font-bold text-[var(--ink-muted)] mb-2">TECHNICAL FIELDS</div>
              <div>Filename: {info.name}</div>
              <div>Width: {info.w} px</div>
              <div>Height: {info.h} px</div>
              <div>Aspect Ratio: {(info.w / info.h).toFixed(4)}</div>
              <div>MIME Type: {info.type}</div>
              <div>File Size: {info.size} bytes</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. CONTACT SHEET STUDIO PRO
// ============================================================================
function ContactSheetStudioPro({ onStatus }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [items, setItems] = useState<{ name: string; img: HTMLImageElement }[]>([]);
  const [cols, setCols] = useState(4);
  const [cellSize, setCellSize] = useState(320);
  const [spacing, setSpacing] = useState(24);
  const [showNames, setShowNames] = useState(true);
  const [title, setTitle] = useState("");
  const [bgHex, setBgHex] = useState("#F4F0E8");
  const [fmt, setFmt] = useState<"image/jpeg" | "image/png" | "image/webp">("image/jpeg");

  const addFile = (f: File) => {
    const im = new Image();
    im.onload = () => setItems((p) => [...p, { name: f.name, img: im }]);
    im.src = URL.createObjectURL(f);
  };
  usePasteImage(addFile);

  useEffect(() => {
    if (items.length === 0 || !canvasRef.current) return;
    const rows = Math.ceil(items.length / cols);
    const titleH = title.trim() ? 64 : 0;
    const labelH = showNames ? 28 : 0;
    const cw = cols * cellSize + (cols + 1) * spacing;
    const ch = titleH + rows * (cellSize + labelH) + (rows + 1) * spacing;
    const c = canvasRef.current;
    c.width = cw; c.height = ch;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, cw, ch);
    if (title.trim()) {
      ctx.fillStyle = "#18181b";
      ctx.font = "bold 28px Inter, sans-serif";
      ctx.fillText(title, spacing, spacing + 28);
    }
    items.forEach(({ name, img }, i) => {
      const r = Math.floor(i / cols), col = i % cols;
      const x = spacing + col * (cellSize + spacing);
      const y = titleH + spacing + r * (cellSize + labelH + spacing);
      const sc = Math.min(cellSize / img.width, cellSize / img.height);
      const dw = img.width * sc, dh = img.height * sc;
      ctx.drawImage(img, x + (cellSize - dw) / 2, y + (cellSize - dh) / 2, dw, dh);
      if (showNames) {
        ctx.fillStyle = "#3f3f46";
        ctx.font = "14px monospace";
        ctx.fillText(name.slice(0, 28), x, y + cellSize + 18);
      }
    });
  }, [items, cols, cellSize, spacing, showNames, title, bgHex]);

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <button type="button" onClick={() => setItems([])} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold">Clear</button>
        <button type="button" disabled={items.length === 0} onClick={() => canvasRef.current?.toBlob((b) => { if (b) { downloadBlob(b, `contact-sheet.${fmt === "image/jpeg" ? "jpg" : fmt === "image/webp" ? "webp" : "png"}`); onStatus("Downloaded contact sheet"); } }, fmt, 0.92)} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold disabled:opacity-40">Download</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[460px]">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] flex items-center justify-center p-6">
          {items.length === 0 ? (
            <div className="text-xs text-white/60">Add or paste (Ctrl+V) images to build a contact sheet</div>
          ) : (
            <canvas ref={canvasRef} className="max-w-full max-h-[420px] object-contain rounded" />
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-3 text-xs">
          <div className="mono-label font-bold text-[var(--ink-muted)]">GRID</div>
          <label className="block font-semibold">Columns<input type="number" min={1} max={10} value={cols} onChange={(e) => setCols(Math.max(1, Number(e.target.value)))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
          <label className="block font-semibold">Cell size ({cellSize}px)<input type="range" min={120} max={600} step={20} value={cellSize} onChange={(e) => setCellSize(Number(e.target.value))} className="w-full" /></label>
          <label className="block font-semibold">Spacing ({spacing}px)<input type="range" min={0} max={64} value={spacing} onChange={(e) => setSpacing(Number(e.target.value))} className="w-full" /></label>
          <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={showNames} onChange={(e) => setShowNames(e.target.checked)} /> Show file names</label>
          <label className="block font-semibold">Title (optional)<input value={title} placeholder="Shoot · 12 March" onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)]" /></label>
          <label className="flex items-center gap-2 font-mono"><input type="color" value={bgHex} onChange={(e) => setBgHex(e.target.value)} /> {bgHex}</label>
          <div className="grid grid-cols-3 gap-1">
            {([["image/jpeg", "JPEG"], ["image/png", "PNG"], ["image/webp", "WebP"]] as const).map(([m, l]) => (
              <button key={m} type="button" onClick={() => setFmt(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${fmt === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{l}</button>
            ))}
          </div>
          <label className="block text-center py-2 border border-dashed border-[var(--border-ink)] rounded cursor-pointer font-bold">
            + Add images ({items.length})
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) Array.from(e.target.files).forEach(addFile); }} />
          </label>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. COLOR EXTRACTOR & PALETTE FROM IMAGE PRO
// ============================================================================
function ColorExtractorStudioPro({ onStatus, initialFile }: ToolProps) {
  const [url, setUrl] = useState("");
  const [count, setCount] = useState(8);
  const [fmt, setFmt] = useState<"HEX" | "RGB" | "HSL">("HEX");
  const [swatches, setSwatches] = useState<{ hex: string; pct: number }[]>([]);

  const loadFile = (f: File) => {
    const u = URL.createObjectURL(f);
    setUrl(u);
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = 80; c.height = 80;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(im, 0, 0, 80, 80);
      const d = ctx.getImageData(0, 0, 80, 80).data;
      const map = new Map<string, number>();
      for (let i = 0; i < d.length; i += 4) {
        const r = Math.round(d[i] / 24) * 24;
        const g = Math.round(d[i + 1] / 24) * 24;
        const b = Math.round(d[i + 2] / 24) * 24;
        const hex = `#${[r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, "0")).join("")}`;
        map.set(hex, (map.get(hex) || 0) + 1);
      }
      const sorted = Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12);
      const total = sorted.reduce((a, b) => a + b[1], 0) || 1;
      setSwatches(sorted.map(([hex, n]) => ({ hex, pct: Math.max(1, Math.round((n / total) * 100)) })));
      onStatus(`Extracted ${Math.min(count, sorted.length)} dominant colors`);
    };
    im.src = u;
  };
  usePasteImage(loadFile);
  useEffect(() => { if (initialFile) loadFile(initialFile); }, [initialFile]);

  const shown = swatches.slice(0, count);
  const cssVars = `:root {\n${shown.map((s, i) => `  --color-${i + 1}: ${s.hex};`).join("\n")}\n}`;

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <button type="button" onClick={() => { setUrl(""); setSwatches([]); }} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold">Close</button>
        <button type="button" disabled={shown.length === 0} onClick={() => { navigator.clipboard.writeText(cssVars); onStatus("Copied CSS variables"); }} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold disabled:opacity-40">Copy CSS</button>
      </div>
      {!url ? (
        <label className="brutal-card p-12 flex flex-col items-center justify-center cursor-pointer min-h-[280px]">
          <Upload className="w-8 h-8 mb-3 text-[var(--ink-muted)]" />
          <div className="font-bold text-sm">Drop, choose, or paste (Ctrl+V) an image to extract colors</div>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
        </label>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 brutal-card p-4 bg-[#1a1b20] flex items-center justify-center">
            <img src={url} alt="Sample" className="max-h-[340px] object-contain rounded" />
          </div>
          <div className="lg:col-span-7 brutal-card p-4 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex-1 font-semibold">Colors ({count})<input type="range" min={2} max={12} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full" /></label>
              <div className="flex gap-1">
                {(["HEX", "RGB", "HSL"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setFmt(m)} className={`px-2.5 py-1 rounded border border-[var(--border-ink)] font-bold ${fmt === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{m}</button>
                ))}
              </div>
            </div>
            <div className="h-7 rounded overflow-hidden flex border border-[var(--border-ink)]">
              {shown.map((s) => <div key={s.hex} style={{ width: `${s.pct}%`, backgroundColor: s.hex }} />)}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {shown.map((s) => (
                <button key={s.hex} type="button" onClick={() => { navigator.clipboard.writeText(s.hex); onStatus(`Copied ${s.hex}`); }} className="brutal-card-sm overflow-hidden text-left">
                  <div className="h-12 flex items-end p-1.5 font-mono text-[10px] font-bold text-white" style={{ backgroundColor: s.hex }}>{s.pct}%</div>
                  <div className="p-2 font-mono font-bold">{s.hex}</div>
                </button>
              ))}
            </div>
            <pre className="p-3 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono text-[11px] overflow-auto">{cssVars}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 6. IMAGE SPLITTER STUDIO PRO (Grid 3x1, 2x2, 3x3, 1x2, 4x4 + ZIP)
// ============================================================================
function ImageSplitStudioPro({ onStatus, initialFile }: ToolProps) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(1);
  const [fmt, setFmt] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadFile = (f: File) => {
    const im = new Image();
    im.onload = () => { setImg(im); onStatus(`Loaded ${f.name} (${im.width}×${im.height})`); };
    im.src = URL.createObjectURL(f);
  };
  usePasteImage(loadFile);
  useEffect(() => { if (initialFile) loadFile(initialFile); }, [initialFile]);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const c = canvasRef.current;
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(2, Math.round(img.width / 400));
    ctx.setLineDash([8, 6]);
    for (let i = 1; i < cols; i++) {
      const x = (img.width / cols) * i;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, img.height); ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const y = (img.height / rows) * j;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(img.width, y); ctx.stroke();
    }
  }, [img, cols, rows]);

  const downloadTiles = async () => {
    if (!img) return;
    const zip = new JSZip();
    const tw = Math.floor(img.width / cols), th = Math.floor(img.height / rows);
    const ext = fmt === "image/jpeg" ? "jpg" : fmt === "image/webp" ? "webp" : "png";
    let idx = 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tc = document.createElement("canvas");
        tc.width = tw; tc.height = th;
        tc.getContext("2d")!.drawImage(img, c * tw, r * th, tw, th, 0, 0, tw, th);
        const blob = await new Promise<Blob>((res) => tc.toBlob((b) => res(b!), fmt, 0.92));
        zip.file(`tile-${idx++}.${ext}`, blob);
      }
    }
    downloadBlob(await zip.generateAsync({ type: "blob" }), `split-${cols}x${rows}.zip`);
    onStatus(`Exported ${cols * rows} tiles`);
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <button type="button" onClick={() => setImg(null)} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold">Close</button>
        <button type="button" disabled={!img} onClick={downloadTiles} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold disabled:opacity-40">Download {cols * rows} tiles</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[460px]">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] flex items-center justify-center p-6">
          {!img ? (
            <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-white/25 rounded-2xl cursor-pointer text-white/80">
              <Upload className="w-8 h-8 mb-3" />
              <span className="font-bold text-sm">Drop, choose, or paste (Ctrl+V) an image to split</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
            </label>
          ) : (
            <canvas ref={canvasRef} className="max-w-full max-h-[420px] object-contain" />
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="mono-label font-bold text-[var(--ink-muted)]">GRID</div>
          <div className="flex flex-wrap gap-1">
            {([[3, 1], [2, 2], [3, 3], [1, 2], [4, 4]] as const).map(([c, r]) => (
              <button key={`${c}x${r}`} type="button" onClick={() => { setCols(c); setRows(r); }} className={`px-2.5 py-1.5 rounded border border-[var(--border-ink)] font-mono font-bold ${cols === c && rows === r ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{c} × {r}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="font-semibold">Columns<input type="number" min={1} max={12} value={cols} onChange={(e) => setCols(Math.max(1, Number(e.target.value)))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
            <label className="font-semibold">Rows<input type="number" min={1} max={12} value={rows} onChange={(e) => setRows(Math.max(1, Number(e.target.value)))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
          </div>
          <div className="mono-label font-bold text-[var(--ink-muted)]">OUTPUT</div>
          <div className="grid grid-cols-3 gap-1">
            {([["image/png", "PNG"], ["image/jpeg", "JPEG"], ["image/webp", "WebP"]] as const).map(([m, l]) => (
              <button key={m} type="button" onClick={() => setFmt(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${fmt === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{l}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. REDACT / PIXELATE / BLUR AREAS STUDIO PRO
// ============================================================================
function RedactPixelateStudioPro({ onStatus, initialFile }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [mode, setMode] = useState<"pixelate" | "blur" | "black">("pixelate");
  const [areas, setAreas] = useState<{ x: number; y: number; w: number; h: number; mode: "pixelate" | "blur" | "black" }[]>([]);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);

  const loadFile = (f: File) => {
    const im = new Image();
    im.onload = () => { setImg(im); setAreas([]); onStatus(`Loaded ${f.name}`); };
    im.src = URL.createObjectURL(f);
  };
  usePasteImage(loadFile);
  useEffect(() => { if (initialFile) loadFile(initialFile); }, [initialFile]);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const c = canvasRef.current;
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    for (const a of areas) {
      if (a.mode === "black") {
        ctx.fillStyle = "#09090b";
        ctx.fillRect(a.x, a.y, a.w, a.h);
      } else if (a.mode === "blur") {
        ctx.save();
        ctx.beginPath(); ctx.rect(a.x, a.y, a.w, a.h); ctx.clip();
        ctx.filter = "blur(18px)";
        ctx.drawImage(img, 0, 0);
        ctx.restore();
      } else {
        const pw = Math.max(2, Math.round(a.w / 14)), ph = Math.max(2, Math.round(a.h / 14));
        const tmp = document.createElement("canvas");
        tmp.width = pw; tmp.height = ph;
        tmp.getContext("2d")!.drawImage(img, a.x, a.y, a.w, a.h, 0, 0, pw, ph);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tmp, 0, 0, pw, ph, a.x, a.y, a.w, a.h);
        ctx.imageSmoothingEnabled = true;
      }
    }
  }, [img, areas]);

  const toCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.round(((e.clientX - rect.left) / rect.width) * e.currentTarget.width),
      y: Math.round(((e.clientY - rect.top) / rect.height) * e.currentTarget.height),
    };
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 text-xs font-bold">
          {(["pixelate", "blur", "black"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={`px-3 py-1.5 rounded border border-[var(--border-ink)] capitalize ${mode === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{m === "black" ? "Black box" : m}</button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setAreas([])} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold">Clear areas</button>
          <button type="button" disabled={!img} onClick={() => canvasRef.current?.toBlob((b) => { if (b) { downloadBlob(b, "redacted.png"); onStatus("Exported redacted image"); } }, "image/png")} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold disabled:opacity-40">Export</button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[460px]">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] flex items-center justify-center p-6">
          {!img ? (
            <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-white/25 rounded-2xl cursor-pointer text-white/80">
              <Upload className="w-8 h-8 mb-3" />
              <span className="font-bold text-sm">Drop, choose, or paste (Ctrl+V) an image, then drag to hide areas</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
            </label>
          ) : (
            <canvas
              ref={canvasRef}
              onMouseDown={(e) => setDrag(toCoords(e))}
              onMouseUp={(e) => {
                if (!drag) return;
                const end = toCoords(e);
                const x = Math.min(drag.x, end.x), y = Math.min(drag.y, end.y);
                const w = Math.abs(end.x - drag.x), h = Math.abs(end.y - drag.y);
                if (w > 8 && h > 8) setAreas((p) => [...p, { x, y, w, h, mode }]);
                setDrag(null);
              }}
              className="max-w-full max-h-[420px] object-contain cursor-crosshair"
            />
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-3 text-xs">
          <div className="mono-label font-bold text-[var(--ink-muted)]">HOW IT WORKS</div>
          <p className="text-[var(--ink-muted)]">Pick Blur, Pixelate, or Black box, then drag over what to hide on the image.</p>
          <div className="mono-label font-bold text-[var(--ink-muted)] pt-2">AREAS ({areas.length})</div>
          {areas.length === 0 ? <div className="text-[var(--ink-muted)]">Nothing hidden yet.</div> : areas.map((a, i) => (
            <div key={i} className="flex justify-between p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono">
              <span>#{i + 1} {a.mode} ({a.w}×{a.h})</span>
              <button type="button" onClick={() => setAreas((p) => p.filter((_, idx) => idx !== i))} className="text-red-500 font-bold">×</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. IMAGE RESIZER STUDIO PRO (Pixels / Percent + Presets 4K/1080p/OG/Avatar)
// ============================================================================
function ImageResizerStudioPro({ onStatus, initialFile }: ToolProps) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [url, setUrl] = useState("");
  const [mode, setMode] = useState<"px" | "pct">("px");
  const [w, setW] = useState(1200);
  const [h, setH] = useState(800);
  const [lock, setLock] = useState(true);
  const [fmt, setFmt] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
  const [quality, setQuality] = useState(90);

  const loadFile = (f: File) => {
    const u = URL.createObjectURL(f);
    setUrl(u);
    const im = new Image();
    im.onload = () => {
      setImg(im); setW(im.width); setH(im.height);
      onStatus(`Loaded ${f.name} (${im.width}×${im.height})`);
    };
    im.src = u;
  };
  usePasteImage(loadFile);
  useEffect(() => { if (initialFile) loadFile(initialFile); }, [initialFile]);

  const setWidth = (nw: number) => {
    setW(nw);
    if (lock && img) setH(Math.max(1, Math.round((nw * img.height) / img.width)));
  };
  const setHeight = (nh: number) => {
    setH(nh);
    if (lock && img) setW(Math.max(1, Math.round((nh * img.width) / img.height)));
  };

  const downloadResized = () => {
    if (!img) return;
    const c = document.createElement("canvas");
    c.width = Math.max(1, w); c.height = Math.max(1, h);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => {
      if (b) {
        downloadBlob(b, `resized-${c.width}x${c.height}.${fmt === "image/jpeg" ? "jpg" : fmt === "image/webp" ? "webp" : "png"}`);
        onStatus(`Downloaded ${c.width}×${c.height} (${formatBytes(b.size)})`);
      }
    }, fmt, quality / 100);
  };

  const presets: [string, number, number][] = [
    ["4K", 3840, 2160], ["1080p", 1920, 1080], ["720p", 1280, 720], ["Square", 1080, 1080],
    ["Portrait 4:5", 1080, 1350], ["Story 9:16", 1080, 1920], ["OG image", 1200, 630], ["Avatar", 512, 512],
  ];

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <button type="button" onClick={() => { setImg(null); setUrl(""); }} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold">Close</button>
        <button type="button" disabled={!img} onClick={downloadResized} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold disabled:opacity-40">Download</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[460px]">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] flex items-center justify-center p-6">
          {!url ? (
            <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-white/25 rounded-2xl cursor-pointer text-white/80">
              <Upload className="w-8 h-8 mb-3" />
              <span className="font-bold text-sm">Drop, choose, or paste (Ctrl+V) an image to resize</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
            </label>
          ) : (
            <img src={url} alt="Resize preview" className="max-w-full max-h-[420px] object-contain" />
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-1">
            <button type="button" onClick={() => setMode("px")} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${mode === "px" ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>Pixels</button>
            <button type="button" onClick={() => setMode("pct")} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${mode === "pct" ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>Percent</button>
          </div>
          {mode === "px" ? (
            <div className="grid grid-cols-2 gap-2">
              <label className="font-semibold">Width (px)<input type="number" min={1} value={w} onChange={(e) => setWidth(Number(e.target.value))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
              <label className="font-semibold">Height (px)<input type="number" min={1} value={h} onChange={(e) => setHeight(Number(e.target.value))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1">
              {[25, 50, 75, 100].map((pct) => (
                <button key={pct} type="button" disabled={!img} onClick={() => { if (img) { setW(Math.round((img.width * pct) / 100)); setH(Math.round((img.height * pct) / 100)); } }} className="py-1.5 rounded border border-[var(--border-ink)] font-mono font-bold bg-[var(--paper)]">{pct === 100 ? "Orig" : `${pct}%`}</button>
              ))}
            </div>
          )}
          <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} /> Lock aspect ratio</label>
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-ink)]/40">
            <div className="mono-label font-bold text-[var(--ink-muted)]">PRESETS</div>
            <div className="grid grid-cols-2 gap-1.5">
              {presets.map(([label, pw, ph]) => (
                <button key={label} type="button" onClick={() => { setW(pw); setH(ph); }} className="p-2 rounded border border-[var(--border-ink)] bg-[var(--paper)] text-left">
                  <div className="font-bold">{label}</div>
                  <div className="font-mono text-[10px] text-[var(--ink-muted)]">{pw}×{ph}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t border-[var(--border-ink)]/40">
            <div className="grid grid-cols-3 gap-1">
              {([["image/png", "PNG"], ["image/jpeg", "JPEG"], ["image/webp", "WebP"]] as const).map(([m, l]) => (
                <button key={m} type="button" onClick={() => setFmt(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${fmt === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{l}</button>
              ))}
            </div>
            <label className="block font-semibold">Quality ({quality}%)<input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" /></label>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudioProBatch4Renderer(props: ToolProps) {
  switch (props.slug) {
    case "image-resize":
      return <ImageResizerStudioPro {...props} />;
    case "image-watermark":
      return <ImageWatermarkStudioPro {...props} />;
    case "image-compare":
      return <ImageCompareStudioPro {...props} />;
    case "image-dimensions":
    case "image-metadata":
    case "remove-metadata":
    case "exif-viewer":
    case "remove-exif":
      return <ImageDimensionsStudioPro {...props} />;
    case "contact-sheet":
      return <ContactSheetStudioPro {...props} />;
    case "color-extractor":
    case "image-palette":
      return <ColorExtractorStudioPro {...props} />;
    case "image-split":
      return <ImageSplitStudioPro {...props} />;
    case "image-pixelate":
    case "blur-faces":
    case "redact-image":
      return <RedactPixelateStudioPro {...props} />;
    default:
      return null;
  }
}
