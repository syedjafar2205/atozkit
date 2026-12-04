"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument, degrees, rgb, StandardFonts } from "pdf-lib";
import { ToolProps } from "./DataTools";
import { FilePickerButton } from "@/components/FilePickerButton";
import { downloadBlob, formatBytes } from "@/lib/fileUtils";

// 1. Random Generators (random-string, secret-generator, random-hex, random-base64, pin-generator)
function RandomSecretTool({ slug, onStatus }: ToolProps) {
  const [len, setLen] = useState(slug === "pin-generator" ? 6 : 32);
  const [prefix, setPrefix] = useState("sk_live_");
  const [val, setVal] = useState("");

  const gen = () => {
    const arr = new Uint8Array(Math.max(4, len));
    crypto.getRandomValues(arr);
    let out = "";
    if (slug === "pin-generator") {
      out = Array.from(arr.slice(0, len), (b) => String(b % 10)).join("");
    } else if (slug === "random-hex") {
      out = Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
    } else if (slug === "random-base64") {
      let bin = "";
      arr.forEach((b) => (bin += String.fromCharCode(b)));
      out = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } else {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
      const body = Array.from(arr, (b) => chars[b % chars.length]).join("");
      out = slug === "secret-generator" ? `${prefix}${body}` : body;
    }
    setVal(out);
    onStatus(`Generated ${out.length}-char secret`);
  };

  useEffect(() => {
    gen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [len, prefix, slug]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="font-mono text-base font-black break-all">{val}</div>
        <div className="flex gap-2">
          <button onClick={gen} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn">New</button>
          <button onClick={() => navigator.clipboard.writeText(val)} className="px-4 py-2 bg-[var(--paper-3)] font-bold text-xs brutal-btn">Copy</button>
        </div>
      </div>
      <div className="brutal-card p-4 flex flex-wrap gap-4 text-xs font-bold">
        <label className="flex items-center gap-2">Length ({len}): <input type="range" min={4} max={64} value={len} onChange={(e) => setLen(Number(e.target.value))} /></label>
        {slug === "secret-generator" && (
          <label className="flex items-center gap-2">Prefix: <input value={prefix} onChange={(e) => setPrefix(e.target.value)} className="p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded font-mono" /></label>
        )}
      </div>
    </div>
  );
}

// 2. Encrypt / Decrypt Text (AES-256-GCM)
async function deriveTextKey(password: string, salt: Uint8Array) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: new Uint8Array(salt), iterations: 100000, hash: "SHA-256" },
    key,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function TextCipherTool({ slug, onStatus }: ToolProps) {
  const isEncrypt = slug === "encrypt-text";
  const [input, setInput] = useState(isEncrypt ? "Secret local message" : "");
  const [password, setPassword] = useState("strong-pass");
  const [output, setOutput] = useState("");

  const run = async () => {
    try {
      if (isEncrypt) {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveTextKey(password, salt);
        const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(input)));
        const out = new Uint8Array(28 + cipher.length);
        out.set(salt, 0);
        out.set(iv, 16);
        out.set(cipher, 28);
        let bin = "";
        out.forEach((b) => (bin += String.fromCharCode(b)));
        setOutput(btoa(bin));
        onStatus("Encrypted with AES-256-GCM");
      } else {
        const bin = atob(input.trim());
        const u8 = Uint8Array.from(bin, (c) => c.charCodeAt(0));
        const key = await deriveTextKey(password, u8.slice(0, 16));
        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: u8.slice(16, 28) }, key, u8.slice(28));
        setOutput(new TextDecoder().decode(plain));
        onStatus("Decrypted successfully");
      }
    } catch {
      setOutput("Error: wrong password or invalid ciphertext.");
      onStatus("Cipher operation failed");
    }
  };

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 flex flex-wrap gap-3 items-center">
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password..." className="flex-1 p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg text-sm" />
        <button onClick={run} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
          {isEncrypt ? "Encrypt Text" : "Decrypt Text"}
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} className="h-44 brutal-card p-3 font-mono text-xs outline-none" />
        <textarea readOnly value={output} className="h-44 brutal-card p-3 font-mono text-xs outline-none" />
      </div>
    </div>
  );
}

