"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { ToolProps } from "./DataTools";
import yaml from "js-yaml";
import { Copy, Play } from "lucide-react";

const DEV_KIND: Record<string, "encode" | "urlhttp" | "code" | "net" | "ref" | "playground"> = {
  "base64-decode": "encode",
  "url-decoder": "encode",
  "html-entities": "encode",
  "html-decode": "encode",
  "hex-encoder": "encode",
  "hex-decoder": "encode",
  "binary-converter": "encode",
  "ascii-converter": "encode",
  "octal-converter": "encode",
  "unicode-converter": "encode",
  "code-point-converter": "encode",
  "base32-encoder": "encode",
  "rot13": "encode",
  "regex-escape": "encode",
  "regex-splitter": "encode",
  "regex-match-extractor": "encode",
  "url-parser": "urlhttp",
  "utm-cleaner": "urlhttp",
  "query-string-builder": "urlhttp",
  "query-string-parser": "urlhttp",
  "http-client": "urlhttp",
  "curl-converter": "urlhttp",
  "curl-generator": "urlhttp",
  "fetch-generator": "urlhttp",
  "axios-generator": "urlhttp",
  "httpie-generator": "urlhttp",
  "github-url-parser": "urlhttp",
  "sql-minifier": "code",
  "yaml-formatter": "code",
  "xml-validator": "code",
  "html-formatter": "code",
  "html-minifier": "code",
  "css-minifier": "code",
  "sql-insert-generator": "code",
  "sql-in-clause": "code",
  "mock-json": "code",
  "nanoid-generator": "code",
  "conventional-commit": "code",
  "git-branch-name": "code",
  "gitignore-generator": "code",
  "subnet-calculator": "net",
  "cidr-splitter": "net",
  "ip-range-to-cidr": "net",
  "ipv6-calculator": "net",
  "ip-converter": "net",
  "chmod-calculator": "net",
  "semver-calculator": "net",
  "semver-parser": "net",
  "cron-helper": "net",
  "regex-library": "ref",
  "http-headers-reference": "ref",
  "git-commands": "ref",
  "ascii-table": "ref",
  "user-agent": "ref",
  "browser-info": "ref",
  "keyboard-tester": "ref",
  "html-playground": "playground",
  "javascript-playground": "playground",
};

