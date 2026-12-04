"use client";

import React, { useEffect, useRef, useState } from "react";
import type { ToolProps } from "./DataTools";
import JSZip from "jszip";
import { Download, Upload } from "lucide-react";

const IMAGES_KIND: Record<string, "filter" | "geom" | "batch" | "mockup"> = {
  "photo-editor": "filter",
  "image-effects": "filter",
  "grayscale-image": "filter",
  "sepia-filter": "filter",
  "invert-image": "filter",
  "duotone-generator": "filter",
  "posterize-image": "filter",
  "threshold-image": "filter",
  "emboss-image": "filter",
  "edge-detection": "filter",
  "photo-to-sketch": "filter",
  "halftone-generator": "filter",
  "pixel-art-maker": "filter",
  "colorize-image": "filter",
  "vignette-effect": "filter",
  "film-grain": "filter",
  "blur-image": "filter",
  "sharpen-image": "filter",
  "gamma-correction": "filter",
  "hue-shift": "filter",
  "solarize-image": "filter",
  "image-color-blindness": "filter",
  "image-pixelate": "filter",
  "image-crop": "geom",
  "image-rotate": "geom",
  "image-optimizer": "geom",
  "image-dimensions": "geom",
  "image-viewer": "geom",
  "image-transform": "geom",
  "image-flip": "geom",
  "image-border": "geom",
  "rounded-corners": "geom",
  "circle-crop": "geom",
  "image-watermark": "geom",
  "add-text-to-image": "geom",
  "jpg-to-png": "geom",
  "png-to-jpg": "geom",
  "jpg-to-webp": "geom",
  "png-to-webp": "geom",
  "webp-to-jpg": "geom",
  "webp-to-png": "geom",
  "avif-to-jpg": "geom",
  "avif-to-png": "geom",
  "bmp-to-png": "geom",
  "gif-to-png": "geom",
  "image-to-ico": "geom",
  "app-icon-generator": "geom",
  "image-to-base64": "geom",
  "batch-resize": "batch",
  "batch-convert": "batch",
  "batch-compress": "batch",
  "batch-rotate": "batch",
  "batch-crop": "batch",
  "image-split": "batch",
  "image-combine": "batch",
  "screenshot-stitch-vertical": "batch",
  "screenshot-stitch-horizontal": "batch",
  "image-compare": "batch",
  "browser-mockup": "mockup",
  "macos-window-frame": "mockup",
  "windows-window-frame": "mockup",
  "phone-mockup": "mockup",
  "laptop-mockup": "mockup",
  "remove-background": "mockup",
  "remove-white-background": "mockup",
  "green-screen-remover": "mockup",
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ImagePixelFilterTool({ slug, onStatus, initialFile }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [amount, setAmount] = useState(slug === "posterize-image" ? 4 : slug === "threshold-image" ? 128 : slug === "gamma-correction" ? 1.4 : slug === "hue-shift" ? 90 : 12);
  const [tintA, setTintA] = useState("#0f172a");
  const [tintB, setTintB] = useState("#38bdf8");
  const [cbMode, setCbMode] = useState<"protanopia" | "deuteranopia" | "tritanopia">("deuteranopia");
  const [bright, setBright] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [hue, setHue] = useState(0);
  const [blurPx, setBlurPx] = useState(0);
  const [sepiaPct, setSepiaPct] = useState(0);

  const loadImg = (f: File) => {
    const im = new Image();
    im.onload = () => {
      setImg(im);
      onStatus(`Loaded ${f.name} (${im.width}×${im.height})`);
    };
    im.src = URL.createObjectURL(f);
  };

  useEffect(() => {
    if (initialFile) loadImg(initialFile);
  }, [initialFile]);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const maxW = 900;
    const scale = Math.min(1, maxW / img.width);
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;

    if (slug === "photo-editor" || slug === "image-effects") {
      ctx.filter = `brightness(${bright}%) contrast(${contrast}%) saturate(${saturate}%) hue-rotate(${hue}deg) blur(${blurPx}px) sepia(${sepiaPct}%)`;
      ctx.drawImage(img, 0, 0, w, h);
      ctx.filter = "none";
      return;
    }

    if (slug === "blur-image") {
      ctx.filter = `blur(${Math.max(1, Math.round(amount / 2))}px)`;
      ctx.drawImage(img, 0, 0, w, h);
      ctx.filter = "none";
      return;
    }

    ctx.drawImage(img, 0, 0, w, h);
    if (slug === "image-pixelate" || slug === "pixel-art-maker") {
      const sz = Math.max(2, Math.round(amount));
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
    const hexToRgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    const rgbA = hexToRgb(tintA);
    const rgbB = hexToRgb(tintB);

    if (slug === "emboss-image" || slug === "edge-detection" || slug === "sharpen-image" || slug === "photo-to-sketch") {
      const src = new Uint8ClampedArray(d);
      const k =
        slug === "sharpen-image"
          ? [0, -1, 0, -1, 5, -1, 0, -1, 0]
          : slug === "emboss-image"
          ? [-2, -1, 0, -1, 1, 1, 0, 1, 2]
          : [-1, -1, -1, -1, 8, -1, -1, -1, -1];
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          for (let c = 0; c < 3; c++) {
            let sum = 0;
            for (let ky = -1; ky <= 1; ky++) {
              for (let kx = -1; kx <= 1; kx++) {
                sum += src[((y + ky) * w + (x + kx)) * 4 + c] * k[(ky + 1) * 3 + (kx + 1)];
              }
            }
            const idx = (y * w + x) * 4 + c;
            d[idx] = slug === "photo-to-sketch" ? 255 - Math.min(255, Math.max(0, sum)) : Math.min(255, Math.max(0, sum));
          }
          if (slug === "photo-to-sketch") {
            const idx = (y * w + x) * 4;
            const g = Math.round(0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]);
            d[idx] = d[idx + 1] = d[idx + 2] = g;
          }
        }
      }
      ctx.putImageData(id, 0, 0);
      return;
    }

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (slug === "grayscale-image") {
        r = g = b = lum;
      } else if (slug === "sepia-filter") {
        const nr = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
        const ng = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
        const nb = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
        r = nr; g = ng; b = nb;
      } else if (slug === "invert-image") {
        r = 255 - r; g = 255 - g; b = 255 - b;
      } else if (slug === "duotone-generator") {
        const t = lum / 255;
        r = rgbA[0] + (rgbB[0] - rgbA[0]) * t;
        g = rgbA[1] + (rgbB[1] - rgbA[1]) * t;
        b = rgbA[2] + (rgbB[2] - rgbA[2]) * t;
      } else if (slug === "colorize-image") {
        r = r * 0.5 + rgbB[0] * 0.5;
        g = g * 0.5 + rgbB[1] * 0.5;
        b = b * 0.5 + rgbB[2] * 0.5;
      } else if (slug === "posterize-image") {
        const levels = Math.max(2, Math.round(amount));
        const step = 255 / (levels - 1);
        r = Math.round(r / step) * step;
        g = Math.round(g / step) * step;
        b = Math.round(b / step) * step;
      } else if (slug === "threshold-image") {
        const v = lum >= amount ? 255 : 0;
        r = g = b = v;
      } else if (slug === "gamma-correction") {
        const gam = Math.max(0.2, amount);
        r = 255 * Math.pow(r / 255, 1 / gam);
        g = 255 * Math.pow(g / 255, 1 / gam);
        b = 255 * Math.pow(b / 255, 1 / gam);
      } else if (slug === "solarize-image") {
        if (r > 128) r = 255 - r;
        if (g > 128) g = 255 - g;
        if (b > 128) b = 255 - b;
      } else if (slug === "film-grain") {
        const n = (Math.random() - 0.5) * amount * 4;
        r += n; g += n; b += n;
      } else if (slug === "hue-shift") {
        const rad = (amount * Math.PI) / 180;
        const cos = Math.cos(rad), sin = Math.sin(rad);
        const nr = r * (0.213 + cos * 0.787 - sin * 0.213) + g * (0.715 - cos * 0.715 - sin * 0.715) + b * (0.072 - cos * 0.072 + sin * 0.928);
        const ng = r * (0.213 - cos * 0.213 + sin * 0.143) + g * (0.715 + cos * 0.285 + sin * 0.14) + b * (0.072 - cos * 0.072 - sin * 0.283);
        const nb = r * (0.213 - cos * 0.213 - sin * 0.787) + g * (0.715 - cos * 0.715 + sin * 0.715) + b * (0.072 + cos * 0.928 + sin * 0.072);
        r = nr; g = ng; b = nb;
      } else if (slug === "image-color-blindness") {
        if (cbMode === "protanopia") { r = 0.567 * r + 0.433 * g; g = 0.558 * r + 0.442 * g; }
        else if (cbMode === "deuteranopia") { r = 0.625 * r + 0.375 * g; g = 0.7 * r + 0.3 * g; }
        else { g = 0.95 * g + 0.05 * b; b = 0.433 * g + 0.567 * b; }
      }
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    ctx.putImageData(id, 0, 0);

    if (slug === "vignette-effect") {
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.75)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (slug === "halftone-generator") {
      const step = Math.max(6, Math.round(amount));
      const snap = ctx.getImageData(0, 0, w, h).data;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#0f172a";
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const i = (y * w + x) * 4;
          const lum = (0.299 * snap[i] + 0.587 * snap[i + 1] + 0.114 * snap[i + 2]) / 255;
          const rad = ((1 - lum) * step) / 2;
          ctx.beginPath();
          ctx.arc(x + step / 2, y + step / 2, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }, [img, slug, amount, tintA, tintB, cbMode, bright, contrast, saturate, hue, blurPx, sepiaPct]);

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">{img ? `${img.width}×${img.height} loaded` : "Drop or select an image"}</span>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadImg(f); }} />
      </label>

      {(slug === "photo-editor" || slug === "image-effects") && (
        <div className="brutal-card p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-bold">
          <label>Brightness ({bright}%)<input type="range" min={30} max={200} value={bright} onChange={(e) => setBright(Number(e.target.value))} className="w-full" /></label>
          <label>Contrast ({contrast}%)<input type="range" min={30} max={200} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full" /></label>
          <label>Saturation ({saturate}%)<input type="range" min={0} max={200} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="w-full" /></label>
          <label>Hue ({hue}°)<input type="range" min={0} max={360} value={hue} onChange={(e) => setHue(Number(e.target.value))} className="w-full" /></label>
          <label>Blur ({blurPx}px)<input type="range" min={0} max={16} value={blurPx} onChange={(e) => setBlurPx(Number(e.target.value))} className="w-full" /></label>
          <label>Sepia ({sepiaPct}%)<input type="range" min={0} max={100} value={sepiaPct} onChange={(e) => setSepiaPct(Number(e.target.value))} className="w-full" /></label>
          <button type="button" onClick={() => { setBright(100); setContrast(100); setSaturate(100); setHue(0); setBlurPx(0); setSepiaPct(0); }} className="col-span-full sm:col-span-1 px-3 py-1.5 brutal-btn bg-[var(--paper)] text-xs font-bold">Reset Adjustments</button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        {["posterize-image", "threshold-image", "gamma-correction", "hue-shift", "blur-image", "film-grain", "halftone-generator", "image-pixelate", "pixel-art-maker"].includes(slug) && (
          <label className="text-xs font-semibold flex items-center gap-2">
            Intensity ({amount})
            <input
              type="range"
              min={slug === "gamma-correction" ? 0.3 : 2}
              max={slug === "threshold-image" ? 255 : slug === "hue-shift" ? 360 : slug === "gamma-correction" ? 3 : 32}
              step={slug === "gamma-correction" ? 0.1 : 1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </label>
        )}
        {(slug === "duotone-generator" || slug === "colorize-image") && (
          <div className="flex items-center gap-3 text-xs font-semibold">
            {slug === "duotone-generator" && <label className="flex items-center gap-1">Dark <input type="color" value={tintA} onChange={(e) => setTintA(e.target.value)} /></label>}
            <label className="flex items-center gap-1">Tint <input type="color" value={tintB} onChange={(e) => setTintB(e.target.value)} /></label>
          </div>
        )}
        {slug === "image-color-blindness" && (
          <select value={cbMode} onChange={(e) => setCbMode(e.target.value as "protanopia" | "deuteranopia" | "tritanopia")} className="px-3 py-1.5 rounded-lg border border-border bg-surface text-xs">
            <option value="deuteranopia">Deuteranopia (Green-Blind)</option>
            <option value="protanopia">Protanopia (Red-Blind)</option>
            <option value="tritanopia">Tritanopia (Blue-Blind)</option>
          </select>
        )}
      </div>

      <canvas ref={canvasRef} className="max-w-full rounded-xl border border-border bg-surface-2" />
      {img && (
        <button
          type="button"
          onClick={() => canvasRef.current?.toBlob((b) => { if (b) { downloadBlob(b, `${slug}.png`); onStatus(`Downloaded ${slug}.png`); } }, "image/png")}
          className="btn-primary flex items-center gap-2"
        >
          <Download className="w-4 h-4" /> Download PNG
        </button>
      )}
    </div>
  );
}

function ImageGeomTool({ slug, onStatus, initialFile }: ToolProps) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [fileInfo, setFileInfo] = useState("");
  const [rotateDeg, setRotateDeg] = useState(90);
  const [flipH, setFlipH] = useState(true);
  const [radius, setRadius] = useState(32);
  const [borderPx, setBorderPx] = useState(16);
  const [borderColor, setBorderColor] = useState("#0f172a");
  const [overlayText, setOverlayText] = useState("© AtoZ Kit");
  const [quality, setQuality] = useState(0.82);
  const [cropX, setCropX] = useState(10);
  const [cropY, setCropY] = useState(10);
  const [cropW, setCropW] = useState(80);
  const [cropH, setCropH] = useState(80);
  const [base64Out, setBase64Out] = useState("");

  const loadFile = (f: File) => {
    const im = new Image();
    im.onload = () => {
      setImg(im);
      setFileInfo(`${f.name} · ${im.width}×${im.height}px · ${(f.size / 1024).toFixed(1)} KB`);
      onStatus(`Loaded ${im.width}×${im.height}`);
    };
    im.src = URL.createObjectURL(f);
    if (slug === "image-to-base64") {
      const r = new FileReader();
      r.onload = () => setBase64Out(String(r.result || ""));
      r.readAsDataURL(f);
    }
  };

  useEffect(() => {
    if (initialFile) loadFile(initialFile);
  }, [initialFile]);

  const exportResult = async () => {
    if (!img) return;
    if (slug === "app-icon-generator" || slug === "image-to-ico") {
      const zip = new JSZip();
      for (const sz of [16, 32, 48, 64, 128, 192, 512]) {
        const c = document.createElement("canvas");
        c.width = sz;
        c.height = sz;
        c.getContext("2d")!.drawImage(img, 0, 0, sz, sz);
        const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), "image/png"));
        zip.file(`icon-${sz}x${sz}.png`, blob);
      }
      const zBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zBlob, `${slug}-icons.zip`);
      onStatus("Exported icon pack ZIP");
      return;
    }

    const c = document.createElement("canvas");
    const ctx = c.getContext("2d")!;
    if (slug === "image-rotate" || slug === "image-transform") {
      const swap = rotateDeg === 90 || rotateDeg === 270;
      c.width = swap ? img.height : img.width;
      c.height = swap ? img.width : img.height;
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((rotateDeg * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
    } else if (slug === "image-flip") {
      c.width = img.width;
      c.height = img.height;
      ctx.translate(flipH ? c.width : 0, flipH ? 0 : c.height);
      ctx.scale(flipH ? -1 : 1, flipH ? 1 : -1);
      ctx.drawImage(img, 0, 0);
    } else if (slug === "image-crop") {
      const sx = Math.round((img.width * cropX) / 100);
      const sy = Math.round((img.height * cropY) / 100);
      const sw = Math.max(1, Math.round((img.width * cropW) / 100));
      const sh = Math.max(1, Math.round((img.height * cropH) / 100));
      c.width = sw;
      c.height = sh;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    } else if (slug === "image-border") {
      c.width = img.width + borderPx * 2;
      c.height = img.height + borderPx * 2;
      ctx.fillStyle = borderColor;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, borderPx, borderPx);
    } else if (slug === "circle-crop" || slug === "rounded-corners") {
      const s = slug === "circle-crop" ? Math.min(img.width, img.height) : img.width;
      c.width = slug === "circle-crop" ? s : img.width;
      c.height = slug === "circle-crop" ? s : img.height;
      const r = slug === "circle-crop" ? s / 2 : radius;
      ctx.beginPath();
      ctx.roundRect(0, 0, c.width, c.height, r);
      ctx.clip();
      ctx.drawImage(img, 0, 0);
    } else {
      c.width = img.width;
      c.height = img.height;
      ctx.drawImage(img, 0, 0);
      if (slug === "image-watermark" || slug === "add-text-to-image") {
        ctx.font = `bold ${Math.max(20, Math.round(c.width * 0.04))}px system-ui`;
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.lineWidth = 3;
        ctx.strokeText(overlayText, 24, c.height - 28);
        ctx.fillText(overlayText, 24, c.height - 28);
      }
    }

    const mime = slug.endsWith("-jpg") ? "image/jpeg" : slug.endsWith("-webp") ? "image/webp" : "image/png";
    const ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
    c.toBlob((b) => {
      if (b) {
        downloadBlob(b, `${slug}.${ext}`);
        onStatus(`Exported ${slug}.${ext} (${(b.size / 1024).toFixed(1)} KB)`);
      }
    }, mime, quality);
  };

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">{fileInfo || "Drop or select an image"}</span>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadFile(f); }} />
      </label>

      {(slug === "image-rotate" || slug === "image-transform") && (
        <div className="flex gap-2">
          {[90, 180, 270].map((d) => (
            <button key={d} type="button" onClick={() => setRotateDeg(d)} className={rotateDeg === d ? "btn-primary" : "btn-secondary"}>{d}°</button>
          ))}
        </div>
      )}
      {slug === "image-flip" && (
        <div className="flex gap-2">
          <button type="button" onClick={() => setFlipH(true)} className={flipH ? "btn-primary" : "btn-secondary"}>Flip Horizontal</button>
          <button type="button" onClick={() => setFlipH(false)} className={!flipH ? "btn-primary" : "btn-secondary"}>Flip Vertical</button>
        </div>
      )}
      {slug === "rounded-corners" && (
        <label className="text-xs font-semibold block max-w-xs">Corner Radius ({radius}px)<input type="range" min={4} max={160} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></label>
      )}
      {slug === "image-border" && (
        <div className="flex items-center gap-4">
          <label className="text-xs font-semibold">Border ({borderPx}px)<input type="range" min={2} max={80} value={borderPx} onChange={(e) => setBorderPx(Number(e.target.value))} /></label>
          <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} />
        </div>
      )}
      {(slug === "image-watermark" || slug === "add-text-to-image") && (
        <input value={overlayText} onChange={(e) => setOverlayText(e.target.value)} className="px-3 py-2 rounded-lg border border-border bg-surface text-sm max-w-sm" />
      )}
      {slug === "image-optimizer" && (
        <label className="text-xs font-semibold block max-w-xs">Quality ({Math.round(quality * 100)}%)<input type="range" min={0.2} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" /></label>
      )}
      {slug === "image-crop" && (
        <div className="brutal-card p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-bold">
          <label>Left ({cropX}%)<input type="range" min={0} max={80} value={cropX} onChange={(e) => setCropX(Number(e.target.value))} className="w-full" /></label>
          <label>Top ({cropY}%)<input type="range" min={0} max={80} value={cropY} onChange={(e) => setCropY(Number(e.target.value))} className="w-full" /></label>
          <label>Width ({cropW}%)<input type="range" min={10} max={100 - cropX} value={cropW} onChange={(e) => setCropW(Number(e.target.value))} className="w-full" /></label>
          <label>Height ({cropH}%)<input type="range" min={10} max={100 - cropY} value={cropH} onChange={(e) => setCropH(Number(e.target.value))} className="w-full" /></label>
        </div>
      )}

      {img && slug !== "image-to-base64" && slug !== "image-dimensions" && (
        <>
          <img src={img.src} alt="Preview" className="max-h-72 rounded-xl border border-border" />
          <button type="button" onClick={exportResult} className="btn-primary flex items-center gap-2">
            <Download className="w-4 h-4" /> Export Result
          </button>
        </>
      )}
      {base64Out && (
        <div className="space-y-2">
          <textarea value={base64Out} readOnly rows={6} className="w-full p-3 rounded-xl border border-border bg-surface-2 font-mono text-xs" />
          <button type="button" onClick={() => { navigator.clipboard.writeText(base64Out); onStatus("Copied Base64 URI"); }} className="btn-primary">Copy Data URI</button>
        </div>
      )}
    </div>
  );
}

