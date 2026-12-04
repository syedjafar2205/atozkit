"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ToolProps } from "./DataTools";
import { FilePickerButton } from "@/components/FilePickerButton";

const PRESETS: Record<string, { label: string; w: number; h: number }> = {
  "instagram-post-image": { label: "Instagram Post", w: 1080, h: 1080 },
  "instagram-story-image": { label: "Instagram Story", w: 1080, h: 1920 },
  "x-post-image": { label: "X / Twitter Post", w: 1600, h: 900 },
  "x-header-image": { label: "X / Twitter Header", w: 1500, h: 500 },
  "linkedin-post-image": { label: "LinkedIn Post", w: 1200, h: 627 },
  "linkedin-banner-image": { label: "LinkedIn Banner", w: 1584, h: 396 },
  "youtube-thumbnail-image": { label: "YouTube Thumbnail", w: 1280, h: 720 },
  "youtube-banner-image": { label: "YouTube Banner", w: 2560, h: 1440 },
  "og-image-maker": { label: "Open Graph Card", w: 1200, h: 630 },
};

function SocialCanvasTool({ slug, onStatus, initialFile }: ToolProps) {
  const isResizer = slug === "social-image-resizer";
  const [presetKey, setPresetKey] = useState(isResizer ? "instagram-post-image" : slug);
  const preset = PRESETS[presetKey] || { label: "Social Image", w: 1200, h: 630 };
  const [title, setTitle] = useState("AtoZ Kit");
  const [c1, setC1] = useState("#090d16");
  const [c2, setC2] = useState("#38bdf8");
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [preview, setPreview] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = preset.w;
    c.height = preset.h;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    const drawOverlay = () => {
      if (title.trim()) {
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = "#ffffff";
        const fontSize = Math.max(36, Math.round(Math.min(c.width, c.height) * 0.085));
        ctx.font = `900 ${fontSize}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(title, c.width / 2, c.height / 2, c.width * 0.86);
      }
      setPreview(c.toDataURL("image/png"));
      onStatus(`${preset.label} · ${preset.w}×${preset.h}px`);
    };

    if (file) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight);
        const sw = img.naturalWidth * scale;
        const sh = img.naturalHeight * scale;
        ctx.drawImage(img, (c.width - sw) / 2, (c.height - sh) / 2, sw, sh);
        URL.revokeObjectURL(url);
        drawOverlay();
      };
      img.src = url;
    } else {
      const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);
      drawOverlay();
    }
  }, [preset, title, c1, c2, file, onStatus]);

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className="hidden" />
      <div className="brutal-card p-4 flex flex-wrap items-center gap-3 text-xs font-bold">
        {isResizer && (
          <select value={presetKey} onChange={(e) => setPresetKey(e.target.value)} className="p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg">
            {Object.entries(PRESETS).map(([k, v]) => (
              <option key={k} value={k}>{v.label} ({v.w}×{v.h})</option>
            ))}
          </select>
        )}
        <FilePickerButton label="Optional Photo" accept="image/*" onFiles={(l) => setFile(l[0] ?? null)} />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Overlay text (optional)..." className="flex-1 min-w-[160px] p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" />
        <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} className="w-8 h-8 rounded" />
        <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} className="w-8 h-8 rounded" />
        {preview && (
          <a href={preview} download={`${presetKey}.png`} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold uppercase brutal-btn">
            Export {preset.w}×{preset.h}
          </a>
        )}
      </div>
      <div className="brutal-card p-6 flex justify-center bg-[var(--paper-3)]">
        {preview && <img src={preview} alt={preset.label} className="max-h-[380px] object-contain border border-[var(--border-ink)]" />}
      </div>
    </div>
  );
}

function ProfilePictureTool({ onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [ringColor, setRingColor] = useState("#38bdf8");
  const [ringWidth, setRingWidth] = useState(24);
  const [preview, setPreview] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) {
      onStatus("Upload a photo for circular avatar");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = canvasRef.current;
      if (!c) return;
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, 512, 512);
      ctx.save();
      ctx.beginPath();
      ctx.arc(256, 256, 256 - ringWidth / 2, 0, Math.PI * 2);
      ctx.clip();
      const s = Math.max(512 / img.naturalWidth, 512 / img.naturalHeight);
      ctx.drawImage(img, (512 - img.naturalWidth * s) / 2, (512 - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
      ctx.restore();
      if (ringWidth > 0) {
        ctx.beginPath();
        ctx.arc(256, 256, 256 - ringWidth / 2, 0, Math.PI * 2);
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = ringWidth;
        ctx.stroke();
      }
      setPreview(c.toDataURL("image/png"));
      URL.revokeObjectURL(url);
      onStatus("512×512 circular avatar ready");
    };
    img.src = url;
  }, [file, ringColor, ringWidth, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <canvas ref={canvasRef} className="hidden" />
      <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
        <FilePickerButton label="Choose Photo" accept="image/*" onFiles={(l) => setFile(l[0] ?? null)} />
        <label className="flex items-center gap-2">Ring Color: <input type="color" value={ringColor} onChange={(e) => setRingColor(e.target.value)} /></label>
        <label className="flex items-center gap-2">Thickness: <input type="range" min={0} max={48} value={ringWidth} onChange={(e) => setRingWidth(Number(e.target.value))} /></label>
        {preview && <a href={preview} download="avatar-512.png" className="ml-auto px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold uppercase brutal-btn">Download PNG</a>}
      </div>
      {preview && <div className="flex justify-center p-4"><img src={preview} alt="Avatar" className="w-56 h-56" /></div>}
    </div>
  );
}

function MemeAndCaptionTool({ slug, onStatus, initialFile }: ToolProps) {
  const isMeme = slug === "meme-generator";
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [topText, setTopText] = useState("WHEN EVERYTHING RUNS");
  const [bottomText, setBottomText] = useState("100% IN YOUR BROWSER");
  const [preview, setPreview] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) {
      onStatus("Upload an image");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = canvasRef.current;
      if (!c) return;
      const bar = isMeme ? 0 : 90;
      c.width = img.naturalWidth;
      c.height = img.naturalHeight + bar;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      if (!isMeme) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, c.width, bar);
        ctx.fillStyle = "#101010";
        ctx.font = `700 ${Math.max(24, Math.round(c.width * 0.04))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(topText, c.width / 2, bar / 2, c.width * 0.92);
        ctx.drawImage(img, 0, bar);
      } else {
        ctx.drawImage(img, 0, 0);
        const fs = Math.max(28, Math.round(c.width * 0.075));
        ctx.font = `900 ${fs}px Impact, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.lineWidth = Math.max(4, fs * 0.12);
        ctx.strokeStyle = "#000000";
        ctx.fillStyle = "#ffffff";
        if (topText) {
          ctx.strokeText(topText, c.width / 2, fs + 16, c.width * 0.92);
          ctx.fillText(topText, c.width / 2, fs + 16, c.width * 0.92);
        }
        if (bottomText) {
          ctx.strokeText(bottomText, c.width / 2, c.height - 24, c.width * 0.92);
          ctx.fillText(bottomText, c.width / 2, c.height - 24, c.width * 0.92);
        }
      }
      setPreview(c.toDataURL("image/png"));
      URL.revokeObjectURL(url);
      onStatus(`${c.width}×${c.height}px ready`);
    };
    img.src = url;
  }, [file, topText, bottomText, isMeme, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <canvas ref={canvasRef} className="hidden" />
      <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
        <FilePickerButton label="Choose Image" accept="image/*" onFiles={(l) => setFile(l[0] ?? null)} />
        <input value={topText} onChange={(e) => setTopText(e.target.value)} placeholder={isMeme ? "Top text" : "Caption text"} className="flex-1 min-w-[160px] p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" />
        {isMeme && <input value={bottomText} onChange={(e) => setBottomText(e.target.value)} placeholder="Bottom text" className="flex-1 min-w-[160px] p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" />}
        {preview && <a href={preview} download={`${slug}.png`} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold uppercase brutal-btn">Download PNG</a>}
      </div>
      {preview && <div className="flex justify-center"><img src={preview} alt="Preview" className="max-h-[400px] object-contain border border-[var(--border-ink)]" /></div>}
    </div>
  );
}

function CodeToImageTool({ onStatus }: ToolProps) {
  const [code, setCode] = useState('export function hello() {\n  console.log("AtoZ Kit — 100% Local");\n}');
  const [preview, setPreview] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const lines = code.split("\n");
    c.width = 960;
    c.height = Math.max(320, lines.length * 32 + 180);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, "#38bdf8");
    grad.addColorStop(1, "#6366f1");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = "#090d16";
    ctx.beginPath();
    ctx.roundRect(56, 56, c.width - 112, c.height - 112, 18);
    ctx.fill();

    ["#ff5f56", "#ffbd2e", "#27c93f"].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(88 + i * 22, 88, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "500 20px monospace";
    lines.forEach((l, i) => ctx.fillText(l, 84, 142 + i * 32));
    setPreview(c.toDataURL("image/png"));
    onStatus(`${lines.length} lines rendered`);
  }, [code, onStatus]);

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className="hidden" />
      <textarea value={code} onChange={(e) => setCode(e.target.value)} className="w-full h-36 brutal-card p-3 font-mono text-xs outline-none" />
      <div className="flex justify-end">
        {preview && <a href={preview} download="code-snippet.png" className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">Export PNG</a>}
      </div>
      {preview && <div className="brutal-card p-4 flex justify-center"><img src={preview} alt="Code snippet" className="max-h-[380px] object-contain" /></div>}
    </div>
  );
}

function SocialTextTools({ slug, onStatus }: ToolProps) {
  const [input, setInput] = useState(
    slug === "url-cleaner"
      ? "https://example.com/post?id=42&utm_source=twitter&fbclid=abc123&gclid=xyz"
      : "Hello #AtoZKit!\n\nRunning 100% locally in your browser with @syedjafar2205 #webdev #privacy #AtoZKit"
  );
  const [maxLen, setMaxLen] = useState(280);

  const result = useMemo(() => {
    if (slug === "line-break-formatter") {
      return input.replace(/\n\n/g, "\n\u2063\n");
    }
    if (slug === "hashtag-formatter") {
      const tags = input.split(/[\s,]+/).filter(Boolean).map((t) => (t.startsWith("#") ? t : `#${t}`));
      return Array.from(new Set(tags)).sort().join(" ");
    }
    if (slug === "extract-hashtags") {
      return Array.from(new Set(input.match(/#[\w]+/g) || [])).join("\n");
    }
    if (slug === "extract-mentions") {
      return Array.from(new Set(input.match(/@[\w.]+/g) || [])).join("\n");
    }
    if (slug === "url-cleaner") {
      try {
        const u = new URL(input.trim());
        ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid", "mc_cid", "mc_eid", "ref", "igshid"].forEach((p) =>
          u.searchParams.delete(p)
        );
        return u.toString();
      } catch {
        return "Enter a valid URL starting with http:// or https://";
      }
    }
    if (slug === "thread-splitter") {
      const words = input.split(/\s+/).filter(Boolean);
      const chunks: string[] = [];
      let cur = "";
      for (const w of words) {
        if ((cur + " " + w).trim().length > maxLen - 8) {
          if (cur) chunks.push(cur);
          cur = w;
        } else {
          cur = (cur + " " + w).trim();
        }
      }
      if (cur) chunks.push(cur);
      return chunks.map((c, i) => `${i + 1}/${chunks.length} ${c}`).join("\n\n");
    }
    return input;
  }, [slug, input, maxLen]);

  useEffect(() => {
    onStatus(`${result.length} characters`);
  }, [result.length, onStatus]);

  return (
    <div className="space-y-4">
      {slug === "thread-splitter" && (
        <div className="brutal-card p-3 flex items-center gap-3 text-xs font-bold">
          Max chars/post: <input type="number" value={maxLen} onChange={(e) => setMaxLen(Math.max(50, Number(e.target.value) || 280))} className="w-20 p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded" />
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} className="h-60 brutal-card p-3 font-mono text-xs outline-none" />
        <div className="brutal-card p-3 flex flex-col">
          <div className="flex justify-between items-center mb-2">
            <span className="mono-label font-bold">OUTPUT</span>
            <button onClick={() => navigator.clipboard.writeText(result)} className="px-3 py-1 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] text-xs font-bold brutal-btn">Copy</button>
          </div>
          <textarea readOnly value={result} className="flex-1 bg-[var(--paper)] border border-[var(--border-ink)] p-2 font-mono text-xs outline-none" />
        </div>
      </div>
    </div>
  );
}

function UtmBuilderTool({ onStatus }: ToolProps) {
  const [url, setUrl] = useState("https://atozkit-seven.vercel.app");
  const [source, setSource] = useState("twitter");
  const [medium, setMedium] = useState("social");
  const [campaign, setCampaign] = useState("launch");

  const finalUrl = useMemo(() => {
    try {
      const u = new URL(url.trim());
      if (source) u.searchParams.set("utm_source", source);
      if (medium) u.searchParams.set("utm_medium", medium);
      if (campaign) u.searchParams.set("utm_campaign", campaign);
      return u.toString();
    } catch {
      return "Enter a valid base URL";
    }
  }, [url, source, medium, campaign]);

  useEffect(() => {
    onStatus("UTM URL ready");
  }, [finalUrl, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
        <label>Base URL<input value={url} onChange={(e) => setUrl(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        <label>utm_source<input value={source} onChange={(e) => setSource(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        <label>utm_medium<input value={medium} onChange={(e) => setMedium(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        <label>utm_campaign<input value={campaign} onChange={(e) => setCampaign(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
      </div>
      <div className="p-3 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)] font-mono text-xs break-all">{finalUrl}</div>
      <button onClick={() => navigator.clipboard.writeText(finalUrl)} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">Copy UTM Link</button>
    </div>
  );
}

// Unicode Text Transformers
const SMALL_CAPS: Record<string, string> = {
  a:"ᴀ",b:"ʙ",c:"ᴄ",d:"ᴅ",e:"ᴇ",f:"ꜰ",g:"ɢ",h:"ʜ",i:"ɪ",j:"ᴊ",k:"ᴋ",l:"ʟ",m:"ᴍ",
  n:"ɴ",o:"ᴏ",p:"ᴘ",q:"ǫ",r:"ʀ",s:"ꜱ",t:"ᴛ",u:"ᴜ",v:"ᴠ",w:"ᴡ",x:"x",y:"ʏ",z:"ᴢ",
};
const UPSIDE_DOWN: Record<string, string> = {
  a:"ɐ",b:"q",c:"ɔ",d:"p",e:"ǝ",f:"ɟ",g:"ƃ",h:"ɥ",i:"ᴉ",j:"ɾ",k:"ʞ",l:"l",m:"ɯ",
  n:"u",o:"o",p:"d",q:"b",r:"ɹ",s:"s",t:"ʇ",u:"n",v:"ʌ",w:"ʍ",x:"x",y:"ʎ",z:"z",
  A:"∀",B:"q",C:"Ɔ",D:"p",E:"Ǝ",F:"Ⅎ",G:"פ",H:"H",I:"I",J:"ſ",K:"ʞ",L:"˥",M:"W",
  N:"N",O:"O",P:"Ԁ",Q:"Q",R:"ɹ",S:"S",T:"┴",U:"∩",V:"Λ",W:"M",X:"X",Y:"⅄",Z:"Z",
  "!":"¡","?":"¿",".":"˙",",":"'",
};

function mapMathUnicode(str: string, upperStart: number, lowerStart: number, digitStart?: number) {
  return Array.from(str).map((ch) => {
    const c = ch.charCodeAt(0);
    if (c >= 65 && c <= 90) return String.fromCodePoint(upperStart + (c - 65));
    if (c >= 97 && c <= 122) return String.fromCodePoint(lowerStart + (c - 97));
    if (digitStart !== undefined && c >= 48 && c <= 57) return String.fromCodePoint(digitStart + (c - 48));
    return ch;
  }).join("");
}

function toBubble(str: string) {
  return Array.from(str).map((ch) => {
    const c = ch.charCodeAt(0);
    if (c >= 65 && c <= 90) return String.fromCodePoint(0x24b6 + (c - 65));
    if (c >= 97 && c <= 122) return String.fromCodePoint(0x24d0 + (c - 97));
    if (c >= 49 && c <= 57) return String.fromCodePoint(0x2460 + (c - 49));
    if (c === 48) return "⓪";
    return ch;
  }).join("");
}

function UnicodeFontTool({ slug, onStatus }: ToolProps) {
  const [text, setText] = useState("AtoZ Kit Browser Tools");

  const styles = useMemo(() => ({
    Bold: mapMathUnicode(text, 0x1d400, 0x1d41a, 0x1d7ce),
    Italic: mapMathUnicode(text, 0x1d434, 0x1d44e),
    Cursive: mapMathUnicode(text, 0x1d49c, 0x1d4b6),
    "Small Caps": Array.from(text).map((c) => SMALL_CAPS[c.toLowerCase()] || c).join(""),
    Bubble: toBubble(text),
    Strikethrough: Array.from(text).map((c) => (c === " " ? " " : `${c}\u0336`)).join(""),
    "Upside Down": Array.from(text).reverse().map((c) => UPSIDE_DOWN[c] || c).join(""),
  }), [text]);

  useEffect(() => {
    onStatus(`${text.length} chars styled`);
  }, [text.length, onStatus]);

  const singleKey =
    slug === "bold-text-generator" ? "Bold" :
    slug === "italic-text-generator" ? "Italic" :
    slug === "cursive-text-generator" ? "Cursive" :
    slug === "small-caps-text" ? "Small Caps" :
    slug === "bubble-text" ? "Bubble" :
    slug === "strikethrough-text" ? "Strikethrough" :
    slug === "upside-down-text" ? "Upside Down" : null;

  const entries = singleKey ? [[singleKey, styles[singleKey as keyof typeof styles]]] : Object.entries(styles);

  return (
    <div className="space-y-4">
      <input value={text} onChange={(e) => setText(e.target.value)} className="w-full px-4 py-3 brutal-card text-base outline-none" />
      <div className="space-y-2">
        {entries.map(([name, val]) => (
          <div key={name} className="brutal-card-sm p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="mono-label text-[10px] text-[var(--ink-muted)]">{name}</div>
              <div className="text-base truncate mt-0.5">{val}</div>
            </div>
            <button onClick={() => navigator.clipboard.writeText(val)} className="px-3 py-1 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] text-xs font-bold brutal-btn shrink-0">
              Copy
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SocialParityRenderer(props: ToolProps) {
  if (props.slug === "social-image-resizer" || props.slug in PRESETS) {
    return <SocialCanvasTool {...props} />;
  }
  switch (props.slug) {
    case "profile-picture-maker":
      return <ProfilePictureTool {...props} />;
    case "meme-generator":
    case "add-caption":
      return <MemeAndCaptionTool {...props} />;
    case "code-to-image":
      return <CodeToImageTool {...props} />;
    case "line-break-formatter":
    case "hashtag-formatter":
    case "thread-splitter":
    case "url-cleaner":
    case "extract-hashtags":
    case "extract-mentions":
      return <SocialTextTools {...props} />;
    case "utm-builder":
      return <UtmBuilderTool {...props} />;
    case "fancy-text-generator":
    case "bold-text-generator":
    case "italic-text-generator":
    case "cursive-text-generator":
    case "strikethrough-text":
    case "upside-down-text":
    case "small-caps-text":
    case "bubble-text":
      return <UnicodeFontTool {...props} />;
    default:
      return null;
  }
}
