"use client";

import React, { useEffect, useMemo, useState } from "react";
import JSZip from "jszip";
import { ToolProps } from "./DataTools";
import { FilePickerButton } from "@/components/FilePickerButton";
import { downloadBlob, downloadText, formatBytes } from "@/lib/fileUtils";

// 1. Batch Image Processor -> ZIP
function BatchImagesTool({ onStatus }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<"image/webp" | "image/jpeg" | "image/png">("image/webp");
  const [quality, setQuality] = useState(0.8);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    onStatus(`${files.length} image(s) queued`);
  }, [files.length, onStatus]);

  const processAll = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      const ext = format === "image/png" ? "png" : format === "image/jpeg" ? "jpg" : "webp";
      for (const f of files) {
        const url = URL.createObjectURL(f);
        const blob = await new Promise<Blob | null>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement("canvas");
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            const ctx = c.getContext("2d");
            if (ctx) {
              if (format === "image/jpeg") {
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, c.width, c.height);
              }
              ctx.drawImage(img, 0, 0);
            }
            c.toBlob((b) => {
              URL.revokeObjectURL(url);
              resolve(b);
            }, format, quality);
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(null);
          };
          img.src = url;
        });
        if (blob) {
          const base = f.name.replace(/\.[^.]+$/, "");
          zip.file(`${base}.${ext}`, await blob.arrayBuffer());
        }
      }
      const out = await zip.generateAsync({ type: "blob" });
      downloadBlob(out, `atozkit-batch-${ext}.zip`);
      onStatus(`Processed ${files.length} images → ${formatBytes(out.size)} ZIP`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton
        label="Choose Images"
        accept="image/*"
        multiple
        selectedLabel={files.length > 0 ? `${files.length} image(s)` : "No files chosen"}
        onFiles={(added) => setFiles((p) => [...p, ...added])}
      />
      <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
        <div className="flex gap-1.5">
          {(["image/webp", "image/jpeg", "image/png"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setFormat(m)}
              className={`px-3 py-1.5 rounded-lg border border-[var(--border-ink)] ${
                format === m ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)]" : "bg-[var(--paper)]"
              }`}
            >
              {m.split("/")[1].toUpperCase()}
            </button>
          ))}
        </div>
        {format !== "image/png" && (
          <label className="flex items-center gap-2">
            Quality ({Math.round(quality * 100)}%)
            <input type="range" min={0.2} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
          </label>
        )}
        <button
          disabled={files.length === 0 || busy}
          onClick={processAll}
          className="ml-auto px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold uppercase brutal-btn disabled:opacity-40"
        >
          {busy ? "Processing..." : "Process & Download ZIP"}
        </button>
      </div>
    </div>
  );
}

// 2. Semantic JSON Diff
function diffJson(a: unknown, b: unknown, path = "$"): { path: string; type: "added" | "removed" | "changed"; from?: unknown; to?: unknown }[] {
  if (Object.is(a, b)) return [];
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object" || Array.isArray(a) !== Array.isArray(b)) {
    return [{ path, type: "changed", from: a, to: b }];
  }
  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(objA), ...Object.keys(objB)]);
  const diffs: { path: string; type: "added" | "removed" | "changed"; from?: unknown; to?: unknown }[] = [];
  for (const k of keys) {
    const childPath = Array.isArray(a) ? `${path}[${k}]` : `${path}.${k}`;
    if (!(k in objA)) diffs.push({ path: childPath, type: "added", to: objB[k] });
    else if (!(k in objB)) diffs.push({ path: childPath, type: "removed", from: objA[k] });
    else diffs.push(...diffJson(objA[k], objB[k], childPath));
  }
  return diffs;
}

