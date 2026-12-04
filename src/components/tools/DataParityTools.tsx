"use client";

import React, { useEffect, useMemo, useState } from "react";
import { DataToolRenderer, ToolProps } from "./DataTools";
import { DeveloperToolRenderer } from "./DeveloperTools";
import { downloadText } from "@/lib/fileUtils";

const SAMPLE_CSV = "name,role,score\nAda,Engineer,98\nAlan,Mathematician,99\nAda,Engineer,98\nGrace,Compiler,97\nLinus,Kernel,";
const SAMPLE_JSON_ARR = '[\n  {"id": 1, "name": "Ada", "role": "Engineer"},\n  {"id": 2, "name": "Alan", "role": "Researcher"}\n]';

function splitCsv(csv: string, delim = ","): string[][] {
  return csv.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(delim).map((c) => c.trim()));
}

function flattenObj(obj: unknown, prefix = "", res: Record<string, unknown> = {}): Record<string, unknown> {
  if (obj !== null && typeof obj === "object" && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) {
      flattenObj(v, prefix ? `${prefix}.${k}` : k, res);
    }
  } else {
    res[prefix] = obj;
  }
  return res;
}

function unflattenObj(flat: Record<string, unknown>): Record<string, unknown> {
  const res: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(flat)) {
    const parts = key.split(".");
    let cur = res;
    for (let i = 0; i < parts.length - 1; i++) {
      if (typeof cur[parts[i]] !== "object" || cur[parts[i]] === null) cur[parts[i]] = {};
      cur = cur[parts[i]] as Record<string, unknown>;
    }
    cur[parts[parts.length - 1]] = val;
  }
  return res;
}

function sortDeep(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortDeep);
  if (v !== null && typeof v === "object") {
    return Object.keys(v as Record<string, unknown>).sort().reduce<Record<string, unknown>>((a, k) => {
      a[k] = sortDeep((v as Record<string, unknown>)[k]);
      return a;
    }, {});
  }
  return v;
}

