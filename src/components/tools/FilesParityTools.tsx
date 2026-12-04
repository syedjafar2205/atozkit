"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import JSZip from "jszip";
import { ToolProps } from "./DataTools";
import { FilePickerButton } from "@/components/FilePickerButton";
import { downloadBlob, formatBytes } from "@/lib/fileUtils";

async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function detectMagic(bytes: Uint8Array): string {
  const hex = Array.from(bytes.slice(0, 8))
    .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
    .join(" ");
  if (hex.startsWith("89 50 4E 47")) return "PNG Image (image/png)";
  if (hex.startsWith("FF D8 FF")) return "JPEG Image (image/jpeg)";
  if (hex.startsWith("47 49 46 38")) return "GIF Image (image/gif)";
  if (hex.startsWith("52 49 46 46")) return "RIFF Container (WebP / WAV / AVI)";
  if (hex.startsWith("25 50 44 46")) return "PDF Document (application/pdf)";
  if (hex.startsWith("50 4B 03 04")) return "ZIP / Office OpenXML Archive (application/zip)";
  if (hex.startsWith("1F 8B 08")) return "GZIP Archive (application/gzip)";
  if (hex.startsWith("49 44 33") || hex.startsWith("FF FB")) return "MP3 Audio (audio/mpeg)";
  if (hex.startsWith("7F 45 4C 46")) return "ELF Executable";
  if (hex.startsWith("4D 5A")) return "Windows PE / EXE";
  return `Unknown / Text (${hex.slice(0, 11)})`;
}

