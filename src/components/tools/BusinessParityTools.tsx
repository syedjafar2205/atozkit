"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { ToolProps } from "./DataTools";
import { FilePickerButton } from "@/components/FilePickerButton";
import { downloadBlob, downloadText } from "@/lib/fileUtils";

// Printable Document Builder (Quote, Bill, Packing Slip, PO, Proforma, Credit Note, Timesheet)
const DOC_TITLES: Record<string, string> = {
  "quote-generator": "QUOTE / ESTIMATE",
  "bill-generator": "SIMPLE BILL",
  "packing-slip": "PACKING SLIP",
  "purchase-order": "PURCHASE ORDER",
  "proforma-invoice": "PROFORMA INVOICE",
  "credit-note": "CREDIT NOTE",
  "invoice-hours": "TIMESHEET INVOICE",
};

function BusinessDocTool({ slug, onStatus }: ToolProps) {
  const docTitle = DOC_TITLES[slug] || "DOCUMENT";
  const isHours = slug === "invoice-hours";
  const isPacking = slug === "packing-slip";
  const [from, setFrom] = useState("AtoZ Kit Studio");
  const [to, setTo] = useState("Client Corp");
  const [refNo, setRefNo] = useState(`DOC-${new Date().getFullYear()}-001`);
  const [rate, setRate] = useState(75);
  const [items, setItems] = useState([{ desc: isHours ? "Frontend Engineering (hrs)" : "Consulting & Delivery", qty: isHours ? 8 : 1, price: isHours ? 75 : 450 }]);

  const total = items.reduce((s, it) => s + it.qty * (isHours ? rate : it.price), 0);

  useEffect(() => {
    onStatus(`${docTitle} · ${refNo} · ${isPacking ? `${items.reduce((s, i) => s + i.qty, 0)} units` : `$${total.toFixed(2)}`}`);
  }, [docTitle, refNo, total, isPacking, items, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-[var(--border-ink)] pb-3">
        <div className="font-black text-lg">{docTitle}</div>
        <button onClick={() => window.print()} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
          Print / Save PDF
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
        <label>From<input value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" /></label>
        <label>To<input value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" /></label>
        <label>Reference #<input value={refNo} onChange={(e) => setRefNo(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" /></label>
      </div>
      {isHours && (
        <label className="block text-xs font-bold">
          Hourly Rate ($)
          <input type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="ml-2 w-28 p-1.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded" />
        </label>
      )}
      <div className="space-y-2">
        {items.map((it, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2 text-xs">
            <input value={it.desc} onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))} className="col-span-6 p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" />
            <input type="number" value={it.qty} onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x)))} className="col-span-2 p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" />
            {!isPacking && !isHours && (
              <input type="number" value={it.price} onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x)))} className="col-span-4 p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" />
            )}
          </div>
        ))}
        <button onClick={() => setItems((p) => [...p, { desc: "Additional item", qty: 1, price: 100 }])} className="px-3 py-1 bg-[var(--paper-3)] border border-[var(--border-ink)] rounded text-xs font-bold">
          + Add Line
        </button>
      </div>
      {!isPacking && <div className="font-black text-xl text-right">Total: ${total.toFixed(2)}</div>}
    </div>
  );
}