// CSV Tools
function CsvParityTool({ slug, onStatus }: ToolProps) {
  const [csv, setCsv] = useState(slug === "tsv-to-csv" ? "name\trole\tscore\nAda\tEngineer\t98" : SAMPLE_CSV);
  const [delim, setDelim] = useState(";");
  const [table, setTable] = useState("users");
  const [filterQ, setFilterQ] = useState("");
  const [sortAsc, setSortAsc] = useState(true);

  const output = useMemo(() => {
    const rows = splitCsv(csv, slug === "tsv-to-csv" ? "\t" : ",");
    if (rows.length === 0) return "";
    const [head, ...body] = rows;

    switch (slug) {
      case "csv-cleaner": {
        const seen = new Set<string>();
        return rows.filter((r) => {
          const k = r.join(",");
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        }).map((r) => r.join(",")).join("\n");
      }
      case "csv-duplicates": {
        const counts = new Map<string, number>();
        body.forEach((r) => { const k = r.join(","); counts.set(k, (counts.get(k) ?? 0) + 1); });
        const dups = Array.from(counts.entries()).filter(([, c]) => c > 1).map(([k, c]) => `${c}× ${k}`);
        return dups.length ? dups.join("\n") : "No duplicate rows found.";
      }
      case "csv-missing": {
        return head.map((h, i) => `${h}: ${body.filter((r) => !(r[i] ?? "").trim()).length} missing`).join("\n");
      }
      case "csv-split-column": {
        return [
          [...head, `${head[0]}_part2`].join(","),
          ...body.map((r) => {
            const [a, ...rest] = (r[0] || "").split(" ");
            return [a, ...r.slice(1), rest.join(" ")].join(",");
          }),
        ].join("\n");
      }
      case "csv-merge-columns": {
        return [
          [`${head[0]}_${head[1] || "col2"}`, ...head.slice(2)].join(","),
          ...body.map((r) => [`${r[0] || ""} ${r[1] || ""}`.trim(), ...r.slice(2)].join(",")),
        ].join("\n");
      }
      case "csv-sort-filter": {
        const filtered = body.filter((r) => !filterQ || r.join(",").toLowerCase().includes(filterQ.toLowerCase()));
        filtered.sort((a, b) => sortAsc ? (a[0] || "").localeCompare(b[0] || "") : (b[0] || "").localeCompare(a[0] || ""));
        return [head.join(","), ...filtered.map((r) => r.join(","))].join("\n");
      }
      case "csv-to-json":
        return JSON.stringify(body.map((r) => head.reduce<Record<string, string>>((a, h, i) => { a[h] = r[i] ?? ""; return a; }, {})), null, 2);
      case "tsv-to-csv":
        return rows.map((r) => r.join(",")).join("\n");
      case "csv-to-tsv":
        return rows.map((r) => r.join("\t")).join("\n");
      case "csv-delimiter-converter":
        return rows.map((r) => r.join(delim)).join("\n");
      case "csv-validator": {
        const bad = body.map((r, i) => r.length !== head.length ? `Row ${i + 2}: expected ${head.length} cols, got ${r.length}` : null).filter(Boolean);
        return bad.length ? bad.join("\n") : `Valid CSV: ${body.length} rows × ${head.length} columns.`;
      }
      case "csv-formatter":
        return rows.map((r) => r.map((c) => /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join(",")).join("\n");
      case "csv-to-sql":
        return body.map((r) => `INSERT INTO ${table} (${head.join(", ")}) VALUES (${r.map((v) => `'${v.replace(/'/g, "''")}'`).join(", ")});`).join("\n");
      default:
        return csv;
    }
  }, [csv, slug, delim, table, filterQ, sortAsc]);

  useEffect(() => {
    onStatus(`${output.split("\n").length} lines`);
  }, [output, onStatus]);

  return (
    <div className="space-y-4">
      {(slug === "csv-delimiter-converter" || slug === "csv-to-sql" || slug === "csv-sort-filter") && (
        <div className="brutal-card p-3 flex flex-wrap gap-3 items-center text-xs font-bold">
          {slug === "csv-delimiter-converter" && (
            <label>Target Delimiter:
              <select value={delim} onChange={(e) => setDelim(e.target.value)} className="ml-2 p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded">
                <option value=";">Semicolon (;)</option>
                <option value="|">Pipe (|)</option>
                <option value={"\t"}>Tab (\t)</option>
                <option value=",">Comma (,)</option>
              </select>
            </label>
          )}
          {slug === "csv-to-sql" && (
            <label>Table Name: <input value={table} onChange={(e) => setTable(e.target.value)} className="ml-2 p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded font-mono" /></label>
          )}
          {slug === "csv-sort-filter" && (
            <>
              <input value={filterQ} onChange={(e) => setFilterQ(e.target.value)} placeholder="Filter rows..." className="p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded" />
              <button onClick={() => setSortAsc(!sortAsc)} className="px-3 py-1.5 bg-[var(--paper-3)] border border-[var(--border-ink)] rounded">
                Sort {sortAsc ? "A → Z" : "Z → A"}
              </button>
            </>
          )}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={csv} onChange={(e) => setCsv(e.target.value)} className="h-64 brutal-card p-3 font-mono text-xs outline-none" />
        <div className="brutal-card p-3 flex flex-col">
          <div className="flex justify-between items-center mb-2">
            <span className="mono-label font-bold">OUTPUT</span>
            <button onClick={() => navigator.clipboard.writeText(output)} className="px-3 py-1 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] text-xs font-bold brutal-btn">Copy</button>
          </div>
          <textarea readOnly value={output} className="flex-1 bg-[var(--paper)] border border-[var(--border-ink)] p-2 font-mono text-xs outline-none" />
        </div>
      </div>
    </div>
  );
}

// CSV Charts
function CsvChartTool({ onStatus }: ToolProps) {
  const [csv, setCsv] = useState("Category,Tools\nImages,99\nPDF,61\nData,38\nSocial,33\nFiles,17");
  const bars = useMemo(() => {
    const rows = splitCsv(csv).slice(1);
    return rows.map(([label, v]) => ({ label: label || "", val: Number(v) || 0 }));
  }, [csv]);
  const max = Math.max(1, ...bars.map((b) => b.val));

  useEffect(() => {
    onStatus(`${bars.length} chart bars`);
  }, [bars.length, onStatus]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <textarea value={csv} onChange={(e) => setCsv(e.target.value)} className="h-64 brutal-card p-3 font-mono text-xs outline-none" />
      <div className="brutal-card p-4 space-y-2">
        {bars.map((b, i) => (
          <div key={i} className="space-y-1 text-xs font-mono">
            <div className="flex justify-between"><span>{b.label}</span><span className="font-bold">{b.val}</span></div>
            <div className="h-3 rounded bg-[var(--paper)] overflow-hidden">
              <div className="h-full bg-[var(--accent-yellow)]" style={{ width: `${(b.val / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// JSON Parity Tools
function JsonParityTool({ slug, onStatus }: ToolProps) {
  const [input, setInput] = useState(
    slug === "json-to-csv" || slug === "json-to-sql"
      ? SAMPLE_JSON_ARR
      : slug === "json-unflatten"
      ? '{"app.name":"AtoZ Kit","app.local":true}'
      : slug === "json-escape"
      ? 'Hello "AtoZ Kit"\nLine 2'
      : slug === "json-unescape"
      ? 'Hello \\"AtoZ Kit\\"\\nLine 2'
      : '{"b":1,"a":{"z":true,"y":[1,2,3]}}'
  );
  const [pathQuery, setPathQuery] = useState("a.y.0");

  const output = useMemo(() => {
    if (slug === "json-escape") return JSON.stringify(input);
    if (slug === "json-unescape") {
      try {
        const s = input.trim().startsWith('"') ? input.trim() : `"${input.trim()}"`;
        return String(JSON.parse(s));
      } catch {
        return "Invalid escaped string";
      }
    }
    try {
      const obj = JSON.parse(input);
      switch (slug) {
        case "json-validator":
          return "Valid JSON";
        case "json-minifier":
          return JSON.stringify(obj);
        case "json-sort-keys":
          return JSON.stringify(sortDeep(obj), null, 2);
        case "json-flatten":
          return JSON.stringify(flattenObj(obj), null, 2);
        case "json-unflatten":
          return JSON.stringify(unflattenObj(obj), null, 2);
        case "json-path": {
          const parts = pathQuery.split(".").filter(Boolean);
          let cur: unknown = obj;
          for (const p of parts) cur = cur && typeof cur === "object" ? (cur as Record<string, unknown>)[p] : undefined;
          return JSON.stringify(cur, null, 2) ?? "undefined";
        }
        case "json-to-csv": {
          if (!Array.isArray(obj) || obj.length === 0) return "Provide a JSON array of objects.";
          const cols = Object.keys(obj[0]);
          return [cols.join(","), ...obj.map((r) => cols.map((c) => JSON.stringify(r[c] ?? "")).join(","))].join("\n");
        }
        case "json-to-sql": {
          if (!Array.isArray(obj) || obj.length === 0) return "Provide a JSON array of objects.";
          const cols = Object.keys(obj[0]);
          return obj.map((r) => `INSERT INTO data (${cols.join(", ")}) VALUES (${cols.map((c) => `'${String(r[c] ?? "").replace(/'/g, "''")}'`).join(", ")});`).join("\n");
        }
        case "json-schema":
          return JSON.stringify({ $schema: "https://json-schema.org/draft/2020-12/schema", type: Array.isArray(obj) ? "array" : typeof obj }, null, 2);
        default:
          return JSON.stringify(obj, null, 2);
      }
    } catch (e) {
      return `Invalid JSON: ${e instanceof Error ? e.message : "parse error"}`;
    }
  }, [input, slug, pathQuery]);

  useEffect(() => {
    onStatus(`${output.length} chars`);
  }, [output.length, onStatus]);

  return (
    <div className="space-y-4">
      {slug === "json-path" && (
        <input value={pathQuery} onChange={(e) => setPathQuery(e.target.value)} placeholder="Dot path (e.g. a.y.0)..." className="w-full p-2.5 brutal-card font-mono text-sm outline-none" />
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} className="h-64 brutal-card p-3 font-mono text-xs outline-none" />
        <div className="brutal-card p-3 flex flex-col">
          <div className="flex justify-between items-center mb-2">
            <span className="mono-label font-bold">OUTPUT</span>
            <button onClick={() => navigator.clipboard.writeText(output)} className="px-3 py-1 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] text-xs font-bold brutal-btn">Copy</button>
          </div>
          <textarea readOnly value={output} className="flex-1 bg-[var(--paper)] border border-[var(--border-ink)] p-2 font-mono text-xs outline-none" />
        </div>
      </div>
    </div>
  );
}

// Statistics / StdDev / Percentile
function StatsParityTool({ slug, onStatus }: ToolProps) {
  const [raw, setRaw] = useState("12, 15, 18, 22, 22, 27, 34, 41, 55");
  const nums = useMemo(
    () => raw.split(/[\s,;]+/).map(Number).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b),
    [raw]
  );

  const stats = useMemo(() => {
    if (nums.length === 0) return [];
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / nums.length;
    const mid = Math.floor(nums.length / 2);
    const median = nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
    const variance = nums.reduce((s, n) => s + Math.pow(n - mean, 2), 0) / nums.length;
    const pct = (p: number) => nums[Math.min(nums.length - 1, Math.floor((p / 100) * nums.length))];

    if (slug === "standard-deviation") {
      const sampleVar = nums.length > 1 ? nums.reduce((s, n) => s + Math.pow(n - mean, 2), 0) / (nums.length - 1) : 0;
      return [["Population σ", Math.sqrt(variance).toFixed(4)], ["Sample s", Math.sqrt(sampleVar).toFixed(4)], ["Variance", variance.toFixed(4)]];
    }
    if (slug === "percentile-calculator") {
      return [["P25", pct(25)], ["P50 (Median)", pct(50)], ["P75", pct(75)], ["P90", pct(90)], ["P95", pct(95)], ["P99", pct(99)]];
    }
    return [["Count", nums.length], ["Sum", sum], ["Mean", mean.toFixed(2)], ["Median", median], ["Min", nums[0]], ["Max", nums[nums.length - 1]]];
  }, [nums, slug]);

  useEffect(() => {
    onStatus(`${nums.length} numbers analyzed`);
  }, [nums.length, onStatus]);

  return (
    <div className="space-y-4">
      <textarea value={raw} onChange={(e) => setRaw(e.target.value)} className="w-full h-24 brutal-card p-3 font-mono text-sm outline-none" />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map(([k, v]) => (
          <div key={String(k)} className="brutal-card-sm p-3">
            <div className="mono-label text-[var(--ink-muted)]">{k}</div>
            <div className="font-mono font-black text-xl text-[var(--accent-yellow)]">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Mock Data & Mock CSV
function MockDataTool({ slug, onStatus }: ToolProps) {
  const [rows, setRows] = useState(5);
  const data = useMemo(() => {
    const names = ["Ada Lovelace", "Alan Turing", "Grace Hopper", "Linus Torvalds", "Margaret Hamilton"];
    return Array.from({ length: rows }, (_, i) => ({
      id: i + 1,
      name: names[i % names.length],
      email: `user${i + 1}@example.com`,
      active: i % 2 === 0,
    }));
  }, [rows]);

  const out = slug === "mock-csv"
    ? ["id,name,email,active", ...data.map((d) => `${d.id},${d.name},${d.email},${d.active}`)].join("\n")
    : JSON.stringify(data, null, 2);

  useEffect(() => {
    onStatus(`Generated ${rows} mock rows`);
  }, [rows, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 flex items-center gap-4 text-xs font-bold">
        <label>Rows: <input type="number" min={1} max={100} value={rows} onChange={(e) => setRows(Math.max(1, Math.min(100, Number(e.target.value) || 5)))} className="ml-2 w-20 p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded" /></label>
        <button onClick={() => navigator.clipboard.writeText(out)} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold brutal-btn">Copy</button>
        <button onClick={() => downloadText(out, slug === "mock-csv" ? "mock.csv" : "mock.json")} className="px-4 py-2 bg-[var(--paper-3)] font-bold brutal-btn">Download</button>
      </div>
      <pre className="brutal-card p-4 max-h-72 overflow-auto font-mono text-xs">{out}</pre>
    </div>
  );
}

export function DataParityRenderer(props: ToolProps) {
  if (props.slug === "json-studio" || props.slug === "json-viewer") {
    return <DataToolRenderer {...props} slug="json-formatter" />;
  }
  if (props.slug === "json-to-typescript") {
    return <DeveloperToolRenderer {...props} slug="json-to-ts" />;
  }
  switch (props.slug) {
    case "csv-cleaner":
    case "csv-duplicates":
    case "csv-missing":
    case "csv-split-column":
    case "csv-merge-columns":
    case "csv-sort-filter":
    case "csv-to-json":
    case "tsv-to-csv":
    case "csv-to-tsv":
    case "csv-delimiter-converter":
    case "csv-validator":
    case "csv-formatter":
    case "csv-to-sql":
      return <CsvParityTool {...props} />;
    case "csv-chart":
      return <CsvChartTool {...props} />;
    case "json-to-csv":
    case "json-validator":
    case "json-schema":
    case "json-minifier":
    case "json-sort-keys":
    case "json-flatten":
    case "json-unflatten":
    case "json-escape":
    case "json-unescape":
    case "json-path":
    case "json-to-sql":
      return <JsonParityTool {...props} />;
    case "statistics-calculator":
    case "standard-deviation":
    case "percentile-calculator":
      return <StatsParityTool {...props} />;
    case "mock-data-generator":
    case "mock-csv":
      return <MockDataTool {...props} />;
    default:
      return null;
  }
}
