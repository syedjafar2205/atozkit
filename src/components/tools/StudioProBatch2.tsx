"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ToolProps } from "./DataTools";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import {
  Copy,
  Download,
  Upload,
  Shuffle,
  Monitor,
  Video,
  Mic,
  Camera,
  Square,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
} from "lucide-react";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
// 1. BACKGROUND / PATTERN / MESH / NOISE STUDIO PRO
// ============================================================================
const PALETTE_PRESETS = [
  ["#4D6FFF", "#FFD84D", "#FF6B5E", "#111111"],
  ["#18181B", "#F4F4F5", "#FF6B35", "#3B82F6"],
  ["#0F172A", "#06B6D4", "#A78BFA", "#F472B6"],
  ["#7C2D12", "#EA580C", "#FACC15", "#FEF3C7"],
  ["#064E3B", "#10B981", "#8BE26B", "#ECFDF5"],
  ["#4C1D95", "#8B5CF6", "#F472B6", "#FDE68A"],
];

function BackgroundPatternStudioPro({ slug, onStatus }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const defaultType =
    slug === "mesh-gradient-generator" || slug === "background-generator"
      ? "mesh"
      : slug === "noise-texture-generator"
      ? "noise"
      : slug === "pattern-generator"
      ? "dots"
      : "stripes";

  const [styleType, setStyleType] = useState<"stripes" | "dots" | "grid" | "mesh" | "noise">(defaultType);
  const [scale, setScale] = useState(48);
  const [weight, setWeight] = useState(30);
  const [angle, setAngle] = useState(135);
  const [colors, setColors] = useState<string[]>(PALETTE_PRESETS[0]);
  const [width, setWidth] = useState(1920);
  const [height, setHeight] = useState(1080);
  const [seed, setSeed] = useState(1);

  useEffect(() => {
    setStyleType(defaultType);
  }, [defaultType]);

  const cssCode = useMemo(() => {
    const c0 = colors[0] || "#4D6FFF";
    const c1 = colors[1] || "#FFD84D";
    if (styleType === "stripes") {
      const stripeW = Math.max(2, Math.round((scale * weight) / 100));
      return `background: repeating-linear-gradient(${angle}deg, ${c1} 0 ${stripeW}px, ${c0} ${stripeW}px ${scale}px);`;
    }
    if (styleType === "dots") {
      const r = Math.max(2, Math.round((scale * weight) / 200));
      return `background-color: ${c0};\nbackground-image: radial-gradient(${c1} ${r}px, transparent 0);\nbackground-size: ${scale}px ${scale}px;`;
    }
    if (styleType === "grid") {
      const lw = Math.max(1, Math.round(weight / 15));
      return `background-color: ${c0};\nbackground-image: linear-gradient(${c1} ${lw}px, transparent ${lw}px), linear-gradient(90deg, ${c1} ${lw}px, transparent ${lw}px);\nbackground-size: ${scale}px ${scale}px;`;
    }
    if (styleType === "mesh") {
      return `background-color: ${c0};\nbackground-image: radial-gradient(at 20% 25%, ${c1} 0px, transparent 55%), radial-gradient(at 80% 75%, ${colors[2] || c1} 0px, transparent 55%);`;
    }
    return `background-color: ${c0}; /* Noise / Grain texture */`;
  }, [styleType, scale, weight, angle, colors]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const w = 960;
    const h = Math.round((w * height) / Math.max(1, width));
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    const c0 = colors[0] || "#4D6FFF";
    const c1 = colors[1] || "#FFD84D";
    const c2 = colors[2] || "#FF6B5E";

    ctx.fillStyle = c0;
    ctx.fillRect(0, 0, w, h);

    if (styleType === "stripes") {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.fillStyle = c1;
      const step = Math.max(8, scale);
      const stripeW = Math.max(2, (step * weight) / 100);
      for (let x = -w * 1.5; x < w * 1.5; x += step) {
        ctx.fillRect(x, -h * 1.5, stripeW, h * 3);
      }
      ctx.restore();
    } else if (styleType === "dots") {
      ctx.fillStyle = c1;
      const r = Math.max(2, (scale * weight) / 220);
      for (let y = scale / 2; y < h; y += scale) {
        for (let x = scale / 2; x < w; x += scale) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (styleType === "grid") {
      ctx.strokeStyle = c1;
      ctx.lineWidth = Math.max(1, Math.round(weight / 15));
      for (let x = 0; x < w; x += scale) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += scale) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    } else if (styleType === "mesh") {
      const blobs = [
        [(0.2 + (seed % 3) * 0.1) * w, 0.25 * h, c1],
        [(0.75 - (seed % 2) * 0.15) * w, 0.7 * h, c2],
        [0.5 * w, (0.3 + (seed % 4) * 0.12) * h, colors[3] || c1],
      ] as [number, number, string][];
      for (const [bx, by, col] of blobs) {
        const g = ctx.createRadialGradient(bx, by, 10, bx, by, w * 0.55);
        g.addColorStop(0, col);
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (styleType === "noise") {
      const id = ctx.getImageData(0, 0, w, h);
      const d = id.data;
      const amp = weight * 1.6;
      for (let i = 0; i < d.length; i += 4) {
        const n = (Math.random() - 0.5) * amp;
        d[i] = Math.min(255, Math.max(0, d[i] + n));
        d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
        d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
      }
      ctx.putImageData(id, 0, 0);
    }
  }, [styleType, scale, weight, angle, colors, width, height, seed]);

  const exportImg = (mime: "image/png" | "image/jpeg") => {
    canvasRef.current?.toBlob((b) => {
      if (b) {
        downloadBlob(b, `${slug}.${mime === "image/jpeg" ? "jpg" : "png"}`);
        onStatus(`Exported ${width}×${height}`);
      }
    }, mime, 0.92);
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="mono-label text-[11px] font-bold">{width} × {height} · {styleType}</span>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { navigator.clipboard.writeText(cssCode); onStatus("Copied CSS"); }} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
            <Copy className="w-3.5 h-3.5" /> Copy CSS
          </button>
          <button type="button" onClick={() => exportImg("image/jpeg")} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> JPG
          </button>
          <button type="button" onClick={() => exportImg("image/png")} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <div className="lg:col-span-8 space-y-3">
          <div className="brutal-card bg-[#1a1b20] p-4 flex items-center justify-center">
            <canvas ref={canvasRef} className="max-w-full max-h-[420px] rounded border border-white/20" />
          </div>
          <pre className="brutal-card p-3 font-mono text-xs overflow-auto">{cssCode}</pre>
        </div>

        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="space-y-2.5">
            <div className="mono-label font-bold text-[var(--ink-muted)]">STYLE</div>
            <select value={styleType} onChange={(e) => setStyleType(e.target.value as typeof styleType)} className="w-full p-2 rounded-lg border border-[var(--border-ink)] bg-[var(--paper)] font-bold">
              <option value="stripes">Stripes</option>
              <option value="dots">Dots</option>
              <option value="grid">Grid</option>
              <option value="mesh">Mesh gradient</option>
              <option value="noise">Noise / grain</option>
            </select>
            {(styleType === "mesh" || styleType === "noise") && (
              <button type="button" onClick={() => setSeed((s) => s + 1)} className="w-full py-1.5 brutal-btn bg-[var(--paper)] font-bold inline-flex items-center justify-center gap-1.5">
                <Shuffle className="w-3.5 h-3.5" /> Shuffle
              </button>
            )}
            <label className="block font-semibold">Scale ({scale}px)<input type="range" min={12} max={120} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full" /></label>
            <label className="block font-semibold">Weight ({weight}%)<input type="range" min={5} max={80} value={weight} onChange={(e) => setWeight(Number(e.target.value))} className="w-full" /></label>
            {styleType === "stripes" && (
              <label className="block font-semibold">Angle ({angle}°)<input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" /></label>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">COLORS</div>
            <div className="grid grid-cols-3 gap-1.5">
              {PALETTE_PRESETS.map((pal, i) => (
                <button key={i} type="button" onClick={() => setColors(pal)} className="h-6 rounded border border-[var(--border-ink)] overflow-hidden flex">
                  {pal.map((c) => <span key={c} className="flex-1 h-full" style={{ backgroundColor: c }} />)}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              {colors.map((col, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input type="color" value={col} onChange={(e) => setColors((p) => p.map((x, i) => (i === idx ? e.target.value : x)))} />
                  <input value={col} onChange={(e) => setColors((p) => p.map((x, i) => (i === idx ? e.target.value : x)))} className="flex-1 px-2 py-1 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">SIZE</div>
            <div className="grid grid-cols-2 gap-2">
              <label>Width<input type="number" value={width} onChange={(e) => setWidth(Number(e.target.value))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
              <label>Height<input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. PLACEHOLDER IMAGE GENERATOR PRO
// ============================================================================
function PlaceholderImageStudioPro({ onStatus }: ToolProps) {
  const [w, setW] = useState(1200);
  const [h, setH] = useState(630);
  const [text, setText] = useState("");
  const [bg, setBg] = useState("#E5E5E5");
  const [fg, setFg] = useState("#555555");
  const [pattern, setPattern] = useState<"none" | "cross" | "grid">("cross");
  const [fmt, setFmt] = useState<"png" | "jpg" | "webp" | "svg">("png");

  const label = text.trim() || `${w} × ${h}`;
  const svgStr = useMemo(() => {
    const bgLines =
      pattern === "cross"
        ? `<line x1="0" y1="0" x2="${w}" y2="${h}" stroke="${fg}" stroke-opacity="0.25" stroke-width="2"/><line x1="${w}" y1="0" x2="0" y2="${h}" stroke="${fg}" stroke-opacity="0.25" stroke-width="2"/>`
        : pattern === "grid"
        ? `<defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="${fg}" stroke-opacity="0.2"/></pattern></defs><rect width="100%" height="100%" fill="url(#g)"/>`
        : "";
    const fontSize = Math.max(18, Math.round(Math.min(w, h) * 0.14));
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/>${bgLines}<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${fg}" font-family="system-ui,sans-serif" font-weight="700" font-size="${fontSize}">${label.replace(/</g, "&lt;")}</text></svg>`;
  }, [w, h, bg, fg, pattern, label]);

  const downloadImg = () => {
    if (fmt === "svg") {
      downloadBlob(new Blob([svgStr], { type: "image/svg+xml" }), `placeholder-${w}x${h}.svg`);
      onStatus("Downloaded SVG");
      return;
    }
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    const im = new Image();
    im.onload = () => {
      ctx.drawImage(im, 0, 0);
      const mime = fmt === "jpg" ? "image/jpeg" : fmt === "webp" ? "image/webp" : "image/png";
      c.toBlob((b) => { if (b) { downloadBlob(b, `placeholder-${w}x${h}.${fmt}`); onStatus(`Downloaded ${fmt.toUpperCase()}`); } }, mime, 0.92);
    };
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <span className="mono-label font-bold">{w} × {h} · {fmt.toUpperCase()}</span>
        <button type="button" onClick={downloadImg} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5" /> Download
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] p-6 flex items-center justify-center">
          <div className="max-w-full max-h-[420px] overflow-hidden rounded border border-white/20" dangerouslySetInnerHTML={{ __html: svgStr }} />
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">SIZE</div>
            <select
              onChange={(e) => {
                const [nw, nh] = e.target.value.split("x").map(Number);
                if (nw && nh) { setW(nw); setH(nh); }
              }}
              className="w-full p-2 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-bold"
            >
              <option value="1200x630">Open Graph 1200×630</option>
              <option value="1920x1080">Full HD 1920×1080</option>
              <option value="1080x1080">Square 1080×1080</option>
              <option value="800x600">Standard 800×600</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <label>Width<input type="number" value={w} onChange={(e) => setW(Number(e.target.value))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
              <label>Height<input type="number" value={h} onChange={(e) => setH(Number(e.target.value))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
            </div>
          </div>
          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">LOOK</div>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`${w} × ${h}`} className="w-full p-2 rounded border border-[var(--border-ink)] bg-[var(--paper)]" />
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 font-mono"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} /> {bg}</label>
              <label className="flex items-center gap-2 font-mono"><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} /> {fg}</label>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(["none", "cross", "grid"] as const).map((p) => (
                <button key={p} type="button" onClick={() => setPattern(p)} className={`py-1 rounded border border-[var(--border-ink)] font-bold capitalize ${pattern === p ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{p}</button>
              ))}
            </div>
          </div>
          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">FORMAT</div>
            <div className="grid grid-cols-4 gap-1">
              {(["png", "jpg", "webp", "svg"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setFmt(f)} className={`py-1 rounded border border-[var(--border-ink)] font-bold uppercase ${fmt === f ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{f}</button>
              ))}
            </div>
            <button type="button" onClick={() => { navigator.clipboard.writeText(svgStr); onStatus("Copied SVG"); }} className="w-full py-1.5 brutal-btn bg-[var(--paper)] font-bold">Copy SVG</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. ADD CAPTION / MEME STUDIO PRO
// ============================================================================
function CaptionMemeStudioPro({ slug, onStatus, initialFile }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [style, setStyle] = useState<"meme" | "bar" | "text">(slug === "meme-generator" ? "meme" : "bar");
  const [caption, setCaption] = useState("Write a caption");
  const [position, setPosition] = useState<"above" | "below">("above");
  const [barColor, setBarColor] = useState("#FFFFFF");
  const [textColor, setTextColor] = useState("#111111");
  const [upper, setUpper] = useState(slug === "meme-generator");
  const [sizePct, setSizePct] = useState(5);

  const loadFile = (f: File) => {
    const im = new Image();
    im.onload = () => { setImg(im); onStatus(`Loaded ${f.name}`); };
    im.src = URL.createObjectURL(f);
  };
  useEffect(() => { if (initialFile) loadFile(initialFile); }, [initialFile]);
  usePasteImage(loadFile);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const c = canvasRef.current;
    const w = Math.min(1100, img.width);
    const imgH = Math.round((w * img.height) / img.width);
    const barH = style === "bar" ? Math.max(64, Math.round(w * 0.12)) : 0;
    c.width = w;
    c.height = imgH + barH;
    const ctx = c.getContext("2d")!;
    const txt = upper ? caption.toUpperCase() : caption;
    const fontPx = Math.max(18, Math.round((w * sizePct) / 100));

    if (style === "bar") {
      const yImg = position === "above" ? barH : 0;
      const yBar = position === "above" ? 0 : imgH;
      ctx.fillStyle = barColor;
      ctx.fillRect(0, yBar, w, barH);
      ctx.drawImage(img, 0, yImg, w, imgH);
      ctx.fillStyle = textColor;
      ctx.font = `900 ${fontPx}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(txt, w / 2, yBar + barH / 2);
    } else {
      ctx.drawImage(img, 0, 0, w, imgH);
      ctx.font = `900 ${fontPx}px Impact, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = Math.max(3, fontPx * 0.1);
      ctx.strokeStyle = "#000000";
      ctx.fillStyle = style === "meme" ? "#FFFFFF" : textColor;
      const yPos = position === "above" ? fontPx + 18 : imgH - 22;
      ctx.strokeText(txt, w / 2, yPos);
      ctx.fillText(txt, w / 2, yPos);
    }
  }, [img, style, caption, position, barColor, textColor, upper, sizePct]);

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> {img ? "New image" : "Choose image"}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
        </label>
        <button type="button" disabled={!img} onClick={() => canvasRef.current?.toBlob((b) => { if (b) downloadBlob(b, `${slug}.png`); }, "image/png")} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40">
          <Download className="w-3.5 h-3.5" /> Export
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] p-6 flex items-center justify-center min-h-[420px]">
          {!img ? (
            <label className="p-10 border-2 border-dashed border-white/25 rounded-2xl cursor-pointer text-white/80 text-center">
              <Upload className="w-8 h-8 mx-auto mb-2" />
              <div className="font-bold text-sm">Drop, choose, or paste (Ctrl+V) an image</div>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
            </label>
          ) : (
            <canvas ref={canvasRef} className="max-w-full max-h-[440px] object-contain rounded" />
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-1">
            {([["meme", "Meme"], ["bar", "Caption bar"], ["text", "Text"]] as const).map(([s, l]) => (
              <button key={s} type="button" onClick={() => setStyle(s)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${style === s ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{l}</button>
            ))}
          </div>
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={3} className="w-full p-2 rounded border border-[var(--border-ink)] bg-[var(--paper)]" />
          <div className="grid grid-cols-2 gap-1">
            {(["above", "below"] as const).map((p) => (
              <button key={p} type="button" onClick={() => setPosition(p)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold capitalize ${position === p ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{p}</button>
            ))}
          </div>
          <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} /> UPPERCASE</label>
          <label className="block font-semibold">Size ({sizePct}% of width)<input type="range" min={2} max={12} value={sizePct} onChange={(e) => setSizePct(Number(e.target.value))} className="w-full" /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-2 font-mono"><input type="color" value={barColor} onChange={(e) => setBarColor(e.target.value)} /> Bar</label>
            <label className="flex items-center gap-2 font-mono"><input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} /> Text</label>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. MEDIA CAPTURE STUDIO PRO (4-Tab: Screen | Webcam | Voice | Photo + Mirror)
// ============================================================================
function MediaCaptureStudioPro({ slug, onStatus }: ToolProps) {
  const defaultTab = slug === "screen-recorder" ? "screen" : slug === "webcam-recorder" ? "webcam" : slug === "voice-recorder" ? "voice" : "photo";
  const [tab, setTab] = useState<"screen" | "webcam" | "voice" | "photo">(defaultTab);
  const [mirror, setMirror] = useState(true);
  const [active, setActive] = useState(false);
  const [recording, setRecording] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mrRef = useRef<MediaRecorder | null>(null);

  useEffect(() => () => { streamRef.current?.getTracks().forEach((t) => t.stop()); }, []);

  const startDevice = async () => {
    setErrorMsg("");
    setOutUrl("");
    setOutBlob(null);
    try {
      const stream =
        tab === "screen"
          ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
          : tab === "voice"
          ? await navigator.mediaDevices.getUserMedia({ audio: true })
          : await navigator.mediaDevices.getUserMedia({ video: true, audio: tab === "webcam" });
      streamRef.current = stream;
      setActive(true);
      if (videoRef.current && tab !== "voice") {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      if (tab !== "photo") {
        const chunks: BlobPart[] = [];
        const mr = new MediaRecorder(stream);
        mr.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
        mr.onstop = () => {
          const b = new Blob(chunks, { type: tab === "voice" ? "audio/webm" : "video/webm" });
          setOutBlob(b);
          setOutUrl(URL.createObjectURL(b));
          stream.getTracks().forEach((t) => t.stop());
          setActive(false);
          setRecording(false);
          onStatus(`Recorded ${formatBytes(b.size)}`);
        };
        mrRef.current = mr;
        mr.start();
        setRecording(true);
      }
    } catch {
      setErrorMsg("PERMISSION WAS DENIED. Allow camera/microphone access in your browser address bar site settings and try again.");
    }
  };

  const snapPhoto = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext("2d")!;
    if (mirror) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(v, 0, 0);
    c.toBlob((b) => { if (b) { setOutBlob(b); setOutUrl(URL.createObjectURL(b)); onStatus("Photo captured"); } }, "image/png");
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 rounded-xl overflow-hidden border-[1.5px] border-[var(--border-ink)]">
        {([["screen", "Screen", Monitor], ["webcam", "Webcam", Video], ["voice", "Voice", Mic], ["photo", "Photo", Camera]] as const).map(([id, label, Icon]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`py-2 text-xs font-bold flex items-center justify-center gap-1.5 ${tab === id ? "bg-[#222226] text-white" : "bg-[var(--paper-2)]"}`}>
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl border-2 border-[#ff6b5b] bg-[#ff6b5b]/10 text-xs font-bold text-[#ff6b5b]">
          {errorMsg}
        </div>
      )}

      <div className="brutal-card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          {(tab === "photo" || tab === "webcam") && (
            <label className="inline-flex items-center gap-1.5 text-xs font-bold">
              <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} /> Mirror preview
            </label>
          )}
          {!active ? (
            <button type="button" onClick={startDevice} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold">
              {tab === "photo" ? "Start camera" : "Start recording"}
            </button>
          ) : (
            <>
              {tab === "photo" && <button type="button" onClick={snapPhoto} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold">Take photo</button>}
              <button type="button" onClick={() => { if (recording) mrRef.current?.stop(); else { streamRef.current?.getTracks().forEach((t) => t.stop()); setActive(false); } }} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1">
                <Square className="w-3.5 h-3.5" /> Stop
              </button>
            </>
          )}
        </div>
        {tab !== "voice" && (
          <video ref={videoRef} muted playsInline style={{ transform: mirror ? "scaleX(-1)" : undefined }} className="w-full max-h-72 rounded-lg bg-[#0d0e11] border border-[var(--border-ink)]" />
        )}
        {outUrl && outBlob && (
          <div className="space-y-2 pt-2">
            {tab === "photo" ? <img src={outUrl} alt="Captured" className="max-h-64 rounded-lg border border-[var(--border-ink)]" /> : tab === "voice" ? <audio src={outUrl} controls className="w-full" /> : <video src={outUrl} controls className="w-full max-h-64 rounded-lg" />}
            <button type="button" onClick={() => downloadBlob(outBlob, `${tab}.${tab === "photo" ? "png" : "webm"}`)} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Download ({formatBytes(outBlob.size)})
            </button>
          </div>
        )}
      </div>
      <div className="brutal-card-sm px-4 py-2.5 text-[11px] text-[var(--ink-muted)]">
        Recordings are held in this tab&apos;s memory and never uploaded.
      </div>
    </div>
  );
}

// ============================================================================
// 5. IMAGES TO PDF STUDIO PRO (Page Size, Orientation, Fit/Fill, Margin, Quality)
// ============================================================================
function ImagesToPdfStudioPro({ onStatus, initialFile }: ToolProps) {
  const [files, setFiles] = useState<File[]>(initialFile ? [initialFile] : []);
  const [pageSize, setPageSize] = useState<"A4" | "Letter" | "Legal" | "A5" | "Fit">("A4");
  const [orientation, setOrientation] = useState<"auto" | "portrait" | "landscape">("auto");
  const [placement, setPlacement] = useState<"fit" | "fill">("fit");
  const [marginPt, setMarginPt] = useState(24);
  const [quality, setQuality] = useState(85);

  usePasteImage((f) => setFiles((p) => [...p, f]));

  const createPdf = async () => {
    if (files.length === 0) return;
    const pdf = await PDFDocument.create();
    const SIZES: Record<string, [number, number]> = { A4: [595.28, 841.89], Letter: [612, 792], Legal: [612, 1008], A5: [419.53, 595.28] };

    for (const f of files) {
      const bmp = await createImageBitmap(f);
      const c = document.createElement("canvas");
      c.width = bmp.width;
      c.height = bmp.height;
      c.getContext("2d")!.drawImage(bmp, 0, 0);
      const jpgBlob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), "image/jpeg", quality / 100));
      const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
      const embedded = await pdf.embedJpg(jpgBytes);

      let [pw, ph] = pageSize === "Fit" ? [bmp.width, bmp.height] : SIZES[pageSize];
      if (pageSize !== "Fit") {
        const isLand = orientation === "landscape" || (orientation === "auto" && bmp.width > bmp.height);
        if (isLand && pw < ph) [pw, ph] = [ph, pw];
        if (!isLand && pw > ph) [pw, ph] = [ph, pw];
      }
      const page = pdf.addPage([pw, ph]);
      const availW = Math.max(20, pw - marginPt * 2);
      const availH = Math.max(20, ph - marginPt * 2);
      const scale = placement === "fill" ? Math.max(availW / bmp.width, availH / bmp.height) : Math.min(availW / bmp.width, availH / bmp.height);
      const dw = bmp.width * scale;
      const dh = bmp.height * scale;
      page.drawImage(embedded, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
      bmp.close();
    }
    const bytes = await pdf.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), "images-to-pdf.pdf");
    onStatus(`Created ${files.length}-page PDF`);
  };

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add images (or Ctrl+V)
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) setFiles((p) => [...p, ...Array.from(e.target.files!)]); }} />
        </label>
        <button type="button" disabled={files.length === 0} onClick={createPdf} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40">
          <Download className="w-3.5 h-3.5" /> Create PDF
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 brutal-card p-4 space-y-2 min-h-[340px]">
          {files.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[var(--ink-muted)]">Add or paste (Ctrl+V) images to arrange pages</div>
          ) : (
            files.map((f, i) => (
              <div key={i} className="p-2.5 rounded-lg border border-[var(--border-ink)] bg-[var(--paper)] flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold">{i + 1}. {f.name} ({formatBytes(f.size)})</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => i > 0 && setFiles((p) => { const n = [...p]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })} className="p-1 hover:text-[var(--accent-yellow)]"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => i < files.length - 1 && setFiles((p) => { const n = [...p]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; })} className="p-1 hover:text-[var(--accent-yellow)]"><ArrowDown className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => setFiles((p) => p.filter((_, idx) => idx !== i))} className="p-1 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-3 text-xs">
          <div className="mono-label font-bold text-[var(--ink-muted)]">PAGE SETUP</div>
          <div className="grid grid-cols-5 gap-1">
            {(["A4", "Letter", "Legal", "A5", "Fit"] as const).map((s) => (
              <button key={s} type="button" onClick={() => setPageSize(s)} className={`py-1 rounded border border-[var(--border-ink)] font-bold ${pageSize === s ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{s}</button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(["auto", "portrait", "landscape"] as const).map((o) => (
              <button key={o} type="button" onClick={() => setOrientation(o)} className={`py-1 rounded border border-[var(--border-ink)] font-bold capitalize ${orientation === o ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{o}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {(["fit", "fill"] as const).map((pl) => (
              <button key={pl} type="button" onClick={() => setPlacement(pl)} className={`py-1 rounded border border-[var(--border-ink)] font-bold capitalize ${placement === pl ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{pl === "fit" ? "Fit inside" : "Fill page"}</button>
            ))}
          </div>
          <label className="block font-semibold">Margin ({marginPt}pt)<input type="range" min={0} max={72} value={marginPt} onChange={(e) => setMarginPt(Number(e.target.value))} className="w-full" /></label>
          <label className="block font-semibold">Image quality ({quality}%)<input type="range" min={30} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" /></label>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. BATCH IMAGE PROCESSOR PRO
// ============================================================================
function BatchImagesStudioPro({ slug, onStatus }: ToolProps) {
  const defaultFmt: "image/png" | "image/jpeg" | "image/webp" =
    slug.endsWith("-to-jpg") ? "image/jpeg" : slug.endsWith("-to-webp") ? "image/webp" : slug.endsWith("-to-png") ? "image/png" : "image/webp";
  const [files, setFiles] = useState<File[]>([]);
  const [fmt, setFmt] = useState<"image/png" | "image/jpeg" | "image/webp">(defaultFmt);
  const [quality, setQuality] = useState(85);
  const [maxSide, setMaxSide] = useState(0);
  const [bgHex, setBgHex] = useState("#FFFFFF");
  const [suffix, setSuffix] = useState("");

  usePasteImage((f) => setFiles((p) => [...p, f]));

  const processAll = async () => {
    if (files.length === 0) return;
    const zip = new JSZip();
    const ext = fmt === "image/jpeg" ? "jpg" : fmt === "image/webp" ? "webp" : "png";
    for (const f of files) {
      const bmp = await createImageBitmap(f);
      let w = bmp.width, h = bmp.height;
      if (maxSide > 0 && Math.max(w, h) > maxSide) {
        if (w >= h) { h = Math.round((h * maxSide) / w); w = maxSide; }
        else { w = Math.round((w * maxSide) / h); h = maxSide; }
      }
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d")!;
      if (fmt === "image/jpeg") {
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(bmp, 0, 0, w, h);
      bmp.close();
      const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), fmt, quality / 100));
      zip.file(`${f.name.replace(/\.[^.]+$/, "")}${suffix}.${ext}`, blob);
    }
    const z = await zip.generateAsync({ type: "blob" });
    downloadBlob(z, "converted-images.zip");
    onStatus(`Converted ${files.length} image(s) -> converted-images.zip`);
  };

  return (
    <div className="space-y-3">
      {slug.startsWith("avif-") && (
        <div className="px-4 py-2 rounded-xl border border-indigo-500/40 bg-indigo-500/15 text-xs font-semibold text-indigo-300">
          AVIF decoding needs Chrome, Edge, Firefox or Safari 16+.
        </div>
      )}
      <div className="brutal-card px-4 py-2.5 flex items-center justify-between">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add (or Ctrl+V)
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) setFiles((p) => [...p, ...Array.from(e.target.files!)]); }} />
        </label>
        <button type="button" disabled={files.length === 0} onClick={processAll} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold disabled:opacity-40">
          Convert {files.length} image{files.length === 1 ? "" : "s"}
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 brutal-card p-4 space-y-2 min-h-[280px]">
          {files.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[var(--ink-muted)]">Add or paste images to batch resize &amp; convert</div>
          ) : (
            files.map((f, i) => (
              <div key={i} className="p-2.5 rounded-lg border border-[var(--border-ink)] bg-[var(--paper)] flex justify-between text-xs font-mono">
                <span>{f.name} · {formatBytes(f.size)}</span>
                <button type="button" onClick={() => setFiles((p) => p.filter((_, idx) => idx !== i))} className="text-red-500 font-bold">×</button>
              </div>
            ))
          )}
        </div>
        <div className="lg:col-span-4 brutal-card p-4 space-y-3 text-xs">
          <div className="mono-label font-bold text-[var(--ink-muted)]">OUTPUT FORMAT</div>
          <div className="grid grid-cols-3 gap-1">
            {([["image/png", "PNG"], ["image/jpeg", "JPEG"], ["image/webp", "WebP"]] as const).map(([m, l]) => (
              <button key={m} type="button" onClick={() => setFmt(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${fmt === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{l}</button>
            ))}
          </div>
          <label className="block font-semibold">Quality ({quality}%)<input type="range" min={20} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" /></label>
          {fmt === "image/jpeg" && (
            <label className="flex items-center gap-2 font-mono">
              <input type="color" value={bgHex} onChange={(e) => setBgHex(e.target.value)} /> Transparent BG ({bgHex})
            </label>
          )}
          <label className="block font-semibold">Resize max side (0 = keep)<input type="number" value={maxSide} onChange={(e) => setMaxSide(Number(e.target.value))} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
          <label className="block font-semibold">Suffix<input value={suffix} placeholder="-resized" onChange={(e) => setSuffix(e.target.value)} className="mt-1 w-full p-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" /></label>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. FILE <-> BASE64 STUDIO PRO
// ============================================================================
function ImageBase64StudioPro({ onStatus }: ToolProps) {
  const [dataUri, setDataUri] = useState("");
  const encodeFile = (f: File) => {
    const r = new FileReader();
    r.onload = () => {
      setDataUri(String(r.result || ""));
      onStatus(`Encoded ${f.name} to Base64`);
    };
    r.readAsDataURL(f);
  };
  usePasteImage(encodeFile);

  const decodeAndDownload = () => {
    try {
      const clean = dataUri.trim();
      const parts = clean.split(",");
      const b64 = parts.length > 1 ? parts[1] : parts[0];
      const mime = parts[0]?.match(/data:([^;]+)/)?.[1] || "application/octet-stream";
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      downloadBlob(new Blob([bytes], { type: mime }), `decoded.${mime.split("/")[1] || "bin"}`);
      onStatus("Downloaded decoded file");
    } catch {
      onStatus("Invalid Base64 / Data URL");
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <label className="brutal-card p-8 flex flex-col items-center justify-center text-center cursor-pointer min-h-[240px]">
        <Upload className="w-7 h-7 mb-2 text-[var(--ink-muted)]" />
        <div className="font-black text-sm uppercase">FILE → BASE64</div>
        <div className="text-xs text-[var(--ink-muted)] mt-1">Drop, choose, or paste (Ctrl+V) any file</div>
        <input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) encodeFile(f); }} />
      </label>
      <div className="brutal-card p-4 space-y-3">
        <div className="mono-label text-[var(--ink-muted)] font-bold">BASE64 OR DATA URL → FILE</div>
        <textarea value={dataUri} onChange={(e) => setDataUri(e.target.value)} rows={8} placeholder="Paste Base64 or data:image/... URL here" className="w-full p-2.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono text-xs" />
        <div className="flex gap-2">
          <button type="button" disabled={!dataUri} onClick={() => { navigator.clipboard.writeText(dataUri); onStatus("Copied Base64"); }} className="px-3 py-1.5 brutal-btn bg-[var(--paper)] text-xs font-bold disabled:opacity-40">Copy</button>
          <button type="button" disabled={!dataUri} onClick={decodeAndDownload} className="px-3 py-1.5 brutal-btn bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] text-xs font-bold disabled:opacity-40">Download decoded file</button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 8. COLOR BLINDNESS SIMULATOR PRO (5 Vision Matrices + Live Swatches)
// ============================================================================
function simRgb(hex: string, mode: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  let nr = r, ng = g, nb = b;
  if (mode === "deut") { nr = 0.625 * r + 0.375 * g; ng = 0.7 * r + 0.3 * g; nb = 0.3 * g + 0.7 * b; }
  else if (mode === "prot") { nr = 0.567 * r + 0.433 * g; ng = 0.558 * r + 0.442 * g; nb = 0.242 * g + 0.758 * b; }
  else if (mode === "trit") { nr = 0.95 * r + 0.05 * g; ng = 0.433 * g + 0.567 * b; nb = 0.475 * g + 0.525 * b; }
  else if (mode === "achrom") { nr = ng = nb = 0.299 * r + 0.587 * g + 0.114 * b; }
  return `#${[nr, ng, nb].map((v) => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
}

function ColorBlindnessStudioPro() {
  const [palInput, setPalInput] = useState("#FF6B5E #5CE1A3 #4D6FFF #FFD84D #111111 #E35BFF");
  const swatches = palInput.split(/[\s,]+/).filter((x) => /^#[0-9a-fA-F]{6}$/.test(x)).slice(0, 6);
  const modes: [string, string][] = [
    ["typical", "Typical vision"],
    ["deut", "Deuteranopia (green-blind)"],
    ["prot", "Protanopia (red-blind)"],
    ["trit", "Tritanopia (blue-blind)"],
    ["achrom", "Achromatopsia (no color)"],
  ];

  return (
    <div className="brutal-card p-5 space-y-4">
      <div>
        <label className="mono-label font-bold text-[var(--ink-muted)] block mb-1">PALETTE (HEX COLORS)</label>
        <input value={palInput} onChange={(e) => setPalInput(e.target.value)} className="w-full p-2.5 rounded-lg border border-[var(--border-ink)] bg-[var(--paper)] font-mono text-xs" />
      </div>
      <div className="space-y-2.5">
        {modes.map(([id, title]) => (
          <div key={id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
            <div className="md:col-span-3 text-xs font-bold">{title}</div>
            <div className="md:col-span-9 grid grid-cols-3 sm:grid-cols-6 gap-2">
              {swatches.map((hex, i) => {
                const sim = simRgb(hex, id);
                return (
                  <div key={i} className="h-10 rounded-lg border border-[var(--border-ink)] flex items-end justify-center pb-1 font-mono text-[10px] font-bold text-white" style={{ backgroundColor: sim, textShadow: "0 1px 2px rgba(0,0,0,0.8)" }}>
                    {sim}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StudioProBatch2Renderer(props: ToolProps) {
  switch (props.slug) {
    case "css-pattern-generator":
    case "pattern-generator":
    case "background-generator":
    case "mesh-gradient-generator":
    case "noise-texture-generator":
      return <BackgroundPatternStudioPro {...props} />;
    case "placeholder-image":
      return <PlaceholderImageStudioPro {...props} />;
    case "add-caption":
    case "add-text-to-image":
    case "meme-generator":
      return <CaptionMemeStudioPro {...props} />;
    case "screen-recorder":
    case "webcam-recorder":
    case "voice-recorder":
    case "webcam-photo":
      return <MediaCaptureStudioPro {...props} />;
    case "images-to-pdf":
      return <ImagesToPdfStudioPro {...props} />;
    case "batch-images":
    case "batch-convert":
    case "image-convert":
    case "batch-resize":
    case "batch-compress":
    case "bmp-to-png":
    case "gif-to-png":
    case "jpg-to-png":
    case "png-to-jpg":
    case "jpg-to-webp":
    case "png-to-webp":
    case "webp-to-jpg":
    case "webp-to-png":
    case "avif-to-jpg":
    case "avif-to-png":
      return <BatchImagesStudioPro {...props} />;
    case "image-to-base64":
      return <ImageBase64StudioPro {...props} />;
    case "color-blindness-simulator":
      return <ColorBlindnessStudioPro />;
    default:
      return null;
  }
}