function JsonDiffTool({ onStatus }: ToolProps) {
  const [left, setLeft] = useState('{\n  "name": "AtoZ Kit",\n  "version": 1,\n  "local": true\n}');
  const [right, setRight] = useState('{\n  "local": true,\n  "name": "AtoZ Kit",\n  "version": 2,\n  "pwa": true\n}');

  const result = useMemo(() => {
    try {
      const diffs = diffJson(JSON.parse(left), JSON.parse(right));
      return { ok: true as const, diffs };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Invalid JSON" };
    }
  }, [left, right]);

  useEffect(() => {
    onStatus(result.ok ? `${result.diffs.length} semantic difference(s)` : "JSON syntax error");
  }, [result, onStatus]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={left} onChange={(e) => setLeft(e.target.value)} className="h-48 brutal-card p-3 font-mono text-xs outline-none" />
        <textarea value={right} onChange={(e) => setRight(e.target.value)} className="h-48 brutal-card p-3 font-mono text-xs outline-none" />
      </div>
      <div className="brutal-card p-4 space-y-2 font-mono text-xs">
        {!result.ok ? (
          <div className="text-[#ff7e6b]">{result.error}</div>
        ) : result.diffs.length === 0 ? (
          <div className="text-[var(--accent-mint)] font-bold">JSON documents are semantically identical.</div>
        ) : (
          result.diffs.map((d, i) => (
            <div key={i} className="p-2 rounded bg-[var(--paper)] border border-[var(--border-ink)]">
              <span className="font-bold uppercase mr-2 text-[var(--accent-yellow)]">[{d.type}]</span>
              <span className="font-bold">{d.path}</span>
              {d.type === "changed" && (
                <span className="text-[var(--ink-muted)] ml-2">
                  {JSON.stringify(d.from)} → {JSON.stringify(d.to)}
                </span>
              )}
              {d.type === "added" && <span className="text-[#34d399] ml-2">+ {JSON.stringify(d.to)}</span>}
              {d.type === "removed" && <span className="text-[#ff7e6b] ml-2">- {JSON.stringify(d.from)}</span>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// 3. CSV Column Profiler
function CsvAnalyzerTool({ onStatus }: ToolProps) {
  const [csv, setCsv] = useState("city,users,latency_ms\nDelhi,1200,24\nLondon,840,18\nTokyo,1950,31\nLondon,400,");

  const stats = useMemo(() => {
    const lines = csv.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map((s) => s.trim());
    const rows = lines.slice(1).map((l) => l.split(",").map((s) => s.trim()));
    return headers.map((name, ci) => {
      const vals = rows.map((r) => r[ci] ?? "");
      const nonEmpty = vals.filter((v) => v !== "");
      const nums = nonEmpty.map(Number).filter((n) => !Number.isNaN(n));
      const isNum = nonEmpty.length > 0 && nums.length === nonEmpty.length;
      return {
        name,
        unique: new Set(nonEmpty).size,
        empty: vals.length - nonEmpty.length,
        min: isNum ? Math.min(...nums) : null,
        max: isNum ? Math.max(...nums) : null,
        avg: isNum ? nums.reduce((a, b) => a + b, 0) / nums.length : null,
      };
    });
  }, [csv]);

  useEffect(() => {
    onStatus(`Profiled ${stats.length} columns`);
  }, [stats.length, onStatus]);

  return (
    <div className="space-y-4">
      <textarea value={csv} onChange={(e) => setCsv(e.target.value)} className="w-full h-36 brutal-card p-3 font-mono text-xs outline-none" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {stats.map((col) => (
          <div key={col.name} className="brutal-card-sm p-4 space-y-1 text-xs font-mono">
            <div className="font-bold text-sm text-[var(--accent-yellow)]">{col.name}</div>
            <div>Unique: {col.unique}</div>
            <div>Empty: {col.empty}</div>
            {col.avg !== null && (
              <div>Min {col.min} · Max {col.max} · Avg {col.avg.toFixed(1)}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// 4. .gitignore Generator
const GITIGNORE_TEMPLATES: Record<string, string> = {
  "Node / Next.js": "node_modules/\n.next/\nout/\n.env*.local\nnpm-debug.log*",
  Python: "__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.pytest_cache/",
  Go: "bin/\n*.exe\n*.test\n*.out\nvendor/",
  Rust: "target/\n**/*.rs.bk",
  "macOS & Windows": ".DS_Store\nThumbs.db\ndesktop.ini",
};

function GitignoreGenTool({ onStatus }: ToolProps) {
  const [selected, setSelected] = useState<string[]>(["Node / Next.js", "macOS & Windows"]);
  const output = useMemo(
    () => selected.map((k) => `# ${k}\n${GITIGNORE_TEMPLATES[k]}`).join("\n\n"),
    [selected]
  );

  useEffect(() => {
    onStatus(`${selected.length} template(s) combined`);
  }, [selected.length, onStatus]);

  const toggle = (k: string) =>
    setSelected((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {Object.keys(GITIGNORE_TEMPLATES).map((k) => (
          <button
            key={k}
            onClick={() => toggle(k)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border border-[var(--border-ink)] ${
              selected.includes(k) ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)]" : "bg-[var(--paper-2)]"
            }`}
          >
            {k}
          </button>
        ))}
      </div>
      <textarea readOnly value={output} className="w-full h-56 brutal-card p-4 font-mono text-xs outline-none" />
      <div className="flex gap-2">
        <button onClick={() => navigator.clipboard.writeText(output)} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn">
          Copy .gitignore
        </button>
        <button onClick={() => downloadText(output, ".gitignore")} className="px-4 py-2 bg-[var(--paper-3)] font-bold text-xs brutal-btn">
          Download .gitignore
        </button>
      </div>
    </div>
  );
}

// 5. Linux chmod Calculator
function ChmodCalcTool({ onStatus }: ToolProps) {
  const [bits, setBits] = useState([
    [true, true, true],   // Owner: rwx (7)
    [true, false, true],  // Group: r-x (5)
    [true, false, true],  // Public: r-x (5)
  ]);

  const octal = bits
    .map((row) => (row[0] ? 4 : 0) + (row[1] ? 2 : 0) + (row[2] ? 1 : 0))
    .join("");
  const symbolic = bits
    .map((row) => `${row[0] ? "r" : "-"}${row[1] ? "w" : "-"}${row[2] ? "x" : "-"}`)
    .join("");

  useEffect(() => {
    onStatus(`chmod ${octal} (${symbolic})`);
  }, [octal, symbolic, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-5 grid grid-cols-4 gap-3 text-xs font-bold items-center">
        <div />
        <div>Read (4)</div>
        <div>Write (2)</div>
        <div>Execute (1)</div>
        {["Owner", "Group", "Public"].map((label, ri) => (
          <React.Fragment key={label}>
            <div>{label}</div>
            {[0, 1, 2].map((ci) => (
              <input
                key={ci}
                type="checkbox"
                checked={bits[ri][ci]}
                onChange={() =>
                  setBits((prev) =>
                    prev.map((r, rIdx) => (rIdx === ri ? r.map((v, cIdx) => (cIdx === ci ? !v : v)) : r))
                  )
                }
                className="w-4 h-4"
              />
            ))}
          </React.Fragment>
        ))}
      </div>
      <div className="brutal-card p-4 flex flex-wrap items-center justify-between gap-4 font-mono">
        <div>
          <div className="mono-label text-[var(--ink-muted)]">COMMAND</div>
          <div className="text-xl font-black">chmod {octal} file</div>
          <div className="text-xs text-[var(--ink-muted)] mt-0.5">Symbolic: {symbolic}</div>
        </div>
        <button
          onClick={() => navigator.clipboard.writeText(`chmod ${octal}`)}
          className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
        >
          Copy
        </button>
      </div>
    </div>
  );
}

// 6. IPv4 CIDR & Subnet Calculator
function intToIp(n: number) {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

function SubnetCalcTool({ onStatus }: ToolProps) {
  const [cidr, setCidr] = useState("192.168.1.10/24");

  const info = useMemo(() => {
    const [ipStr, prefixStr] = cidr.trim().split("/");
    const parts = (ipStr || "").split(".").map(Number);
    const prefix = Number(prefixStr);
    if (parts.length !== 4 || parts.some((p) => Number.isNaN(p) || p < 0 || p > 255) || Number.isNaN(prefix) || prefix < 0 || prefix > 32) {
      return null;
    }
    const ip = ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const network = (ip & mask) >>> 0;
    const broadcast = (network | ~mask) >>> 0;
    const total = Math.pow(2, 32 - prefix);
    const usable = prefix >= 31 ? total : Math.max(0, total - 2);
    return {
      network: intToIp(network),
      broadcast: intToIp(broadcast),
      mask: intToIp(mask),
      first: prefix >= 31 ? intToIp(network) : intToIp(network + 1),
      last: prefix >= 31 ? intToIp(broadcast) : intToIp(broadcast - 1),
      usable,
    };
  }, [cidr]);

  useEffect(() => {
    onStatus(info ? `${info.network} · ${info.usable} usable hosts` : "Enter valid IPv4/CIDR");
  }, [info, onStatus]);

  return (
    <div className="space-y-4">
      <input
        value={cidr}
        onChange={(e) => setCidr(e.target.value)}
        className="w-full px-4 py-3 brutal-card font-mono text-base font-bold outline-none"
        placeholder="192.168.1.0/24"
      />
      {info && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 font-mono text-xs">
          {[
            ["Network", info.network],
            ["Broadcast", info.broadcast],
            ["Subnet Mask", info.mask],
            ["First Usable", info.first],
            ["Last Usable", info.last],
            ["Usable Hosts", info.usable.toLocaleString()],
          ].map(([k, v]) => (
            <div key={k} className="brutal-card-sm p-3">
              <div className="mono-label text-[var(--ink-muted)]">{k}</div>
              <div className="font-bold text-sm mt-0.5">{v}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 7. CSS Flexbox Playground
function CssFlexboxTool({ onStatus }: ToolProps) {
  const [direction, setDirection] = useState<"row" | "column">("row");
  const [justify, setJustify] = useState("center");
  const [align, setAlign] = useState("center");
  const [gap, setGap] = useState(12);
  const css = `display: flex;\nflex-direction: ${direction};\njustify-content: ${justify};\nalign-items: ${align};\ngap: ${gap}px;`;

  useEffect(() => {
    onStatus(`flex-direction: ${direction} · justify: ${justify}`);
  }, [direction, justify, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 flex flex-wrap gap-3 text-xs font-bold">
        <select value={direction} onChange={(e) => setDirection(e.target.value as "row" | "column")} className="p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg">
          <option value="row">row</option>
          <option value="column">column</option>
        </select>
        <select value={justify} onChange={(e) => setJustify(e.target.value)} className="p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg">
          {["flex-start", "center", "flex-end", "space-between", "space-around"].map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
        <select value={align} onChange={(e) => setAlign(e.target.value)} className="p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg">
          {["stretch", "flex-start", "center", "flex-end"].map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
        <label className="flex items-center gap-2">
          Gap ({gap}px)
          <input type="range" min={0} max={36} value={gap} onChange={(e) => setGap(Number(e.target.value))} />
        </label>
        <button onClick={() => navigator.clipboard.writeText(css)} className="ml-auto px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold brutal-btn">
          Copy CSS
        </button>
      </div>
      <div
        className="brutal-card p-6 min-h-[220px]"
        style={{ display: "flex", flexDirection: direction, justifyContent: justify, alignItems: align, gap: `${gap}px` }}
      >
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="px-5 py-3 rounded-lg bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black">
            {n}
          </div>
        ))}
      </div>
    </div>
  );
}

// 8. BMI Calculator
function BmiCalcTool({ onStatus }: ToolProps) {
  const [cm, setCm] = useState(175);
  const [kg, setKg] = useState(70);
  const bmi = cm > 0 ? kg / Math.pow(cm / 100, 2) : 0;
  const cat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal weight" : bmi < 30 ? "Overweight" : "Obese";

  useEffect(() => {
    onStatus(`BMI ${bmi.toFixed(1)} (${cat})`);
  }, [bmi, cat, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 grid grid-cols-2 gap-4 text-xs font-bold">
        <label>Height (cm)<input type="number" value={cm} onChange={(e) => setCm(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" /></label>
        <label>Weight (kg)<input type="number" value={kg} onChange={(e) => setKg(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" /></label>
      </div>
      <div className="brutal-card p-6 text-center">
        <div className="font-mono font-black text-5xl text-[var(--accent-yellow)]">{bmi.toFixed(1)}</div>
        <div className="font-bold text-sm mt-1">{cat}</div>
      </div>
    </div>
  );
}

// 9. Morse Code Translator & Audio
const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..",
  J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.",
  S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....",
  "6": "-....", "7": "--...", "8": "---..", "9": "----.", " ": "/",
};

function MorseCodeTool({ onStatus }: ToolProps) {
  const [text, setText] = useState("ATOZ KIT");
  const code = useMemo(
    () => text.toUpperCase().split("").map((ch) => MORSE[ch] || "").filter(Boolean).join(" "),
    [text]
  );

  useEffect(() => {
    onStatus(`${code.length} Morse symbols`);
  }, [code, onStatus]);

  const playMorse = () => {
    const ctx = new AudioContext();
    let t = ctx.currentTime + 0.05;
    for (const sym of code) {
      if (sym === "." || sym === "-") {
        const dur = sym === "." ? 0.08 : 0.22;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 650;
        gain.gain.setValueAtTime(0.15, t);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur);
        t += dur + 0.07;
      } else {
        t += 0.18;
      }
    }
  };

  return (
    <div className="space-y-4">
      <input value={text} onChange={(e) => setText(e.target.value)} className="w-full px-4 py-3 brutal-card font-mono text-sm outline-none" />
      <div className="brutal-card p-4 font-mono text-lg tracking-widest break-all">{code}</div>
      <div className="flex gap-2">
        <button onClick={playMorse} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn">
          Play Morse Audio
        </button>
        <button onClick={() => navigator.clipboard.writeText(code)} className="px-4 py-2 bg-[var(--paper-3)] font-bold text-xs brutal-btn">
          Copy Morse
        </button>
      </div>
    </div>
  );
}

// 10. Expense Report & Splitter
function ExpenseReportTool({ onStatus }: ToolProps) {
  const [items, setItems] = useState([
    { label: "Domain & Hosting", amount: 12 },
    { label: "Team Lunch", amount: 48 },
  ]);
  const [people, setPeople] = useState(2);

  const total = items.reduce((s, i) => s + i.amount, 0);
  const perPerson = people > 0 ? total / people : total;

  useEffect(() => {
    onStatus(`Total $${total.toFixed(2)} · $${perPerson.toFixed(2)}/person`);
  }, [total, perPerson, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <div className="space-y-2">
        {items.map((it, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2 text-xs">
            <input
              value={it.label}
              onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
              className="col-span-8 p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg"
            />
            <input
              type="number"
              value={it.amount}
              onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, amount: Number(e.target.value) } : x)))}
              className="col-span-4 p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg"
            />
          </div>
        ))}
        <button onClick={() => setItems((p) => [...p, { label: "Item", amount: 10 }])} className="px-3 py-1 bg-[var(--paper-3)] border border-[var(--border-ink)] rounded text-xs font-bold">
          + Add Expense
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--border-ink)]">
        <label className="text-xs font-bold flex items-center gap-2">
          Split between:
          <input type="number" min={1} value={people} onChange={(e) => setPeople(Math.max(1, Number(e.target.value) || 1))} className="w-16 p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded" />
          people
        </label>
        <div className="font-black text-lg">
          ${perPerson.toFixed(2)} / person
        </div>
        <button
          onClick={() => downloadText(["Item,Amount", ...items.map((i) => `${i.label},${i.amount}`)].join("\n"), "expenses.csv", "text/csv")}
          className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
        >
          Export CSV
        </button>
      </div>
    </div>
  );
}

// 11. Passphrase Generator
const WORDLIST = [
  "anchor", "beacon", "canyon", "delta", "ember", "falcon", "glacier", "harbor",
  "indigo", "jasper", "kernel", "lantern", "meadow", "nebula", "orchid", "prism",
  "quartz", "ripple", "summit", "timber", "umbra", "velvet", "willow", "zenith",
];

function PassphraseTool({ onStatus }: ToolProps) {
  const [words, setWords] = useState(5);
  const [sep, setSep] = useState("-");
  const [phrase, setPhrase] = useState("");

  const gen = () => {
    const arr = new Uint32Array(words);
    crypto.getRandomValues(arr);
    const out = Array.from(arr, (n) => WORDLIST[n % WORDLIST.length]).join(sep);
    setPhrase(out);
    onStatus(`${words}-word passphrase generated`);
  };

  useEffect(() => {
    gen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, sep]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="font-mono text-lg font-black break-all">{phrase}</div>
        <div className="flex gap-2">
          <button onClick={gen} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn">New</button>
          <button onClick={() => navigator.clipboard.writeText(phrase)} className="px-4 py-2 bg-[var(--paper-3)] font-bold text-xs brutal-btn">Copy</button>
        </div>
      </div>
      <div className="brutal-card p-4 flex flex-wrap gap-4 text-xs font-bold">
        <label className="flex items-center gap-2">
          Words ({words}): <input type="range" min={4} max={8} value={words} onChange={(e) => setWords(Number(e.target.value))} />
        </label>
        <label className="flex items-center gap-2">
          Separator:
          <select value={sep} onChange={(e) => setSep(e.target.value)} className="p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded">
            <option value="-">-</option>
            <option value="_">_</option>
            <option value=".">.</option>
            <option value=" ">space</option>
          </select>
        </label>
      </div>
    </div>
  );
}

export function ExtraToolRenderer(props: ToolProps) {
  switch (props.slug) {
    case "batch-images":
      return <BatchImagesTool {...props} />;
    case "json-diff":
      return <JsonDiffTool {...props} />;
    case "csv-analyzer":
      return <CsvAnalyzerTool {...props} />;
    case "gitignore-gen":
      return <GitignoreGenTool {...props} />;
    case "chmod-calc":
      return <ChmodCalcTool {...props} />;
    case "subnet-calc":
      return <SubnetCalcTool {...props} />;
    case "css-flexbox":
      return <CssFlexboxTool {...props} />;
    case "bmi-calc":
      return <BmiCalcTool {...props} />;
    case "morse-code":
      return <MorseCodeTool {...props} />;
    case "expense-report":
      return <ExpenseReportTool {...props} />;
    case "passphrase-generator":
      return <PassphraseTool {...props} />;
    default:
      return null;
  }
}
