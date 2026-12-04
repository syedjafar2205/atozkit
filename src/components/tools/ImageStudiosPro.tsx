"use client";

import React, { useEffect, useRef, useState } from "react";
import type { ToolProps } from "./DataTools";
import {
  Crop,
  Sliders,
  Sparkles,
  Type,
  Square,
  Circle,
  ArrowUpRight,
  Pen,
  Undo2,
  Redo2,
  Download,
  Upload,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  EyeOff,
  Palette,
} from "lucide-react";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function useImagePaste(onFile: (f: File) => void) {
  useEffect(() => {
    const handler = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const it of Array.from(items)) {
        if (it.type.startsWith("image/")) {
          const f = it.getAsFile();
          if (f) {
            onFile(f);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handler);
    return () => window.removeEventListener("paste", handler);
  }, [onFile]);
}

// ============================================================================
// 1. PHOTO EDITOR PRO (Left Tool Rail + Center Zoom Canvas + Right Light/Color/Detail)
// ============================================================================
interface PhotoAdjust {
  exposure: number;
  brightness: number;
  contrast: number;
  highlights: number;
  shadows: number;
  saturation: number;
  vibrance: number;
  temperature: number;
  tint: number;
  sharpness: number;
}

const DEFAULT_ADJ: PhotoAdjust = {
  exposure: 0,
  brightness: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  saturation: 0,
  vibrance: 0,
  temperature: 0,
  tint: 0,
  sharpness: 0,
};

interface AnnotationItem {
  id: string;
  kind: "text" | "rect" | "circle" | "arrow" | "blur";
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  color: string;
}

function PhotoEditorStudio({ onStatus, initialFile }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState("photo.png");
  const [activeTool, setActiveTool] = useState<"adjust" | "crop" | "effects" | "text" | "rect" | "circle" | "arrow" | "draw">("adjust");
  const [adj, setAdj] = useState<PhotoAdjust>(DEFAULT_ADJ);
  const [history, setHistory] = useState<PhotoAdjust[]>([DEFAULT_ADJ]);
  const [histIdx, setHistIdx] = useState(0);
  const [zoom, setZoom] = useState<number>(100);
  const [cropRect, setCropRect] = useState({ x: 0, y: 0, w: 100, h: 100 });
  const [annotations, setAnnotations] = useState<AnnotationItem[]>([]);
  const [overlayText, setOverlayText] = useState("AtoZ Kit");
  const [overlayColor, setOverlayColor] = useState("#ff6b35");
  const [exportFmt, setExportFmt] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");

  const loadFile = (f: File) => {
    setFileName(f.name);
    const im = new Image();
    im.onload = () => {
      setImg(im);
      onStatus(`Loaded ${f.name} (${im.width}×${im.height})`);
    };
    im.src = URL.createObjectURL(f);
  };

  useImagePaste(loadFile);

  useEffect(() => {
    if (initialFile) loadFile(initialFile);
  }, [initialFile]);

  useImagePaste(loadFile);

  const commitAdj = (next: PhotoAdjust) => {
    setAdj(next);
    const sliced = history.slice(0, histIdx + 1);
    setHistory([...sliced, next]);
    setHistIdx(sliced.length);
  };

  const undo = () => {
    if (histIdx > 0) {
      setHistIdx(histIdx - 1);
      setAdj(history[histIdx - 1]);
    }
  };

  const redo = () => {
    if (histIdx < history.length - 1) {
      setHistIdx(histIdx + 1);
      setAdj(history[histIdx + 1]);
    }
  };

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const c = canvasRef.current;
    const sx = Math.round((img.width * cropRect.x) / 100);
    const sy = Math.round((img.height * cropRect.y) / 100);
    const sw = Math.max(1, Math.round((img.width * cropRect.w) / 100));
    const sh = Math.max(1, Math.round((img.height * cropRect.h) / 100));
    c.width = sw;
    c.height = sh;
    const ctx = c.getContext("2d")!;

    const bPct = Math.max(10, 100 + adj.brightness + adj.exposure * 0.8 + (adj.shadows - adj.highlights) * 0.15);
    const cPct = Math.max(10, 100 + adj.contrast);
    const sPct = Math.max(0, 100 + adj.saturation + adj.vibrance * 0.7);
    const hue = adj.tint * 0.8;
    const sep = Math.max(0, adj.temperature * 0.5);
    ctx.filter = `brightness(${bPct}%) contrast(${cPct}%) saturate(${sPct}%) hue-rotate(${hue}deg) sepia(${sep}%)`;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    ctx.filter = "none";

    // Optional sharpness pass
    if (adj.sharpness > 0) {
      const amount = adj.sharpness / 100;
      const id = ctx.getImageData(0, 0, sw, sh);
      const src = new Uint8ClampedArray(id.data);
      const d = id.data;
      for (let y = 1; y < sh - 1; y++) {
        for (let x = 1; x < sw - 1; x++) {
          for (let ch = 0; ch < 3; ch++) {
            const idx = (y * sw + x) * 4 + ch;
            const lap = 4 * src[idx] - src[idx - 4] - src[idx + 4] - src[idx - sw * 4] - src[idx + sw * 4];
            d[idx] = Math.min(255, Math.max(0, src[idx] + lap * amount * 0.5));
          }
        }
      }
      ctx.putImageData(id, 0, 0);
    }

    // Draw annotations
    for (const a of annotations) {
      const ax = (a.x / 100) * sw;
      const ay = (a.y / 100) * sh;
      const aw = (a.w / 100) * sw;
      const ah = (a.h / 100) * sh;
      ctx.strokeStyle = a.color;
      ctx.fillStyle = a.color;
      ctx.lineWidth = Math.max(3, sw * 0.005);
      if (a.kind === "rect") ctx.strokeRect(ax, ay, aw, ah);
      else if (a.kind === "circle") {
        ctx.beginPath();
        ctx.ellipse(ax + aw / 2, ay + ah / 2, Math.abs(aw / 2), Math.abs(ah / 2), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (a.kind === "arrow") {
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + aw, ay + ah);
        ctx.stroke();
      } else if (a.kind === "text" && a.text) {
        ctx.font = `bold ${Math.max(22, Math.round(sw * 0.05))}px system-ui`;
        ctx.fillText(a.text, ax, ay);
      }
    }
  }, [img, adj, cropRect, annotations]);

  const addShape = (kind: AnnotationItem["kind"]) => {
    setAnnotations((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        kind,
        x: 20 + ((prev.length * 7) % 35),
        y: 25 + ((prev.length * 7) % 35),
        w: 28,
        h: 20,
        text: overlayText,
        color: overlayColor,
      },
    ]);
  };

  const handleExport = () => {
    if (!canvasRef.current) return;
    const ext = exportFmt === "image/jpeg" ? "jpg" : exportFmt === "image/webp" ? "webp" : "png";
    canvasRef.current.toBlob((b) => {
      if (b) {
        downloadBlob(b, `${fileName.replace(/\.[^.]+$/, "")}-edited.${ext}`);
        onStatus(`Exported ${ext.toUpperCase()} (${formatBytes(b.size)})`);
      }
    }, exportFmt, 0.92);
  };

  const railButtons: [typeof activeTool, React.ReactNode, string][] = [
    ["adjust", <Sliders key="adj" className="w-4 h-4" />, "Adjust"],
    ["crop", <Crop key="crop" className="w-4 h-4" />, "Crop"],
    ["effects", <Sparkles key="fx" className="w-4 h-4" />, "Presets"],
    ["text", <Type key="txt" className="w-4 h-4" />, "Text"],
    ["rect", <Square key="rect" className="w-4 h-4" />, "Rectangle"],
    ["circle", <Circle key="cir" className="w-4 h-4" />, "Circle"],
    ["arrow", <ArrowUpRight key="arr" className="w-4 h-4" />, "Arrow"],
  ];

  const sliderRow = (label: string, key: keyof PhotoAdjust, min = -100, max = 100) => (
    <label key={key} className="block space-y-1">
      <div className="flex justify-between text-[11px] font-semibold">
        <span>{label}</span>
        <span className="font-mono text-[var(--ink-muted)]">{adj[key]}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={adj[key]}
        onChange={(e) => commitAdj({ ...adj, [key]: Number(e.target.value) })}
        className="w-full accent-[var(--accent-yellow)]"
      />
    </label>
  );

  return (
    <div className="space-y-3">
      {/* Studio Top Bar */}
      <div className="brutal-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> {img ? "Change Photo" : "Open Photo"}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
          </label>
          <button type="button" onClick={undo} disabled={histIdx === 0} className="p-1.5 brutal-btn bg-[var(--paper)] disabled:opacity-40" title="Undo"><Undo2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={redo} disabled={histIdx >= history.length - 1} className="p-1.5 brutal-btn bg-[var(--paper)] disabled:opacity-40" title="Redo"><Redo2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => { commitAdj(DEFAULT_ADJ); setCropRect({ x: 0, y: 0, w: 100, h: 100 }); setAnnotations([]); }} className="px-2.5 py-1.5 brutal-btn bg-[var(--paper)] text-xs font-bold inline-flex items-center gap-1">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
        <div className="flex items-center gap-2">
          <select value={exportFmt} onChange={(e) => setExportFmt(e.target.value as typeof exportFmt)} className="px-2 py-1.5 rounded-lg border border-[var(--border-ink)] bg-[var(--paper)] text-xs font-bold">
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/webp">WebP</option>
          </select>
          <button type="button" disabled={!img} onClick={handleExport} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40">
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      {/* 3-Pane Photo Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch min-h-[540px]">
        {/* Left Vertical Tool Rail */}
        <div className="lg:col-span-1 brutal-card p-2 flex lg:flex-col items-center gap-1.5 overflow-x-auto">
          {railButtons.map(([id, icon, label]) => (
            <button
              key={id}
              type="button"
              title={label}
              onClick={() => {
                setActiveTool(id);
                if (["text", "rect", "circle", "arrow"].includes(id)) addShape(id as AnnotationItem["kind"]);
              }}
              className={`p-2.5 rounded-lg border-[1.5px] transition-colors shrink-0 ${
                activeTool === id
                  ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                  : "border-transparent hover:bg-[var(--paper-3)]"
              }`}
            >
              {icon}
            </button>
          ))}
        </div>

        {/* Center Canvas Viewport + Bottom Zoom Bar */}
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] relative flex flex-col items-center justify-center p-6 overflow-hidden min-h-[460px]">
          {!img ? (
            <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-white/25 rounded-2xl cursor-pointer text-white/80 hover:border-[var(--accent-yellow)]">
              <Upload className="w-8 h-8 mb-3" />
              <span className="font-bold text-sm">Drop or click to open any photo</span>
              <span className="text-xs text-white/50 mt-1">Exposure, highlights, shadows, vibrance, sharpness &amp; annotations</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
            </label>
          ) : (
            <div className="overflow-auto max-h-[440px] max-w-full flex items-center justify-center">
              <canvas
                ref={canvasRef}
                style={{ transform: `scale(${zoom / 100})`, transformOrigin: "center" }}
                className="max-w-full max-h-[400px] object-contain shadow-2xl rounded"
              />
            </div>
          )}

          {img && (
            <div className="mt-4 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--paper-2)] border-[1.5px] border-[var(--border-ink)] shadow-[0_3px_0_0_var(--shadow-color)] text-xs font-mono font-bold">
              <button type="button" onClick={() => setZoom((z) => Math.max(25, z - 25))} className="p-1 hover:text-[var(--accent-yellow)]"><ZoomOut className="w-3.5 h-3.5" /></button>
              {[25, 50, 100, 200].map((z) => (
                <button key={z} type="button" onClick={() => setZoom(z)} className={`px-1.5 py-0.5 rounded ${zoom === z ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)]" : ""}`}>{z}%</button>
              ))}
              <button type="button" onClick={() => setZoom((z) => Math.min(200, z + 25))} className="p-1 hover:text-[var(--accent-yellow)]"><ZoomIn className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setZoom(100)} className="p-1 hover:text-[var(--accent-yellow)]" title="Fit"><Maximize2 className="w-3.5 h-3.5" /></button>
            </div>
          )}
        </div>

        {/* Right Inspector Panel */}
        <div className="lg:col-span-3 brutal-card p-4 space-y-4 overflow-y-auto max-h-[560px]">
          {activeTool === "crop" ? (
            <div className="space-y-3 text-xs font-bold">
              <div className="mono-label text-[var(--ink-muted)]">CROP BOUNDS (%)</div>
              <label className="block">X ({cropRect.x}%)<input type="range" min={0} max={70} value={cropRect.x} onChange={(e) => setCropRect((p) => ({ ...p, x: Number(e.target.value) }))} className="w-full" /></label>
              <label className="block">Y ({cropRect.y}%)<input type="range" min={0} max={70} value={cropRect.y} onChange={(e) => setCropRect((p) => ({ ...p, y: Number(e.target.value) }))} className="w-full" /></label>
              <label className="block">Width ({cropRect.w}%)<input type="range" min={10} max={100 - cropRect.x} value={cropRect.w} onChange={(e) => setCropRect((p) => ({ ...p, w: Number(e.target.value) }))} className="w-full" /></label>
              <label className="block">Height ({cropRect.h}%)<input type="range" min={10} max={100 - cropRect.y} value={cropRect.h} onChange={(e) => setCropRect((p) => ({ ...p, h: Number(e.target.value) }))} className="w-full" /></label>
            </div>
          ) : activeTool === "effects" ? (
            <div className="space-y-2">
              <div className="mono-label font-bold text-[var(--ink-muted)]">ONE-CLICK PRESETS</div>
              {[
                ["Warm Golden", { ...DEFAULT_ADJ, exposure: 10, temperature: 35, vibrance: 25, contrast: 12 }],
                ["Crisp Studio", { ...DEFAULT_ADJ, contrast: 22, sharpness: 45, highlights: -10, shadows: 15 }],
                ["B&W Editorial", { ...DEFAULT_ADJ, saturation: -100, contrast: 28, brightness: 5 }],
                ["Moody Film", { ...DEFAULT_ADJ, contrast: 18, saturation: -20, shadows: -18, temperature: -15 }],
              ].map(([name, preset]) => (
                <button key={name as string} type="button" onClick={() => commitAdj(preset as PhotoAdjust)} className="w-full text-left px-3 py-2 brutal-btn bg-[var(--paper)] text-xs font-bold">
                  {name as string}
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                <div className="mono-label font-bold text-[var(--ink-muted)]">LIGHT</div>
                {sliderRow("Exposure", "exposure")}
                {sliderRow("Brightness", "brightness")}
                {sliderRow("Contrast", "contrast")}
                {sliderRow("Highlights", "highlights")}
                {sliderRow("Shadows", "shadows")}
              </div>
              <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2.5">
                <div className="mono-label font-bold text-[var(--ink-muted)]">COLOR</div>
                {sliderRow("Saturation", "saturation")}
                {sliderRow("Vibrance", "vibrance")}
                {sliderRow("Temperature", "temperature")}
                {sliderRow("Tint", "tint")}
              </div>
              <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2.5">
                <div className="mono-label font-bold text-[var(--ink-muted)]">DETAIL</div>
                {sliderRow("Sharpness", "sharpness", 0, 100)}
              </div>
              <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2 text-xs">
                <div className="mono-label font-bold text-[var(--ink-muted)]">ANNOTATIONS ({annotations.length})</div>
                <div className="flex gap-2">
                  <input value={overlayText} onChange={(e) => setOverlayText(e.target.value)} className="flex-1 px-2 py-1 rounded border border-[var(--border-ink)] bg-[var(--paper)]" />
                  <input type="color" value={overlayColor} onChange={(e) => setOverlayColor(e.target.value)} />
                </div>
                {annotations.length > 0 && (
                  <button type="button" onClick={() => setAnnotations([])} className="text-[11px] font-bold text-red-500 hover:underline">
                    Clear overlays
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. SCREENSHOT STUDIO PRO (Backgrounds, Frame macOS/Windows/Browser, Padding, Shadow, Aspect)
// ============================================================================
const GRADIENT_PRESETS: [string, string][] = [
  ["#7C3AED", "#06B6D4"],
  ["#0F172A", "#0284C7"],
  ["#FF6B35", "#FFD166"],
  ["#059669", "#8BE26B"],
  ["#18181B", "#3F3F46"],
  ["#EC4899", "#8B5CF6"],
];

function ScreenshotStudioPro({ slug, onStatus, initialFile }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [bgMode, setBgMode] = useState<"gradient" | "solid" | "blur" | "none">("gradient");
  const [colorA, setColorA] = useState("#7C3AED");
  const [colorB, setColorB] = useState("#06B6D4");
  const [angle, setAngle] = useState(135);
  const initialFrame =
    slug === "laptop-mockup"
      ? "laptop"
      : slug === "phone-mockup"
      ? "phone"
      : slug === "windows-window-frame"
      ? "windows"
      : slug === "browser-frame" || slug === "browser-mockup"
      ? "browser"
      : "macos";
  const [frameType, setFrameType] = useState<"none" | "macos" | "windows" | "browser" | "laptop" | "phone">(initialFrame);
  const [frameTheme, setFrameTheme] = useState<"dark" | "light">("dark");
  const [cornerRadius, setCornerRadius] = useState(14);
  const [paddingPct, setPaddingPct] = useState(9);
  const [shadowPct, setShadowPct] = useState(55);
  const [aspect, setAspect] = useState<"auto" | "16:9" | "4:3" | "1:1" | "4:5" | "9:16">("auto");
  const [redactBoxes, setRedactBoxes] = useState<{ x: number; y: number; w: number; h: number }[]>([]);

  const loadFile = (f: File) => {
    const im = new Image();
    im.onload = () => {
      setImg(im);
      onStatus(`Loaded ${f.name} (${im.width}×${im.height})`);
    };
    im.src = URL.createObjectURL(f);
  };

  useImagePaste(loadFile);

  useEffect(() => {
    if (initialFile) loadFile(initialFile);
  }, [initialFile]);

  useImagePaste(loadFile);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const c = canvasRef.current;
    const baseW = Math.min(1400, img.width);
    const baseH = Math.round((baseW * img.height) / img.width);
    const pad = Math.round((baseW * paddingPct) / 100);
    const isDevice = frameType === "laptop" || frameType === "phone";
    const bezel = frameType === "laptop" ? 22 : frameType === "phone" ? 24 : 0;
    const barH = frameType === "none" || isDevice ? 0 : 38;
    const laptopBase = frameType === "laptop" ? 26 : 0;

    let cw = baseW + pad * 2 + bezel * 2;
    let ch = baseH + pad * 2 + barH + bezel * 2 + laptopBase;
    if (aspect !== "auto") {
      const [aw, ah] = aspect.split(":").map(Number);
      const targetRatio = aw / ah;
      if (cw / ch > targetRatio) ch = Math.round(cw / targetRatio);
      else cw = Math.round(ch * targetRatio);
    }

    c.width = cw;
    c.height = ch;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, cw, ch);

    if (bgMode === "solid") {
      ctx.fillStyle = colorA;
      ctx.fillRect(0, 0, cw, ch);
    } else if (bgMode === "gradient") {
      const rad = (angle * Math.PI) / 180;
      const x1 = cw / 2 - Math.cos(rad) * cw * 0.6;
      const y1 = ch / 2 - Math.sin(rad) * ch * 0.6;
      const x2 = cw / 2 + Math.cos(rad) * cw * 0.6;
      const y2 = ch / 2 + Math.sin(rad) * ch * 0.6;
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      g.addColorStop(0, colorA);
      g.addColorStop(1, colorB);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, ch);
    } else if (bgMode === "blur") {
      ctx.filter = "blur(28px) saturate(140%)";
      ctx.drawImage(img, -40, -40, cw + 80, ch + 80);
      ctx.filter = "none";
    }

    const fx = Math.round((cw - (baseW + bezel * 2)) / 2);
    const fy = Math.round((ch - (baseH + barH + bezel * 2 + laptopBase)) / 2);

    ctx.save();
    if (shadowPct > 0) {
      ctx.shadowColor = `rgba(0,0,0,${(shadowPct / 100) * 0.65})`;
      ctx.shadowBlur = Math.round(shadowPct * 0.9);
      ctx.shadowOffsetY = Math.round(shadowPct * 0.35);
    }
    ctx.fillStyle = isDevice ? "#111216" : frameTheme === "dark" ? "#1e1f24" : "#f4f4f5";
    ctx.beginPath();
    ctx.roundRect(fx, fy, baseW + bezel * 2, baseH + barH + bezel * 2, frameType === "phone" ? 36 : cornerRadius);
    ctx.fill();
    ctx.restore();

    if (frameType === "laptop") {
      const lipW = Math.round((baseW + bezel * 2) * 1.14);
      const lipX = Math.round((cw - lipW) / 2);
      const lipY = fy + baseH + bezel * 2 - 4;
      ctx.fillStyle = frameTheme === "dark" ? "#3f3f46" : "#d4d4d8";
      ctx.beginPath();
      ctx.roundRect(lipX, lipY, lipW, 20, [4, 4, 14, 14]);
      ctx.fill();
    }

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(fx + bezel, fy + bezel, baseW, baseH + barH, frameType === "phone" ? 24 : isDevice ? 8 : cornerRadius);
    ctx.clip();

    if (frameType !== "none" && !isDevice) {
      ctx.fillStyle = frameTheme === "dark" ? "#1e1f24" : "#e4e4e7";
      ctx.fillRect(fx, fy, baseW, barH);
      if (frameType === "macos" || frameType === "browser") {
        ["#ff5f56", "#ffbd2e", "#27c93f"].forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(fx + 20 + i * 20, fy + barH / 2, 6, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      if (frameType === "browser") {
        ctx.fillStyle = frameTheme === "dark" ? "#2d2f36" : "#ffffff";
        ctx.beginPath();
        ctx.roundRect(fx + 90, fy + 8, Math.max(120, baseW - 180), 22, 6);
        ctx.fill();
      }
      if (frameType === "windows") {
        ctx.fillStyle = frameTheme === "dark" ? "#a1a1aa" : "#52525b";
        ctx.font = "14px monospace";
        ctx.fillText("—   □   ×", fx + baseW - 86, fy + 24);
      }
    }

    ctx.drawImage(img, fx + bezel, fy + bezel + barH, baseW, baseH);
    for (const r of redactBoxes) {
      ctx.fillStyle = "#111111";
      ctx.fillRect(fx + bezel + (r.x / 100) * baseW, fy + bezel + barH + (r.y / 100) * baseH, (r.w / 100) * baseW, (r.h / 100) * baseH);
    }
    ctx.restore();
    if (frameType === "phone") {
      ctx.fillStyle = "#09090b";
      ctx.beginPath();
      ctx.roundRect(Math.round(cw / 2 - 58), fy + bezel + 10, 116, 22, 11);
      ctx.fill();
    }
    if (frameType === "laptop") {
      ctx.fillStyle = "#3f3f46";
      ctx.beginPath();
      ctx.arc(cw / 2, fy + bezel / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [img, bgMode, colorA, colorB, angle, frameType, frameTheme, cornerRadius, paddingPct, shadowPct, aspect, redactBoxes]);

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> {img ? "New Screenshot" : "Open Screenshot"}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
          </label>
          <button type="button" onClick={() => setRedactBoxes((p) => [...p, { x: 20 + p.length * 6, y: 30 + p.length * 6, w: 28, h: 10 }])} className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
            <EyeOff className="w-3.5 h-3.5" /> + Redact Bar
          </button>
          {redactBoxes.length > 0 && (
            <button type="button" onClick={() => setRedactBoxes([])} className="px-2.5 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold">
              Clear Redact
            </button>
          )}
        </div>
        <button
          type="button"
          disabled={!img}
          onClick={() => canvasRef.current?.toBlob((b) => { if (b) { downloadBlob(b, "screenshot-studio.png"); onStatus(`Exported PNG (${formatBytes(b.size)})`); } }, "image/png")}
          className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" /> Export PNG
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch min-h-[540px]">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] flex items-center justify-center p-6 overflow-hidden">
          {!img ? (
            <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-white/25 rounded-2xl cursor-pointer text-white/80 hover:border-[var(--accent-yellow)]">
              <Palette className="w-8 h-8 mb-3" />
              <span className="font-bold text-sm">Drop or select a screenshot</span>
              <span className="text-xs text-white/50 mt-1">macOS / Windows / Browser frames, gradient backdrops, padding &amp; shadow</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
            </label>
          ) : (
            <canvas ref={canvasRef} className="max-w-full max-h-[480px] object-contain rounded-lg" />
          )}
        </div>

        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs overflow-y-auto max-h-[560px]">
          <div className="space-y-2.5">
            <div className="mono-label font-bold text-[var(--ink-muted)]">BACKGROUND</div>
            <div className="grid grid-cols-4 gap-1">
              {(["gradient", "solid", "blur", "none"] as const).map((m) => (
                <button key={m} type="button" onClick={() => setBgMode(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold capitalize ${bgMode === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{m}</button>
              ))}
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {GRADIENT_PRESETS.map(([a, b], idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => { setBgMode("gradient"); setColorA(a); setColorB(b); }}
                  className="h-7 rounded border border-[var(--border-ink)]"
                  style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 font-mono"><input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} /> {colorA}</label>
              <label className="flex items-center gap-2 font-mono"><input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} /> {colorB}</label>
            </div>
            {bgMode === "gradient" && (
              <label className="block font-semibold">Angle ({angle}°)<input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" /></label>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2.5">
            <div className="mono-label font-bold text-[var(--ink-muted)]">FRAME</div>
            <div className="grid grid-cols-3 gap-1">
              {(["none", "macos", "windows", "browser", "laptop", "phone"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setFrameType(f)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold capitalize ${frameType === f ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{f === "macos" ? "macOS" : f}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1">
              {(["dark", "light"] as const).map((t) => (
                <button key={t} type="button" onClick={() => setFrameTheme(t)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold capitalize ${frameTheme === t ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{t}</button>
              ))}
            </div>
            <label className="block font-semibold">Corner radius ({cornerRadius}px)<input type="range" min={0} max={40} value={cornerRadius} onChange={(e) => setCornerRadius(Number(e.target.value))} className="w-full" /></label>
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2.5">
            <div className="mono-label font-bold text-[var(--ink-muted)]">LAYOUT</div>
            <label className="block font-semibold">Padding ({paddingPct}%)<input type="range" min={0} max={25} value={paddingPct} onChange={(e) => setPaddingPct(Number(e.target.value))} className="w-full" /></label>
            <label className="block font-semibold">Shadow ({shadowPct}%)<input type="range" min={0} max={100} value={shadowPct} onChange={(e) => setShadowPct(Number(e.target.value))} className="w-full" /></label>
            <div className="grid grid-cols-6 gap-1">
              {(["auto", "16:9", "4:3", "1:1", "4:5", "9:16"] as const).map((ar) => (
                <button key={ar} type="button" onClick={() => setAspect(ar)} className={`py-1 rounded border border-[var(--border-ink)] font-mono text-[10px] font-bold ${aspect === ar ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{ar}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. IMAGE COMPRESSOR PRO (Interactive Split Compare + Format/Quality/MaxDim + Savings)
// ============================================================================
function ImageCompressStudio({ onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [origUrl, setOrigUrl] = useState<string>("");
  const [compUrl, setCompUrl] = useState<string>("");
  const [compBlob, setCompBlob] = useState<Blob | null>(null);
  const [dims, setDims] = useState<{ ow: number; oh: number; nw: number; nh: number }>({ ow: 0, oh: 0, nw: 0, nh: 0 });
  const [format, setFormat] = useState<"image/jpeg" | "image/webp" | "image/png">("image/webp");
  const [quality, setQuality] = useState(75);
  const [maxDim, setMaxDim] = useState<number>(0);
  const [splitPct, setSplitPct] = useState(50);

  useEffect(() => {
    if (initialFile) setFile(initialFile);
  }, [initialFile]);

  useImagePaste(setFile);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setOrigUrl(url);
    const im = new Image();
    im.onload = () => {
      const ow = im.width, oh = im.height;
      let nw = ow, nh = oh;
      if (maxDim > 0 && Math.max(ow, oh) > maxDim) {
        if (ow >= oh) { nw = maxDim; nh = Math.round((oh * maxDim) / ow); }
        else { nh = maxDim; nw = Math.round((ow * maxDim) / oh); }
      }
      setDims({ ow, oh, nw, nh });
      const c = document.createElement("canvas");
      c.width = nw;
      c.height = nh;
      c.getContext("2d")!.drawImage(im, 0, 0, nw, nh);
      c.toBlob(
        (b) => {
          if (!b) return;
          setCompBlob(b);
          setCompUrl(URL.createObjectURL(b));
          onStatus(`Compressed ${file.name}: ${formatBytes(file.size)} → ${formatBytes(b.size)}`);
        },
        format,
        quality / 100
      );
    };
    im.src = url;
  }, [file, format, quality, maxDim, onStatus]);

  const savingsPct = file && compBlob ? Math.round(((file.size - compBlob.size) / Math.max(1, file.size)) * 100) : 0;
  const ext = format === "image/jpeg" ? "jpg" : format === "image/webp" ? "webp" : "png";

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> {file ? file.name : "Choose Image"}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
        </label>
        <button
          type="button"
          disabled={!compBlob}
          onClick={() => compBlob && file && downloadBlob(compBlob, `${file.name.replace(/\.[^.]+$/, "")}-compressed.${ext}`)}
          className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
        >
          <Download className="w-3.5 h-3.5" /> Download
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch min-h-[500px]">
        {/* Interactive Split Comparison Viewport */}
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] p-4 flex flex-col items-center justify-center relative overflow-hidden">
          {!file ? (
            <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-white/25 rounded-2xl cursor-pointer text-white/80 hover:border-[var(--accent-yellow)]">
              <Upload className="w-8 h-8 mb-3" />
              <span className="font-bold text-sm">Drop or select an image to compress</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
            </label>
          ) : (
            <div className="w-full space-y-3">
              <div className="relative mx-auto max-w-xl max-h-[400px] overflow-hidden rounded-lg border border-white/20 select-none">
                <img src={compUrl || origUrl} alt="Compressed" className="w-full max-h-[400px] object-contain block" />
                <div className="absolute inset-0 overflow-hidden" style={{ width: `${splitPct}%` }}>
                  <img src={origUrl} alt="Original" className="max-w-none h-full object-contain" />
                </div>
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 text-white font-mono text-[10px]">Original</span>
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/75 text-white font-mono text-[10px]">{ext.toUpperCase()} {quality}%</span>
              </div>
              <input type="range" min={0} max={100} value={splitPct} onChange={(e) => setSplitPct(Number(e.target.value))} className="w-full max-w-md mx-auto block" />
            </div>
          )}
        </div>

        {/* Right Result & Settings Panel */}
        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs">
          <div className="space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">RESULT</div>
            <div className="grid grid-cols-3 gap-2">
              <div><div className="text-[10px] text-[var(--ink-muted)]">ORIGINAL</div><div className="font-mono font-black text-base">{file ? formatBytes(file.size) : "-"}</div></div>
              <div><div className="text-[10px] text-[var(--ink-muted)]">OUTPUT</div><div className="font-mono font-black text-base">{compBlob ? formatBytes(compBlob.size) : "-"}</div></div>
              <div><div className="text-[10px] text-[var(--ink-muted)]">SAVINGS</div><div className={`font-mono font-black text-base ${savingsPct >= 0 ? "text-emerald-500" : "text-amber-500"}`}>{savingsPct}%</div></div>
            </div>
            {dims.ow > 0 && <div className="font-mono text-[11px] text-[var(--ink-muted)]">{dims.ow}×{dims.oh} → {dims.nw}×{dims.nh} px</div>}
            {savingsPct < 0 && (
              <div className="p-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-400">
                The compressed file is larger than the original. Lower quality or switch format.
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-3">
            <div className="mono-label font-bold text-[var(--ink-muted)]">SETTINGS</div>
            <div>
              <div className="font-semibold mb-1">Format</div>
              <div className="grid grid-cols-3 gap-1">
                {([["image/jpeg", "JPEG"], ["image/webp", "WebP"], ["image/png", "PNG"]] as const).map(([m, label]) => (
                  <button key={m} type="button" onClick={() => setFormat(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${format === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{label}</button>
                ))}
              </div>
            </div>
            <label className="block font-semibold">Quality ({quality}%)<input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" /></label>
            <div>
              <div className="font-semibold mb-1">Max dimension</div>
              <div className="grid grid-cols-3 gap-1">
                {[[0, "Original"], [2560, "2560"], [1920, "1920"], [1280, "1280"], [800, "800"], [512, "512"]].map(([v, label]) => (
                  <button key={v} type="button" onClick={() => setMaxDim(v as number)} className={`py-1 rounded border border-[var(--border-ink)] font-mono text-[11px] font-bold ${maxDim === v ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{label}</button>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">Re-encoding strips EXIF metadata, including GPS location.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. IMAGE EFFECTS STUDIO (21 Effects + Hold for Original + Strength + Ctrl+V)
// ============================================================================
const EFFECT_LIST: [string, string][] = [
  ["grayscale-image", "Grayscale"],
  ["sepia-filter", "Sepia"],
  ["invert-image", "Invert"],
  ["duotone-generator", "Duotone"],
  ["posterize-image", "Posterize"],
  ["threshold-image", "Threshold (B&W)"],
  ["emboss-image", "Emboss"],
  ["edge-detection", "Edge detection"],
  ["photo-to-sketch", "Pencil sketch"],
  ["halftone-generator", "Halftone dots"],
  ["image-pixelate", "Pixelate"],
  ["colorize-image", "Colorize"],
  ["vignette-effect", "Vignette"],
  ["film-grain", "Film grain"],
  ["gamma-correction", "Gamma"],
  ["sharpen-image", "Sharpen"],
  ["blur-image", "Blur"],
  ["solarize-image", "Solarize"],
  ["image-effects", "Brightness & contrast"],
  ["hue-shift", "Hue shift"],
  ["image-color-blindness", "Warm / cool"],
];

const EFFECT_ALIASES: Record<string, string> = {
  "image-filters": "grayscale-image",
  "pixel-art-maker": "image-pixelate",
};

function ImageEffectsStudio({ slug, onStatus, initialFile }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [effect, setEffect] = useState<string>(EFFECT_ALIASES[slug] || slug);
  const [strength, setStrength] = useState(100);
  const [holdOriginal, setHoldOriginal] = useState(false);
  const [exportFmt, setExportFmt] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");

  useEffect(() => {
    setEffect(EFFECT_ALIASES[slug] || slug);
  }, [slug]);

  const loadFile = (f: File) => {
    const im = new Image();
    im.onload = () => {
      setImg(im);
      onStatus(`${im.width} × ${im.height} · ${EFFECT_LIST.find(([id]) => id === effect)?.[1] || "Effect"}`);
    };
    im.src = URL.createObjectURL(f);
  };

  useImagePaste(loadFile);

  useEffect(() => {
    if (initialFile) loadFile(initialFile);
  }, [initialFile]);

  useImagePaste(loadFile);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const c = canvasRef.current;
    const w = Math.min(1100, img.width);
    const h = Math.round((w * img.height) / img.width);
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, w, h);
    if (holdOriginal || strength === 0) return;

    const alpha = strength / 100;
    if (effect === "blur-image") {
      ctx.filter = `blur(${Math.round(alpha * 10)}px)`;
      ctx.drawImage(img, 0, 0, w, h);
      ctx.filter = "none";
      return;
    }

    if (effect === "image-pixelate") {
      const sz = Math.max(2, Math.round(alpha * 22));
      const tmp = document.createElement("canvas");
      tmp.width = Math.max(1, Math.floor(w / sz));
      tmp.height = Math.max(1, Math.floor(h / sz));
      tmp.getContext("2d")!.drawImage(img, 0, 0, tmp.width, tmp.height);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(tmp, 0, 0, w, h);
      return;
    }

    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    const orig = new Uint8ClampedArray(d);

    if (["emboss-image", "edge-detection", "sharpen-image", "photo-to-sketch"].includes(effect)) {
      const k =
        effect === "sharpen-image"
          ? [0, -1, 0, -1, 5, -1, 0, -1, 0]
          : effect === "emboss-image"
          ? [-2, -1, 0, -1, 1, 1, 0, 1, 2]
          : [-1, -1, -1, -1, 8, -1, -1, -1, -1];
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          for (let ch = 0; ch < 3; ch++) {
            let sum = 0;
            for (let ky = -1; ky <= 1; ky++) {
              for (let kx = -1; kx <= 1; kx++) {
                sum += orig[((y + ky) * w + (x + kx)) * 4 + ch] * k[(ky + 1) * 3 + (kx + 1)];
              }
            }
            const idx = (y * w + x) * 4 + ch;
            const target = effect === "photo-to-sketch" ? 255 - Math.min(255, Math.max(0, sum)) : Math.min(255, Math.max(0, sum));
            d[idx] = Math.round(orig[idx] * (1 - alpha) + target * alpha);
          }
          if (effect === "photo-to-sketch") {
            const idx = (y * w + x) * 4;
            const g = Math.round(0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]);
            d[idx] = d[idx + 1] = d[idx + 2] = Math.round(orig[idx] * (1 - alpha) + g * alpha);
          }
        }
      }
      ctx.putImageData(id, 0, 0);
      return;
    }

    for (let i = 0; i < d.length; i += 4) {
      let r = orig[i], g = orig[i + 1], b = orig[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (effect === "grayscale-image") {
        r = g = b = lum;
      } else if (effect === "sepia-filter") {
        r = Math.min(255, orig[i] * 0.393 + orig[i + 1] * 0.769 + orig[i + 2] * 0.189);
        g = Math.min(255, orig[i] * 0.349 + orig[i + 1] * 0.686 + orig[i + 2] * 0.168);
        b = Math.min(255, orig[i] * 0.272 + orig[i + 1] * 0.534 + orig[i + 2] * 0.131);
      } else if (effect === "invert-image") {
        r = 255 - r; g = 255 - g; b = 255 - b;
      } else if (effect === "duotone-generator") {
        const t = lum / 255;
        r = 20 + t * 235; g = 20 + t * 120; b = 60 + t * 60;
      } else if (effect === "posterize-image") {
        const step = 255 / 3;
        r = Math.round(r / step) * step; g = Math.round(g / step) * step; b = Math.round(b / step) * step;
      } else if (effect === "threshold-image") {
        r = g = b = lum >= 128 ? 255 : 0;
      } else if (effect === "colorize-image") {
        r = r * 0.6 + 255 * 0.4; g = g * 0.6 + 107 * 0.4; b = b * 0.6 + 53 * 0.4;
      } else if (effect === "film-grain") {
        const n = (Math.random() - 0.5) * 60;
        r += n; g += n; b += n;
      } else if (effect === "gamma-correction") {
        r = 255 * Math.pow(r / 255, 0.65); g = 255 * Math.pow(g / 255, 0.65); b = 255 * Math.pow(b / 255, 0.65);
      } else if (effect === "solarize-image") {
        if (r > 128) r = 255 - r; if (g > 128) g = 255 - g; if (b > 128) b = 255 - b;
      } else if (effect === "image-effects") {
        r = Math.min(255, Math.max(0, (r - 128) * 1.25 + 138));
        g = Math.min(255, Math.max(0, (g - 128) * 1.25 + 138));
        b = Math.min(255, Math.max(0, (b - 128) * 1.25 + 138));
      } else if (effect === "hue-shift") {
        const nr = g, ng = b, nb = r;
        r = nr; g = ng; b = nb;
      } else if (effect === "image-color-blindness") {
        r = Math.min(255, r + 24); b = Math.max(0, b - 20);
      }
      d[i] = Math.round(orig[i] * (1 - alpha) + r * alpha);
      d[i + 1] = Math.round(orig[i + 1] * (1 - alpha) + g * alpha);
      d[i + 2] = Math.round(orig[i + 2] * (1 - alpha) + b * alpha);
    }
    ctx.putImageData(id, 0, 0);

    if (effect === "vignette-effect") {
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, `rgba(0,0,0,${0.78 * alpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (effect === "halftone-generator") {
      const step = 10;
      const snap = ctx.getImageData(0, 0, w, h).data;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#111111";
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const i = (y * w + x) * 4;
          const lum = (0.299 * snap[i] + 0.587 * snap[i + 1] + 0.114 * snap[i + 2]) / 255;
          ctx.beginPath();
          ctx.arc(x + step / 2, y + step / 2, ((1 - lum) * step) / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, [img, effect, strength, holdOriginal]);

  const ext = exportFmt === "image/jpeg" ? "jpg" : exportFmt === "image/webp" ? "webp" : "png";

  return (
    <div className="space-y-3">
      <div className="brutal-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <label className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" /> {img ? "New image" : "Open image"}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!img}
            onMouseDown={() => setHoldOriginal(true)}
            onMouseUp={() => setHoldOriginal(false)}
            onMouseLeave={() => setHoldOriginal(false)}
            onTouchStart={() => setHoldOriginal(true)}
            onTouchEnd={() => setHoldOriginal(false)}
            className="px-3 py-1.5 bg-[var(--paper)] brutal-btn text-xs font-bold disabled:opacity-40"
          >
            Hold for original
          </button>
          <button
            type="button"
            disabled={!img}
            onClick={() => canvasRef.current?.toBlob((b) => { if (b) { downloadBlob(b, `${effect}.${ext}`); onStatus(`Exported ${ext.toUpperCase()}`); } }, exportFmt, 0.92)}
            className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch min-h-[520px]">
        <div className="lg:col-span-8 brutal-card bg-[#1a1b20] flex items-center justify-center p-6 overflow-hidden">
          {!img ? (
            <label className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-white/25 rounded-2xl cursor-pointer text-white/85 hover:border-[var(--accent-yellow)] text-center">
              <Upload className="w-8 h-8 mb-3" />
              <span className="font-black text-lg uppercase tracking-tight">DROP AN IMAGE</span>
              <span className="text-xs text-white/60 mt-1">Effects run on this device in your browser</span>
              <div className="mt-4 flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-lg bg-white text-[#111] font-bold text-xs">Choose file</span>
                <span className="text-xs text-white/70">or paste <kbd className="px-1.5 py-0.5 rounded bg-white/15 border border-white/25 font-mono">Ctrl V</kbd></span>
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
            </label>
          ) : (
            <canvas ref={canvasRef} className="max-w-full max-h-[460px] object-contain rounded-lg shadow-2xl" />
          )}
        </div>

        <div className="lg:col-span-4 brutal-card p-4 space-y-4 text-xs overflow-y-auto max-h-[560px]">
          <div className="space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">EFFECT</div>
            <div className="grid grid-cols-2 gap-1.5">
              {EFFECT_LIST.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEffect(id)}
                  className={`px-2.5 py-2 rounded-lg border-[1.5px] text-left font-bold transition-colors ${
                    effect === id
                      ? "bg-[#222226] text-white border-[var(--border-ink)]"
                      : "bg-[var(--paper)] border-[var(--border-ink)]/60 hover:bg-[var(--paper-3)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">ADJUST</div>
            <label className="block font-semibold">
              <div className="flex justify-between mb-1">
                <span>Strength</span>
                <span className="font-mono">{strength}%</span>
              </div>
              <input type="range" min={0} max={100} value={strength} onChange={(e) => setStrength(Number(e.target.value))} className="w-full accent-[var(--accent-yellow)]" />
            </label>
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">EXPORT</div>
            <div className="grid grid-cols-3 gap-1">
              {([["image/png", "PNG"], ["image/jpeg", "JPEG"], ["image/webp", "WebP"]] as const).map(([m, label]) => (
                <button key={m} type="button" onClick={() => setExportFmt(m)} className={`py-1.5 rounded border border-[var(--border-ink)] font-bold ${exportFmt === m ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>{label}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ImageStudiosProRenderer(props: ToolProps) {
  switch (props.slug) {
    case "photo-editor":
      return <PhotoEditorStudio {...props} />;
    case "screenshot-studio":
    case "laptop-mockup":
    case "phone-mockup":
    case "windows-window-frame":
    case "macos-window-frame":
    case "browser-frame":
    case "browser-mockup":
      return <ScreenshotStudioPro {...props} />;
    case "image-compress":
    case "image-optimizer":
      return <ImageCompressStudio {...props} />;
    case "image-filters":
    case "image-effects":
    case "grayscale-image":
    case "sepia-filter":
    case "invert-image":
    case "duotone-generator":
    case "posterize-image":
    case "threshold-image":
    case "emboss-image":
    case "edge-detection":
    case "photo-to-sketch":
    case "halftone-generator":
    case "pixel-art-maker":
    case "colorize-image":
    case "vignette-effect":
    case "film-grain":
    case "blur-image":
    case "sharpen-image":
    case "gamma-correction":
    case "hue-shift":
    case "solarize-image":
    case "image-color-blindness":
      return <ImageEffectsStudio {...props} />;
    default:
      return null;
  }
}
