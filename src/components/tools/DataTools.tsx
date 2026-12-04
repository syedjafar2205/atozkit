"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import yaml from "js-yaml";
import { Copy, Download, Upload, Sparkles, Check } from "lucide-react";
import { downloadText, formatBytes } from "@/lib/fileUtils";

export interface ToolProps {
  slug: string;
  onStatus: (msg: string) => void;
  initialFile?: File | null;
  initialText?: string | null;
}

const SAMPLE_JSON = `{
  "app": "AtoZ Kit",
  "version": "1.0.0",
  "localOnly": true,
  "features": ["JSON Studio", "PDF Merge", "Image Compress", "Regex Tester"],
  "users": [
    { "id": 1, "name": "Ada Lovelace", "role": "Engineer", "active": true },
    { "id": 2, "name": "Alan Turing", "role": "Researcher", "active": true }
  ],
  "limits": {
    "uploads": 0,
    "privacy": "100% browser"
  }
}`;

function computeJsonStats(val: unknown) {
  let keys = 0;
  let objects = 0;
  let arrays = 0;
  let values = 0;
  let maxDepth = 0;

  function walk(node: unknown, depth: number) {
    if (depth > maxDepth) maxDepth = depth;
    if (Array.isArray(node)) {
      arrays++;
      node.forEach((item) => walk(item, depth + 1));
    } else if (node !== null && typeof node === "object") {
      objects++;
      const entries = Object.entries(node as Record<string, unknown>);
      keys += entries.length;
      entries.forEach(([, v]) => walk(v, depth + 1));
    } else {
      values++;
    }
  }
  walk(val, 1);
  return { maxDepth, keys, objects, arrays, values };
}

function sortKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val !== null && typeof val === "object") {
    return Object.keys(val as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = sortKeysDeep((val as Record<string, unknown>)[k]);
        return acc;
      }, {});
  }
  return val;
}

function inferSchema(val: unknown): unknown {
  if (val === null) return { type: "null" };
  if (Array.isArray(val)) {
    return {
      type: "array",
      items: val.length > 0 ? inferSchema(val[0]) : {},
    };
  }
  if (typeof val === "object") {
    const props: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      props[k] = inferSchema(v);
    }
    return { type: "object", properties: props };
  }
  return { type: typeof val };
}

function JsonTreeNode({ name, value }: { name?: string; value: unknown }) {
  const [open, setOpen] = useState(true);
  const isArr = Array.isArray(value);
  const isObj = value !== null && typeof value === "object";

  if (!isObj) {
    return (
      <div className="pl-4 font-mono text-xs leading-6">
        {name !== undefined && <span className="text-[#8ea8ff]">&quot;{name}&quot;: </span>}
        <span
          className={
            typeof value === "string"
              ? "text-[#8be26b]"
              : typeof value === "number"
              ? "text-[#ffa94d]"
              : typeof value === "boolean"
              ? "text-[#ff85c0]"
              : "text-[var(--ink-muted)]"
          }
        >
          {JSON.stringify(value)}
        </span>
      </div>
    );
  }

  const entries = Object.entries(value as Record<string, unknown>);
  return (
    <div className="pl-4 font-mono text-xs leading-6">
      <button
        onClick={() => setOpen(!open)}
        className="hover:underline text-left font-bold"
      >
        <span className="text-[var(--ink-muted)] mr-1">{open ? "▾" : "▸"}</span>
        {name !== undefined && <span className="text-[#8ea8ff]">&quot;{name}&quot;: </span>}
        <span>
          {isArr ? `Array[${entries.length}]` : `Object{${entries.length}}`}
        </span>
      </button>
      {open && (
        <div className="border-l border-[var(--border-ink)] ml-1.5">
          {entries.map(([k, v]) => (
            <JsonTreeNode key={k} name={isArr ? undefined : k} value={v} />
          ))}
        </div>
      )}
    </div>
  );
}