// 1. File Type Detector
function FileTypeDetectorTool({ onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [detected, setDetected] = useState("");
  const [hex, setHex] = useState("");

  useEffect(() => {
    if (!file) {
      onStatus("Choose any file to inspect magic bytes");
      return;
    }
    file.slice(0, 16).arrayBuffer().then((buf) => {
      const u8 = new Uint8Array(buf);
      setDetected(detectMagic(u8));
      setHex(Array.from(u8).map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(" "));
      onStatus(`${file.name} → ${detectMagic(u8)}`);
    });
  }, [file, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Choose File" selectedLabel={file?.name || "No file chosen"} onFiles={(l) => setFile(l[0] ?? null)} />
      {file && (
        <div className="space-y-2 text-xs font-mono">
          <div className="p-3 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)]"><strong>Detected Format:</strong> {detected}</div>
          <div className="p-3 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)]"><strong>Browser MIME:</strong> {file.type || "none"}</div>
          <div className="p-3 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)]"><strong>First 16 Bytes:</strong> {hex}</div>
        </div>
      )}
    </div>
  );
}

// 2. File Size Analyzer
function FileSizeAnalyzerTool({ onStatus }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const sorted = useMemo(() => [...files].sort((a, b) => b.size - a.size), [files]);
  const total = useMemo(() => files.reduce((s, f) => s + f.size, 0), [files]);

  useEffect(() => {
    onStatus(`${files.length} files · Total ${formatBytes(total)}`);
  }, [files.length, total, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Choose Files" multiple selectedLabel={`${files.length} file(s)`} onFiles={(l) => setFiles(l)} />
      <div className="space-y-2">
        {sorted.map((f, i) => {
          const pct = total > 0 ? Math.round((f.size / total) * 100) : 0;
          return (
            <div key={i} className="p-2.5 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)] text-xs space-y-1">
              <div className="flex justify-between font-mono">
                <span className="font-bold truncate">{f.name}</span>
                <span>{formatBytes(f.size)} ({pct}%)</span>
              </div>
              <div className="h-1.5 rounded bg-[var(--paper-3)] overflow-hidden">
                <div className="h-full bg-[var(--accent-yellow)]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 3. Batch Rename -> ZIP
function BatchRenameTool({ onStatus }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [prefix, setPrefix] = useState("renamed_");
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");

  const previewNames = useMemo(
    () =>
      files.map((f, i) => {
        const base = find ? f.name.split(find).join(replace) : f.name;
        return `${prefix}${String(i + 1).padStart(2, "0")}_${base}`;
      }),
    [files, prefix, find, replace]
  );

  useEffect(() => {
    onStatus(`${files.length} file(s) ready to rename`);
  }, [files.length, onStatus]);

  const exportZip = async () => {
    const zip = new JSZip();
    for (let i = 0; i < files.length; i++) {
      zip.file(previewNames[i], await files[i].arrayBuffer());
    }
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, "renamed-files.zip");
    onStatus(`Exported ${files.length} renamed files`);
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Choose Files" multiple selectedLabel={`${files.length} file(s)`} onFiles={setFiles} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
        <label>Prefix<input value={prefix} onChange={(e) => setPrefix(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        <label>Find<input value={find} onChange={(e) => setFind(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        <label>Replace<input value={replace} onChange={(e) => setReplace(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
      </div>
      {files.length > 0 && (
        <div className="space-y-1 text-xs font-mono max-h-48 overflow-auto">
          {files.map((f, i) => (
            <div key={i} className="p-2 rounded bg-[var(--paper)] border border-[var(--border-ink)]">
              {f.name} → <strong className="text-[var(--accent-yellow)]">{previewNames[i]}</strong>
            </div>
          ))}
        </div>
      )}
      <button disabled={files.length === 0} onClick={exportZip} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn disabled:opacity-40">
        Download Renamed ZIP
      </button>
    </div>
  );
}

// 4. Duplicate File Finder
function DuplicateFilesTool({ onStatus }: ToolProps) {
  const [groups, setGroups] = useState<{ hash: string; names: string[]; size: number }[]>([]);

  const scan = async (files: File[]) => {
    const map = new Map<string, { names: string[]; size: number }>();
    for (const f of files) {
      const h = await sha256Hex(await f.arrayBuffer());
      const cur = map.get(h) || { names: [], size: f.size };
      cur.names.push(f.name);
      map.set(h, cur);
    }
    const dups = Array.from(map.entries())
      .filter(([, v]) => v.names.length > 1)
      .map(([hash, v]) => ({ hash, ...v }));
    setGroups(dups);
    onStatus(`Scanned ${files.length} files · ${dups.length} duplicate group(s)`);
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Select Files to Scan" multiple onFiles={scan} />
      {groups.length === 0 ? (
        <div className="text-xs text-[var(--ink-muted)]">Select multiple files to detect byte-identical duplicates.</div>
      ) : (
        groups.map((g) => (
          <div key={g.hash} className="p-3 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)] text-xs font-mono space-y-1">
            <div className="font-bold text-[var(--accent-yellow)]">{g.names.length} identical files ({formatBytes(g.size)})</div>
            <div>{g.names.join(", ")}</div>
          </div>
        ))
      )}
    </div>
  );
}

// 5. File Compare
function FileCompareTool({ onStatus }: ToolProps) {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [res, setRes] = useState<{ match: boolean; hashA: string; hashB: string } | null>(null);

  useEffect(() => {
    if (!fileA || !fileB) {
      setRes(null);
      onStatus("Choose two files to compare");
      return;
    }
    Promise.all([fileA.arrayBuffer().then(sha256Hex), fileB.arrayBuffer().then(sha256Hex)]).then(
      ([hashA, hashB]) => {
        const match = hashA === hashB && fileA.size === fileB.size;
        setRes({ match, hashA, hashB });
        onStatus(match ? "Files are byte-identical" : "Files differ");
      }
    );
  }, [fileA, fileB, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FilePickerButton label="Choose File A" selectedLabel={fileA?.name || "None"} onFiles={(l) => setFileA(l[0] ?? null)} />
        <FilePickerButton label="Choose File B" selectedLabel={fileB?.name || "None"} onFiles={(l) => setFileB(l[0] ?? null)} />
      </div>
      {res && (
        <div className="p-4 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)] text-xs font-mono space-y-1">
          <div className={`font-black text-sm ${res.match ? "text-[#34d399]" : "text-[#ff7e6b]"}`}>
            {res.match ? "IDENTICAL (100% MATCH)" : "DIFFERENT"}
          </div>
          <div className="break-all">A: {res.hashA}</div>
          <div className="break-all">B: {res.hashB}</div>
        </div>
      )}
    </div>
  );
}

// 6. Folder Overview
function FolderInspectorTool({ onStatus }: ToolProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);

  const summary = useMemo(() => {
    const extMap = new Map<string, number>();
    let total = 0;
    files.forEach((f) => {
      total += f.size;
      const ext = f.name.includes(".") ? f.name.split(".").pop()!.toLowerCase() : "none";
      extMap.set(ext, (extMap.get(ext) ?? 0) + 1);
    });
    return { total, exts: Array.from(extMap.entries()).sort((a, b) => b[1] - a[1]) };
  }, [files]);

  useEffect(() => {
    onStatus(`${files.length} files · ${formatBytes(summary.total)}`);
  }, [files.length, summary.total, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <input
        ref={inputRef}
        type="file"
        webkitdirectory=""
        multiple
        className="hidden"
        onChange={(e) => setFiles(Array.from(e.target.files || []))}
      />
      <button onClick={() => inputRef.current?.click()} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
        Choose Folder
      </button>
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {summary.exts.map(([ext, count]) => (
            <span key={ext} className="mono-label px-2.5 py-1 rounded bg-[var(--paper)] border border-[var(--border-ink)]">
              .{ext}: {count}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// 7. Archive Browser (with inline text preview)
function ZipBrowserTool({ onStatus, initialFile }: ToolProps) {
  const [entries, setEntries] = useState<{ name: string; obj: JSZip.JSZipObject }[]>([]);
  const [preview, setPreview] = useState("");

  const load = async (f: File) => {
    const zip = await JSZip.loadAsync(await f.arrayBuffer());
    const list = Object.values(zip.files).filter((o) => !o.dir).map((o) => ({ name: o.name, obj: o }));
    setEntries(list);
    onStatus(`${f.name} · ${list.length} files`);
  };

  useEffect(() => {
    if (initialFile) load(initialFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="brutal-card p-4 space-y-3">
        <FilePickerButton label="Choose ZIP" accept=".zip" onFiles={(l) => l[0] && load(l[0])} />
        <div className="space-y-1 max-h-64 overflow-auto">
          {entries.map((e) => (
            <button
              key={e.name}
              onClick={async () => setPreview((await e.obj.async("text")).slice(0, 4000))}
              className="w-full text-left p-2 rounded bg-[var(--paper)] border border-[var(--border-ink)] font-mono text-xs hover:border-[var(--border-strong)] truncate"
            >
              {e.name}
            </button>
          ))}
        </div>
      </div>
      <pre className="brutal-card p-4 h-80 overflow-auto font-mono text-xs">{preview || "Click any file inside the ZIP to preview text."}</pre>
    </div>
  );
}

// 8. Hex Viewer
function HexViewerTool({ onStatus, initialFile }: ToolProps) {
  const [rows, setRows] = useState<string[]>([]);

  const load = async (f: File) => {
    const u8 = new Uint8Array(await f.slice(0, 4096).arrayBuffer());
    const out: string[] = [];
    for (let i = 0; i < u8.length; i += 16) {
      const slice = u8.slice(i, i + 16);
      const off = i.toString(16).padStart(6, "0");
      const hex = Array.from(slice, (b) => b.toString(16).padStart(2, "0")).join(" ").padEnd(47, " ");
      const asc = Array.from(slice, (b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
      out.push(`${off}  ${hex}  |${asc}|`);
    }
    setRows(out);
    onStatus(`${f.name} · showing first ${u8.length} bytes`);
  };

  useEffect(() => {
    if (initialFile) load(initialFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Choose File" onFiles={(l) => l[0] && load(l[0])} />
      <pre className="h-72 overflow-auto bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg p-3 font-mono text-[11px]">
        {rows.join("\n") || "Choose a file to inspect hex bytes."}
      </pre>
    </div>
  );
}

// 9. Contact Sheet Maker
function ContactSheetTool({ onStatus }: ToolProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [cols, setCols] = useState(3);

  useEffect(() => {
    onStatus(`${files.length} image(s) selected`);
  }, [files.length, onStatus]);

  const generate = async () => {
    if (files.length === 0) return;
    const cellW = 320;
    const cellH = 240;
    const rows = Math.ceil(files.length / cols);
    const c = document.createElement("canvas");
    c.width = cols * cellW;
    c.height = rows * cellH;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, c.width, c.height);

    for (let i = 0; i < files.length; i++) {
      const url = URL.createObjectURL(files[i]);
      await new Promise<void>((res) => {
        const img = new Image();
        img.onload = () => {
          const x = (i % cols) * cellW + 8;
          const y = Math.floor(i / cols) * cellH + 8;
          ctx.drawImage(img, x, y, cellW - 16, cellH - 16);
          URL.revokeObjectURL(url);
          res();
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          res();
        };
        img.src = url;
      });
    }
    c.toBlob((b) => b && downloadBlob(b, "contact-sheet.png"), "image/png");
    onStatus(`Exported ${cols}×${rows} contact sheet`);
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Choose Images" accept="image/*" multiple selectedLabel={`${files.length} image(s)`} onFiles={setFiles} />
      <div className="flex items-center gap-4 text-xs font-bold">
        <label className="flex items-center gap-2">
          Columns: <input type="number" min={1} max={6} value={cols} onChange={(e) => setCols(Math.max(1, Math.min(6, Number(e.target.value) || 3)))} className="w-16 p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded" />
        </label>
        <button disabled={files.length === 0} onClick={generate} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold uppercase brutal-btn disabled:opacity-40">
          Generate Contact Sheet PNG
        </button>
      </div>
    </div>
  );
}

// 10. MIME Type Lookup
const MIMES = [
  [".png", "image/png"], [".jpg / .jpeg", "image/jpeg"], [".webp", "image/webp"], [".svg", "image/svg+xml"],
  [".pdf", "application/pdf"], [".json", "application/json"], [".csv", "text/csv"], [".zip", "application/zip"],
  [".mp3", "audio/mpeg"], [".wav", "audio/wav"], [".mp4", "video/mp4"], [".webm", "video/webm"],
  [".html", "text/html"], [".css", "text/css"], [".js", "text/javascript"], [".wasm", "application/wasm"],
];

function MimeLookupTool({ onStatus }: ToolProps) {
  const [q, setQ] = useState("");
  const list = MIMES.filter(([ext, mime]) => ext.includes(q.toLowerCase()) || mime.includes(q.toLowerCase()));
  useEffect(() => {
    onStatus(`${list.length} MIME types`);
  }, [list.length, onStatus]);

  return (
    <div className="space-y-4">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter extension or MIME..." className="w-full px-4 py-2.5 brutal-card font-mono text-sm outline-none" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {list.map(([ext, mime]) => (
          <button key={ext} onClick={() => navigator.clipboard.writeText(mime)} className="brutal-card-sm p-3 flex justify-between font-mono text-xs text-left">
            <span className="font-bold text-[var(--accent-yellow)]">{ext}</span>
            <span>{mime}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// 11. File Hash / Checksum
function FileHashTool({ onStatus, initialFile }: ToolProps) {
  const [hashes, setHashes] = useState<Record<string, string>>({});

  const compute = async (f: File) => {
    const buf = await f.arrayBuffer();
    const out: Record<string, string> = {};
    for (const algo of ["SHA-1", "SHA-256", "SHA-384", "SHA-512"]) {
      const d = await crypto.subtle.digest(algo, buf);
      out[algo] = Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
    }
    setHashes(out);
    onStatus(`Hashed ${f.name} (${formatBytes(f.size)})`);
  };

  useEffect(() => {
    if (initialFile) compute(initialFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Choose File to Hash" onFiles={(l) => l[0] && compute(l[0])} />
      <div className="space-y-2 font-mono text-xs">
        {Object.entries(hashes).map(([algo, hex]) => (
          <div key={algo} className="p-2.5 rounded bg-[var(--paper)] border border-[var(--border-ink)] break-all">
            <strong className="text-[var(--accent-yellow)] mr-2">{algo}:</strong>
            {hex}
          </div>
        ))}
      </div>
    </div>
  );
}

// 12 & 13. AES-256-GCM Encrypt / Decrypt File
async function deriveAesKey(password: string, salt: Uint8Array) {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new Uint8Array(salt), iterations: 100000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function EncryptDecryptFileTool({ slug, onStatus, initialFile }: ToolProps) {
  const isEncrypt = slug === "encrypt-file";
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    onStatus(isEncrypt ? "Choose a file & password to encrypt" : "Choose an .enc file & password to decrypt");
  }, [isEncrypt, onStatus]);

  const run = async () => {
    if (!file || !password) return;
    setErr("");
    try {
      const buf = await file.arrayBuffer();
      if (isEncrypt) {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveAesKey(password, salt);
        const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, buf));
        const out = new Uint8Array(28 + cipher.length);
        out.set(salt, 0);
        out.set(iv, 16);
        out.set(cipher, 28);
        downloadBlob(new Blob([out], { type: "application/octet-stream" }), `${file.name}.enc`);
        onStatus(`Encrypted ${file.name} (${formatBytes(out.length)})`);
      } else {
        const u8 = new Uint8Array(buf);
        const salt = u8.slice(0, 16);
        const iv = u8.slice(16, 28);
        const cipher = u8.slice(28);
        const key = await deriveAesKey(password, salt);
        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
        const outName = file.name.endsWith(".enc") ? file.name.slice(0, -4) : `decrypted-${file.name}`;
        downloadBlob(new Blob([plain]), outName);
        onStatus(`Decrypted ${outName}`);
      }
    } catch {
      setErr("Decryption failed: wrong password or invalid file.");
      onStatus("Operation failed");
    }
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label={isEncrypt ? "Choose File to Encrypt" : "Choose .enc File"} selectedLabel={file?.name || "No file chosen"} onFiles={(l) => setFile(l[0] ?? null)} />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Enter password..."
        className="w-full px-3 py-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg text-sm"
      />
      {err && <div className="text-xs font-mono text-[#ff7e6b]">{err}</div>}
      <button disabled={!file || !password} onClick={run} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn disabled:opacity-40">
        {isEncrypt ? "Encrypt & Download (.enc)" : "Decrypt & Download"}
      </button>
    </div>
  );
}

export function FilesParityRenderer(props: ToolProps) {
  switch (props.slug) {
    case "file-type-detector":
      return <FileTypeDetectorTool {...props} />;
    case "file-size-analyzer":
      return <FileSizeAnalyzerTool {...props} />;
    case "batch-rename":
      return <BatchRenameTool {...props} />;
    case "duplicate-files":
      return <DuplicateFilesTool {...props} />;
    case "file-compare":
      return <FileCompareTool {...props} />;
    case "folder-inspector":
      return <FolderInspectorTool {...props} />;
    case "zip-browser":
      return <ZipBrowserTool {...props} />;
    case "hex-viewer":
      return <HexViewerTool {...props} />;
    case "contact-sheet":
      return <ContactSheetTool {...props} />;
    case "mime-lookup":
      return <MimeLookupTool {...props} />;
    case "file-hash":
      return <FileHashTool {...props} />;
    case "encrypt-file":
    case "decrypt-file":
      return <EncryptDecryptFileTool {...props} />;
    default:
      return null;
  }
}