function EncodeTool({ slug, onStatus, initialText }: ToolProps) {
  const [input, setInput] = useState(
    initialText || (slug === "base64-decode" ? "SGVsbG8gQXRvWiBLaXQ=" : slug === "url-decoder" ? "https%3A%2F%2Fatozkit.app%2F%3Fq%3Dhello" : "Hello AtoZ Kit!")
  );
  const [pattern, setPattern] = useState("[a-zA-Z0-9]+");

  const output = useMemo(() => {
    try {
      switch (slug) {
        case "base64-decode":
          return decodeURIComponent(escape(atob(input.trim())));
        case "url-decoder":
          return decodeURIComponent(input);
        case "html-entities":
          return input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
        case "html-decode":
          return input.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
        case "hex-encoder":
          return [...new TextEncoder().encode(input)].map((b) => b.toString(16).padStart(2, "0")).join(" ");
        case "hex-decoder": {
          const bytes = input.trim().split(/\s+/).map((h) => parseInt(h, 16)).filter((n) => !isNaN(n));
          return new TextDecoder().decode(new Uint8Array(bytes));
        }
        case "binary-converter":
          return [...new TextEncoder().encode(input)].map((b) => b.toString(2).padStart(8, "0")).join(" ");
        case "ascii-converter":
          return [...input].map((c) => c.charCodeAt(0)).join(" ");
        case "octal-converter":
          return [...new TextEncoder().encode(input)].map((b) => b.toString(8).padStart(3, "0")).join(" ");
        case "unicode-converter":
          return [...input].map((c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`).join("");
        case "code-point-converter":
          return [...input].map((c) => `U+${(c.codePointAt(0) || 0).toString(16).toUpperCase().padStart(4, "0")}`).join(" ");
        case "base32-encoder": {
          const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
          const bytes = new TextEncoder().encode(input);
          let bits = 0, val = 0, res = "";
          for (const b of bytes) {
            val = (val << 8) | b;
            bits += 8;
            while (bits >= 5) { res += alpha[(val >>> (bits - 5)) & 31]; bits -= 5; }
          }
          if (bits > 0) res += alpha[(val << (5 - bits)) & 31];
          while (res.length % 8 !== 0) res += "=";
          return res;
        }
        case "rot13":
          return input.replace(/[a-zA-Z]/g, (c) => String.fromCharCode((c <= "Z" ? 90 : 122) >= c.charCodeAt(0) + 13 ? c.charCodeAt(0) + 13 : c.charCodeAt(0) - 13));
        case "regex-escape":
          return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        case "regex-splitter":
          return input.split(new RegExp(pattern)).join("\n");
        case "regex-match-extractor":
          return (input.match(new RegExp(pattern, "g")) || []).join("\n");
        default:
          return input;
      }
    } catch (e) {
      return `Error: ${e instanceof Error ? e.message : "invalid input"}`;
    }
  }, [input, slug, pattern]);

  return (
    <div className="space-y-4">
      {(slug === "regex-splitter" || slug === "regex-match-extractor") && (
        <input value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder="Regex pattern…" className="w-full max-w-md px-3 py-2 rounded-lg border border-border bg-surface font-mono text-sm" />
      )}
      <div className="grid md:grid-cols-2 gap-4">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={8} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
        <textarea value={output} readOnly rows={8} className="w-full p-3 rounded-xl border border-border bg-surface-2 font-mono text-xs" />
      </div>
      <button type="button" onClick={() => { navigator.clipboard.writeText(output); onStatus("Copied output"); }} className="btn-primary flex items-center gap-2">
        <Copy className="w-4 h-4" /> Copy Output
      </button>
    </div>
  );
}

function UrlHttpTool({ slug, onStatus }: ToolProps) {
  const [urlStr, setUrlStr] = useState("https://github.com/syedjafar2205/atozkit?utm_source=demo&tab=tools");
  const [curlRaw, setCurlRaw] = useState('curl -X POST "https://api.example.com/v1/items" -H "Authorization: Bearer token" -H "Content-Type: application/json" -d \'{"name":"AtoZ"}\'');
  const [method, setMethod] = useState("GET");
  const [resp, setResp] = useState("");

  const computed = useMemo(() => {
    if (slug === "curl-converter") {
      const mMatch = curlRaw.match(/(?:-X|--request)\s+([A-Z]+)/i);
      const uMatch = curlRaw.match(/https?:\/\/[^\s'"]+/);
      const headers = [...curlRaw.matchAll(/(?:-H|--header)\s+['"]([^'"]+)['"]/g)].map((h) => h[1]);
      const dMatch = curlRaw.match(/(?:-d|--data|--data-raw)\s+['"]([^'"]+)['"]/);
      const m = (mMatch?.[1] || (dMatch ? "POST" : "GET")).toUpperCase();
      const target = uMatch?.[0] || "https://api.example.com";
      const hdrObj = Object.fromEntries(headers.map((h) => { const idx = h.indexOf(":"); return idx > -1 ? [h.slice(0, idx).trim(), h.slice(idx + 1).trim()] : [h, ""]; }));
      const fetchSnippet = `// fetch()\nconst res = await fetch("${target}", {\n  method: "${m}",${headers.length ? `\n  headers: ${JSON.stringify(hdrObj, null, 4)},` : ""}${dMatch ? `\n  body: ${JSON.stringify(dMatch[1])},` : ""}\n});\nconst data = await res.json();`;
      const pySnippet = `# Python requests\nimport requests\nres = requests.${m.toLowerCase()}("${target}"${headers.length ? `, headers=${JSON.stringify(hdrObj)}` : ""}${dMatch ? `, data=${JSON.stringify(dMatch[1])}` : ""})`;
      return `${fetchSnippet}\n\n${pySnippet}`;
    }
    try {
      const u = new URL(urlStr.startsWith("http") ? urlStr : `https://${urlStr}`);
      if (slug === "utm-cleaner") {
        const clean = new URL(u.toString());
        ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid"].forEach((k) => clean.searchParams.delete(k));
        return clean.toString();
      }
      if (slug === "query-string-parser" || slug === "query-string-builder") {
        return JSON.stringify(Object.fromEntries(u.searchParams.entries()), null, 2);
      }
      if (slug === "github-url-parser") {
        const parts = u.pathname.split("/").filter(Boolean);
        return JSON.stringify({ host: u.hostname, owner: parts[0] || "", repo: parts[1] || "", rest: parts.slice(2).join("/") }, null, 2);
      }
      if (slug === "curl-generator") {
        return `curl -X ${method} "${u.toString()}" \\\n  -H "Accept: application/json"`;
      }
      if (slug === "fetch-generator") {
        return `const res = await fetch("${u.toString()}", {\n  method: "${method}",\n  headers: { "Accept": "application/json" }\n});\nconst data = await res.json();`;
      }
      if (slug === "axios-generator") {
        return `const { data } = await axios.${method.toLowerCase()}("${u.toString()}");`;
      }
      if (slug === "httpie-generator") {
        return `http ${method} "${u.toString()}" Accept:application/json`;
      }
      return JSON.stringify({ protocol: u.protocol, host: u.host, pathname: u.pathname, search: u.search, hash: u.hash, params: Object.fromEntries(u.searchParams.entries()) }, null, 2);
    } catch {
      return "Invalid URL";
    }
  }, [urlStr, slug, method]);

  const sendLive = async () => {
    try {
      const r = await fetch(urlStr, { method });
      const txt = await r.text();
      setResp(`HTTP ${r.status} ${r.statusText}\n\n${txt.slice(0, 4000)}`);
      onStatus(`HTTP ${r.status}`);
    } catch (e) {
      setResp(`CORS / Network error: ${e instanceof Error ? e.message : "blocked"}`);
    }
  };

  return (
    <div className="space-y-4">
      {slug === "curl-converter" ? (
        <textarea value={curlRaw} onChange={(e) => setCurlRaw(e.target.value)} rows={4} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" placeholder="Paste curl command…" />
      ) : (
        <div className="flex flex-wrap gap-2">
          <select value={method} onChange={(e) => setMethod(e.target.value)} className="px-3 py-2 rounded-lg border border-border bg-surface text-sm">
            <option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option>
          </select>
          <input value={urlStr} onChange={(e) => setUrlStr(e.target.value)} className="flex-1 min-w-[240px] px-3 py-2 rounded-lg border border-border bg-surface font-mono text-sm" />
          {slug === "http-client" && <button type="button" onClick={sendLive} className="btn-primary">Send Request</button>}
        </div>
      )}
      <pre className="p-4 rounded-xl border border-border bg-surface-2 font-mono text-xs overflow-auto">{slug === "http-client" && resp ? resp : computed}</pre>
    </div>
  );
}

function CodeGenTool({ slug, onStatus }: ToolProps) {
  const [input, setInput] = useState(
    slug === "yaml-formatter"
      ? "name: AtoZ Kit\nversion: 2.0\ntools: [images, pdf, developer]"
      : slug === "xml-validator" || slug === "html-formatter" || slug === "html-minifier"
      ? "<div><h1>AtoZ Kit</h1><p>Client-side tools</p></div>"
      : slug === "css-minifier"
      ? "body {\n  margin: 0;\n  color: #111;\n}"
      : slug === "sql-minifier"
      ? "SELECT id, name\nFROM tools\nWHERE active = 1;"
      : "alpha\nbeta\ngamma"
  );
  const [nanoId, setNanoId] = useState("");

  useEffect(() => {
    if (slug === "nanoid-generator") {
      const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
      const arr = new Uint8Array(21);
      crypto.getRandomValues(arr);
      setNanoId([...arr].map((b) => chars[b % chars.length]).join(""));
    }
  }, [slug]);

  const output = useMemo(() => {
    try {
      switch (slug) {
        case "sql-minifier":
          return input.replace(/\s+/g, " ").trim();
        case "yaml-formatter":
          return yaml.dump(yaml.load(input), { indent: 2 });
        case "xml-validator": {
          const doc = new DOMParser().parseFromString(input, "application/xml");
          const err = doc.querySelector("parsererror");
          return err ? `Invalid XML: ${err.textContent}` : "Valid XML document!";
        }
        case "html-minifier":
        case "css-minifier":
          return input.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{}:;,>])\s*/g, "$1").trim();
        case "html-formatter":
          return input.replace(/></g, ">\n<");
        case "sql-in-clause":
          return `IN (${input.split(/\r?\n/).filter(Boolean).map((v) => `'${v.replace(/'/g, "''")}'`).join(", ")})`;
        case "sql-insert-generator":
          return input.split(/\r?\n/).filter(Boolean).map((v, i) => `INSERT INTO items (id, value) VALUES (${i + 1}, '${v.replace(/'/g, "''")}');`).join("\n");
        case "mock-json":
          return JSON.stringify(Array.from({ length: 5 }, (_, i) => ({ id: i + 1, name: `User ${i + 1}`, email: `user${i + 1}@example.com`, active: i % 2 === 0 })), null, 2);
        case "conventional-commit":
          return `feat(core): ${input.split(/\r?\n/)[0] || "add new feature"}`;
        case "git-branch-name":
          return `feat/${input.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
        case "gitignore-generator":
          return "node_modules/\n.next/\ndist/\n.env*.local\n*.log\n.DS_Store";
        default:
          return nanoId || input;
      }
    } catch (e) {
      return `Error: ${e instanceof Error ? e.message : "invalid"}`;
    }
  }, [input, slug, nanoId]);

  return (
    <div className="space-y-4">
      {slug !== "nanoid-generator" && slug !== "gitignore-generator" && slug !== "mock-json" && (
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={6} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
      )}
      <pre className="p-4 rounded-xl border border-border bg-surface-2 font-mono text-xs overflow-auto">{output}</pre>
      <div className="flex gap-2">
        {slug === "nanoid-generator" && (
          <button type="button" onClick={() => {
            const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
            const arr = new Uint8Array(21);
            crypto.getRandomValues(arr);
            setNanoId([...arr].map((b) => chars[b % chars.length]).join(""));
          }} className="btn-secondary">Regenerate</button>
        )}
        <button type="button" onClick={() => { navigator.clipboard.writeText(output); onStatus("Copied"); }} className="btn-primary flex items-center gap-2"><Copy className="w-4 h-4" /> Copy</button>
      </div>
    </div>
  );
}

function NetworkAndSysTool({ slug }: ToolProps) {
  const [ipCidr, setIpCidr] = useState("192.168.1.10/24");
  const [octal, setOctal] = useState("755");
  const [semver, setSemver] = useState("1.4.2-beta.1");
  const [cron, setCron] = useState("*/15 * * * *");

  if (slug === "chmod-calculator") {
    const parseOct = (d: string) => {
      const n = parseInt(d, 10) || 0;
      return `${n & 4 ? "r" : "-"}${n & 2 ? "w" : "-"}${n & 1 ? "x" : "-"}`;
    };
    const sym = octal.padStart(3, "0").slice(0, 3).split("").map(parseOct).join("");
    return (
      <div className="space-y-4">
        <input value={octal} onChange={(e) => setOctal(e.target.value.replace(/[^0-7]/g, "").slice(0, 3))} className="px-3 py-2 rounded-lg border border-border bg-surface font-mono text-lg w-32" />
        <div className="p-4 rounded-xl border border-border bg-surface-2 font-mono text-lg font-bold">Symbolic: -{sym} · Command: chmod {octal || "000"} file</div>
      </div>
    );
  }

  if (slug === "semver-calculator" || slug === "semver-parser") {
    const m = semver.match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
    return (
      <div className="space-y-4">
        <input value={semver} onChange={(e) => setSemver(e.target.value)} className="px-3 py-2 rounded-lg border border-border bg-surface font-mono text-sm max-w-sm" />
        <div className="grid sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Major</div><div className="font-mono font-bold">{m?.[1] ?? "-"}</div></div>
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Minor</div><div className="font-mono font-bold">{m?.[2] ?? "-"}</div></div>
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Patch</div><div className="font-mono font-bold">{m?.[3] ?? "-"}</div></div>
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Prerelease</div><div className="font-mono font-bold">{m?.[4] ?? "none"}</div></div>
        </div>
      </div>
    );
  }

  if (slug === "cron-helper") {
    const parts = cron.trim().split(/\s+/);
    const labels = ["Minute", "Hour", "Day of Month", "Month", "Day of Week"];
    return (
      <div className="space-y-4">
        <input value={cron} onChange={(e) => setCron(e.target.value)} className="px-3 py-2 rounded-lg border border-border bg-surface font-mono text-sm max-w-sm" />
        <div className="grid sm:grid-cols-5 gap-2">
          {labels.map((l, i) => (
            <div key={l} className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">{l}</div><div className="font-mono font-bold">{parts[i] || "*"}</div></div>
          ))}
        </div>
      </div>
    );
  }

  const [ipPart, maskStr] = ipCidr.split("/");
  const prefix = Math.min(32, Math.max(0, Number(maskStr ?? 24)));
  const octets = (ipPart || "192.168.1.1").split(".").map((n) => Math.min(255, Math.max(0, Number(n) || 0)));
  const ipNum = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const net = (ipNum & mask) >>> 0;
  const bcast = (net | (~mask >>> 0)) >>> 0;
  const fmtIp = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
  const hosts = prefix >= 31 ? Math.pow(2, 32 - prefix) : Math.pow(2, 32 - prefix) - 2;

  return (
    <div className="space-y-4">
      <input value={ipCidr} onChange={(e) => setIpCidr(e.target.value)} className="px-3 py-2 rounded-lg border border-border bg-surface font-mono text-sm max-w-sm" />
      <div className="grid sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Network</div><div className="font-mono font-bold">{fmtIp(net)}</div></div>
        <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Broadcast</div><div className="font-mono font-bold">{fmtIp(bcast)}</div></div>
        <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Subnet Mask</div><div className="font-mono font-bold">{fmtIp(mask)}</div></div>
        <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Usable Hosts</div><div className="font-mono font-bold">{hosts.toLocaleString()}</div></div>
      </div>
    </div>
  );
}

function ReferenceAndInspectTool({ slug }: ToolProps) {
  const [lastKey, setLastKey] = useState("Press any key…");
  useEffect(() => {
    if (slug !== "keyboard-tester") return;
    const fn = (e: KeyboardEvent) => setLastKey(`key="${e.key}" · code="${e.code}" · keyCode=${e.keyCode}`);
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [slug]);

  if (slug === "keyboard-tester") {
    return <div className="p-6 rounded-xl border border-border bg-surface-2 font-mono text-lg font-bold text-center">{lastKey}</div>;
  }

  if (slug === "user-agent" || slug === "browser-info") {
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const lang = typeof navigator !== "undefined" ? navigator.language : "";
    const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency : 0;
    return (
      <div className="space-y-3 font-mono text-xs">
        <div className="p-4 rounded-xl border border-border bg-surface-2 break-all">{ua}</div>
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl border border-border bg-surface-2">Language: {lang}</div>
          <div className="p-3 rounded-xl border border-border bg-surface-2">CPU Cores: {cores}</div>
          <div className="p-3 rounded-xl border border-border bg-surface-2">Online: {typeof navigator !== "undefined" && navigator.onLine ? "Yes" : "No"}</div>
        </div>
      </div>
    );
  }

  const tables: Record<string, [string, string][]> = {
    "regex-library": [["Email", "^[\\w.-]+@[\\w.-]+\\.[a-zA-Z]{2,}$"], ["URL", "https?:\\/\\/[^\\s]+"], ["UUID v4", "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$"], ["IPv4", "^(?:\\d{1,3}\\.){3}\\d{1,3}$"], ["Hex Color", "^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$"]],
    "git-commands": [["git status", "Show working tree status"], ["git switch -c feat/x", "Create & switch branch"], ["git rebase -i HEAD~3", "Interactive rebase last 3 commits"], ["git stash pop", "Re-apply stashed changes"], ["git cherry-pick <sha>", "Apply single commit"]],
    "http-headers-reference": [["Content-Type", "Media type of request/response body"], ["Authorization", "Bearer token or Basic credentials"], ["Cache-Control", "Directives for browser/CDN caching"], ["Access-Control-Allow-Origin", "CORS origin allowlist"], ["Strict-Transport-Security", "Enforce HTTPS connections"]],
    "ascii-table": Array.from({ length: 16 }, (_, i) => [`DEC ${65 + i} (0x${(65 + i).toString(16).toUpperCase()})`, `Char '${String.fromCharCode(65 + i)}'`]),
  };
  const rows = tables[slug] || tables["regex-library"];
  return (
    <div className="space-y-2">
      {rows.map(([k, v]) => (
        <div key={k} className="p-3 rounded-xl border border-border bg-surface-2 flex flex-wrap justify-between gap-2 font-mono text-xs">
          <span className="font-bold">{k}</span>
          <span className="text-muted">{v}</span>
        </div>
      ))}
    </div>
  );
}

function PlaygroundTool({ slug, onStatus }: ToolProps) {
  const [code, setCode] = useState(
    slug === "javascript-playground"
      ? "const nums = [1, 2, 3, 4, 5];\nconsole.log('Sum:', nums.reduce((a, b) => a + b, 0));"
      : "<style>h1{color:#38bdf8;font-family:system-ui}</style>\n<h1>Hello AtoZ Kit</h1>\n<p>Live HTML/CSS preview</p>"
  );
  const [logs, setLogs] = useState<string[]>([]);

  const runJs = () => {
    const out: string[] = [];
    const orig = console.log;
    console.log = (...args) => out.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
    try {
      Function(code)();
    } catch (e) {
      out.push(`Error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      console.log = orig;
    }
    setLogs(out);
    onStatus("Executed JS locally");
  };

  if (slug === "javascript-playground") {
    return (
      <div className="space-y-4">
        <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={8} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
        <button type="button" onClick={runJs} className="btn-primary flex items-center gap-2"><Play className="w-4 h-4" /> Run JavaScript</button>
        <pre className="p-4 rounded-xl border border-border bg-black text-emerald-400 font-mono text-xs min-h-[80px]">{logs.join("\n") || "// Console output appears here"}</pre>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 gap-4">
      <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={10} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-xs" />
      <iframe srcDoc={code} sandbox="" title="HTML Preview" className="w-full h-72 rounded-xl border border-border bg-white" />
    </div>
  );
}

export function DeveloperParityRenderer(props: ToolProps) {
  const kind = DEV_KIND[props.slug];
  if (!kind) return null;
  if (kind === "encode") return <EncodeTool {...props} />;
  if (kind === "urlhttp") return <UrlHttpTool {...props} />;
  if (kind === "code") return <CodeGenTool {...props} />;
  if (kind === "net") return <NetworkAndSysTool {...props} />;
  if (kind === "ref") return <ReferenceAndInspectTool {...props} />;
  return <PlaygroundTool {...props} />;
}
