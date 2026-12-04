"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ToolProps } from "./DataTools";
import { FilePickerButton } from "@/components/FilePickerButton";

function RegexTesterTool({ onStatus }: ToolProps) {
  const [pattern, setPattern] = useState("(\\w+)@([\\w.]+)");
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState(
    "Reach us at hello@atozkit.app or support@example.org for local-first tools."
  );

  const result = useMemo(() => {
    try {
      const re = new RegExp(pattern, flags.includes("g") ? flags : `${flags}g`);
      const matches: { match: string; index: number; groups: string[] }[] = [];
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = re.exec(text)) !== null && guard < 200) {
        matches.push({ match: m[0], index: m.index, groups: m.slice(1) });
        if (m[0].length === 0) re.lastIndex++;
        guard++;
      }
      return { ok: true as const, matches };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Invalid regex" };
    }
  }, [pattern, flags, text]);

  useEffect(() => {
    onStatus(result.ok ? `${result.matches.length} match(es)` : `Regex error: ${result.error}`);
  }, [result, onStatus]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, "") : prev + f));
  };

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="flex-1 flex items-center bg-[var(--paper)] border-2 border-[var(--border-ink)] px-3">
          <span className="font-mono text-[var(--ink-muted)]">/</span>
          <input
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="flex-1 bg-transparent py-2 px-1 font-mono text-sm outline-none"
            placeholder="Regular expression..."
          />
          <span className="font-mono text-[var(--ink-muted)]">/{flags}</span>
        </div>
        <div className="flex gap-1.5">
          {["g", "i", "m", "s"].map((f) => (
            <button
              key={f}
              onClick={() => toggleFlag(f)}
              className={`w-9 h-9 font-mono font-bold text-xs border-2 ${
                flags.includes(f)
                  ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                  : "bg-[var(--paper)] border-[var(--border-ink)]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="h-64 brutal-card p-3 font-mono text-xs outline-none"
          placeholder="Test string..."
        />
        <div className="brutal-card p-4 h-64 overflow-auto space-y-2">
          <div className="mono-label font-bold text-[var(--ink-muted)]">
            MATCHES ({result.ok ? result.matches.length : 0})
          </div>
          {!result.ok ? (
            <div className="text-xs font-mono text-[#ff7e6b]">{result.error}</div>
          ) : result.matches.length === 0 ? (
            <div className="text-xs text-[var(--ink-muted)]">No matches found.</div>
          ) : (
            result.matches.map((m, i) => (
              <div key={i} className="p-2 bg-[var(--paper)] border border-[var(--border-ink)] text-xs font-mono">
                <div>
                  <span className="text-[var(--accent-yellow)] font-bold">#{i + 1}</span>{" "}
                  <span>&quot;{m.match}&quot;</span>{" "}
                  <span className="text-[var(--ink-muted)]">@ index {m.index}</span>
                </div>
                {m.groups.length > 0 && (
                  <div className="text-[11px] text-[var(--ink-muted)] mt-1">
                    Groups: {m.groups.map((g, gi) => `$${gi + 1}="${g}"`).join(", ")}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function DiffCheckerTool({ onStatus }: ToolProps) {
  const [left, setLeft] = useState("const mode = 'cloud';\nconst uploads = true;\nconsole.log('ready');");
  const [right, setRight] = useState("const mode = 'local';\nconst uploads = false;\nconst privacy = 100;\nconsole.log('ready');");
  const [ignoreWs, setIgnoreWs] = useState(false);

  const lines = useMemo(() => {
    const a = left.split("\n");
    const b = right.split("\n");
    const max = Math.max(a.length, b.length);
    const out: { type: "same" | "add" | "del"; left?: string; right?: string }[] = [];
    for (let i = 0; i < max; i++) {
      const la = a[i];
      const rb = b[i];
      const normA = ignoreWs ? la?.trim() : la;
      const normB = ignoreWs ? rb?.trim() : rb;
      if (la !== undefined && rb !== undefined && normA === normB) {
        out.push({ type: "same", left: la, right: rb });
      } else {
        if (la !== undefined) out.push({ type: "del", left: la });
        if (rb !== undefined) out.push({ type: "add", right: rb });
      }
    }
    return out;
  }, [left, right, ignoreWs]);

  useEffect(() => {
    const adds = lines.filter((l) => l.type === "add").length;
    const dels = lines.filter((l) => l.type === "del").length;
    onStatus(`+${adds} additions · -${dels} deletions`);
  }, [lines, onStatus]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between brutal-card p-3">
        <span className="mono-label font-bold">SIDE-BY-SIDE INPUT</span>
        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
          <input
            type="checkbox"
            checked={ignoreWs}
            onChange={(e) => setIgnoreWs(e.target.checked)}
          />
          Ignore leading/trailing whitespace
        </label>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          value={left}
          onChange={(e) => setLeft(e.target.value)}
          className="h-48 brutal-card p-3 font-mono text-xs outline-none"
          placeholder="Original text..."
        />
        <textarea
          value={right}
          onChange={(e) => setRight(e.target.value)}
          className="h-48 brutal-card p-3 font-mono text-xs outline-none"
          placeholder="Modified text..."
        />
      </div>
      <div className="brutal-card p-4 font-mono text-xs space-y-1 overflow-auto max-h-72">
        {lines.map((l, idx) => (
          <div
            key={idx}
            className={`px-2 py-0.5 ${
              l.type === "add"
                ? "bg-[#3dd68c]/20 text-[#3dd68c]"
                : l.type === "del"
                ? "bg-[#ff7e6b]/20 text-[#ff7e6b]"
                : "text-[var(--ink-muted)]"
            }`}
          >
            <span className="inline-block w-4 font-bold">
              {l.type === "add" ? "+" : l.type === "del" ? "-" : " "}
            </span>
            {l.type === "add" ? l.right : l.left}
          </div>
        ))}
      </div>
    </div>
  );
}

function decodeBase64Url(str: string): string {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function JwtDecoderTool({ onStatus, initialText }: ToolProps) {
  const [token, setToken] = useState(
    initialText ||
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTcxNjIzOTAyMiwiZXhwIjoxOTAwMDAwMDAwfQ.signature_placeholder"
  );

  const decoded = useMemo(() => {
    const parts = token.trim().split(".");
    if (parts.length < 2) return { ok: false as const, error: "JWT must have at least header.payload" };
    try {
      const header = JSON.parse(decodeBase64Url(parts[0]));
      const payload = JSON.parse(decodeBase64Url(parts[1]));
      return { ok: true as const, header, payload, sig: parts[2] || "" };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : "Failed to decode JWT" };
    }
  }, [token]);

  useEffect(() => {
    onStatus(decoded.ok ? `Valid JWT structure (${decoded.header.alg || "alg"})` : "Invalid JWT");
  }, [decoded, onStatus]);

  return (
    <div className="space-y-4">
      <textarea
        value={token}
        onChange={(e) => setToken(e.target.value)}
        className="w-full h-28 brutal-card p-3 font-mono text-xs outline-none"
        placeholder="Paste JWT here..."
      />
      {!decoded.ok ? (
        <div className="brutal-card p-4 text-xs font-mono text-[#ff7e6b]">{decoded.error}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="brutal-card p-4">
            <div className="mono-label font-bold text-[#ff7e6b] mb-2">HEADER</div>
            <pre className="font-mono text-xs overflow-auto">{JSON.stringify(decoded.header, null, 2)}</pre>
          </div>
          <div className="brutal-card p-4">
            <div className="mono-label font-bold text-[#c49bff] mb-2">PAYLOAD</div>
            <pre className="font-mono text-xs overflow-auto">{JSON.stringify(decoded.payload, null, 2)}</pre>
            {(decoded.payload.exp || decoded.payload.iat) && (
              <div className="mt-3 pt-2 border-t border-[var(--border-ink)] text-xs space-y-1 text-[var(--ink-muted)]">
                {decoded.payload.iat && (
                  <div>Issued (iat): {new Date(decoded.payload.iat * 1000).toISOString()}</div>
                )}
                {decoded.payload.exp && (
                  <div>Expires (exp): {new Date(decoded.payload.exp * 1000).toISOString()}</div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Base64Tool({ onStatus }: ToolProps) {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [urlSafe, setUrlSafe] = useState(false);
  const [input, setInput] = useState("AtoZ Kit runs 100% in your browser 🚀");

  const output = useMemo(() => {
    try {
      if (mode === "encode") {
        const bytes = new TextEncoder().encode(input);
        let bin = "";
        bytes.forEach((b) => (bin += String.fromCharCode(b)));
        let b64 = btoa(bin);
        if (urlSafe) b64 = b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        return { ok: true, out: b64 };
      } else {
        return { ok: true, out: decodeBase64Url(input.trim()) };
      }
    } catch {
      return { ok: false, out: "Invalid Base64 input" };
    }
  }, [input, mode, urlSafe]);

  useEffect(() => {
    onStatus(output.ok ? `${mode === "encode" ? "Encoded" : "Decoded"} (${output.out.length} chars)` : "Invalid Base64");
  }, [output, mode, onStatus]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {(["encode", "decode"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-2 text-xs font-black uppercase border-2 ${
              mode === m
                ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                : "bg-[var(--paper-2)] border-[var(--border-ink)]"
            }`}
          >
            {m}
          </button>
        ))}
        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
          <input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} />
          URL-safe Base64
        </label>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="h-60 brutal-card p-3 font-mono text-xs outline-none"
        />
        <div className="brutal-card p-3 flex flex-col">
          <div className="flex justify-between items-center mb-2">
            <span className="mono-label font-bold">OUTPUT</span>
            <button
              onClick={() => navigator.clipboard.writeText(output.out)}
              className="px-2.5 py-1 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] text-xs font-bold brutal-btn"
            >
              Copy
            </button>
          </div>
          <textarea
            readOnly
            value={output.out}
            className="flex-1 bg-[var(--paper)] border border-[var(--border-ink)] p-2 font-mono text-xs outline-none"
          />
        </div>
      </div>
    </div>
  );
}

