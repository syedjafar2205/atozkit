"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Trash2, Plus, RotateCcw, Printer, Download, Copy } from "lucide-react";
import { ToolProps } from "./DataTools";
import { FilePickerButton } from "@/components/FilePickerButton";
import { downloadBlob, downloadText } from "@/lib/fileUtils";

interface DocConfig {
  title: string;
  noLabel: string;
  defaultNo: string;
  fromHeading: string;
  toHeading: string;
  totalLabel: string;
  secondDateLabel?: string;
  hasPaymentMethod?: boolean;
  defaultNotes: string;
}

const DOC_CONFIGS: Record<string, DocConfig> = {
  "invoice-generator": {
    title: "INVOICE",
    noLabel: "Invoice no.",
    defaultNo: "INV-2026-001",
    fromHeading: "FROM",
    toHeading: "BILL TO",
    totalLabel: "Total",
    secondDateLabel: "Due date",
    defaultNotes: "Thank you for your business!",
  },
  "receipt-generator": {
    title: "RECEIPT",
    noLabel: "Receipt no.",
    defaultNo: "RCT-2026-001",
    fromHeading: "ISSUED BY",
    toHeading: "RECEIVED FROM",
    totalLabel: "Amount paid",
    hasPaymentMethod: true,
    defaultNotes: "Thank you for your payment.",
  },
  "quote-generator": {
    title: "QUOTE",
    noLabel: "Quote no.",
    defaultNo: "QT-2026-001",
    fromHeading: "FROM",
    toHeading: "PREPARED FOR",
    totalLabel: "Total",
    secondDateLabel: "Valid until",
    defaultNotes: "Prices are valid until the date above.",
  },
  "bill-generator": {
    title: "BILL",
    noLabel: "Bill no.",
    defaultNo: "BILL-2026-001",
    fromHeading: "FROM",
    toHeading: "BILL TO",
    totalLabel: "Total",
    secondDateLabel: "Due date",
    defaultNotes: "Please remit payment by the due date.",
  },
  "packing-slip": {
    title: "PACKING SLIP",
    noLabel: "Order no.",
    defaultNo: "PKG-2026-001",
    fromHeading: "SHIP FROM",
    toHeading: "SHIP TO",
    totalLabel: "Total items",
    defaultNotes: "Please verify package contents upon delivery.",
  },
  "purchase-order": {
    title: "PURCHASE ORDER",
    noLabel: "PO no.",
    defaultNo: "PO-2026-001",
    fromHeading: "BUYER",
    toHeading: "VENDOR",
    totalLabel: "Total",
    secondDateLabel: "Delivery date",
    defaultNotes: "Reference PO number on all invoices.",
  },
  "proforma-invoice": {
    title: "PROFORMA INVOICE",
    noLabel: "Proforma no.",
    defaultNo: "PRO-2026-001",
    fromHeading: "FROM",
    toHeading: "BILL TO",
    totalLabel: "Total",
    secondDateLabel: "Valid until",
    defaultNotes: "Proforma estimate prior to shipment.",
  },
  "credit-note": {
    title: "CREDIT NOTE",
    noLabel: "Credit note no.",
    defaultNo: "CN-2026-001",
    fromHeading: "ISSUED BY",
    toHeading: "CREDITED TO",
    totalLabel: "Credit total",
    defaultNotes: "Applied toward future invoices or refund.",
  },
  "invoice-hours": {
    title: "TIMESHEET INVOICE",
    noLabel: "Invoice no.",
    defaultNo: "TS-2026-001",
    fromHeading: "CONTRACTOR",
    toHeading: "CLIENT",
    totalLabel: "Total",
    secondDateLabel: "Due date",
    defaultNotes: "Billed for hours logged.",
  },
};

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
};

