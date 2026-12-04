"use client";

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { ToolProps } from "./DataTools";
import { downloadText } from "@/lib/fileUtils";

function simpleMarkdownToHtml(md: string): string {
  return md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/gim, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/gim, "<em>$1</em>")
    .replace(/`([^`]+)`/gim, "<code>$1</code>")
    .replace(/^\- (.*$)/gim, "<li>$1</li>")
    .replace(/\n/g, "<br/>");
}

function MarkdownEditorTool({ onStatus, initialFile, initialText }: ToolProps) {
  const [md, setMd] = useState(
    initialText ||
      "# AtoZ Kit Markdown\n\nWrite **Markdown** on the left and preview HTML on the right.\n\n- Zero uploads\n- Instant export\n- `100% local`"
  );

  useEffect(() => {
    if (initialFile) initialFile.text().then(setMd);
  }, [initialFile]);

  const html = useMemo(() => simpleMarkdownToHtml(md), [md]);

  useEffect(() => {
    onStatus(`${md.split(/\s+/).filter(Boolean).length} words · ${md.length} chars`);
  }, [md, onStatus]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => downloadText(md, "document.md", "text/markdown")}
          className="px-3 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
        >
          Export .md
        </button>
        <button
          onClick={() => downloadText(html, "document.html", "text/html")}
          className="px-3 py-1.5 bg-[var(--paper-2)] font-bold text-xs brutal-btn"
        >
          Export .html
        </button>
        <button
          onClick={() => navigator.clipboard.writeText(html)}
          className="px-3 py-1.5 bg-[var(--paper-2)] font-bold text-xs brutal-btn"
        >
          Copy HTML
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          value={md}
          onChange={(e) => setMd(e.target.value)}
          className="h-80 brutal-card p-4 font-mono text-xs outline-none"
        />
        <div
          className="h-80 overflow-auto brutal-card p-4 prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  );
}

function WordCounterTool({ onStatus, initialText }: ToolProps) {
  const [text, setText] = useState(
    initialText || "AtoZ Kit processes every word, sentence, and file directly inside your browser."
  );

  const stats = useMemo(() => {
    const words = text.trim() ? text.trim().split(/\s+/) : [];
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, "").length;
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;
    const readMin = Math.max(1, Math.ceil(words.length / 200));
    return { words: words.length, chars, charsNoSpace, sentences, paragraphs, readMin };
  }, [text]);

  const topKeywords = useMemo(() => {
    const counts = new Map<string, number>();
    const tokens = text.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
    tokens.forEach((w) => counts.set(w, (counts.get(w) ?? 0) + 1));
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [text]);

  useEffect(() => {
    onStatus(`${stats.words} words · ${stats.chars} chars · ~${stats.readMin} min read`);
  }, [stats, onStatus]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          ["Words", stats.words],
          ["Characters", stats.chars],
          ["No spaces", stats.charsNoSpace],
          ["Sentences", stats.sentences],
          ["Read time", `${stats.readMin} min`],
        ].map(([k, v]) => (
          <div key={String(k)} className="brutal-card-sm p-3">
            <div className="mono-label text-[var(--ink-muted)]">{k}</div>
            <div className="font-black text-2xl mt-0.5">{v}</div>
          </div>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full h-64 brutal-card p-4 text-sm outline-none"
        placeholder="Type or paste text..."
      />
      {topKeywords.length > 0 && (
        <div className="brutal-card p-4 space-y-2">
          <div className="mono-label text-[var(--ink-muted)]">TOP KEYWORDS</div>
          <div className="flex flex-wrap gap-2">
            {topKeywords.map(([word, count]) => (
              <span key={word} className="mono-label px-2.5 py-1 rounded-md bg-[var(--paper-3)] border border-[var(--border-ink)]">
                {word} × {count}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TextCleanerTool({ onStatus }: ToolProps) {
  const [text, setText] = useState("  banana  \napple\n\nbanana\n  cherry\napple");

  useEffect(() => {
    onStatus(`${text.split("\n").length} lines · ${text.length} chars`);
  }, [text, onStatus]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setText((t) => t.split("\n").map((l) => l.trim()).join("\n"))}
          className="px-3 py-1.5 bg-[var(--paper-2)] font-bold text-xs brutal-btn"
        >
          Trim Lines
        </button>
        <button
          onClick={() => setText((t) => t.split("\n").filter((l) => l.trim() !== "").join("\n"))}
          className="px-3 py-1.5 bg-[var(--paper-2)] font-bold text-xs brutal-btn"
        >
          Remove Empty Lines
        </button>
        <button
          onClick={() => setText((t) => Array.from(new Set(t.split("\n"))).join("\n"))}
          className="px-3 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
        >
          Deduplicate Lines
        </button>
        <button
          onClick={() => setText((t) => t.split("\n").sort((a, b) => a.localeCompare(b)).join("\n"))}
          className="px-3 py-1.5 bg-[var(--paper-2)] font-bold text-xs brutal-btn"
        >
          Sort A–Z
        </button>
        <button
          onClick={() => setText((t) => t.toUpperCase())}
          className="px-3 py-1.5 bg-[var(--paper-2)] font-bold text-xs brutal-btn"
        >
          UPPERCASE
        </button>
        <button
          onClick={() => setText((t) => t.toLowerCase())}
          className="px-3 py-1.5 bg-[var(--paper-2)] font-bold text-xs brutal-btn"
        >
          lowercase
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full h-64 brutal-card p-4 font-mono text-xs outline-none"
      />
    </div>
  );
}

function LoremIpsumTool({ onStatus }: ToolProps) {
  const [paras, setParas] = useState(3);
  const base =
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.";
  const output = useMemo(() => Array.from({ length: paras }, () => base).join("\n\n"), [paras]);

  useEffect(() => {
    onStatus(`${paras} paragraphs generated`);
  }, [paras, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 flex items-center gap-4">
        <label className="text-xs font-bold flex items-center gap-2">
          Paragraphs:
          <input
            type="number"
            min={1}
            max={20}
            value={paras}
            onChange={(e) => setParas(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
            className="w-16 px-2 py-1 bg-[var(--paper)] border-2 border-[var(--border-ink)]"
          />
        </label>
        <button
          onClick={() => navigator.clipboard.writeText(output)}
          className="px-4 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
        >
          Copy Text
        </button>
      </div>
      <textarea readOnly value={output} className="w-full h-64 brutal-card p-4 text-sm outline-none" />
    </div>
  );
}

function SlugGeneratorTool({ onStatus }: ToolProps) {
  const [input, setInput] = useState("Hello World! AtoZ Kit Browser Tools 2026");

  const words = useMemo(
    () =>
      input
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]+/g, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean),
    [input]
  );

  const variants = useMemo(() => {
    const low = words.map((w) => w.toLowerCase());
    const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    return {
      "URL Slug (kebab-case)": low.join("-"),
      snake_case: low.join("_"),
      camelCase: low.map((w, i) => (i === 0 ? w : cap(w))).join(""),
      PascalCase: low.map(cap).join(""),
      CONSTANT_CASE: low.join("_").toUpperCase(),
    };
  }, [words]);

  useEffect(() => {
    onStatus(`${words.length} tokens converted`);
  }, [words.length, onStatus]);

  return (
    <div className="space-y-4">
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        className="w-full px-4 py-3 brutal-card font-mono text-sm outline-none"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {Object.entries(variants).map(([label, val]) => (
          <div key={label} className="brutal-card-sm p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="mono-label text-[10px] text-[var(--ink-muted)]">{label}</div>
              <div className="font-mono text-sm font-bold truncate mt-0.5">{val}</div>
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(val)}
              className="px-2.5 py-1 bg-[var(--paper-3)] border border-[var(--border-ink)] mono-label text-[10px]"
            >
              Copy
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function PasswordGeneratorTool({ onStatus }: ToolProps) {
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [pw, setPw] = useState("");

  const generate = () => {
    let chars = "abcdefghijklmnopqrstuvwxyz";
    if (upper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (digits) chars += "0123456789";
    if (symbols) chars += "!@#$%^&*()-_=+[]{}?";
    const arr = new Uint32Array(length);
    crypto.getRandomValues(arr);
    const next = Array.from(arr, (n) => chars[n % chars.length]).join("");
    setPw(next);
    const entropy = Math.round(length * Math.log2(chars.length));
    onStatus(`Generated ${length}-char password · ~${entropy} bits entropy`);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length, upper, digits, symbols]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="font-mono text-lg sm:text-xl font-black break-all">{pw}</div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={generate}
            className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn"
          >
            New
          </button>
          <button
            onClick={() => navigator.clipboard.writeText(pw)}
            className="px-4 py-2 bg-[var(--paper-3)] font-bold text-xs uppercase brutal-btn"
          >
            Copy
          </button>
        </div>
      </div>

      <div className="brutal-card p-4 flex flex-wrap items-center gap-5 text-xs font-bold">
        <label className="flex items-center gap-2">
          Length ({length}):
          <input
            type="range"
            min={8}
            max={64}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
          />
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
          Uppercase
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={digits} onChange={(e) => setDigits(e.target.checked)} />
          Numbers
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} />
          Symbols
        </label>
      </div>
    </div>
  );
}

function TextRedactorTool({ onStatus }: ToolProps) {
  const [input, setInput] = useState(
    "User ada@example.com logged in from 192.168.1.42 with phone +1-555-234-5678."
  );

  const redacted = useMemo(() => {
    return input
      .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]")
      .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[REDACTED_IP]")
      .replace(/(?:\+?\d[\d\s-]{7,}\d)/g, "[REDACTED_PHONE]");
  }, [input]);

  useEffect(() => {
    onStatus("PII patterns scrubbed locally");
  }, [redacted, onStatus]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        className="h-56 brutal-card p-3 font-mono text-xs outline-none"
      />
      <textarea
        readOnly
        value={redacted}
        className="h-56 brutal-card p-3 font-mono text-xs outline-none"
      />
    </div>
  );
}

function HmacGeneratorTool({ onStatus }: ToolProps) {
  const [msg, setMsg] = useState('{"event":"invoice.paid"}');
  const [secret, setSecret] = useState("whsec_local_secret");
  const [algo, setAlgo] = useState<"SHA-256" | "SHA-512">("SHA-256");
  const [sig, setSig] = useState("");

  useEffect(() => {
    (async () => {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        "raw",
        enc.encode(secret || " "),
        { name: "HMAC", hash: algo },
        false,
        ["sign"]
      );
      const mac = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
      const hex = Array.from(new Uint8Array(mac))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setSig(hex);
      onStatus(`HMAC-${algo} computed`);
    })();
  }, [msg, secret, algo, onStatus]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="brutal-card p-4 space-y-2">
          <div className="mono-label font-bold">MESSAGE</div>
          <textarea
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            className="w-full h-32 bg-[var(--paper)] border-2 border-[var(--border-ink)] p-2 font-mono text-xs"
          />
        </div>
        <div className="brutal-card p-4 space-y-3">
          <div className="mono-label font-bold">SECRET KEY & ALGORITHM</div>
          <input
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono text-xs"
          />
          <div className="flex gap-2">
            {(["SHA-256", "SHA-512"] as const).map((a) => (
              <button
                key={a}
                onClick={() => setAlgo(a)}
                className={`px-3 py-1.5 text-xs font-bold border-2 ${
                  algo === a
                    ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                    : "bg-[var(--paper)] border-[var(--border-ink)]"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="brutal-card p-4">
        <div className="mono-label font-bold mb-1">HMAC HEX SIGNATURE</div>
        <div className="font-mono text-xs break-all">{sig}</div>
      </div>
    </div>
  );
}