// Business & Marketing Calculators
function BusinessCalcTool({ slug, onStatus }: ToolProps) {
  const [a, setA] = useState(100);
  const [b, setB] = useState(25);
  const [c, setC] = useState(12);

  const output = useMemo(() => {
    switch (slug) {
      case "markup-calculator": {
        const price = a * (1 + b / 100);
        return { lA: "Cost ($)", lB: "Markup (%)", cards: [["Selling Price", `$${price.toFixed(2)}`], ["Profit", `$${(price - a).toFixed(2)}`]] };
      }
      case "break-even-calculator": {
        const denom = Math.max(0.01, b - c);
        const units = Math.ceil(a / denom);
        return { lA: "Fixed Costs ($)", lB: "Unit Price ($)", lC: "Variable Cost ($)", cards: [["Break-even Units", `${units}`], ["Break-even Revenue", `$${(units * b).toFixed(2)}`]] };
      }
      case "revenue-calculator": {
        const mrr = a * b;
        return { lA: "Customers / Units", lB: "Avg Price ($/mo)", cards: [["Monthly (MRR)", `$${mrr.toFixed(2)}`], ["Annual (ARR)", `$${(mrr * 12).toFixed(2)}`]] };
      }
      case "commission-calculator": {
        const comm = a * (b / 100);
        return { lA: "Total Sales ($)", lB: "Commission (%)", cards: [["Commission Payout", `$${comm.toFixed(2)}`], ["Net Revenue", `$${(a - comm).toFixed(2)}`]] };
      }
      case "salary-calculator": {
        const weekly = a * b;
        const annual = weekly * 52;
        return { lA: "Hourly Rate ($)", lB: "Hours / Week", cards: [["Weekly", `$${weekly.toFixed(2)}`], ["Monthly", `$${(annual / 12).toFixed(2)}`], ["Annual", `$${annual.toFixed(2)}`]] };
      }
      case "roi-calculator": {
        const gain = b - a;
        const roi = a > 0 ? (gain / a) * 100 : 0;
        return { lA: "Invested ($)", lB: "Returned ($)", cards: [["Net Gain", `$${gain.toFixed(2)}`], ["ROI", `${roi.toFixed(1)}%`]] };
      }
      case "roas-calculator": {
        const roas = a > 0 ? b / a : 0;
        return { lA: "Ad Spend ($)", lB: "Ad Revenue ($)", cards: [["ROAS", `${roas.toFixed(2)}x`], ["Return %", `${(roas * 100).toFixed(0)}%`]] };
      }
      case "conversion-rate": {
        const cvr = a > 0 ? (b / a) * 100 : 0;
        return { lA: "Total Visitors", lB: "Conversions", cards: [["Conversion Rate", `${cvr.toFixed(2)}%`]] };
      }
      case "ctr-calculator": {
        const ctr = a > 0 ? (b / a) * 100 : 0;
        return { lA: "Impressions", lB: "Clicks", cards: [["CTR", `${ctr.toFixed(2)}%`]] };
      }
      case "cpm-calculator": {
        const cpm = b > 0 ? (a / b) * 1000 : 0;
        return { lA: "Ad Spend ($)", lB: "Impressions", cards: [["CPM (per 1k)", `$${cpm.toFixed(2)}`]] };
      }
      case "cpc-calculator": {
        const cpc = b > 0 ? a / b : 0;
        return { lA: "Ad Spend ($)", lB: "Clicks", cards: [["CPC", `$${cpc.toFixed(2)}`]] };
      }
      case "freelance-rate-calculator": {
        const hrs = Math.max(1, b * 48);
        const hourly = a / hrs;
        return { lA: "Target Annual Income ($)", lB: "Billable Hrs/Week", cards: [["Hourly Rate", `$${hourly.toFixed(2)}/hr`], ["Day Rate (8h)", `$${(hourly * 8).toFixed(2)}/day`]] };
      }
      case "simple-interest": {
        const interest = (a * b * c) / 100;
        return { lA: "Principal ($)", lB: "Annual Rate (%)", lC: "Years", cards: [["Interest", `$${interest.toFixed(2)}`], ["Total Amount", `$${(a + interest).toFixed(2)}`]] };
      }
      case "vat-calculator": {
        const tax = a * (b / 100);
        const netFromGross = a / (1 + b / 100);
        return { lA: "Amount ($)", lB: "Tax Rate (%)", cards: [["Add Tax → Gross", `$${(a + tax).toFixed(2)}`], ["Extract Tax → Net", `$${netFromGross.toFixed(2)}`]] };
      }
      case "mortgage-calculator": {
        const r = b / 100 / 12;
        const n = Math.max(1, c * 12);
        const emi = r > 0 ? (a * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : a / n;
        return { lA: "Loan Amount ($)", lB: "Annual Rate (%)", lC: "Years", cards: [["Monthly EMI", `$${emi.toFixed(2)}`], ["Total Interest", `$${(emi * n - a).toFixed(2)}`]] };
      }
      default:
        return { lA: "A", lB: "B", cards: [] };
    }
  }, [slug, a, b, c]);

  useEffect(() => {
    onStatus(output.cards.map(([k, v]) => `${k}: ${v}`).join(" · "));
  }, [output, onStatus]);

  return (
    <div className="space-y-4">
      <div className="brutal-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
        <label>{output.lA}<input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        <label>{output.lB}<input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>
        {output.lC && <label>{output.lC}<input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono" /></label>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {output.cards.map(([k, v]) => (
          <div key={k} className="brutal-card p-4">
            <div className="mono-label text-[var(--ink-muted)]">{k}</div>
            <div className="font-mono font-black text-2xl text-[var(--accent-yellow)] mt-1">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SignatureExtractorTool({ onStatus, initialFile }: ToolProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [thresh, setThresh] = useState(180);
  const [preview, setPreview] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) {
      onStatus("Upload a signature photo on white paper");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = canvasRef.current;
      if (!c) return;
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum > thresh) d[i + 3] = 0;
      }
      ctx.putImageData(imgData, 0, 0);
      setPreview(c.toDataURL("image/png"));
      URL.revokeObjectURL(url);
      onStatus("Transparent signature PNG ready");
    };
    img.src = url;
  }, [file, thresh, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <canvas ref={canvasRef} className="hidden" />
      <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
        <FilePickerButton label="Choose Signature Photo" accept="image/*" onFiles={(l) => setFile(l[0] ?? null)} />
        <label className="flex items-center gap-2">Threshold ({thresh}): <input type="range" min={80} max={240} value={thresh} onChange={(e) => setThresh(Number(e.target.value))} /></label>
        {preview && <a href={preview} download="signature.png" className="ml-auto px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold uppercase brutal-btn">Download PNG</a>}
      </div>
      {preview && <div className="p-4 bg-white rounded-lg flex justify-center"><img src={preview} alt="Extracted signature" className="max-h-56 object-contain" /></div>}
    </div>
  );
}