function JsonFormatterTool({ onStatus, initialFile, initialText }: ToolProps) {
  const [input, setInput] = useState(initialText || SAMPLE_JSON);
  const [tab, setTab] = useState<"raw" | "tree" | "table" | "schema" | "yaml" | "csv">("raw");
  const [indent, setIndent] = useState<"2" | "4" | "tab">("2");
  const [sortKeys, setSortKeys] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialFile) {
      initialFile.text().then(setInput);
    }
  }, [initialFile]);

  const parsed = useMemo(() => {
    try {
      const obj = JSON.parse(input);
      const finalObj = sortKeys ? sortKeysDeep(obj) : obj;
      const stats = computeJsonStats(finalObj);
      const indentVal = indent === "tab" ? "\t" : Number(indent);
      const formatted = JSON.stringify(finalObj, null, indentVal);
      const minified = JSON.stringify(finalObj);
      return { valid: true as const, data: finalObj, stats, formatted, minified };
    } catch (err) {
      return {
        valid: false as const,
        error: err instanceof Error ? err.message : "Invalid JSON",
      };
    }
  }, [input, indent, sortKeys]);

  const byteSize = useMemo(() => new Blob([input]).size, [input]);

  useEffect(() => {
    if (parsed.valid) {
      onStatus(`Valid JSON · ${formatBytes(byteSize)} · ${parsed.stats.keys} keys`);
    } else {
      onStatus(`Invalid JSON · ${parsed.error}`);
    }
  }, [parsed, byteSize, onStatus]);

  const tableRows = useMemo(() => {
    if (!parsed.valid) return null;
    const d = parsed.data;
    if (Array.isArray(d) && d.length > 0 && typeof d[0] === "object" && d[0] !== null) {
      const cols = Array.from(
        new Set(d.flatMap((row) => (row && typeof row === "object" ? Object.keys(row) : [])))
      );
      return { cols, rows: d as Record<string, unknown>[] };
    }
    return null;
  }, [parsed]);

  const csvOut = useMemo(() => {
    if (!tableRows) return "Table/CSV view requires a JSON array of objects.";
    const esc = (v: unknown) => {
      const s = v === undefined || v === null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [
      tableRows.cols.map(esc).join(","),
      ...tableRows.rows.map((r) => tableRows.cols.map((c) => esc(r[c])).join(",")),
    ].join("\n");
  }, [tableRows]);

  const copyOut = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <input
        ref={fileRef}
        type="file"
        accept=".json,.txt"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) f.text().then(setInput);
          e.target.value = "";
        }}
      />

      <div className="lg:col-span-8 brutal-card flex flex-col">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 border-b-2 border-[var(--border-ink)] bg-[var(--paper-3)]">
          <div className="flex flex-wrap gap-1">
            {(["raw", "tree", "table", "schema", "yaml", "csv"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`mono-label px-2.5 py-1 border-2 font-bold ${
                  tab === t
                    ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                    : "bg-[var(--paper-2)] border-[var(--border-ink)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[var(--paper-2)] border-2 border-[var(--border-ink)]"
            >
              <Upload className="w-3.5 h-3.5" /> Open
            </button>
            <button
              onClick={() => setInput(SAMPLE_JSON)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-[var(--paper-2)] border-2 border-[var(--border-ink)]"
            >
              <Sparkles className="w-3.5 h-3.5" /> Sample
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3 min-h-[380px] flex-1">
          {tab === "raw" && (
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              placeholder="Paste JSON here or open a .json file..."
              className="w-full h-[380px] bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3 font-mono text-xs outline-none resize-y"
            />
          )}
          {tab === "tree" && (
            <div className="h-[380px] overflow-auto bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3">
              {parsed.valid ? (
                <JsonTreeNode value={parsed.data} />
              ) : (
                <div className="text-xs text-[#ff7e6b] font-mono">{parsed.error}</div>
              )}
            </div>
          )}
          {tab === "table" && (
            <div className="h-[380px] overflow-auto bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3">
              {tableRows ? (
                <table className="w-full text-xs border-collapse font-mono">
                  <thead>
                    <tr className="border-b-2 border-[var(--border-ink)] text-left">
                      {tableRows.cols.map((c) => (
                        <th key={c} className="p-2 font-bold">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.rows.map((r, i) => (
                      <tr key={i} className="border-b border-[var(--border-ink)]/40">
                        {tableRows.cols.map((c) => (
                          <td key={c} className="p-2">
                            {typeof r[c] === "object" ? JSON.stringify(r[c]) : String(r[c] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-xs text-[var(--ink-muted)]">
                  Provide a JSON array of objects (e.g. <code>[{`{"id":1}`}]</code>) to view as a table.
                </div>
              )}
            </div>
          )}
          {tab === "schema" && (
            <pre className="h-[380px] overflow-auto bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3 font-mono text-xs">
              {parsed.valid ? JSON.stringify(inferSchema(parsed.data), null, 2) : parsed.error}
            </pre>
          )}
          {tab === "yaml" && (
            <pre className="h-[380px] overflow-auto bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3 font-mono text-xs">
              {parsed.valid ? yaml.dump(parsed.data) : parsed.error}
            </pre>
          )}
          {tab === "csv" && (
            <pre className="h-[380px] overflow-auto bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3 font-mono text-xs">
              {csvOut}
            </pre>
          )}
        </div>
      </div>

      {/* Right Details Sidebar */}
      <div className="lg:col-span-4 space-y-4">
        <div className="brutal-card p-4 space-y-3">
          <div className="mono-label font-bold text-[var(--ink-muted)]">DOCUMENT</div>
          {parsed.valid ? (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 bg-[var(--paper)] border border-[var(--border-ink)]">
                <div className="text-[var(--ink-muted)]">Size</div>
                <div className="font-mono font-bold">{formatBytes(byteSize)}</div>
              </div>
              <div className="p-2 bg-[var(--paper)] border border-[var(--border-ink)]">
                <div className="text-[var(--ink-muted)]">Depth</div>
                <div className="font-mono font-bold">{parsed.stats.maxDepth}</div>
              </div>
              <div className="p-2 bg-[var(--paper)] border border-[var(--border-ink)]">
                <div className="text-[var(--ink-muted)]">Keys</div>
                <div className="font-mono font-bold">{parsed.stats.keys}</div>
              </div>
              <div className="p-2 bg-[var(--paper)] border border-[var(--border-ink)]">
                <div className="text-[var(--ink-muted)]">Objects / Arrays</div>
                <div className="font-mono font-bold">
                  {parsed.stats.objects} / {parsed.stats.arrays}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-[#ff7e6b]/15 border-2 border-[#ff7e6b] text-xs font-mono text-[#ff7e6b]">
              {parsed.error}
            </div>
          )}
        </div>

        <div className="brutal-card p-4 space-y-3">
          <div className="mono-label font-bold text-[var(--ink-muted)]">FORMATTING</div>
          <div className="flex gap-1.5">
            {(["2", "4", "tab"] as const).map((opt) => (
              <button
                key={opt}
                onClick={() => setIndent(opt)}
                className={`flex-1 py-1.5 text-xs font-bold border-2 ${
                  indent === opt
                    ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                    : "bg-[var(--paper)] border-[var(--border-ink)]"
                }`}
              >
                {opt === "tab" ? "Tab" : `${opt} spaces`}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between text-xs font-bold cursor-pointer py-1">
            <span>Sort keys alphabetically</span>
            <input
              type="checkbox"
              checked={sortKeys}
              onChange={(e) => setSortKeys(e.target.checked)}
              className="w-4 h-4 accent-[var(--accent-yellow)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              disabled={!parsed.valid}
              onClick={() => parsed.valid && setInput(parsed.formatted)}
              className="py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-black text-xs uppercase brutal-btn disabled:opacity-40"
            >
              Beautify
            </button>
            <button
              disabled={!parsed.valid}
              onClick={() => parsed.valid && setInput(parsed.minified)}
              className="py-2 bg-[var(--paper)] font-bold text-xs uppercase brutal-btn disabled:opacity-40"
            >
              Minify
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={!parsed.valid}
              onClick={() => parsed.valid && copyOut(parsed.formatted)}
              className="inline-flex items-center justify-center gap-1.5 py-2 bg-[var(--paper-3)] font-bold text-xs brutal-btn disabled:opacity-40"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              disabled={!parsed.valid}
              onClick={() => parsed.valid && downloadText(parsed.formatted, "formatted.json", "application/json")}
              className="inline-flex items-center justify-center gap-1.5 py-2 bg-[var(--paper-3)] font-bold text-xs brutal-btn disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function CsvStudioTool({ onStatus, initialFile, initialText }: ToolProps) {
  const [csv, setCsv] = useState(
    initialText ||
      "name,role,city,score\nAda Lovelace,Engineer,London,98\nAlan Turing,Mathematician,Manchester,99\nGrace Hopper,Compiler Pioneer,New York,97"
  );

  useEffect(() => {
    if (initialFile) initialFile.text().then(setCsv);
  }, [initialFile]);

  const parsed = useMemo(() => {
    const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) return { headers: [] as string[], rows: [] as string[][] };
    const headers = parseCsvLine(lines[0]);
    const rows = lines.slice(1).map(parseCsvLine);
    return { headers, rows };
  }, [csv]);

  useEffect(() => {
    onStatus(`${parsed.rows.length} rows · ${parsed.headers.length} columns`);
  }, [parsed, onStatus]);

  const asJson = useMemo(() => {
    const objs = parsed.rows.map((r) =>
      parsed.headers.reduce<Record<string, string>>((acc, h, idx) => {
        acc[h || `col_${idx + 1}`] = r[idx] ?? "";
        return acc;
      }, {})
    );
    return JSON.stringify(objs, null, 2);
  }, [parsed]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="mono-label font-bold">CSV INPUT</span>
          <div className="flex gap-2">
            <button
              onClick={() => downloadText(asJson, "data.json", "application/json")}
              className="px-3 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
            >
              Export JSON
            </button>
            <button
              onClick={() => navigator.clipboard.writeText(asJson)}
              className="px-3 py-1.5 bg-[var(--paper-3)] font-bold text-xs brutal-btn"
            >
              Copy JSON
            </button>
          </div>
        </div>
        <textarea
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          className="w-full h-40 bg-[var(--paper)] border-2 border-[var(--border-ink)] p-3 font-mono text-xs outline-none"
        />
      </div>

      <div className="brutal-card p-4 overflow-auto">
        <div className="mono-label font-bold mb-2">
          TABLE PREVIEW ({parsed.rows.length} ROWS × {parsed.headers.length} COLS)
        </div>
        <table className="w-full text-xs font-mono border-collapse">
          <thead>
            <tr className="border-b-2 border-[var(--border-ink)] bg-[var(--paper-3)]">
              {parsed.headers.map((h, i) => (
                <th key={i} className="p-2 text-left font-bold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {parsed.rows.map((r, ri) => (
              <tr key={ri} className="border-b border-[var(--border-ink)]/40">
                {parsed.headers.map((_, ci) => (
                  <td key={ci} className="p-2">
                    {r[ci] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function YamlJsonTool({ onStatus, initialFile }: ToolProps) {
  const [mode, setMode] = useState<"yaml2json" | "json2yaml">("yaml2json");
  const [input, setInput] = useState("name: AtoZ Kit\nlocal: true\ntags:\n  - fast\n  - private");

  useEffect(() => {
    if (initialFile) initialFile.text().then(setInput);
  }, [initialFile]);

  const result = useMemo(() => {
    try {
      if (mode === "yaml2json") {
        const obj = yaml.load(input);
        return { ok: true, out: JSON.stringify(obj, null, 2) };
      } else {
        const obj = JSON.parse(input);
        return { ok: true, out: yaml.dump(obj) };
      }
    } catch (e) {
      return { ok: false, out: e instanceof Error ? e.message : "Parse error" };
    }
  }, [input, mode]);

  useEffect(() => {
    onStatus(result.ok ? `Converted (${mode})` : "Syntax error");
  }, [result.ok, mode, onStatus]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          onClick={() => setMode("yaml2json")}
          className={`px-4 py-2 text-xs font-black uppercase border-2 ${
            mode === "yaml2json"
              ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
              : "bg-[var(--paper-2)] border-[var(--border-ink)]"
          }`}
        >
          YAML → JSON
        </button>
        <button
          onClick={() => setMode("json2yaml")}
          className={`px-4 py-2 text-xs font-black uppercase border-2 ${
            mode === "json2yaml"
              ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
              : "bg-[var(--paper-2)] border-[var(--border-ink)]"
          }`}
        >
          JSON → YAML
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="h-80 brutal-card p-3 font-mono text-xs outline-none"
        />
        <pre className="h-80 overflow-auto brutal-card p-3 font-mono text-xs">
          {result.out}
        </pre>
      </div>
    </div>
  );
}

function SqlFormatterTool({ onStatus }: ToolProps) {
  const [sql, setSql] = useState(
    "select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.active = 1 group by u.id, u.name order by orders desc limit 20;"
  );

  const formatted = useMemo(() => {
    const keywords = [
      "SELECT",
      "FROM",
      "WHERE",
      "LEFT JOIN",
      "RIGHT JOIN",
      "INNER JOIN",
      "JOIN",
      "ON",
      "GROUP BY",
      "ORDER BY",
      "HAVING",
      "LIMIT",
      "INSERT INTO",
      "VALUES",
      "UPDATE",
      "SET",
      "DELETE FROM",
      "AND",
      "OR",
    ];
    let out = sql.replace(/\s+/g, " ").trim();
    keywords.forEach((kw) => {
      const re = new RegExp(`\\b${kw}\\b`, "gi");
      out = out.replace(re, `\n${kw}`);
    });
    return out.replace(/^\n/, "").replace(/,\s*/g, ",\n  ");
  }, [sql]);

  useEffect(() => {
    onStatus(`SQL formatted · ${formatted.split("\n").length} lines`);
  }, [formatted, onStatus]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <textarea
        value={sql}
        onChange={(e) => setSql(e.target.value)}
        className="h-72 brutal-card p-3 font-mono text-xs outline-none"
      />
      <div className="brutal-card p-3 flex flex-col">
        <div className="flex justify-between items-center mb-2">
          <span className="mono-label font-bold">FORMATTED SQL</span>
          <button
            onClick={() => navigator.clipboard.writeText(formatted)}
            className="px-2.5 py-1 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] text-xs font-bold brutal-btn"
          >
            Copy
          </button>
        </div>
        <pre className="flex-1 overflow-auto font-mono text-xs bg-[var(--paper)] p-3 border border-[var(--border-ink)]">
          {formatted}
        </pre>
      </div>
    </div>
  );
}

function XmlFormatterTool({ onStatus, initialFile }: ToolProps) {
  const [xml, setXml] = useState('<kit name="AtoZ Kit"><tool id="1">JSON</tool><tool id="2">PDF</tool></kit>');

  useEffect(() => {
    if (initialFile) initialFile.text().then(setXml);
  }, [initialFile]);

  const parsed = useMemo(() => {
    if (typeof window === "undefined") return { valid: true, formatted: xml };
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    const err = doc.querySelector("parsererror");
    if (err) {
      return { valid: false, formatted: err.textContent || "Invalid XML" };
    }
    const reg = /(>)(<)(\/*)/g;
    const lines = xml.replace(reg, "$1\n$2$3").split("\n");
    let pad = 0;
    const pretty = lines
      .map((node) => {
        let indent = 0;
        if (node.match(/.+<\/\w[^>]*>$/)) indent = 0;
        else if (node.match(/^<\/\w/)) {
          if (pad > 0) pad -= 1;
        } else if (node.match(/^<\w([^>]*[^/])?>.*$/)) indent = 1;
        const line = "  ".repeat(pad) + node;
        pad += indent;
        return line;
      })
      .join("\n");
    return { valid: true, formatted: pretty };
  }, [xml]);

  useEffect(() => {
    onStatus(parsed.valid ? "Valid XML" : "XML parse error");
  }, [parsed.valid, onStatus]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <textarea
        value={xml}
        onChange={(e) => setXml(e.target.value)}
        className="h-72 brutal-card p-3 font-mono text-xs outline-none"
      />
      <pre className="h-72 overflow-auto brutal-card p-3 font-mono text-xs">
        {parsed.formatted}
      </pre>
    </div>
  );
}

export function DataToolRenderer(props: ToolProps) {
  switch (props.slug) {
    case "json-formatter":
      return <JsonFormatterTool {...props} />;
    case "csv-studio":
      return <CsvStudioTool {...props} />;
    case "yaml-json":
      return <YamlJsonTool {...props} />;
    case "sql-formatter":
      return <SqlFormatterTool {...props} />;
    case "xml-formatter":
      return <XmlFormatterTool {...props} />;
    default:
      return null;
  }
}