function ImageBatchAndCompareTool({ slug, onStatus }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [slider, setSlider] = useState(50);
  const [targetW, setTargetW] = useState(800);
  const [urls, setUrls] = useState<string[]>([]);

  const handlePick = (list: FileList | null) => {
    if (!list) return;
    const arr = Array.from(list);
    setFiles(arr);
    setUrls(arr.map((f) => URL.createObjectURL(f)));
  };

  const runBatchOrStitch = async () => {
    if (files.length === 0) return;
    if (slug === "image-combine" || slug === "screenshot-stitch-vertical" || slug === "screenshot-stitch-horizontal") {
      const bmps = await Promise.all(files.map((f) => createImageBitmap(f)));
      const horiz = slug === "screenshot-stitch-horizontal";
      const c = document.createElement("canvas");
      c.width = horiz ? bmps.reduce((s, b) => s + b.width, 0) : Math.max(...bmps.map((b) => b.width));
      c.height = horiz ? Math.max(...bmps.map((b) => b.height)) : bmps.reduce((s, b) => s + b.height, 0);
      const ctx = c.getContext("2d")!;
      let pos = 0;
      for (const b of bmps) {
        ctx.drawImage(b, horiz ? pos : 0, horiz ? 0 : pos);
        pos += horiz ? b.width : b.height;
        b.close();
      }
      c.toBlob((blob) => { if (blob) { downloadBlob(blob, `${slug}.png`); onStatus(`Stitched ${files.length} images`); } }, "image/png");
      return;
    }

    const zip = new JSZip();
    for (const f of files) {
      const bmp = await createImageBitmap(f);
      const c = document.createElement("canvas");
      if (slug === "batch-rotate") {
        c.width = bmp.height;
        c.height = bmp.width;
        const ctx = c.getContext("2d")!;
        ctx.translate(c.width / 2, c.height / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
      } else {
        const w = slug === "batch-resize" ? Math.min(targetW, bmp.width) : bmp.width;
        const h = Math.round((w * bmp.height) / bmp.width);
        c.width = w;
        c.height = h;
        c.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
      }
      bmp.close();
      const mime = slug === "batch-compress" ? "image/jpeg" : "image/png";
      const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), mime, 0.78));
      zip.file(`${f.name.replace(/\.[^.]+$/, "")}.${mime === "image/jpeg" ? "jpg" : "png"}`, blob);
    }
    const zBlob = await zip.generateAsync({ type: "blob" });
    downloadBlob(zBlob, `${slug}.zip`);
    onStatus(`Exported ${files.length} processed images to ZIP`);
  };

  if (slug === "image-compare") {
    return (
      <div className="space-y-4">
        <input type="file" accept="image/*" multiple onChange={(e) => handlePick(e.target.files)} className="text-sm" />
        {urls.length >= 2 && (
          <div className="space-y-3">
            <input type="range" min={0} max={100} value={slider} onChange={(e) => setSlider(Number(e.target.value))} className="w-full max-w-md" />
            <div className="relative max-w-xl overflow-hidden rounded-xl border border-border">
              <img src={urls[1]} alt="After" className="w-full block" />
              <div className="absolute inset-0 overflow-hidden" style={{ width: `${slider}%` }}>
                <img src={urls[0]} alt="Before" className="max-w-none h-full object-cover" />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">{files.length ? `${files.length} image(s) selected` : "Select 1 or more images"}</span>
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handlePick(e.target.files)} />
      </label>
      {slug === "batch-resize" && (
        <label className="text-xs font-semibold block max-w-xs">Max Width ({targetW}px)<input type="range" min={200} max={2400} step={50} value={targetW} onChange={(e) => setTargetW(Number(e.target.value))} className="w-full" /></label>
      )}
      <button type="button" disabled={files.length === 0} onClick={runBatchOrStitch} className="btn-primary flex items-center gap-2">
        <Download className="w-4 h-4" /> Process & Download
      </button>
    </div>
  );
}

function ImageMockupAndBgTool({ slug, onStatus, initialFile }: ToolProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [tolerance, setTolerance] = useState(40);

  const loadImg = (f: File) => {
    const im = new Image();
    im.onload = () => setImg(im);
    im.src = URL.createObjectURL(f);
  };

  useEffect(() => {
    if (initialFile) loadImg(initialFile);
  }, [initialFile]);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const c = canvasRef.current;
    const ctx = c.getContext("2d")!;
    if (slug === "remove-background" || slug === "remove-white-background" || slug === "green-screen-remover") {
      c.width = img.width;
      c.height = img.height;
      ctx.drawImage(img, 0, 0);
      const id = ctx.getImageData(0, 0, c.width, c.height);
      const d = id.data;
      const refR = slug === "remove-white-background" ? 255 : slug === "green-screen-remover" ? 0 : d[0];
      const refG = slug === "remove-white-background" ? 255 : slug === "green-screen-remover" ? 255 : d[1];
      const refB = slug === "remove-white-background" ? 255 : slug === "green-screen-remover" ? 0 : d[2];
      for (let i = 0; i < d.length; i += 4) {
        if (slug === "green-screen-remover") {
          if (d[i + 1] > 110 && d[i + 1] > d[i] + tolerance && d[i + 1] > d[i + 2] + tolerance) d[i + 3] = 0;
        } else {
          const dist = Math.hypot(d[i] - refR, d[i + 1] - refG, d[i + 2] - refB);
          if (dist <= tolerance * 2.2) d[i + 3] = 0;
        }
      }
      ctx.putImageData(id, 0, 0);
      return;
    }

    const pad = 48;
    const bar = 40;
    c.width = Math.min(1100, img.width + pad * 2);
    c.height = Math.round(((c.width - pad * 2) * img.height) / img.width) + pad * 2 + bar;
    const drawW = c.width - pad * 2;
    const drawH = c.height - pad * 2 - bar;
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, "#1e293b");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.roundRect(pad, pad, drawW, drawH + bar, 14);
    ctx.fill();
    if (slug === "macos-window-frame" || slug === "browser-mockup") {
      ["#ef4444", "#f59e0b", "#10b981"].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(pad + 20 + i * 18, pad + 20, 6, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.drawImage(img, pad, pad + bar, drawW, drawH);
  }, [img, slug, tolerance]);

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-xl cursor-pointer bg-surface-2">
        <Upload className="w-6 h-6 mb-2 text-muted" />
        <span className="text-sm font-medium">{img ? `${img.width}×${img.height}` : "Drop or select an image"}</span>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) loadImg(f); }} />
      </label>
      {(slug === "remove-background" || slug === "remove-white-background" || slug === "green-screen-remover") && (
        <label className="text-xs font-semibold block max-w-xs">Tolerance ({tolerance})<input type="range" min={10} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full" /></label>
      )}
      <canvas ref={canvasRef} className="max-w-full rounded-xl border border-border" />
      {img && (
        <button
          type="button"
          onClick={() => canvasRef.current?.toBlob((b) => { if (b) { downloadBlob(b, `${slug}.png`); onStatus(`Exported ${slug}.png`); } }, "image/png")}
          className="btn-primary flex items-center gap-2"
        >
          <Download className="w-4 h-4" /> Download PNG
        </button>
      )}
    </div>
  );
}

export function ImagesParityRenderer(props: ToolProps) {
  const kind = IMAGES_KIND[props.slug];
  if (!kind) return null;
  if (kind === "filter") return <ImagePixelFilterTool {...props} />;
  if (kind === "geom") return <ImageGeomTool {...props} />;
  if (kind === "batch") return <ImageBatchAndCompareTool {...props} />;
  return <ImageMockupAndBgTool {...props} />;
}