function BusinessDocTool({ slug, onStatus }: ToolProps) {
  const cfg = DOC_CONFIGS[slug] || DOC_CONFIGS["invoice-generator"];
  const isHours = slug === "invoice-hours";
  const isPacking = slug === "packing-slip";

  const todayIso = new Date().toISOString().slice(0, 10);
  const plus14Iso = new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);

  const [docNo, setDocNo] = useState(cfg.defaultNo);
  const [dateStr, setDateStr] = useState(todayIso);
  const [secondDate, setSecondDate] = useState(plus14Iso);
  const [currencyCode, setCurrencyCode] = useState<"USD" | "EUR" | "GBP" | "INR">("USD");
  const [paperSize, setPaperSize] = useState<"Letter" | "A4">("Letter");
  const [paymentMethod, setPaymentMethod] = useState("Card");
  const [taxRate, setTaxRate] = useState(8.5);
  const [qtyColLabel, setQtyColLabel] = useState(isHours ? "Hrs" : "Qty");

  const [fromName, setFromName] = useState("Your Studio LLC");
  const [fromAddr, setFromAddr] = useState("123 Market Street\nSan Francisco, CA 94103\nhello@yourstudio.com");
  const [toName, setToName] = useState("Client Company Inc.");
  const [toAddr, setToAddr] = useState("500 Oak Avenue\nAustin, TX 78701");
  const [notes, setNotes] = useState(cfg.defaultNotes);

  const [items, setItems] = useState([
    { desc: isHours ? "Frontend engineering" : "Website design", qty: isHours ? 12 : 1, price: isHours ? 150 : 2400 },
    { desc: isHours ? "UI/UX design review" : "Logo & brand assets", qty: isHours ? 4 : 1, price: isHours ? 125 : 900 },
    { desc: "Hosting (12 months)", qty: 12, price: 15 },
  ]);

  const sym = CURRENCY_SYMBOLS[currencyCode] || "$";
  const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0);
  const taxAmt = subtotal * (taxRate / 100);
  const total = subtotal + taxAmt;
  const totalUnits = items.reduce((s, it) => s + it.qty, 0);

  useEffect(() => {
    onStatus(`${cfg.title} · ${docNo} · ${isPacking ? `${totalUnits} items` : `${sym}${total.toFixed(2)}`}`);
  }, [cfg.title, docNo, total, totalUnits, isPacking, sym, onStatus]);

  const resetDoc = () => {
    setDocNo(cfg.defaultNo);
    setDateStr(todayIso);
    setSecondDate(plus14Iso);
    setItems([{ desc: "Service item", qty: 1, price: 500 }]);
    setNotes(cfg.defaultNotes);
    onStatus("Reset document");
  };

  const exportPdf = async () => {
    const doc = await PDFDocument.create();
    const dims: [number, number] = paperSize === "A4" ? [595.28, 841.89] : [612, 792];
    const page = doc.addPage(dims);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const { width, height } = page.getSize();
    const safe = (s: string) => s.replace(/[^\x20-\x7E]/g, "");
    const money = (n: number) => `${safe(currencyCode === "USD" ? "$" : `${currencyCode} `)}${n.toFixed(2)}`;

    // Header
    page.drawText(safe(cfg.title), { x: 44, y: height - 60, size: 24, font: bold, color: rgb(0.07, 0.07, 0.07) });
    const fromLines = [fromName, ...fromAddr.split(/\r?\n/)].filter(Boolean);
    fromLines.slice(0, 4).forEach((line, idx) => {
      page.drawText(safe(line), {
        x: width - 220,
        y: height - 48 - idx * 14,
        size: idx === 0 ? 10 : 9,
        font: idx === 0 ? bold : font,
        color: idx === 0 ? rgb(0.07, 0.07, 0.07) : rgb(0.35, 0.35, 0.35),
      });
    });

    page.drawLine({ start: { x: 44, y: height - 108 }, end: { x: width - 44, y: height - 108 }, thickness: 1.5, color: rgb(0.07, 0.07, 0.07) });

    // Bill To & Metadata
    page.drawText(safe(cfg.toHeading), { x: 44, y: height - 130, size: 8, font: bold, color: rgb(0.4, 0.4, 0.4) });
    [toName, ...toAddr.split(/\r?\n/)].slice(0, 4).forEach((line, idx) => {
      page.drawText(safe(line), { x: 44, y: height - 146 - idx * 14, size: idx === 0 ? 10 : 9, font: idx === 0 ? bold : font });
    });

    page.drawText(`${safe(cfg.noLabel.toUpperCase())}: ${safe(docNo)}`, { x: width - 220, y: height - 136, size: 9, font: bold });
    page.drawText(`DATE: ${safe(dateStr)}`, { x: width - 220, y: height - 150, size: 9, font });
    if (cfg.secondDateLabel) {
      page.drawText(`${safe(cfg.secondDateLabel.toUpperCase())}: ${safe(secondDate)}`, { x: width - 220, y: height - 164, size: 9, font });
    } else if (cfg.hasPaymentMethod) {
      page.drawText(`PAID BY: ${safe(paymentMethod)}`, { x: width - 220, y: height - 164, size: 9, font });
    }

    // Table Header
    let y = height - 220;
    page.drawRectangle({ x: 44, y: y - 6, width: width - 88, height: 22, color: rgb(0.07, 0.07, 0.07) });
    page.drawText("DESCRIPTION", { x: 52, y, size: 8, font: bold, color: rgb(1, 1, 1) });
    page.drawText(safe(qtyColLabel.toUpperCase()), { x: 330, y, size: 8, font: bold, color: rgb(1, 1, 1) });
    if (!isPacking) {
      page.drawText("PRICE", { x: 400, y, size: 8, font: bold, color: rgb(1, 1, 1) });
      page.drawText("AMOUNT", { x: 490, y, size: 8, font: bold, color: rgb(1, 1, 1) });
    }
    y -= 24;

    for (const it of items) {
      page.drawText(safe(it.desc).slice(0, 42), { x: 52, y, size: 9.5, font });
      page.drawText(String(it.qty), { x: 330, y, size: 9.5, font });
      if (!isPacking) {
        page.drawText(money(it.price), { x: 400, y, size: 9.5, font });
        page.drawText(money(it.qty * it.price), { x: 490, y, size: 9.5, font: bold });
      }
      y -= 20;
    }

    if (!isPacking) {
      y -= 14;
      page.drawText(`Subtotal: ${money(subtotal)}`, { x: width - 200, y, size: 9.5, font });
      y -= 16;
      page.drawText(`Tax (${taxRate}%): ${money(taxAmt)}`, { x: width - 200, y, size: 9.5, font });
      y -= 24;
      page.drawRectangle({ x: width - 220, y: y - 6, width: 176, height: 24, color: rgb(0.96, 0.85, 0.3) });
      page.drawText(`${safe(cfg.totalLabel)}: ${money(total)}`, { x: width - 210, y: y + 1, size: 11, font: bold, color: rgb(0.07, 0.07, 0.07) });
    }

    if (notes.trim()) {
      page.drawText("NOTES", { x: 44, y: 84, size: 8, font: bold, color: rgb(0.4, 0.4, 0.4) });
      page.drawText(safe(notes).slice(0, 90), { x: 44, y: 68, size: 9, font });
    }

    const bytes = await doc.save();
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), `${slug}-${docNo}.pdf`);
    onStatus(`Downloaded ${slug}-${docNo}.pdf`);
  };

  const printSheetOnly = () => {
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const rowsHtml = items
      .map(
        (it) => `<tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e4e4e7;">${esc(it.desc)}</td>
          <td style="padding:8px 8px;border-bottom:1px solid #e4e4e7;text-align:right;font-family:monospace;">${it.qty}</td>
          ${
            !isPacking
              ? `<td style="padding:8px 8px;border-bottom:1px solid #e4e4e7;text-align:right;font-family:monospace;">${esc(sym)}${it.price.toFixed(2)}</td>
                 <td style="padding:8px 10px;border-bottom:1px solid #e4e4e7;text-align:right;font-family:monospace;font-weight:700;">${esc(sym)}${(it.qty * it.price).toFixed(2)}</td>`
              : ""
          }
        </tr>`
      )
      .join("");

    const html = `<!doctype html><html><head><title>${esc(cfg.title)} ${esc(docNo)}</title>
      <style>
        @page { size: ${paperSize === "A4" ? "A4" : "letter"}; margin: 14mm; }
        body { font-family: system-ui, -apple-system, sans-serif; color: #111111; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      </style></head><body>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:14px;margin-bottom:18px;">
        <div style="font-size:28px;font-weight:900;letter-spacing:-0.02em;">${esc(cfg.title)}</div>
        <div style="text-align:right;font-size:11px;line-height:1.45;">
          <div style="font-weight:700;">${esc(fromName)}</div>
          <div style="color:#52525b;white-space:pre-line;">${esc(fromAddr)}</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px;font-size:11px;">
        <div>
          <div style="font-family:monospace;font-size:10px;color:#71717a;text-transform:uppercase;">${esc(cfg.toHeading)}</div>
          <div style="font-weight:700;margin-top:2px;">${esc(toName)}</div>
          <div style="color:#52525b;white-space:pre-line;">${esc(toAddr)}</div>
        </div>
        <div style="text-align:right;font-family:monospace;font-size:10px;line-height:1.6;">
          <div><span style="color:#71717a;">${esc(cfg.noLabel.toUpperCase())}</span> <strong>${esc(docNo)}</strong></div>
          <div><span style="color:#71717a;">DATE</span> ${esc(dateStr)}</div>
          ${cfg.secondDateLabel ? `<div><span style="color:#71717a;">${esc(cfg.secondDateLabel.toUpperCase())}</span> ${esc(secondDate)}</div>` : ""}
          ${cfg.hasPaymentMethod ? `<div><span style="color:#71717a;">PAID BY</span> ${esc(paymentMethod)}</div>` : ""}
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:18px;">
        <thead>
          <tr style="background:#111111;color:#ffffff;font-family:monospace;font-size:10px;text-transform:uppercase;">
            <th style="text-align:left;padding:7px 10px;">Description</th>
            <th style="text-align:right;padding:7px 8px;">${esc(qtyColLabel)}</th>
            ${!isPacking ? `<th style="text-align:right;padding:7px 8px;">Price</th><th style="text-align:right;padding:7px 10px;">Amount</th>` : ""}
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      ${
        !isPacking
          ? `<div style="margin-left:auto;width:220px;font-size:12px;">
              <div style="display:flex;justify-content:space-between;color:#52525b;margin-bottom:4px;"><span>Subtotal</span><span style="font-family:monospace;">${esc(sym)}${subtotal.toFixed(2)}</span></div>
              <div style="display:flex;justify-content:space-between;color:#52525b;margin-bottom:8px;"><span>Tax (${taxRate}%)</span><span style="font-family:monospace;">${esc(sym)}${taxAmt.toFixed(2)}</span></div>
              <div style="display:flex;justify-content:space-between;background:#f5df78;border:1.5px solid #111;padding:7px 10px;font-weight:900;font-size:14px;"><span>${esc(cfg.totalLabel)}</span><span style="font-family:monospace;">${esc(sym)}${total.toFixed(2)}</span></div>
            </div>`
          : ""
      }
      ${notes ? `<div style="margin-top:24px;padding-top:12px;border-top:1px solid #e4e4e7;font-size:11px;"><div style="font-family:monospace;font-size:9px;color:#71717a;text-transform:uppercase;">NOTES</div><div style="color:#3f3f46;margin-top:3px;">${esc(notes)}</div></div>` : ""}
      </body></html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    const win = iframe.contentWindow;
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      win.print();
    }
    setTimeout(() => iframe.remove(), 1500);
  };

  return (
    <div className="space-y-4">
      {/* Studio Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button onClick={resetDoc} className="px-3 py-1.5 bg-[var(--paper-2)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" /> New
        </button>
        <button onClick={printSheetOnly} className="px-3 py-1.5 bg-[var(--paper-2)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
          <Printer className="w-3.5 h-3.5" /> Print
        </button>
        <button onClick={exportPdf} className="px-3.5 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-1.5">
          <Download className="w-3.5 h-3.5" /> PDF
        </button>
      </div>

      {/* 3-Column Document Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: Line Items */}
        <div className="xl:col-span-4 brutal-card p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="mono-label font-bold text-[var(--ink-muted)]">LINE ITEMS</span>
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--ink-muted)]">
              Qty col
              <input value={qtyColLabel} onChange={(e) => setQtyColLabel(e.target.value)} className="w-14 px-2 py-1 rounded border border-[var(--border-ink)] bg-[var(--paper)] text-[var(--ink)] font-mono text-xs" />
            </label>
          </div>

          <div className="space-y-2">
            {items.map((it, idx) => (
              <div key={idx} className="p-2 rounded-lg border border-[var(--border-ink)] bg-[var(--paper)] grid grid-cols-12 gap-1.5 items-center text-xs">
                <input
                  value={it.desc}
                  onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)))}
                  className="col-span-6 px-2 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper-2)] font-medium"
                />
                <input
                  type="number"
                  value={it.qty}
                  onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x)))}
                  className="col-span-2 px-1.5 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper-2)] font-mono text-right"
                />
                {!isPacking && (
                  <input
                    type="number"
                    value={it.price}
                    onChange={(e) => setItems((p) => p.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) } : x)))}
                    className="col-span-3 px-1.5 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper-2)] font-mono text-right"
                  />
                )}
                <button
                  type="button"
                  aria-label="Remove item"
                  onClick={() => setItems((p) => p.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center text-[var(--ink-muted)] hover:text-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={() => setItems((p) => [...p, { desc: "Additional item", qty: 1, price: 100 }])}
            className="px-3 py-1.5 brutal-btn bg-[var(--paper-2)] text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add item
          </button>

          {!isPacking && (
            <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-1.5 text-xs">
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>Subtotal</span>
                <span className="font-mono">{sym}{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>Tax ({taxRate}%)</span>
                <span className="font-mono">{sym}{taxAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between font-black text-base pt-1">
                <span>TOTAL</span>
                <span className="font-mono">{sym}{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          )}
        </div>

        {/* Center: Crisp White Paper Preview */}
        <div className="xl:col-span-5 brutal-card overflow-hidden">
          <div className="px-3 py-1.5 border-b border-[var(--border-ink)]/40 bg-[var(--paper-3)] mono-label text-[10px] font-bold text-[var(--ink-muted)]">
            PREVIEW
          </div>
          <div className="print-sheet p-5 sm:p-6 bg-white text-[#111111] space-y-5 min-h-[480px]">
            <div className="flex justify-between items-start gap-4 border-b-2 border-[#111111] pb-4">
              <div className="font-black text-2xl sm:text-3xl tracking-tight">{cfg.title}</div>
              <div className="text-right text-[11px] leading-snug">
                <div className="font-bold">{fromName}</div>
                <div className="text-[#52525b] whitespace-pre-line">{fromAddr}</div>
              </div>
            </div>

            <div className="flex justify-between items-start gap-4 text-[11px]">
              <div>
                <div className="font-mono text-[10px] text-[#71717a] uppercase mb-0.5">{cfg.toHeading}</div>
                <div className="font-bold">{toName}</div>
                <div className="text-[#52525b] whitespace-pre-line">{toAddr}</div>
              </div>
              <div className="text-right font-mono text-[10px] space-y-0.5">
                <div><span className="text-[#71717a]">{cfg.noLabel.toUpperCase()}</span> <strong>{docNo}</strong></div>
                <div><span className="text-[#71717a]">DATE</span> {dateStr}</div>
                {cfg.secondDateLabel && <div><span className="text-[#71717a]">{cfg.secondDateLabel.toUpperCase()}</span> {secondDate}</div>}
                {cfg.hasPaymentMethod && <div><span className="text-[#71717a]">PAID BY</span> {paymentMethod}</div>}
              </div>
            </div>

            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="bg-[#111111] text-white font-mono text-[10px] uppercase">
                  <th className="text-left px-2.5 py-1.5">Description</th>
                  <th className="text-right px-2 py-1.5">{qtyColLabel}</th>
                  {!isPacking && (
                    <>
                      <th className="text-right px-2 py-1.5">Price</th>
                      <th className="text-right px-2.5 py-1.5">Amount</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={i} className="border-b border-[#e4e4e7]">
                    <td className="px-2.5 py-2">{it.desc}</td>
                    <td className="text-right px-2 py-2 font-mono">{it.qty}</td>
                    {!isPacking && (
                      <>
                        <td className="text-right px-2 py-2 font-mono">{sym}{it.price.toFixed(2)}</td>
                        <td className="text-right px-2.5 py-2 font-mono font-bold">{sym}{(it.qty * it.price).toFixed(2)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>

            {!isPacking && (
              <div className="ml-auto w-56 space-y-1 text-xs">
                <div className="flex justify-between text-[#52525b]">
                  <span>Subtotal</span>
                  <span className="font-mono">{sym}{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[#52525b]">
                  <span>Tax ({taxRate}%)</span>
                  <span className="font-mono">{sym}{taxAmt.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between bg-[#f5df78] border-[1.5px] border-[#111111] px-2.5 py-1.5 font-black text-sm">
                  <span>{cfg.totalLabel}</span>
                  <span className="font-mono">{sym}{total.toFixed(2)}</span>
                </div>
              </div>
            )}

            {notes && (
              <div className="pt-3 border-t border-[#e4e4e7] text-[11px]">
                <div className="font-mono text-[9px] text-[#71717a] uppercase">NOTES</div>
                <div className="text-[#3f3f46] mt-0.5">{notes}</div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Document Settings Inspector */}
        <div className="xl:col-span-3 brutal-card p-4 space-y-4 text-xs">
          <div className="space-y-2.5">
            <div className="mono-label font-bold text-[var(--ink-muted)]">DOCUMENT</div>
            <label className="block font-semibold">
              {cfg.noLabel}
              <input value={docNo} onChange={(e) => setDocNo(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block font-semibold">
                Date
                <input type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className="mt-1 w-full px-2 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] text-[11px]" />
              </label>
              {cfg.secondDateLabel && (
                <label className="block font-semibold">
                  {cfg.secondDateLabel}
                  <input type="date" value={secondDate} onChange={(e) => setSecondDate(e.target.value)} className="mt-1 w-full px-2 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] text-[11px]" />
                </label>
              )}
            </div>
            {cfg.hasPaymentMethod && (
              <label className="block font-semibold">
                Payment method
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)]">
                  <option>Card</option><option>Cash</option><option>Bank Transfer</option><option>UPI</option>
                </select>
              </label>
            )}
            <div className="grid grid-cols-2 gap-2">
              <label className="block font-semibold">
                Currency
                <select value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value as "USD" | "EUR" | "GBP" | "INR")} className="mt-1 w-full px-2 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)]">
                  <option value="USD">USD ($)</option><option value="EUR">EUR (€)</option><option value="GBP">GBP (£)</option><option value="INR">INR (₹)</option>
                </select>
              </label>
              <label className="block font-semibold">
                Tax (%)
                <input type="number" step="0.5" min={0} max={50} value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} className="mt-1 w-full px-2 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-mono" />
              </label>
            </div>
            <div>
              <span className="block font-semibold mb-1">Paper</span>
              <div className="grid grid-cols-2 rounded-lg overflow-hidden border border-[var(--border-ink)]">
                {(["Letter", "A4"] as const).map((p) => (
                  <button key={p} type="button" onClick={() => setPaperSize(p)} className={`py-1.5 font-bold ${paperSize === p ? "bg-[#222226] text-white" : "bg-[var(--paper)]"}`}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">{cfg.fromHeading}</div>
            <input value={fromName} onChange={(e) => setFromName(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-semibold" />
            <textarea value={fromAddr} onChange={(e) => setFromAddr(e.target.value)} rows={3} className="w-full px-2.5 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] text-[11px]" />
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-2">
            <div className="mono-label font-bold text-[var(--ink-muted)]">{cfg.toHeading}</div>
            <input value={toName} onChange={(e) => setToName(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] font-semibold" />
            <textarea value={toAddr} onChange={(e) => setToAddr(e.target.value)} rows={2} className="w-full px-2.5 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] text-[11px]" />
          </div>

          <div className="pt-3 border-t border-[var(--border-ink)]/40 space-y-1">
            <div className="mono-label font-bold text-[var(--ink-muted)]">NOTES</div>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-[var(--border-ink)] bg-[var(--paper)] text-[11px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

// Business & Marketing Calculators (2-Column Bento Workspace)
const CALC_DEFAULTS: Record<string, [number, number, number]> = {
  "mortgage-calculator": [350000, 6.5, 30],
  "freelance-rate-calculator": [60000, 25, 6],
  "salary-calculator": [45, 40, 52],
  "roi-calculator": [10000, 14500, 0],
  "roas-calculator": [2500, 11250, 0],
  "simple-interest": [5000, 5, 3],
  "vat-calculator": [1000, 18, 0],
  "break-even-calculator": [15000, 50, 20],
  "revenue-calculator": [120, 49, 0],
  "commission-calculator": [25000, 10, 0],
  "conversion-rate": [12000, 420, 0],
  "ctr-calculator": [50000, 1350, 0],
  "cpm-calculator": [800, 120000, 0],
  "cpc-calculator": [1200, 950, 0],
  "markup-calculator": [80, 40, 0],
};

function BusinessCalcTool({ slug, onStatus }: ToolProps) {
  const defs = CALC_DEFAULTS[slug] ?? [100, 25, 12];
  const [a, setA] = useState(defs[0]);
  const [b, setB] = useState(defs[1]);
  const [c, setC] = useState(defs[2]);

  useEffect(() => {
    const d = CALC_DEFAULTS[slug] ?? [100, 25, 12];
    setA(d[0]);
    setB(d[1]);
    setC(d[2]);
  }, [slug]);

  const output = useMemo(() => {
    switch (slug) {
      case "markup-calculator": {
        const price = a * (1 + b / 100);
        return { lA: "Cost ($)", lB: "Markup (%)", formula: "Price = Cost × (1 + Markup%)", cards: [["Selling Price", `$${price.toFixed(2)}`], ["Profit", `$${(price - a).toFixed(2)}`], ["Gross Margin", `${price > 0 ? (((price - a) / price) * 100).toFixed(1) : 0}%`]] };
      }
      case "break-even-calculator": {
        const denom = Math.max(0.01, b - c);
        const units = Math.ceil(a / denom);
        return { lA: "Fixed Costs ($)", lB: "Unit Price ($)", lC: "Variable Cost ($)", formula: "Units = Fixed Costs ÷ (Price − Variable Cost)", cards: [["Break-even Units", `${units.toLocaleString()}`], ["Break-even Revenue", `$${(units * b).toLocaleString(undefined, { maximumFractionDigits: 2 })}`], ["Contribution / Unit", `$${denom.toFixed(2)}`]] };
      }
      case "revenue-calculator": {
        const mrr = a * b;
        return { lA: "Customers / Units", lB: "Avg Price ($/mo)", formula: "ARR = MRR × 12", cards: [["Monthly (MRR)", `$${mrr.toLocaleString(undefined, { maximumFractionDigits: 2 })}`], ["Annual (ARR)", `$${(mrr * 12).toLocaleString(undefined, { maximumFractionDigits: 2 })}`]] };
      }
      case "commission-calculator": {
        const comm = a * (b / 100);
        return { lA: "Total Sales ($)", lB: "Commission (%)", formula: "Payout = Sales × (Rate ÷ 100)", cards: [["Commission Payout", `$${comm.toLocaleString(undefined, { maximumFractionDigits: 2 })}`], ["Net Revenue", `$${(a - comm).toLocaleString(undefined, { maximumFractionDigits: 2 })}`]] };
      }
      case "salary-calculator": {
        const weekly = a * b;
        const annual = weekly * Math.max(1, c);
        return { lA: "Hourly Rate ($)", lB: "Hours / Week", lC: "Weeks / Year", formula: "Annual = Rate × Hours/wk × Weeks", cards: [["Annual Salary", `$${annual.toLocaleString(undefined, { maximumFractionDigits: 2 })}`], ["Monthly", `$${(annual / 12).toLocaleString(undefined, { maximumFractionDigits: 2 })}`], ["Weekly", `$${weekly.toLocaleString(undefined, { maximumFractionDigits: 2 })}`]] };
      }
      case "roi-calculator": {
        const gain = b - a;
        const roi = a > 0 ? (gain / a) * 100 : 0;
        return { lA: "Invested ($)", lB: "Returned ($)", formula: "ROI = (Returned − Invested) ÷ Invested × 100", cards: [["ROI", `${roi.toFixed(1)}%`], ["Net Gain", `$${gain.toLocaleString(undefined, { maximumFractionDigits: 2 })}`]] };
      }
      case "roas-calculator": {
        const roas = a > 0 ? b / a : 0;
        return { lA: "Ad Spend ($)", lB: "Ad Revenue ($)", formula: "ROAS = Ad Revenue ÷ Ad Spend", cards: [["ROAS", `${roas.toFixed(2)}×`], ["Return %", `${(roas * 100).toFixed(0)}%`], ["Net Ad Profit", `$${(b - a).toLocaleString(undefined, { maximumFractionDigits: 2 })}`]] };
      }
      case "conversion-rate": {
        const cvr = a > 0 ? (b / a) * 100 : 0;
        return { lA: "Total Visitors", lB: "Conversions", formula: "CVR = Conversions ÷ Visitors × 100", cards: [["Conversion Rate", `${cvr.toFixed(2)}%`]] };
      }
      case "ctr-calculator": {
        const ctr = a > 0 ? (b / a) * 100 : 0;
        return { lA: "Impressions", lB: "Clicks", formula: "CTR = Clicks ÷ Impressions × 100", cards: [["CTR", `${ctr.toFixed(2)}%`]] };
      }
      case "cpm-calculator": {
        const cpm = b > 0 ? (a / b) * 1000 : 0;
        return { lA: "Ad Spend ($)", lB: "Impressions", formula: "CPM = (Spend ÷ Impressions) × 1,000", cards: [["CPM (per 1k)", `$${cpm.toFixed(2)}`]] };
      }
      case "cpc-calculator": {
        const cpc = b > 0 ? a / b : 0;
        return { lA: "Ad Spend ($)", lB: "Clicks", formula: "CPC = Spend ÷ Clicks", cards: [["CPC", `$${cpc.toFixed(2)}`]] };
      }
      case "freelance-rate-calculator": {
        const weeks = Math.max(1, 52 - c);
        const billableHrs = Math.max(1, b * weeks);
        const hourly = a / billableHrs;
        return { lA: "Desired Yearly Income ($)", lB: "Billable Hrs / Week", lC: "Weeks Off / Year", formula: `Rate = Income ÷ (${billableHrs.toLocaleString()} billable hrs/yr)`, cards: [["Hourly Rate", `$${hourly.toFixed(2)}/hr`], ["Day Rate (8h)", `$${(hourly * 8).toFixed(2)}`], ["Per Month", `$${(a / 12).toLocaleString(undefined, { maximumFractionDigits: 2 })}`]] };
      }
      case "simple-interest": {
        const interest = (a * b * c) / 100;
        return { lA: "Principal ($)", lB: "Annual Rate (%)", lC: "Years", formula: "Interest = (P × R × T) ÷ 100", cards: [["Total Amount", `$${(a + interest).toLocaleString(undefined, { maximumFractionDigits: 2 })}`], ["Interest Earned", `$${interest.toLocaleString(undefined, { maximumFractionDigits: 2 })}`]] };
      }
      case "vat-calculator": {
        const tax = a * (b / 100);
        const netFromGross = a / (1 + b / 100);
        return { lA: "Amount ($)", lB: "Tax Rate (%)", formula: "Gross = Net × (1 + Tax%)", cards: [["Add Tax → Gross", `$${(a + tax).toLocaleString(undefined, { maximumFractionDigits: 2 })}`], ["Tax Amount", `$${tax.toLocaleString(undefined, { maximumFractionDigits: 2 })}`], ["Extract Tax → Net", `$${netFromGross.toLocaleString(undefined, { maximumFractionDigits: 2 })}`]] };
      }
      case "mortgage-calculator": {
        const r = b / 100 / 12;
        const n = Math.max(1, c * 12);
        const emi = r > 0 ? (a * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : a / n;
        const totalPay = emi * n;
        return { lA: "Loan Amount ($)", lB: "Annual Rate (%)", lC: "Term (Years)", formula: "EMI = P·r·(1+r)^n ÷ ((1+r)^n − 1)", cards: [["Monthly EMI", `$${emi.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`], ["Total Interest", `$${(totalPay - a).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`], ["Total Payment", `$${totalPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]] };
      }
      default:
        return { lA: "A", lB: "B", formula: "", cards: [] };
    }
  }, [slug, a, b, c]);

  useEffect(() => {
    onStatus(output.cards.map(([k, v]) => `${k}: ${v}`).join(" · "));
  }, [output, onStatus]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-5 brutal-card p-5 space-y-4 text-xs font-bold">
        <label className="block">{output.lA}<input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1.5 w-full p-2.5 bg-[var(--paper)] border-[1.5px] border-[var(--border-ink)] rounded-lg font-mono text-sm" /></label>
        <label className="block">{output.lB}<input type="number" step="0.1" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1.5 w-full p-2.5 bg-[var(--paper)] border-[1.5px] border-[var(--border-ink)] rounded-lg font-mono text-sm" /></label>
        {output.lC && <label className="block">{output.lC}<input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1.5 w-full p-2.5 bg-[var(--paper)] border-[1.5px] border-[var(--border-ink)] rounded-lg font-mono text-sm" /></label>}
        {output.formula && (
          <div className="pt-2 border-t border-[var(--border-ink)]/30 font-mono text-[11px] font-normal text-[var(--ink-muted)]">
            {output.formula}
          </div>
        )}
      </div>
      <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {output.cards.map(([k, v], idx) => (
          <div
            key={k}
            className={`brutal-card p-5 flex items-start justify-between gap-3 ${idx === 0 ? "sm:col-span-2 bg-[var(--accent-yellow)]/20 border-[var(--border-strong)]" : ""}`}
          >
            <div>
              <div className="mono-label text-[var(--ink-muted)] uppercase">{k}</div>
              <div className={`font-mono font-black ${idx === 0 ? "text-3xl sm:text-4xl" : "text-2xl"} text-[var(--ink)] mt-1`}>{v}</div>
            </div>
            <button
              type="button"
              onClick={() => { navigator.clipboard.writeText(v); onStatus(`Copied ${k}: ${v}`); }}
              className="p-2 rounded-lg border border-[var(--border-ink)] bg-[var(--paper)] hover:bg-[var(--paper-3)]"
              aria-label={`Copy ${k}`}
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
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
  if (props.slug in DOC_CONFIGS) return <BusinessDocTool {...props} />;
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
