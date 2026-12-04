"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ToolProps } from "./DataTools";
import { ImageDesignRenderer } from "./ImageDesignTools";
import { DeveloperToolRenderer } from "./DeveloperTools";
import { FilePickerButton } from "@/components/FilePickerButton";
import { downloadBlob, downloadText } from "@/lib/fileUtils";

// 1. Border Radius / Glassmorphism / Neumorphism / Neo-Brutalism / Button / Text-Shadow / Blob
function CssEffectStudio({ slug, onStatus }: ToolProps) {
  const [tl, setTl] = useState(20);
  const [tr, setTr] = useState(20);
  const [br, setBr] = useState(20);
  const [bl, setBl] = useState(20);
  const [blur, setBlur] = useState(14);
  const [alpha, setAlpha] = useState(0.18);
  const [color, setColor] = useState("#38bdf8");
  const [offset, setOffset] = useState(6);

  const preview = useMemo(() => {
    switch (slug) {
      case "border-radius": {
        const css = `border-radius: ${tl}px ${tr}px ${br}px ${bl}px;`;
        return { css, style: { borderRadius: `${tl}px ${tr}px ${br}px ${bl}px`, background: color } };
      }
      case "glassmorphism-generator": {
        const css = `background: rgba(255, 255, 255, ${alpha});\nbackdrop-filter: blur(${blur}px);\nborder: 1px solid rgba(255, 255, 255, 0.25);\nborder-radius: 16px;`;
        return {
          css,
          style: {
            background: `rgba(255,255,255,${alpha})`,
            backdropFilter: `blur(${blur}px)`,
            border: "1px solid rgba(255,255,255,0.25)",
            borderRadius: "16px",
          },
        };
      }
      case "neumorphism-generator": {
        const css = `background: #e0e5ec;\nborder-radius: 20px;\nbox-shadow: ${offset}px ${offset}px ${offset * 2}px #b8bec7, -${offset}px -${offset}px ${offset * 2}px #ffffff;`;
        return {
          css,
          style: {
            background: "#e0e5ec",
            color: "#111827",
            borderRadius: "20px",
            boxShadow: `${offset}px ${offset}px ${offset * 2}px #b8bec7, -${offset}px -${offset}px ${offset * 2}px #ffffff`,
          },
        };
      }
      case "neo-brutalism-generator": {
        const css = `background: ${color};\ncolor: #090d16;\nborder: 3px solid #090d16;\nbox-shadow: ${offset}px ${offset}px 0px #090d16;`;
        return {
          css,
          style: {
            background: color,
            color: "#090d16",
            border: "3px solid #090d16",
            boxShadow: `${offset}px ${offset}px 0px #090d16`,
          },
        };
      }
      case "text-shadow-generator": {
        const css = `text-shadow: ${offset}px ${offset}px ${blur}px ${color};`;
        return { css, style: { textShadow: `${offset}px ${offset}px ${blur}px ${color}` } };
      }
      case "css-button-generator": {
        const css = `background: ${color};\ncolor: #090d16;\npadding: 12px 24px;\nborder-radius: ${tl}px;\nfont-weight: 700;`;
        return {
          css,
          style: { background: color, color: "#090d16", padding: "12px 24px", borderRadius: `${tl}px`, fontWeight: 700 },
        };
      }
      case "css-blob-generator": {
        const r = `${tl}% ${100 - tl}% ${br}% ${100 - br}% / ${tr}% ${bl}% ${100 - bl}% ${100 - tr}%`;
        return { css: `border-radius: ${r};\nbackground: ${color};`, style: { borderRadius: r, background: color } };
      }
      default:
        return { css: "", style: {} };
    }
  }, [slug, tl, tr, br, bl, blur, alpha, color, offset]);

  useEffect(() => {
    onStatus(preview.css.split("\n")[0] || "CSS ready");
  }, [preview.css, onStatus]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      <div className="brutal-card p-10 flex items-center justify-center min-h-[240px] bg-gradient-to-br from-[#0f172a] to-[#1e293b]">
        {slug === "text-shadow-generator" ? (
          <div className="font-black text-4xl text-white" style={preview.style}>
            AtoZ Kit
          </div>
        ) : (
          <div className="w-40 h-32 flex items-center justify-center font-bold text-xs" style={preview.style}>
            PREVIEW
          </div>
        )}
      </div>
      <div className="brutal-card p-4 space-y-3 text-xs font-bold">
        {(slug === "border-radius" || slug === "css-blob-generator" || slug === "css-button-generator") && (
          <div className="grid grid-cols-2 gap-2">
            <label>TL ({tl})<input type="range" min={0} max={80} value={tl} onChange={(e) => setTl(Number(e.target.value))} className="w-full" /></label>
            <label>TR ({tr})<input type="range" min={0} max={80} value={tr} onChange={(e) => setTr(Number(e.target.value))} className="w-full" /></label>
            <label>BR ({br})<input type="range" min={0} max={80} value={br} onChange={(e) => setBr(Number(e.target.value))} className="w-full" /></label>
            <label>BL ({bl})<input type="range" min={0} max={80} value={bl} onChange={(e) => setBl(Number(e.target.value))} className="w-full" /></label>
          </div>
        )}
        {(slug === "glassmorphism-generator" || slug === "text-shadow-generator") && (
          <label className="block">Blur ({blur}px)<input type="range" min={0} max={32} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" /></label>
        )}
        {slug === "glassmorphism-generator" && (
          <label className="block">Opacity ({alpha})<input type="range" min={0.05} max={0.6} step={0.05} value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className="w-full" /></label>
        )}
        {(slug === "neumorphism-generator" || slug === "neo-brutalism-generator" || slug === "text-shadow-generator") && (
          <label className="block">Offset ({offset}px)<input type="range" min={1} max={24} value={offset} onChange={(e) => setOffset(Number(e.target.value))} className="w-full" /></label>
        )}
        <label className="flex items-center gap-2">Color <input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
        <pre className="p-2.5 rounded bg-[var(--paper)] border border-[var(--border-ink)] font-mono text-[11px] overflow-auto">{preview.css}</pre>
        <button onClick={() => navigator.clipboard.writeText(preview.css)} className="w-full py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold uppercase brutal-btn">
          Copy CSS
        </button>
      </div>
    </div>
  );
}