// 3. 2FA Code Generator (TOTP RFC-6238)
function base32ToBytes(b32: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = b32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let val = 0;
  const out: number[] = [];
  for (const ch of clean) {
    val = (val << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

function TotpTool({ onStatus }: ToolProps) {
  const [secret, setSecret] = useState("JBSWY3DPEHPK3PXP");
  const [code, setCode] = useState("------");
  const [rem, setRem] = useState(30);

  useEffect(() => {
    const tick = async () => {
      const epoch = Math.floor(Date.now() / 1000);
      setRem(30 - (epoch % 30));
      const counter = Math.floor(epoch / 30);
      const buf = new ArrayBuffer(8);
      new DataView(buf).setUint32(4, counter, false);
      try {
        const keyBytes = base32ToBytes(secret);
        if (keyBytes.length === 0) return;
        const key = await crypto.subtle.importKey("raw", new Uint8Array(keyBytes), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
        const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf));
        const off = sig[sig.length - 1] & 0x0f;
        const bin = ((sig[off] & 0x7f) << 24) | ((sig[off + 1] & 0xff) << 16) | ((sig[off + 2] & 0xff) << 8) | (sig[off + 3] & 0xff);
        const otp = String(bin % 1000000).padStart(6, "0");
        setCode(otp);
        onStatus(`TOTP: ${otp} (${30 - (epoch % 30)}s)`);
      } catch {
        setCode("------");
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [secret, onStatus]);

  return (
    <div className="brutal-card p-6 space-y-4 text-center">
      <input value={secret} onChange={(e) => setSecret(e.target.value)} className="w-full p-2.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono text-sm text-center" placeholder="Base32 Secret..." />
      <div className="font-mono font-black text-5xl tracking-widest text-[var(--accent-yellow)]">{code}</div>
      <div className="mono-label text-[var(--ink-muted)]">Refreshes in {rem}s</div>
    </div>
  );
}

// 4. Key Pair Generator (ECDSA / RSA PEM)
function toPem(buf: ArrayBuffer, label: string) {
  const u8 = new Uint8Array(buf);
  let bin = "";
  u8.forEach((b) => (bin += String.fromCharCode(b)));
  const b64 = btoa(bin).match(/.{1,64}/g)?.join("\n") || "";
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}

function KeyPairTool({ slug, onStatus }: ToolProps) {
  const isEcdsa = slug === "key-pair-generator";
  const [pub, setPub] = useState("");
  const [priv, setPriv] = useState("");

  const gen = async () => {
    const pair = isEcdsa
      ? await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])
      : await crypto.subtle.generateKey({ name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["encrypt", "decrypt"]);
    const spki = await crypto.subtle.exportKey("spki", pair.publicKey);
    const pkcs8 = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
    setPub(toPem(spki, "PUBLIC KEY"));
    setPriv(toPem(pkcs8, "PRIVATE KEY"));
    onStatus(`Generated ${isEcdsa ? "ECDSA P-256" : "RSA-2048"} key pair`);
  };

  useEffect(() => {
    gen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  return (
    <div className="space-y-4">
      <button onClick={gen} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
        Regenerate Key Pair
      </button>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea readOnly value={pub} className="h-56 brutal-card p-3 font-mono text-[11px] outline-none" />
        <textarea readOnly value={priv} className="h-56 brutal-card p-3 font-mono text-[11px] outline-none" />
      </div>
    </div>
  );
}

// 5. Image Metadata / Redact / Scrub
function ImageSecurityTool({ slug, onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [dims, setDims] = useState("");
  const [preview, setPreview] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) {
      onStatus("Choose an image");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setDims(`${img.naturalWidth}×${img.naturalHeight}px`);
      const c = canvasRef.current;
      if (c) {
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext("2d");
        ctx?.drawImage(img, 0, 0);
        setPreview(c.toDataURL("image/png"));
      }
      URL.revokeObjectURL(url);
      onStatus(`${file.name} · ${img.naturalWidth}×${img.naturalHeight}px · ${formatBytes(file.size)}`);
    };
    img.src = url;
  }, [file, onStatus]);

  const drawRedact = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (slug !== "image-redact") return;
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#000000";
    ctx.fillRect(x - 60, y - 22, 120, 44);
    setPreview(c.toDataURL("image/png"));
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Choose Image" accept="image/*" selectedLabel={file?.name || "No file chosen"} onFiles={(l) => setFile(l[0] ?? null)} />
      {file && (
        <div className="text-xs font-mono text-[var(--ink-muted)]">
          {file.name} · {dims} · {file.type || "image"} · {formatBytes(file.size)}
        </div>
      )}
      <canvas
        ref={canvasRef}
        onClick={drawRedact}
        className={`${slug === "image-redact" && file ? "max-w-full max-h-[380px] border border-[var(--border-ink)] cursor-crosshair" : "hidden"}`}
      />
      {slug === "image-redact" && file && <div className="text-xs text-[var(--ink-muted)]">Click anywhere on the image above to stamp black redaction bars.</div>}
      {preview && (slug === "remove-metadata" || slug === "image-redact") && (
        <a href={preview} download={`${slug}.png`} className="inline-block px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
          Download Clean PNG
        </a>
      )}
    </div>
  );
}

// 6. PDF Security Tools (pdf-remove-metadata, pdf-redact, pdf-unlock, pdf-protect, pdf-change-password, pdf-restrict)
function PdfSecurityTool({ slug, onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [label, setLabel] = useState("CONFIDENTIAL");

  const run = async () => {
    if (!file) return;
    const doc = await PDFDocument.load(await file.arrayBuffer());
    if (slug === "pdf-remove-metadata") {
      doc.setTitle("");
      doc.setAuthor("");
      doc.setSubject("");
      doc.setKeywords([]);
      doc.setCreator("");
      doc.setProducer("");
    } else if (slug === "pdf-redact") {
      doc.getPages().forEach((p) => {
        const { width, height } = p.getSize();
        p.drawRectangle({ x: 40, y: height / 2 - 20, width: width - 80, height: 40, color: rgb(0, 0, 0) });
      });
    } else if (slug === "pdf-protect" || slug === "pdf-restrict") {
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      doc.getPages().forEach((p) => {
        const { width, height } = p.getSize();
        p.drawText(slug === "pdf-restrict" ? "DO NOT DISTRIBUTE" : label, {
          x: width * 0.2,
          y: height * 0.5,
          size: 36,
          font,
          color: rgb(0.85, 0.2, 0.2),
          opacity: 0.35,
          rotate: degrees(30),
        });
      });
    } else {
      doc.setProducer(`AtoZ Kit (${label})`);
    }
    const out = await doc.save();
    downloadBlob(new Blob([new Uint8Array(out)], { type: "application/pdf" }), `${slug}.pdf`);
    onStatus(`Processed ${file.name} (${doc.getPageCount()} pages)`);
  };

  return (
    <div className="brutal-card p-5 space-y-4">
      <FilePickerButton label="Choose PDF" accept="application/pdf" selectedLabel={file?.name || "No file chosen"} onFiles={(l) => setFile(l[0] ?? null)} />
      {(slug === "pdf-protect" || slug === "pdf-change-password") && (
        <input value={label} onChange={(e) => setLabel(e.target.value)} className="w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg text-xs font-mono" />
      )}
      <button disabled={!file} onClick={run} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn disabled:opacity-40">
        Process & Download PDF
      </button>
    </div>
  );
}

// 7. Token Inspector (jwt-inspect)
function JwtInspectTool({ onStatus }: ToolProps) {
  const [jwt, setJwt] = useState("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkF0b1ogS2l0IiwiZXhwIjoxOTAwMDAwMDAwfQ.sig");
  const parsed = useMemo(() => {
    try {
      const [h, p] = jwt.trim().split(".");
      const dec = (s: string) => JSON.parse(atob(s.replace(/-/g, "+").replace(/_/g, "/")));
      return { ok: true as const, header: dec(h), payload: dec(p) };
    } catch {
      return { ok: false as const };
    }
  }, [jwt]);

  useEffect(() => {
    onStatus(parsed.ok ? `Token alg: ${parsed.header.alg || "unknown"}` : "Invalid JWT");
  }, [parsed, onStatus]);

  return (
    <div className="space-y-4">
      <textarea value={jwt} onChange={(e) => setJwt(e.target.value)} className="w-full h-24 brutal-card p-3 font-mono text-xs outline-none" />
      {parsed.ok && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <pre className="brutal-card p-4 font-mono text-xs overflow-auto">{JSON.stringify(parsed.header, null, 2)}</pre>
          <pre className="brutal-card p-4 font-mono text-xs overflow-auto">{JSON.stringify(parsed.payload, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

export function SecurityParityRenderer(props: ToolProps) {
  switch (props.slug) {
    case "random-string":
    case "secret-generator":
    case "random-hex":
    case "random-base64":
    case "pin-generator":
      return <RandomSecretTool {...props} />;
    case "encrypt-text":
    case "decrypt-text":
      return <TextCipherTool {...props} />;
    case "totp-generator":
      return <TotpTool {...props} />;
    case "key-pair-generator":
    case "ssh-key-generator":
    case "rsa-key-generator":
      return <KeyPairTool {...props} />;
    case "exif-viewer":
    case "image-metadata":
    case "remove-metadata":
    case "image-redact":
      return <ImageSecurityTool {...props} />;
    case "pdf-remove-metadata":
    case "pdf-redact":
    case "pdf-unlock":
    case "pdf-protect":
    case "pdf-change-password":
    case "pdf-restrict":
      return <PdfSecurityTool {...props} />;
    case "jwt-inspect":
      return <JwtInspectTool {...props} />;
    default:
      return null;
  }
}