function VcardQrTool({ onStatus }: ToolProps) {
  const [name, setName] = useState("Syed Jafar");
  const [phone, setPhone] = useState("+919000000000");
  const [email, setEmail] = useState("hello@atozkit.app");
  const [org, setOrg] = useState("AtoZ Kit");
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nORG:${org}\nTEL:${phone}\nEMAIL:${email}\nEND:VCARD`;
    QRCode.toDataURL(vcard, { width: 280, margin: 2 }).then(setQrUrl).catch(() => {});
    onStatus(`vCard QR ready for ${name}`);
  }, [name, phone, email, org, onStatus]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
      <div className="brutal-card p-5 space-y-3 text-xs font-bold">
        <label className="block">Full Name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" /></label>
        <label className="block">Phone<input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" /></label>
        <label className="block">Email<input value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" /></label>
        <label className="block">Company<input value={org} onChange={(e) => setOrg(e.target.value)} className="mt-1 w-full p-2 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg" /></label>
      </div>
      <div className="brutal-card p-6 flex flex-col items-center gap-3">
        {qrUrl && <img src={qrUrl} alt="vCard QR" className="w-52 h-52 rounded-lg bg-white p-2" />}
        {qrUrl && <a href={qrUrl} download="contact-vcard-qr.png" className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">Download PNG</a>}
      </div>
    </div>
  );
}

function BarcodeGenTool({ onStatus }: ToolProps) {
  const [text, setText] = useState("ATOZ-2026-001");
  const svgStr = useMemo(() => {
    let x = 10;
    const bars: string[] = [];
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      for (let b = 0; b < 7; b++) {
        const bit = (code >> b) & 1;
        const w = bit ? 4 : 2;
        if (b % 2 === 0) bars.push(`<rect x="${x}" y="10" width="${w}" height="80" fill="#101010"/>`);
        x += w + 2;
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.max(120, x + 10)} 115" width="100%" height="115"><rect width="100%" height="100%" fill="#ffffff"/>${bars.join("")}<text x="${(x + 10) / 2}" y="108" text-anchor="middle" font-family="monospace" font-size="12" fill="#101010">${text.replace(/</g, "")}</text></svg>`;
  }, [text]);

  useEffect(() => {
    onStatus(`Barcode SVG ready (${text.length} chars)`);
  }, [text, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <input value={text} onChange={(e) => setText(e.target.value)} className="w-full p-2.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono text-sm" />
      <div className="p-4 bg-white rounded-lg" dangerouslySetInnerHTML={{ __html: svgStr }} />
      <button onClick={() => downloadText(svgStr, "barcode.svg", "image/svg+xml")} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
        Download SVG
      </button>
    </div>
  );
}

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function numToWords(n: number): string {
  if (n === 0) return "Zero";
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]}${n % 10 ? " " + ONES[n % 10] : ""}`;
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? " " + numToWords(n % 100) : ""}`;
  if (n < 1_000_000) return `${numToWords(Math.floor(n / 1000))} Thousand${n % 1000 ? " " + numToWords(n % 1000) : ""}`;
  return `${numToWords(Math.floor(n / 1_000_000))} Million${n % 1_000_000 ? " " + numToWords(n % 1_000_000) : ""}`;
}