// 2. Typography & Scale Calculators (type-scale, font-pairing, font-inspector, spacing-calculator, clamp-generator, responsive-font-calculator, px-to-rem, viewport-calculator, grid-calculator, golden-ratio, aspect-ratio, dpi-calculator)
function DesignMathTool({ slug, onStatus }: ToolProps) {
  const isClamp = slug === "clamp-generator" || slug === "responsive-font-calculator";
  const [a, setA] = useState(
    isClamp ? 16 : slug === "px-to-rem" || slug === "type-scale" ? 16 : slug === "aspect-ratio" ? 1920 : 1200
  );
  const [b, setB] = useState(
    isClamp ? 48 : slug === "type-scale" ? 1.25 : slug === "aspect-ratio" ? 1080 : 12
  );
  const [c, setC] = useState(isClamp ? 375 : 24);
  const [d, setD] = useState(1280);
  const [sampleText, setSampleText] = useState("The quick brown fox jumps over the lazy dog.");

  const summary = useMemo(() => {
    switch (slug) {
      case "type-scale": {
        const steps = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl"].map((name, i) => ({
          name,
          px: (a * Math.pow(b, i - 2)).toFixed(1),
        }));
        return { cards: steps.map((s) => [s.name, `${s.px}px`]), copyText: "" };
      }
      case "spacing-calculator": {
        return { cards: [1, 2, 3, 4, 6, 8, 12, 16].map((m) => [`space-${m}`, `${m * 4}px`]), copyText: "" };
      }
      case "clamp-generator":
      case "responsive-font-calculator": {
        const minPx = Math.min(a, b);
        const maxPx = Math.max(a, b);
        const minVp = Math.max(1, Math.min(c, d));
        const maxVp = Math.max(minVp + 1, Math.max(c, d));
        const slope = (maxPx - minPx) / (maxVp - minVp);
        const yInterceptRem = (minPx - slope * minVp) / 16;
        const slopeVw = slope * 100;
        const preferred = `${yInterceptRem.toFixed(3)}rem + ${slopeVw.toFixed(3)}vw`;
        const expr = `clamp(${(minPx / 16).toFixed(3)}rem, ${preferred}, ${(maxPx / 16).toFixed(3)}rem)`;
        return { cards: [["CSS clamp()", expr]], copyText: `font-size: ${expr};` };
      }
      case "px-to-rem":
        return { cards: [["rem", `${(a / 16).toFixed(4)}rem`], ["em", `${(a / 16).toFixed(4)}em`]], copyText: `${(a / 16).toFixed(4)}rem` };
      case "viewport-calculator":
        return { cards: [["vw (1440w)", `${((a / 1440) * 100).toFixed(2)}vw`], ["vh (900h)", `${((a / 900) * 100).toFixed(2)}vh`]], copyText: "" };
      case "grid-calculator": {
        const colW = (a - (b - 1) * c) / Math.max(1, b);
        return { cards: [["Column Width", `${colW.toFixed(1)}px`], ["Columns", `${b}`], ["Gutter", `${c}px`]], copyText: "" };
      }
      case "golden-ratio":
        return { cards: [["× 1.618 (Larger)", (a * 1.618).toFixed(2)], ["÷ 1.618 (Smaller)", (a / 1.618).toFixed(2)]], copyText: "" };
      case "aspect-ratio": {
        const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
        const g = gcd(Math.max(1, Math.round(a)), Math.max(1, Math.round(b)));
        return { cards: [["Ratio", `${Math.round(a) / g}:${Math.round(b) / g}`], ["Decimal", (a / Math.max(1, b)).toFixed(3)]], copyText: "" };
      }
      case "dpi-calculator":
        return { cards: [["72 DPI", `${(a / 72).toFixed(2)} in`], ["150 DPI", `${(a / 150).toFixed(2)} in`], ["300 DPI (Print)", `${(a / 300).toFixed(2)} in`]], copyText: "" };
      default:
        return { cards: [], copyText: "" };
    }
  }, [slug, a, b, c, d]);

  useEffect(() => {
    onStatus(summary.cards.map(([k, v]) => `${k}: ${v}`).slice(0, 3).join(" · ") || "Ready");
  }, [summary, onStatus]);

  if (slug === "font-pairing" || slug === "font-inspector") {
    return (
      <div className="brutal-card p-6 space-y-4">
        <input value={sampleText} onChange={(e) => setSampleText(e.target.value)} className="w-full p-2.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg text-sm" />
        <div className="space-y-4">
          {[
            ["Geometric Sans + Mono", "system-ui, sans-serif", "ui-monospace, monospace"],
            ["Editorial Serif + Sans", "Georgia, serif", "system-ui, sans-serif"],
          ].map(([title, hFont, bFont]) => (
            <div key={title} className="p-4 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)]">
              <div className="mono-label text-[var(--accent-yellow)] mb-1">{title}</div>
              <div className="text-2xl font-bold" style={{ fontFamily: hFont }}>{sampleText}</div>
              <div className="text-sm text-[var(--ink-muted)] mt-1" style={{ fontFamily: bFont }}>{sampleText}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const labelA = isClamp ? "Min Size (px)" : slug === "aspect-ratio" ? "Width (px)" : slug === "type-scale" ? "Base Size (px)" : slug === "grid-calculator" ? "Container (px)" : "Pixels (px)";
  const labelB = isClamp ? "Max Size (px)" : slug === "aspect-ratio" ? "Height (px)" : slug === "type-scale" ? "Scale Ratio" : slug === "grid-calculator" ? "Columns" : "Multiplier";
  const labelC = isClamp ? "Min Viewport (px)" : slug === "grid-calculator" ? "Gutter (px)" : "Max Size (px)";

  return (
    <div className="space-y-4">
      <div className={`brutal-card p-4 grid grid-cols-1 ${isClamp ? "sm:grid-cols-4" : "sm:grid-cols-3"} gap-3 text-xs font-bold`}>
        <label>{labelA}<input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        <label>{labelB}<input type="number" step={slug === "type-scale" ? 0.05 : 1} value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        <label>{labelC}<input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        {isClamp && (
          <label>Max Viewport (px)<input type="number" value={d} onChange={(e) => setD(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        )}
      </div>
      <div className={isClamp ? "space-y-3" : "grid grid-cols-2 sm:grid-cols-4 gap-3"}>
        {summary.cards.map(([k, v]) => (
          <div key={k} className="brutal-card-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="mono-label text-[var(--ink-muted)]">{k}</div>
              <div className="font-mono font-black text-base text-[var(--accent-yellow)] mt-0.5">{v}</div>
            </div>
            {summary.copyText && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(summary.copyText);
                  onStatus(`Copied ${summary.copyText}`);
                }}
                className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn shrink-0"
              >
                Copy CSS
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// 3. SVG Tools (svg-tools, svg-inspector, pattern-generator)
function SvgDesignTool({ slug, onStatus }: ToolProps) {
  const [svg, setSvg] = useState('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#38bdf8"/><circle cx="60" cy="60" r="32" fill="#090d16"/></svg>');
  useEffect(() => {
    onStatus(`${svg.length} bytes · ${slug}`);
  }, [svg.length, slug, onStatus]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="brutal-card p-4 space-y-3">
        <textarea value={svg} onChange={(e) => setSvg(e.target.value)} className="w-full h-56 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg p-3 font-mono text-xs outline-none" />
        <button onClick={() => downloadText(svg, "graphic.svg", "image/svg+xml")} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
          Download SVG
        </button>
      </div>
      <div className="brutal-card p-6 flex items-center justify-center bg-[var(--paper-3)]" dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}

// 4. Backgrounds, Mesh, Noise, Patterns
function BackgroundPatternTool({ slug, onStatus }: ToolProps) {
  const [c1, setC1] = useState("#38bdf8");
  const [c2, setC2] = useState("#6366f1");
  const [c3, setC3] = useState("#34d399");
  const css =
    slug === "mesh-gradient-generator"
      ? `background-color: #090d16;\nbackground-image: radial-gradient(at 20% 20%, ${c1}55 0px, transparent 50%), radial-gradient(at 80% 30%, ${c2}55 0px, transparent 50%), radial-gradient(at 50% 80%, ${c3}55 0px, transparent 50%);`
      : slug === "css-pattern-generator"
      ? `background-image: repeating-linear-gradient(45deg, ${c1}22, ${c1}22 10px, transparent 10px, transparent 20px);`
      : `background-image: radial-gradient(${c1}44 1px, transparent 1px);\nbackground-size: 20px 20px;`;

  useEffect(() => {
    onStatus("Background CSS ready");
  }, [css, onStatus]);

  return (
    <div className="space-y-4">
      <div className="h-52 brutal-card" style={Object.fromEntries(css.split(";").filter(Boolean).map((r) => { const [k, ...v] = r.split(":"); return [k.trim().replace(/-([a-z])/g, (_, l) => l.toUpperCase()), v.join(":").trim()]; }))} />
      <div className="brutal-card p-4 flex flex-wrap items-center gap-3">
        <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} />
        <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} />
        <input type="color" value={c3} onChange={(e) => setC3(e.target.value)} />
        <button onClick={() => navigator.clipboard.writeText(css)} className="ml-auto px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
          Copy CSS
        </button>
      </div>
    </div>
  );
}

// 5. Image Color Extractor / Palette / Favicon / Sprite Sheet / Placeholder
function ImageDesignExtrasTool({ slug, onStatus, initialFile }: ToolProps) {
  const [files, setFiles] = useState<File[]>(initialFile ? [initialFile] : []);
  const [colors, setColors] = useState<string[]>([]);
  const [label, setLabel] = useState("600×400");
  const [bg, setBg] = useState("#101726");
  const [emoji, setEmoji] = useState("⚡");

  useEffect(() => {
    if ((slug === "color-extractor" || slug === "image-palette") && files[0]) {
      const url = URL.createObjectURL(files[0]);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = 40;
        c.height = 40;
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, 40, 40);
          const data = ctx.getImageData(0, 0, 40, 40).data;
          const found = new Set<string>();
          for (let i = 0; i < data.length && found.size < 6; i += 256) {
            const hex = `#${[data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
            found.add(hex);
          }
          setColors(Array.from(found));
          onStatus(`Extracted ${found.size} colors`);
        }
        URL.revokeObjectURL(url);
      };
      img.src = url;
    } else {
      onStatus("Ready");
    }
  }, [slug, files, onStatus]);

  if (slug === "placeholder-image") {
    const downloadPlaceholder = () => {
      const c = document.createElement("canvas");
      c.width = 600;
      c.height = 400;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 600, 400);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 42px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 300, 200);
      c.toBlob((b) => b && downloadBlob(b, "placeholder.png"), "image/png");
    };
    return (
      <div className="brutal-card p-5 space-y-4">
        <div className="flex flex-wrap gap-3 items-center">
          <input value={label} onChange={(e) => setLabel(e.target.value)} className="p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg text-sm" />
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
          <button onClick={downloadPlaceholder} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
            Download 600×400 PNG
          </button>
        </div>
      </div>
    );
  }

  if (slug === "text-favicon") {
    const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${bg}"/><text x="50" y="66" text-anchor="middle" font-size="56">${emoji}</text></svg>`;
    return (
      <div className="brutal-card p-5 space-y-4">
        <div className="flex flex-wrap gap-3 items-center">
          <input value={emoji} onChange={(e) => setEmoji(e.target.value.slice(0, 2))} className="w-24 p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg text-center text-xl" />
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
          <button onClick={() => downloadText(svgStr, "favicon.svg", "image/svg+xml")} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
            Download Favicon SVG
          </button>
        </div>
        <div className="w-20 h-20" dangerouslySetInnerHTML={{ __html: svgStr }} />
      </div>
    );
  }

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Choose Image(s)" accept="image/*" multiple={slug === "sprite-sheet-generator"} onFiles={setFiles} />
      {colors.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {colors.map((c) => (
            <button key={c} onClick={() => navigator.clipboard.writeText(c)} className="brutal-card-sm overflow-hidden">
              <div className="h-16" style={{ backgroundColor: c }} />
              <div className="p-1.5 font-mono text-[10px] font-bold">{c}</div>
            </button>
          ))}
        </div>
      )}
      {slug === "favicon-generator" && files[0] && (
        <div className="flex gap-2">
          {[16, 32, 192].map((sz) => (
            <button
              key={sz}
              onClick={() => {
                const url = URL.createObjectURL(files[0]);
                const img = new Image();
                img.onload = () => {
                  const c = document.createElement("canvas");
                  c.width = sz;
                  c.height = sz;
                  c.getContext("2d")?.drawImage(img, 0, 0, sz, sz);
                  c.toBlob((b) => b && downloadBlob(b, `favicon-${sz}.png`), "image/png");
                  URL.revokeObjectURL(url);
                };
                img.src = url;
              }}
              className="px-3 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
            >
              Download {sz}×{sz} PNG
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// 6. CSS Formatter & Live HTML/CSS Playground & Color Blindness Simulator
function CssCodeAndA11yTool({ slug, onStatus }: ToolProps) {
  const [css, setCss] = useState(".card {\n  display: flex;\n  gap: 12px;\n  padding: 16px;\n}");
  const [html, setHtml] = useState('<div class="card">Hello <strong>AtoZ Kit</strong></div>');
  const [filterMode, setFilterMode] = useState("none");

  useEffect(() => {
    onStatus(`${slug} active`);
  }, [slug, onStatus]);

  if (slug === "color-blindness-simulator") {
    return (
      <div className="brutal-card p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            ["Normal", "none"],
            ["Protanopia", "grayscale(0.3) sepia(0.35)"],
            ["Deuteranopia", "hue-rotate(-25deg) saturate(0.7)"],
            ["Tritanopia", "hue-rotate(155deg) saturate(0.8)"],
            ["Achromatopsia", "grayscale(1)"],
          ].map(([label, f]) => (
            <button key={label} onClick={() => setFilterMode(f)} className="px-3 py-1.5 bg-[var(--paper-3)] border border-[var(--border-ink)] rounded text-xs font-bold">
              {label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-3 h-28" style={{ filter: filterMode }}>
          {["#ef4444", "#22c55e", "#3b82f6", "#f59e0b"].map((c) => (
            <div key={c} className="rounded-lg flex items-center justify-center font-mono text-xs font-bold text-white" style={{ backgroundColor: c }}>
              {c}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slug === "css-playground") {
    const srcDoc = `<style>${css}</style>${html}`;
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <textarea value={html} onChange={(e) => setHtml(e.target.value)} className="w-full h-32 brutal-card p-3 font-mono text-xs outline-none" />
          <textarea value={css} onChange={(e) => setCss(e.target.value)} className="w-full h-32 brutal-card p-3 font-mono text-xs outline-none" />
        </div>
        <iframe title="Preview" sandbox="" srcDoc={srcDoc} className="w-full h-68 brutal-card bg-white" />
      </div>
    );
  }

  const minified = css.replace(/\s+/g, " ").replace(/\s*([{}:;,])\s*/g, "$1").trim();
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <textarea value={css} onChange={(e) => setCss(e.target.value)} className="h-56 brutal-card p-3 font-mono text-xs outline-none" />
      <textarea readOnly value={minified} className="h-56 brutal-card p-3 font-mono text-xs outline-none" />
    </div>
  );
}

export function DesignParityRenderer(props: ToolProps) {
  if (props.slug === "css-shadow") return <ImageDesignRenderer {...props} slug="box-shadow" />;
  if (props.slug === "svg-optimizer") return <DeveloperToolRenderer {...props} slug="svg-minifier" />;
  switch (props.slug) {
    case "border-radius":
    case "glassmorphism-generator":
    case "neumorphism-generator":
    case "neo-brutalism-generator":
    case "text-shadow-generator":
    case "css-button-generator":
    case "css-blob-generator":
      return <CssEffectStudio {...props} />;
    case "type-scale":
    case "font-pairing":
    case "font-inspector":
    case "spacing-calculator":
    case "clamp-generator":
    case "responsive-font-calculator":
    case "px-to-rem":
    case "viewport-calculator":
    case "grid-calculator":
    case "golden-ratio":
    case "aspect-ratio":
    case "dpi-calculator":
      return <DesignMathTool {...props} />;
    case "svg-tools":
    case "svg-inspector":
    case "pattern-generator":
      return <SvgDesignTool {...props} />;
    case "background-generator":
    case "mesh-gradient-generator":
    case "css-noise-generator":
    case "noise-texture-generator":
    case "css-pattern-generator":
      return <BackgroundPatternTool {...props} />;
    case "color-extractor":
    case "image-palette":
    case "favicon-generator":
    case "text-favicon":
    case "sprite-sheet-generator":
    case "placeholder-image":
      return <ImageDesignExtrasTool {...props} />;
    case "color-blindness-simulator":
    case "css-formatter":
    case "css-playground":
      return <CssCodeAndA11yTool {...props} />;
    default:
      return null;
  }
}