function QrGeneratorTool({ onStatus }: ToolProps) {
  const [text, setText] = useState("https://atozkit.app");
  const [fg, setFg] = useState("#101010");
  const [bg, setBg] = useState("#ffffff");
  const [dataUrl, setDataUrl] = useState("");
  const [svgStr, setSvgStr] = useState("");

  useEffect(() => {
    const val = text.trim() || " ";
    QRCode.toDataURL(val, { width: 320, margin: 2, color: { dark: fg, light: bg } })
      .then(setDataUrl)
      .catch(() => {});
    QRCode.toString(val, { type: "svg", margin: 2, color: { dark: fg, light: bg } })
      .then(setSvgStr)
      .catch(() => {});
    onStatus(`QR code ready (${val.length} chars)`);
  }, [text, fg, bg, onStatus]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <div className="brutal-card p-5 space-y-4">
        <div className="mono-label font-bold">CONTENT / URL</div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full h-28 bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3 font-mono text-xs"
        />
        <div className="flex flex-wrap gap-4 text-xs font-bold">
          <label className="flex items-center gap-2">
            Foreground: <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
          </label>
          <label className="flex items-center gap-2">
            Background: <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
          </label>
        </div>
        <div className="flex gap-2">
          {dataUrl && (
            <a
              href={dataUrl}
              download="qrcode.png"
              className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn"
            >
              Download PNG
            </a>
          )}
          {svgStr && (
            <button
              onClick={() => downloadText(svgStr, "qrcode.svg", "image/svg+xml")}
              className="px-4 py-2 bg-[var(--paper-3)] font-bold text-xs uppercase brutal-btn"
            >
              Download SVG
            </button>
          )}
        </div>
      </div>

      <div className="brutal-card p-6 flex items-center justify-center bg-[var(--paper-3)]">
        {dataUrl && <img src={dataUrl} alt="QR Code" className="w-60 h-60 border-2 border-[var(--border-ink)]" />}
      </div>
    </div>
  );
}