function AmountInWordsTool({ onStatus }: ToolProps) {
  const [amt, setAmt] = useState("12450.50");
  const words = useMemo(() => {
    const [wholeStr, decStr] = amt.replace(/,/g, "").split(".");
    const whole = Math.max(0, parseInt(wholeStr || "0", 10) || 0);
    const dec = parseInt((decStr || "").padEnd(2, "0").slice(0, 2), 10) || 0;
    return `${numToWords(whole)} Dollars${dec > 0 ? ` and ${numToWords(dec)} Cents` : ""} Only`;
  }, [amt]);

  useEffect(() => {
    onStatus(words);
  }, [words, onStatus]);

  return (
    <div className="brutal-card p-5 space-y-4">
      <input value={amt} onChange={(e) => setAmt(e.target.value)} className="w-full p-3 bg-[var(--paper)] border border-[var(--border-ink)] rounded-lg font-mono text-lg font-bold" />
      <div className="p-4 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)] font-bold text-base">{words}</div>
      <button onClick={() => navigator.clipboard.writeText(words)} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn">
        Copy Words
      </button>
    </div>
  );
}

export function BusinessParityRenderer(props: ToolProps) {
  if (props.slug in DOC_TITLES) return <BusinessDocTool {...props} />;
  switch (props.slug) {
    case "markup-calculator":
    case "break-even-calculator":
    case "revenue-calculator":
    case "commission-calculator":
    case "salary-calculator":
    case "roi-calculator":
    case "roas-calculator":
    case "conversion-rate":
    case "ctr-calculator":
    case "cpm-calculator":
    case "cpc-calculator":
    case "freelance-rate-calculator":
    case "simple-interest":
    case "vat-calculator":
    case "mortgage-calculator":
      return <BusinessCalcTool {...props} />;
    case "signature-extractor":
      return <SignatureExtractorTool {...props} />;
    case "vcard-qr":
      return <VcardQrTool {...props} />;
    case "barcode-generator":
      return <BarcodeGenTool {...props} />;
    case "amount-in-words":
      return <AmountInWordsTool {...props} />;
    default:
      return null;
  }
}