function UuidGeneratorTool({ onStatus }: ToolProps) {
  const [kind, setKind] = useState<"uuid" | "nanoid">("uuid");
  const [count, setCount] = useState(10);
  const [upper, setUpper] = useState(false);
  const [noHyphen, setNoHyphen] = useState(false);
  const [ids, setIds] = useState<string[]>([]);

  const generate = () => {
    const out: string[] = [];
    const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-";
    for (let i = 0; i < count; i++) {
      if (kind === "uuid") {
        let id: string = crypto.randomUUID();
        if (noHyphen) id = id.replace(/-/g, "");
        if (upper) id = id.toUpperCase();
        out.push(id);
      } else {
        const arr = new Uint8Array(21);
        crypto.getRandomValues(arr);
        let id = Array.from(arr, (b) => alphabet[b % alphabet.length]).join("");
        if (upper) id = id.toUpperCase();
        out.push(id);
      }
    }
    setIds(out);
    onStatus(`Generated ${out.length} ${kind.toUpperCase()}s`);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, count, upper, noHyphen]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 flex flex-wrap items-center gap-4">
        <div className="flex gap-2">
          {(["uuid", "nanoid"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={`px-3 py-1.5 text-xs font-black uppercase border-2 ${
                kind === k
                  ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                  : "bg-[var(--paper)] border-[var(--border-ink)]"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <label className="text-xs font-bold flex items-center gap-2">
          Count:
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))}
            className="w-16 px-2 py-1 bg-[var(--paper)] border-2 border-[var(--border-ink)]"
          />
        </label>
        <label className="text-xs font-bold flex items-center gap-1.5">
          <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
          Uppercase
        </label>
        {kind === "uuid" && (
          <label className="text-xs font-bold flex items-center gap-1.5">
            <input type="checkbox" checked={noHyphen} onChange={(e) => setNoHyphen(e.target.checked)} />
            No hyphens
          </label>
        )}
        <button
          onClick={generate}
          className="px-4 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn"
        >
          Regenerate
        </button>
        <button
          onClick={() => navigator.clipboard.writeText(ids.join("\n"))}
          className="px-4 py-1.5 bg-[var(--paper-3)] font-bold text-xs uppercase brutal-btn"
        >
          Copy All
        </button>
      </div>
      <div className="brutal-card p-4 font-mono text-xs space-y-1.5 max-h-80 overflow-auto">
        {ids.map((id, i) => (
          <div key={i} className="flex items-center justify-between py-1 border-b border-[var(--border-ink)]/30">
            <span>{id}</span>
            <button
              onClick={() => navigator.clipboard.writeText(id)}
              className="mono-label text-[10px] hover:underline"
            >
              Copy
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function UrlEncoderTool({ onStatus, initialText }: ToolProps) {
  const [raw, setRaw] = useState(
    initialText || "https://atozkit.app/tools/json-formatter?theme=dark&tab=tree&q=hello%20world"
  );

  const parsed = useMemo(() => {
    try {
      const u = new URL(raw.trim());
      return {
        ok: true as const,
        origin: u.origin,
        pathname: u.pathname,
        params: Array.from(u.searchParams.entries()),
      };
    } catch {
      return { ok: false as const };
    }
  }, [raw]);

  useEffect(() => {
    onStatus(parsed.ok ? `Valid URL · ${parsed.params.length} query params` : "Raw text / partial URL");
  }, [parsed, onStatus]);

  return (
    <div className="space-y-4">
      <textarea
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        className="w-full h-24 brutal-card p-3 font-mono text-xs outline-none"
      />
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setRaw(encodeURIComponent(raw))}
          className="px-3 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
        >
          encodeURIComponent
        </button>
        <button
          onClick={() => {
            try {
              setRaw(decodeURIComponent(raw));
            } catch {
              // ignore
            }
          }}
          className="px-3 py-1.5 bg-[var(--paper-2)] font-bold text-xs brutal-btn"
        >
          decodeURIComponent
        </button>
      </div>
      {parsed.ok && (
        <div className="brutal-card p-4 space-y-2 text-xs font-mono">
          <div><strong>Origin:</strong> {parsed.origin}</div>
          <div><strong>Path:</strong> {parsed.pathname}</div>
          <div className="pt-2">
            <strong>Query Parameters:</strong>
            {parsed.params.length === 0 ? (
              <span className="text-[var(--ink-muted)] ml-2">None</span>
            ) : (
              <div className="mt-2 space-y-1">
                {parsed.params.map(([k, v], i) => (
                  <div key={i} className="flex gap-2 p-1.5 bg-[var(--paper)] border border-[var(--border-ink)]">
                    <span className="font-bold text-[#8ea8ff]">{k}</span>
                    <span>=</span>
                    <span>{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function HashGeneratorTool({ onStatus, initialFile }: ToolProps) {
  const [text, setText] = useState("AtoZ Kit");
  const [hashes, setHashes] = useState<Record<string, string>>({});

  const computeBuffer = async (buf: ArrayBuffer, label: string) => {
    const algos = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"];
    const next: Record<string, string> = {};
    for (const algo of algos) {
      const digest = await crypto.subtle.digest(algo, buf);
      next[algo] = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    setHashes(next);
    onStatus(`Computed SHA-1/256/384/512 for ${label}`);
  };

  useEffect(() => {
    if (initialFile) {
      initialFile.arrayBuffer().then((buf) => computeBuffer(buf, initialFile.name));
    } else {
      const buf = new TextEncoder().encode(text).buffer;
      computeBuffer(buf, `${text.length} chars`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, initialFile]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 space-y-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full h-28 bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3 font-mono text-xs outline-none"
          placeholder="Type text to hash..."
        />
        <FilePickerButton
          label="Choose File to Hash"
          onFiles={(list) => {
            const f = list[0];
            if (f) f.arrayBuffer().then((buf) => computeBuffer(buf, f.name));
          }}
        />
      </div>
      <div className="brutal-card p-4 space-y-3">
        {Object.entries(hashes).map(([algo, hex]) => (
          <div key={algo} className="p-2.5 bg-[var(--paper)] border border-[var(--border-ink)]">
            <div className="flex justify-between items-center mb-1">
              <span className="mono-label font-bold text-[var(--accent-yellow)]">{algo}</span>
              <button
                onClick={() => navigator.clipboard.writeText(hex)}
                className="mono-label text-[10px] hover:underline"
              >
                Copy
              </button>
            </div>
            <div className="font-mono text-xs break-all">{hex}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function matchCronField(field: string, value: number): boolean {
  if (field === "*") return true;
  return field.split(",").some((part) => {
    if (part.startsWith("*/")) {
      const step = parseInt(part.slice(2), 10);
      return !Number.isNaN(step) && step > 0 && value % step === 0;
    }
    if (part.includes("-")) {
      const [a, b] = part.split("-").map((n) => parseInt(n, 10));
      return !Number.isNaN(a) && !Number.isNaN(b) && value >= a && value <= b;
    }
    return parseInt(part, 10) === value;
  });
}

function CronParserTool({ onStatus }: ToolProps) {
  const [expr, setExpr] = useState("*/15 * * * *");
  const parts = expr.trim().split(/\s+/);
  const valid = parts.length === 5;

  const summary = useMemo(() => {
    if (!valid) return "Enter a standard 5-field cron expression (min hour dom mon dow).";
    const [min, hr, dom, mon, dow] = parts;
    return `Runs at minute "${min}", hour "${hr}", day-of-month "${dom}", month "${mon}", day-of-week "${dow}".`;
  }, [parts, valid]);

  const nextRuns = useMemo(() => {
    if (!valid) return [];
    const [minF, hrF, domF, monF, dowF] = parts;
    const out: string[] = [];
    const cur = new Date();
    cur.setSeconds(0, 0);
    cur.setMinutes(cur.getMinutes() + 1);
    let checks = 0;
    while (out.length < 8 && checks < 20000) {
      if (
        matchCronField(minF, cur.getMinutes()) &&
        matchCronField(hrF, cur.getHours()) &&
        matchCronField(domF, cur.getDate()) &&
        matchCronField(monF, cur.getMonth() + 1) &&
        matchCronField(dowF, cur.getDay())
      ) {
        out.push(cur.toLocaleString());
      }
      cur.setMinutes(cur.getMinutes() + 1);
      checks++;
    }
    return out;
  }, [parts, valid]);

  useEffect(() => {
    onStatus(valid ? `Valid 5-field cron · ${nextRuns.length} upcoming runs` : "Expected 5 fields");
  }, [valid, nextRuns.length, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 space-y-3">
        <input
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          className="w-full px-4 py-3 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono text-lg font-bold outline-none"
        />
        <div className="flex flex-wrap gap-2">
          {["* * * * *", "*/15 * * * *", "0 9 * * 1-5", "0 0 1 * *"].map((preset) => (
            <button
              key={preset}
              onClick={() => setExpr(preset)}
              className="mono-label px-2.5 py-1 rounded-md bg-[var(--paper-3)] border border-[var(--border-ink)]"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>
      <div className="brutal-card p-4 space-y-3">
        <div className="mono-label font-bold text-[var(--ink-muted)]">EXPLANATION</div>
        <p className="text-sm font-bold">{summary}</p>
        {nextRuns.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-ink)] space-y-1">
            <div className="mono-label text-[var(--ink-muted)]">NEXT {nextRuns.length} RUNS (LOCAL TIME)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 font-mono text-xs pt-1">
              {nextRuns.map((r, i) => (
                <div key={i} className="px-2.5 py-1.5 rounded bg-[var(--paper)] border border-[var(--border-ink)]">
                  {r}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const HTTP_CODES = [
  { code: 200, title: "OK", desc: "Request succeeded." },
  { code: 201, title: "Created", desc: "Resource created successfully." },
  { code: 204, title: "No Content", desc: "Succeeded with empty body." },
  { code: 301, title: "Moved Permanently", desc: "Resource permanently moved to new URI." },
  { code: 304, title: "Not Modified", desc: "Cached version is still valid." },
  { code: 400, title: "Bad Request", desc: "Malformed syntax or invalid parameters." },
  { code: 401, title: "Unauthorized", desc: "Authentication required or invalid." },
  { code: 403, title: "Forbidden", desc: "Authenticated but lacks permission." },
  { code: 404, title: "Not Found", desc: "Requested resource does not exist." },
  { code: 409, title: "Conflict", desc: "Request conflicts with current resource state." },
  { code: 422, title: "Unprocessable Entity", desc: "Validation failed on semantic fields." },
  { code: 429, title: "Too Many Requests", desc: "Rate limit exceeded." },
  { code: 500, title: "Internal Server Error", desc: "Unexpected server-side failure." },
  { code: 502, title: "Bad Gateway", desc: "Invalid response from upstream server." },
  { code: 503, title: "Service Unavailable", desc: "Server overloaded or under maintenance." },
  { code: 504, title: "Gateway Timeout", desc: "Upstream server timed out." },
];

function HttpStatusTool({ onStatus }: ToolProps) {
  const [q, setQ] = useState("");
  const filtered = HTTP_CODES.filter(
    (c) =>
      String(c.code).includes(q) ||
      c.title.toLowerCase().includes(q.toLowerCase()) ||
      c.desc.toLowerCase().includes(q.toLowerCase())
  );

  useEffect(() => {
    onStatus(`${filtered.length} status codes shown`);
  }, [filtered.length, onStatus]);

  return (
    <div className="space-y-4">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter by code or keyword (e.g. 429, timeout)..."
        className="w-full px-4 py-2.5 brutal-card font-mono text-sm outline-none"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {filtered.map((c) => (
          <div key={c.code} className="brutal-card-sm p-3 flex items-start gap-3">
            <span className="mono-label px-2 py-1 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black">
              {c.code}
            </span>
            <div>
              <div className="font-bold text-sm">{c.title}</div>
              <div className="text-xs text-[var(--ink-muted)]">{c.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function jsonToTs(val: unknown, rootName: string): string {
  const interfaces: string[] = [];
  const seen = new Set<string>();

  function typeOf(v: unknown, name: string): string {
    if (v === null) return "null";
    if (Array.isArray(v)) {
      if (v.length === 0) return "unknown[]";
      return `${typeOf(v[0], name + "Item")}[]`;
    }
    if (typeof v === "object") {
      const cleanName = name.replace(/[^a-zA-Z0-9]/g, "") || "Root";
      const finalName = seen.has(cleanName) ? `${cleanName}_${interfaces.length}` : cleanName;
      seen.add(finalName);
      const lines = Object.entries(v as Record<string, unknown>).map(
        ([k, child]) => `  ${/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : `"${k}"`}: ${typeOf(child, k.charAt(0).toUpperCase() + k.slice(1))};`
      );
      interfaces.push(`export interface ${finalName} {\n${lines.join("\n")}\n}`);
      return finalName;
    }
    return typeof v;
  }

  const rootType = typeOf(val, rootName);
  if (interfaces.length === 0) return `export type ${rootName} = ${rootType};`;
  return interfaces.reverse().join("\n\n");
}

function JsonToTsTool({ onStatus }: ToolProps) {
  const [rootName, setRootName] = useState("RootPayload");
  const [input, setInput] = useState('{\n  "id": 1,\n  "name": "AtoZ Kit",\n  "tags": ["local", "pwa"],\n  "meta": { "uploads": 0, "offline": true }\n}');

  const output = useMemo(() => {
    try {
      return { ok: true, code: jsonToTs(JSON.parse(input), rootName || "Root") };
    } catch (e) {
      return { ok: false, code: e instanceof Error ? e.message : "Invalid JSON" };
    }
  }, [input, rootName]);

  useEffect(() => {
    onStatus(output.ok ? "Generated TypeScript interfaces" : "Invalid JSON");
  }, [output.ok, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 flex flex-wrap items-center justify-between gap-3">
        <label className="text-xs font-bold flex items-center gap-2">
          Root Name:
          <input value={rootName} onChange={(e) => setRootName(e.target.value)} className="px-3 py-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" />
        </label>
        <button onClick={() => navigator.clipboard.writeText(output.code)} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn">
          Copy TypeScript
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} className="h-72 brutal-card p-3 font-mono text-xs outline-none" />
        <pre className="h-72 overflow-auto brutal-card p-3 font-mono text-xs">{output.code}</pre>
      </div>
    </div>
  );
}

function toB64Url(bytes: Uint8Array): string {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function JwtGeneratorTool({ onStatus }: ToolProps) {
  const [payload, setPayload] = useState('{\n  "sub": "1234567890",\n  "name": "AtoZ Kit User",\n  "iat": 1733300000\n}');
  const [secret, setSecret] = useState("my-local-secret");
  const [token, setToken] = useState("");

  useEffect(() => {
    (async () => {
      try {
        JSON.parse(payload);
        const enc = new TextEncoder();
        const headerB64 = toB64Url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
        const payloadB64 = toB64Url(enc.encode(payload));
        const data = `${headerB64}.${payloadB64}`;
        const key = await crypto.subtle.importKey("raw", enc.encode(secret || " "), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
        const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
        setToken(`${data}.${toB64Url(new Uint8Array(sig))}`);
        onStatus("Signed HS256 JWT locally");
      } catch {
        setToken("Invalid JSON payload");
        onStatus("Invalid JSON payload");
      }
    })();
  }, [payload, secret, onStatus]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={payload} onChange={(e) => setPayload(e.target.value)} className="h-44 brutal-card p-3 font-mono text-xs outline-none" />
        <div className="brutal-card p-4 space-y-3">
          <div className="mono-label font-bold">HS256 SECRET</div>
          <input value={secret} onChange={(e) => setSecret(e.target.value)} className="w-full px-3 py-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono text-xs" />
          <button onClick={() => navigator.clipboard.writeText(token)} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn">
            Copy JWT
          </button>
        </div>
      </div>
      <div className="brutal-card p-4 font-mono text-xs break-all">{token}</div>
    </div>
  );
}

function SvgMinifierTool({ onStatus }: ToolProps) {
  const [svg, setSvg] = useState('<!-- Sample SVG -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n  <circle cx="50" cy="50" r="40" fill="#38bdf8" />\n</svg>');
  const minified = useMemo(
    () =>
      svg
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<\?xml[\s\S]*?\?>/g, "")
        .replace(/>\s+</g, "><")
        .replace(/\s{2,}/g, " ")
        .trim(),
    [svg]
  );

  useEffect(() => {
    const saved = svg.length > 0 ? Math.round(((svg.length - minified.length) / svg.length) * 100) : 0;
    onStatus(`${svg.length} B → ${minified.length} B (-${saved}%)`);
  }, [svg.length, minified.length, onStatus]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={svg} onChange={(e) => setSvg(e.target.value)} className="h-56 brutal-card p-3 font-mono text-xs outline-none" />
        <textarea readOnly value={minified} className="h-56 brutal-card p-3 font-mono text-xs outline-none" />
      </div>
      <button onClick={() => navigator.clipboard.writeText(minified)} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn">
        Copy Minified SVG
      </button>
    </div>
  );
}

export function DeveloperToolRenderer(props: ToolProps) {
  switch (props.slug) {
    case "regex-tester":
      return <RegexTesterTool {...props} />;
    case "diff-checker":
      return <DiffCheckerTool {...props} />;
    case "jwt-decoder":
      return <JwtDecoderTool {...props} />;
    case "base64":
      return <Base64Tool {...props} />;
    case "uuid-generator":
      return <UuidGeneratorTool {...props} />;
    case "url-encoder":
      return <UrlEncoderTool {...props} />;
    case "hash-generator":
      return <HashGeneratorTool {...props} />;
    case "cron-parser":
      return <CronParserTool {...props} />;
    case "http-status":
      return <HttpStatusTool {...props} />;
    case "json-to-ts":
      return <JsonToTsTool {...props} />;
    case "jwt-generator":
      return <JwtGeneratorTool {...props} />;
    case "svg-minifier":
      return <SvgMinifierTool {...props} />;
    default:
      return null;
  }
}