function UnitConverterTool({ onStatus }: ToolProps) {
  const [cat, setCat] = useState<"length" | "weight" | "data" | "temp">("length");
  const [val, setVal] = useState(10);
  const [from, setFrom] = useState("km");
  const [to, setTo] = useState("mi");

  const units: Record<string, Record<string, number>> = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, ft: 0.3048, in: 0.0254 },
    weight: { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.0283495 },
    data: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
  };

  const result = useMemo(() => {
    if (cat === "temp") {
      let c = val;
      if (from === "F") c = ((val - 32) * 5) / 9;
      if (from === "K") c = val - 273.15;
      if (to === "C") return c;
      if (to === "F") return (c * 9) / 5 + 32;
      return c + 273.15;
    }
    const table = units[cat];
    const base = val * (table[from] ?? 1);
    return base / (table[to] ?? 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, val, from, to]);

  useEffect(() => {
    onStatus(`${val} ${from} = ${Number(result.toPrecision(6))} ${to}`);
  }, [val, from, to, result, onStatus]);

  const opts = cat === "temp" ? ["C", "F", "K"] : Object.keys(units[cat]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["length", "weight", "data", "temp"] as const).map((c) => (
          <button
            key={c}
            onClick={() => {
              setCat(c);
              const keys = c === "temp" ? ["C", "F", "K"] : Object.keys(units[c]);
              setFrom(keys[0]);
              setTo(keys[1]);
            }}
            className={`px-3 py-1.5 text-xs font-black uppercase border-2 ${
              cat === c
                ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                : "bg-[var(--paper)] border-[var(--border-ink)]"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        <input
          type="number"
          value={val}
          onChange={(e) => setVal(Number(e.target.value))}
          className="px-3 py-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono text-lg font-bold"
        />
        <select
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="px-3 py-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono text-sm"
        >
          {opts.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <select
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="px-3 py-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono text-sm"
        >
          {opts.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </div>
      <div className="p-4 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono text-2xl font-black">
        {Number(result.toPrecision(6))} {to}
      </div>
    </div>
  );
}

function UnixTimestampTool({ onStatus }: ToolProps) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const [epochInput, setEpochInput] = useState(String(Math.floor(Date.now() / 1000)));

  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const date = useMemo(() => {
    const n = Number(epochInput.trim());
    if (Number.isNaN(n)) return null;
    const ms = epochInput.trim().length >= 13 ? n : n * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }, [epochInput]);

  useEffect(() => {
    onStatus(date ? date.toISOString() : "Invalid timestamp");
  }, [date, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 flex items-center justify-between">
        <div>
          <div className="mono-label text-[var(--ink-muted)]">CURRENT UNIX EPOCH (SECONDS)</div>
          <div className="font-mono text-2xl font-black">{now}</div>
        </div>
        <button
          onClick={() => setEpochInput(String(now))}
          className="px-3 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
        >
          Use Now
        </button>
      </div>
      <div className="brutal-card p-4 space-y-3">
        <input
          value={epochInput}
          onChange={(e) => setEpochInput(e.target.value)}
          className="w-full px-3 py-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono text-sm"
          placeholder="Unix seconds or milliseconds..."
        />
        {date && (
          <div className="space-y-1 font-mono text-xs">
            <div><strong>ISO 8601 (UTC):</strong> {date.toISOString()}</div>
            <div><strong>Local:</strong> {date.toLocaleString()}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function CompoundInterestTool({ onStatus }: ToolProps) {
  const [principal, setPrincipal] = useState(5000);
  const [monthly, setMonthly] = useState(250);
  const [rate, setRate] = useState(8);
  const [years, setYears] = useState(10);

  const calc = useMemo(() => {
    const r = rate / 100 / 12;
    const months = years * 12;
    let bal = principal;
    for (let i = 0; i < months; i++) {
      bal = bal * (1 + r) + monthly;
    }
    const contributed = principal + monthly * months;
    return { final: bal, contributed, interest: bal - contributed };
  }, [principal, monthly, rate, years]);

  useEffect(() => {
    onStatus(`Projected balance: $${calc.final.toFixed(2)}`);
  }, [calc.final, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-bold">
        <label>
          Principal ($)
          <input type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" />
        </label>
        <label>
          Monthly ($)
          <input type="number" value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" />
        </label>
        <label>
          Annual Rate (%)
          <input type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" />
        </label>
        <label>
          Years
          <input type="number" value={years} onChange={(e) => setYears(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)]" />
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="brutal-card p-4">
          <div className="mono-label text-[var(--ink-muted)]">FINAL BALANCE</div>
          <div className="font-black text-2xl text-[var(--accent-yellow)]">${calc.final.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
        </div>
        <div className="brutal-card p-4">
          <div className="mono-label text-[var(--ink-muted)]">CONTRIBUTED</div>
          <div className="font-black text-2xl">${calc.contributed.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
        </div>
        <div className="brutal-card p-4">
          <div className="mono-label text-[var(--ink-muted)]">INTEREST EARNED</div>
          <div className="font-black text-2xl text-[var(--accent-mint)]">${calc.interest.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
        </div>
      </div>
    </div>
  );
}

function PercentageCalcTool({ onStatus }: ToolProps) {
  const [p, setP] = useState(20);
  const [v, setV] = useState(150);
  const res = (p / 100) * v;

  useEffect(() => {
    onStatus(`${p}% of ${v} = ${res}`);
  }, [p, v, res, onStatus]);

  return (
    <div className="brutal-card p-5 flex flex-wrap items-center gap-3 text-sm font-bold">
      <span>What is</span>
      <input type="number" value={p} onChange={(e) => setP(Number(e.target.value))} className="w-24 p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono" />
      <span>% of</span>
      <input type="number" value={v} onChange={(e) => setV(Number(e.target.value))} className="w-28 p-2 bg-[var(--paper)] border-2 border-[var(--border-ink)] font-mono" />
      <span>=</span>
      <span className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-mono font-black text-lg border-2 border-[var(--border-ink)]">
        {Number(res.toFixed(4))}
      </span>
    </div>
  );
}

function FocusTimerTool({ onStatus }: ToolProps) {
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const playChime = () => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch {
      // ignore audio context errors
    }
  };

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) {
          setRunning(false);
          playChime();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  useEffect(() => {
    onStatus(`${mode === "focus" ? "Focus" : "Break"} · ${mm}:${ss}`);
  }, [mode, mm, ss, onStatus]);

  return (
    <div className="brutal-card p-8 flex flex-col items-center gap-6 text-center">
      <div className="flex gap-2">
        <button
          onClick={() => {
            setRunning(false);
            setMode("focus");
            setSeconds(25 * 60);
          }}
          className={`px-4 py-1.5 text-xs font-bold border border-[var(--border-ink)] rounded-lg ${
            mode === "focus" ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)]" : "bg-[var(--paper)]"
          }`}
        >
          Focus (25m)
        </button>
        <button
          onClick={() => {
            setRunning(false);
            setMode("break");
            setSeconds(5 * 60);
          }}
          className={`px-4 py-1.5 text-xs font-bold border border-[var(--border-ink)] rounded-lg ${
            mode === "break" ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)]" : "bg-[var(--paper)]"
          }`}
        >
          Break (5m)
        </button>
      </div>
      <div className="font-mono font-black text-6xl tabular-nums">
        {mm}:{ss}
      </div>
      <div className="flex gap-3">
        <button
          onClick={() => setRunning((r) => !r)}
          className="px-6 py-2.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-sm brutal-btn"
        >
          {running ? "Pause" : "Start"}
        </button>
        <button
          onClick={() => {
            setRunning(false);
            setSeconds(mode === "focus" ? 25 * 60 : 5 * 60);
          }}
          className="px-5 py-2.5 bg-[var(--paper-3)] font-bold text-sm brutal-btn"
        >
          Reset
        </button>
      </div>
    </div>
  );
}

export function TextSecurityUtilityRenderer(props: ToolProps) {
  switch (props.slug) {
    case "markdown-editor":
      return <MarkdownEditorTool {...props} />;
    case "word-counter":
      return <WordCounterTool {...props} />;
    case "text-cleaner":
      return <TextCleanerTool {...props} />;
    case "lorem-ipsum":
      return <LoremIpsumTool {...props} />;
    case "slug-generator":
      return <SlugGeneratorTool {...props} />;
    case "password-generator":
      return <PasswordGeneratorTool {...props} />;
    case "text-redactor":
      return <TextRedactorTool {...props} />;
    case "hmac-generator":
      return <HmacGeneratorTool {...props} />;
    case "qr-generator":
      return <QrGeneratorTool {...props} />;
    case "unit-converter":
      return <UnitConverterTool {...props} />;
    case "unix-timestamp":
      return <UnixTimestampTool {...props} />;
    case "compound-interest":
      return <CompoundInterestTool {...props} />;
    case "percentage-calc":
      return <PercentageCalcTool {...props} />;
    case "focus-timer":
      return <FocusTimerTool {...props} />;
    default:
      return null;
  }
}
