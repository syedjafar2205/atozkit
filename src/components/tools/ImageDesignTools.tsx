"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Upload, Download } from "lucide-react";
import { ToolProps } from "./DataTools";
import { downloadBlob, formatBytes } from "@/lib/fileUtils";

function ImageDropPrompt({
  label,
  accept = "image/*",
  onFile,
}: {
  label: string;
  accept?: string;
  onFile: (f: File) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      className={`brutal-card striped-drop p-10 text-center flex flex-col items-center justify-center min-h-[260px] ${
        drag ? "ring-4 ring-[var(--accent-yellow)]" : ""
      }`}
    >
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
      <Upload className="w-8 h-8 mb-3" />
      <div className="font-black text-lg uppercase">{label}</div>
      <p className="text-xs text-[var(--ink-muted)] mt-1">JPEG, PNG, WebP, AVIF · Runs locally</p>
      <button
        onClick={() => ref.current?.click()}
        className="mt-4 px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn"
      >
        Choose file
      </button>
    </div>
  );
}

function ImageProcessorTool({
  slug,
  onStatus,
  initialFile,
}: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [quality, setQuality] = useState(0.82);
  const [format, setFormat] = useState<"image/webp" | "image/jpeg" | "image/png">(
    slug === "image-convert" ? "image/png" : "image/webp"
  );
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lockAspect, setLockAspect] = useState(true);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [blur, setBlur] = useState(0);
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outUrl, setOutUrl] = useState("");

  useEffect(() => {
    if (!file) {
      onStatus("Drop an image to begin");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      setWidth(img.naturalWidth);
      setHeight(img.naturalHeight);
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file, onStatus]);

  useEffect(() => {
    if (!imgEl || !width || !height) return;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (format === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
    if (slug === "image-filters") {
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) blur(${blur}px)`;
    }
    ctx.drawImage(imgEl, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setOutBlob(blob);
        setOutUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        if (file) {
          const pct = Math.round(((file.size - blob.size) / file.size) * 100);
          onStatus(
            `${width}×${height} · ${formatBytes(file.size)} → ${formatBytes(blob.size)} (${pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`})`
          );
        }
      },
      format,
      quality
    );
  }, [imgEl, width, height, format, quality, brightness, contrast, saturate, blur, slug, file, onStatus]);

  if (!file) {
    return <ImageDropPrompt label="DROP AN IMAGE" onFile={setFile} />;
  }

  const ext = format === "image/png" ? "png" : format === "image/jpeg" ? "jpg" : "webp";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-8 brutal-card p-4 flex flex-col items-center justify-center bg-[var(--paper-3)] min-h-[340px]">
        {outUrl && (
          <img
            src={outUrl}
            alt="Processed preview"
            className="max-h-[400px] object-contain border-2 border-[var(--border-ink)]"
          />
        )}
      </div>
      <div className="lg:col-span-4 brutal-card p-4 space-y-4">
        <div className="flex justify-between items-center">
          <span className="mono-label font-bold">OUTPUT SETTINGS</span>
          <button
            onClick={() => setFile(null)}
            className="mono-label text-[10px] hover:underline"
          >
            New file
          </button>
        </div>

        <div className="space-y-2 text-xs font-bold">
          <div>Format</div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ["image/webp", "WebP"],
                ["image/jpeg", "JPEG"],
                ["image/png", "PNG"],
              ] as const
            ).map(([mime, label]) => (
              <button
                key={mime}
                onClick={() => setFormat(mime)}
                className={`py-1.5 border-2 ${
                  format === mime
                    ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                    : "bg-[var(--paper)] border-[var(--border-ink)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {format !== "image/png" && (
          <label className="block text-xs font-bold">
            Quality: {Math.round(quality * 100)}%
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.02}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full mt-1"
            />
          </label>
        )}

        {(slug === "image-resize" || slug === "image-compress") && imgEl && (
          <div className="space-y-2 text-xs font-bold">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={lockAspect}
                onChange={(e) => setLockAspect(e.target.checked)}
              />
              Lock aspect ratio
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label>
                Width
                <input
                  type="number"
                  value={width}
                  onChange={(e) => {
                    const w = Math.max(1, Number(e.target.value) || 1);
                    setWidth(w);
                    if (lockAspect) {
                      setHeight(Math.round((w / imgEl.naturalWidth) * imgEl.naturalHeight));
                    }
                  }}
                  className="mt-1 w-full p-1.5 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono"
                />
              </label>
              <label>
                Height
                <input
                  type="number"
                  value={height}
                  onChange={(e) => {
                    const h = Math.max(1, Number(e.target.value) || 1);
                    setHeight(h);
                    if (lockAspect) {
                      setWidth(Math.round((h / imgEl.naturalHeight) * imgEl.naturalWidth));
                    }
                  }}
                  className="mt-1 w-full p-1.5 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono"
                />
              </label>
            </div>
          </div>
        )}

        {slug === "image-filters" && (
          <div className="space-y-2 text-xs font-bold">
            <label className="block">
              Brightness ({brightness}%)
              <input type="range" min={30} max={200} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full" />
            </label>
            <label className="block">
              Contrast ({contrast}%)
              <input type="range" min={30} max={200} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full" />
            </label>
            <label className="block">
              Saturation ({saturate}%)
              <input type="range" min={0} max={200} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="w-full" />
            </label>
            <label className="block">
              Blur ({blur}px)
              <input type="range" min={0} max={20} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" />
            </label>
          </div>
        )}

        {outBlob && (
          <button
            onClick={() => downloadBlob(outBlob, `atozkit-${slug}.${ext}`)}
            className="w-full py-2.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download ({formatBytes(outBlob.size)})
          </button>
        )}
      </div>
    </div>
  );
}

function ScreenshotStudioTool({ onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [padding, setPadding] = useState(48);
  const [radius, setRadius] = useState(16);
  const [bgA, setBgA] = useState("#6366f1");
  const [bgB, setBgB] = useState("#ec4899");
  const [previewUrl, setPreviewUrl] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) {
      onStatus("Drop or paste a screenshot");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = canvasRef.current;
      if (!c) return;
      c.width = img.naturalWidth + padding * 2;
      c.height = img.naturalHeight + padding * 2;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
      grad.addColorStop(0, bgA);
      grad.addColorStop(1, bgB);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 16;
      ctx.beginPath();
      ctx.roundRect(padding, padding, img.naturalWidth, img.naturalHeight, radius);
      ctx.clip();
      ctx.drawImage(img, padding, padding);
      ctx.restore();

      setPreviewUrl(c.toDataURL("image/png"));
      onStatus(`Framed ${c.width}×${c.height}px`);
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file, padding, radius, bgA, bgB, onStatus]);

  if (!file) return <ImageDropPrompt label="DROP A SCREENSHOT" onFile={setFile} />;

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className="hidden" />
      <div className="brutal-card p-4 flex flex-wrap items-center gap-4 text-xs font-bold">
        <label className="flex items-center gap-2">
          Padding ({padding}px)
          <input type="range" min={16} max={120} value={padding} onChange={(e) => setPadding(Number(e.target.value))} />
        </label>
        <label className="flex items-center gap-2">
          Radius ({radius}px)
          <input type="range" min={0} max={40} value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
        </label>
        <input type="color" value={bgA} onChange={(e) => setBgA(e.target.value)} />
        <input type="color" value={bgB} onChange={(e) => setBgB(e.target.value)} />
        {previewUrl && (
          <a
            href={previewUrl}
            download="screenshot-studio.png"
            className="ml-auto px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black uppercase brutal-btn"
          >
            Export PNG
          </a>
        )}
      </div>
      <div className="brutal-card p-6 flex justify-center bg-[var(--paper-3)]">
        {previewUrl && <img src={previewUrl} alt="Framed screenshot" className="max-h-[420px] object-contain" />}
      </div>
    </div>
  );
}

function SvgToPngTool({ onStatus, initialFile }: ToolProps) {
  const [svg, setSvg] = useState(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#f5d90a"/><circle cx="120" cy="120" r="70" fill="#101010"/></svg>'
  );
  const [scale, setScale] = useState(2);

  useEffect(() => {
    if (initialFile) initialFile.text().then(setSvg);
  }, [initialFile]);

  useEffect(() => {
    onStatus(`SVG ready · ${scale}x export`);
  }, [scale, onStatus]);

  const exportPng = () => {
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = (img.naturalWidth || 240) * scale;
      c.height = (img.naturalHeight || 240) * scale;
      const ctx = c.getContext("2d");
      ctx?.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((out) => {
        if (out) downloadBlob(out, `export-${scale}x.png`);
        URL.revokeObjectURL(url);
      }, "image/png");
    };
    img.src = url;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="brutal-card p-4 space-y-3">
        <textarea
          value={svg}
          onChange={(e) => setSvg(e.target.value)}
          className="w-full h-56 bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3 font-mono text-xs"
        />
        <div className="flex items-center gap-3">
          {[1, 2, 3, 4].map((s) => (
            <button
              key={s}
              onClick={() => setScale(s)}
              className={`px-3 py-1.5 text-xs font-bold border-2 ${
                scale === s
                  ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                  : "bg-[var(--paper)] border-[var(--border-ink)]"
              }`}
            >
              {s}x
            </button>
          ))}
          <button
            onClick={exportPng}
            className="ml-auto px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn"
          >
            Export PNG
          </button>
        </div>
      </div>
      <div
        className="brutal-card p-6 flex items-center justify-center bg-[var(--paper-3)]"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </div>
  );
}

// DESIGN TOOLS
function hexToRgb(hex: string) {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { r: 0, g: 0, b: 0 };
  }
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHsl(r: number, g: number, b: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function ColorTools({ onStatus }: ToolProps) {
  const [hex, setHex] = useState("#22d3ee");
  const rgb = useMemo(() => hexToRgb(hex), [hex]);
  const hsl = useMemo(() => rgbToHsl(rgb.r, rgb.g, rgb.b), [rgb]);

  const shades = useMemo(() => {
    return [92, 80, 68, 56, 44, 32, 20, 12].map(
      (l) => `hsl(${hsl.h}, ${hsl.s}%, ${l}%)`
    );
  }, [hsl]);

  useEffect(() => {
    onStatus(`${hex.toUpperCase()} · rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`);
  }, [hex, rgb, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="space-y-4">
          <input
            type="color"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            className="w-full h-36 rounded-xl border border-[var(--border-ink)] cursor-pointer bg-transparent"
          />
          <input
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono text-sm font-bold"
          />
        </div>
        <div className="space-y-3 font-mono text-xs">
          {[
            ["HEX", hex.toUpperCase()],
            ["RGB", `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`],
            ["HSL", `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`],
          ].map(([label, val]) => (
            <div key={label} className="p-3 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)] flex justify-between items-center">
              <div>
                <span className="text-[var(--ink-muted)] mr-2">{label}</span>
                <span className="font-bold">{val}</span>
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(val)}
                className="mono-label px-2 py-1 rounded bg-[var(--paper-3)] border border-[var(--border-ink)]"
              >
                Copy
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="brutal-card p-4 space-y-2">
        <div className="mono-label text-[var(--ink-muted)]">TINT & SHADE SCALE (CLICK TO COPY)</div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {shades.map((s, i) => (
            <button
              key={i}
              onClick={() => navigator.clipboard.writeText(s)}
              title={s}
              className="h-12 rounded-lg border border-[var(--border-ink)] hover:scale-105 transition-transform"
              style={{ backgroundColor: s }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function GradientGeneratorTool({ onStatus }: ToolProps) {
  const [angle, setAngle] = useState(135);
  const [c1, setC1] = useState("#8ea8ff");
  const [c2, setC2] = useState("#f5d90a");
  const css = `linear-gradient(${angle}deg, ${c1}, ${c2})`;

  useEffect(() => {
    onStatus(css);
  }, [css, onStatus]);

  return (
    <div className="space-y-4">
      <div className="h-56 brutal-card" style={{ background: css }} />
      <div className="brutal-card p-4 flex flex-wrap items-center gap-4 text-xs font-bold">
        <label className="flex items-center gap-2">
          Angle ({angle}°):
          <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
        </label>
        <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} />
        <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} />
        <button
          onClick={() => navigator.clipboard.writeText(`background: ${css};`)}
          className="ml-auto px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black uppercase brutal-btn"
        >
          Copy CSS
        </button>
      </div>
    </div>
  );
}

function PaletteGeneratorTool({ onStatus }: ToolProps) {
  const [baseHue, setBaseHue] = useState(48);
  const palette = useMemo(
    () => [0, 30, 150, 180, 210].map((offset) => `hsl(${(baseHue + offset) % 360}, 82%, 60%)`),
    [baseHue]
  );

  useEffect(() => {
    onStatus(`5-color palette from hue ${baseHue}°`);
  }, [baseHue, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 flex items-center justify-between gap-4">
        <label className="text-xs font-bold flex items-center gap-3 flex-1">
          Base Hue ({baseHue}°):
          <input type="range" min={0} max={359} value={baseHue} onChange={(e) => setBaseHue(Number(e.target.value))} className="flex-1" />
        </label>
        <button
          onClick={() => setBaseHue(Math.floor(Math.random() * 360))}
          className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn"
        >
          Randomize
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {palette.map((col, i) => (
          <button
            key={i}
            onClick={() => navigator.clipboard.writeText(col)}
            className="brutal-card-sm overflow-hidden text-left"
          >
            <div className="h-28" style={{ backgroundColor: col }} />
            <div className="p-2 font-mono text-[11px] font-bold">{col}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function ContrastCheckerTool({ onStatus }: ToolProps) {
  const [fg, setFg] = useState("#f5d90a");
  const [bg, setBg] = useState("#101010");

  const ratio = useMemo(() => {
    const l1 = luminance(fg);
    const l2 = luminance(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }, [fg, bg]);

  useEffect(() => {
    onStatus(`Contrast ratio ${ratio.toFixed(2)}:1`);
  }, [ratio, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-8 text-center" style={{ backgroundColor: bg, color: fg }}>
        <div className="font-black text-3xl">Sample Heading Text</div>
        <p className="text-sm mt-2">Readable body copy preview at {ratio.toFixed(2)}:1 contrast.</p>
      </div>
      <div className="brutal-card p-4 flex flex-wrap items-center justify-between gap-4 text-xs font-bold">
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2">
            Text: <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
          </label>
          <label className="flex items-center gap-2">
            Background: <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
          </label>
        </div>
        <div className="flex gap-2">
          <span className={`px-2.5 py-1 border-2 border-[var(--border-ink)] ${ratio >= 4.5 ? "bg-[#3dd68c] text-[#101010]" : "bg-[#ff7e6b] text-[#101010]"}`}>
            AA {ratio >= 4.5 ? "PASS" : "FAIL"}
          </span>
          <span className={`px-2.5 py-1 border-2 border-[var(--border-ink)] ${ratio >= 7 ? "bg-[#3dd68c] text-[#101010]" : "bg-[#ff7e6b] text-[#101010]"}`}>
            AAA {ratio >= 7 ? "PASS" : "FAIL"}
          </span>
        </div>
      </div>
    </div>
  );
}

function BoxShadowTool({ onStatus }: ToolProps) {
  const [x, setX] = useState(6);
  const [y, setY] = useState(6);
  const [blur, setBlur] = useState(0);
  const [spread, setSpread] = useState(0);
  const [col, setCol] = useState("#f5d90a");
  const rule = `${x}px ${y}px ${blur}px ${spread}px ${col}`;

  useEffect(() => {
    onStatus(`box-shadow: ${rule}`);
  }, [rule, onStatus]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      <div className="brutal-card p-12 flex items-center justify-center bg-[var(--paper-3)]">
        <div
          className="w-40 h-40 bg-[var(--paper-2)] border-2 border-[var(--border-ink)] flex items-center justify-center font-black text-xs"
          style={{ boxShadow: rule }}
        >
          PREVIEW
        </div>
      </div>
      <div className="brutal-card p-4 space-y-3 text-xs font-bold">
        <label className="block">X Offset ({x}px)<input type="range" min={-30} max={30} value={x} onChange={(e) => setX(Number(e.target.value))} className="w-full" /></label>
        <label className="block">Y Offset ({y}px)<input type="range" min={-30} max={30} value={y} onChange={(e) => setY(Number(e.target.value))} className="w-full" /></label>
        <label className="block">Blur ({blur}px)<input type="range" min={0} max={60} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" /></label>
        <label className="block">Spread ({spread}px)<input type="range" min={-20} max={30} value={spread} onChange={(e) => setSpread(Number(e.target.value))} className="w-full" /></label>
        <label className="flex items-center gap-2">Color <input type="color" value={col} onChange={(e) => setCol(e.target.value)} /></label>
        <button
          onClick={() => navigator.clipboard.writeText(`box-shadow: ${rule};`)}
          className="w-full py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black uppercase brutal-btn"
        >
          Copy CSS
        </button>
      </div>
    </div>
  );
}

export function ImageDesignRenderer(props: ToolProps) {
  switch (props.slug) {
    case "image-compress":
    case "image-convert":
    case "image-resize":
    case "image-filters":
    case "exif-remover":
      return <ImageProcessorTool {...props} />;
    case "screenshot-studio":
      return <ScreenshotStudioTool {...props} />;
    case "svg-to-png":
      return <SvgToPngTool {...props} />;
    case "color-tools":
      return <ColorTools {...props} />;
    case "gradient-generator":
      return <GradientGeneratorTool {...props} />;
    case "palette-generator":
      return <PaletteGeneratorTool {...props} />;
    case "contrast-checker":
      return <ContrastCheckerTool {...props} />;
    case "box-shadow":
      return <BoxShadowTool {...props} />;
    default:
      return null;
  }
}
