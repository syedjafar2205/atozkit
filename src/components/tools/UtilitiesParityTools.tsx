"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { ToolProps } from "./DataTools";
import QRCode from "qrcode";
import { Copy, Download, Play, Pause, RotateCcw } from "lucide-react";

const UTIL_KIND: Record<string, "unit" | "math" | "finance" | "time" | "random" | "qr"> = {
  "length-converter": "unit",
  "weight-converter": "unit",
  "temperature-converter": "unit",
  "speed-converter": "unit",
  "area-converter": "unit",
  "volume-converter": "unit",
  "bytes-converter": "unit",
  "resolution-calculator": "unit",
  "percentage-calculator": "math",
  "percentage-change": "math",
  "ratio-calculator": "math",
  "scientific-calculator": "math",
  "scientific-calculator-pro": "math",
  "unit-price": "math",
  "average-calculator": "math",
  "weighted-average": "math",
  "prime-checker": "math",
  "gcd-lcm": "math",
  "factorial-calculator": "math",
  "exponent-calculator": "math",
  "logarithm-calculator": "math",
  "modulo-calculator": "math",
  "quadratic-solver": "math",
  "fraction-calculator": "math",
  "proportion-calculator": "math",
  "cagr-calculator": "finance",
  "loan-calculator": "finance",
  "emi-calculator": "finance",
  "discount-calculator": "finance",
  "tip-calculator": "finance",
  "sip-calculator": "finance",
  "inflation-calculator": "finance",
  "savings-goal": "finance",
  "rule-of-72": "finance",
  "split-bill": "finance",
  "bmi-calculator": "finance",
  "calorie-calculator": "finance",
  "fuel-cost-calculator": "finance",
  "electricity-cost-calculator": "finance",
  "pace-calculator": "finance",
  "time-calculator": "time",
  "date-difference": "time",
  "timezone-converter": "time",
  "world-clock": "time",
  "week-number": "time",
  "iso-8601-formatter": "time",
  "relative-time": "time",
  "countdown-timer": "time",
  "duration-calculator": "time",
  "working-days": "time",
  "add-days": "time",
  "age-calculator": "time",
  "timestamp-converter": "time",
  "stopwatch": "time",
  "pomodoro-timer": "time",
  "random-number": "random",
  "random-color": "random",
  "random-name": "random",
  "random-picker": "random",
  "dice-roller": "random",
  "number-base-converter": "random",
  "roman-numerals": "random",
  "number-to-words": "random",
  "wifi-qr": "qr",
  "vcard-qr": "qr",
  "qr-scanner": "qr",
  "ean-barcode": "qr",
  "upc-barcode": "qr",
};

const UNIT_TABLES: Record<string, Record<string, number>> = {
  "length-converter": { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  "weight-converter": { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523, ton: 1000 },
  "speed-converter": { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  "area-converter": { "m²": 1, "km²": 1e6, "ft²": 0.092903, acre: 4046.856, hectare: 10000 },
  "volume-converter": { L: 1, mL: 0.001, "m³": 1000, gal: 3.78541, qt: 0.946353, cup: 0.236588 },
  "bytes-converter": { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 },
};

function UnitTool({ slug, onStatus }: ToolProps) {
  const [val, setVal] = useState(100);
  const [unit, setUnit] = useState(
    slug === "temperature-converter" ? "C" : Object.keys(UNIT_TABLES[slug] || { m: 1 })[0]
  );
  const [w, setW] = useState(1920);
  const [h, setH] = useState(1080);

  if (slug === "resolution-calculator") {
    const mp = ((w * h) / 1e6).toFixed(2);
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const g = gcd(Math.max(1, w), Math.max(1, h));
    return (
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3 max-w-md">
          <label className="text-xs font-semibold">Width (px)<input type="number" value={w} onChange={(e) => setW(Number(e.target.value))} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface font-mono" /></label>
          <label className="text-xs font-semibold">Height (px)<input type="number" value={h} onChange={(e) => setH(Number(e.target.value))} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface font-mono" /></label>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Total Pixels</div><div className="font-mono font-bold text-lg">{(w * h).toLocaleString()}</div></div>
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Megapixels</div><div className="font-mono font-bold text-lg">{mp} MP</div></div>
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Aspect Ratio</div><div className="font-mono font-bold text-lg">{w / g}:{h / g}</div></div>
        </div>
      </div>
    );
  }

  if (slug === "temperature-converter") {
    const c = unit === "C" ? val : unit === "F" ? ((val - 32) * 5) / 9 : val - 273.15;
    const f = (c * 9) / 5 + 32;
    const k = c + 273.15;
    return (
      <div className="space-y-4">
        <div className="flex gap-3 max-w-sm">
          <input type="number" value={val} onChange={(e) => { setVal(Number(e.target.value)); onStatus("Converted"); }} className="flex-1 p-2 rounded-lg border border-border bg-surface font-mono" />
          <select value={unit} onChange={(e) => setUnit(e.target.value)} className="p-2 rounded-lg border border-border bg-surface">
            <option value="C">°C</option><option value="F">°F</option><option value="K">K</option>
          </select>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {[["Celsius", `${c.toFixed(2)} °C`], ["Fahrenheit", `${f.toFixed(2)} °F`], ["Kelvin", `${k.toFixed(2)} K`]].map(([l, v]) => (
            <div key={l} className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">{l}</div><div className="font-mono font-bold text-lg">{v}</div></div>
          ))}
        </div>
      </div>
    );
  }

  const table = UNIT_TABLES[slug] || UNIT_TABLES["length-converter"];
  const base = val * (table[unit] ?? 1);
  return (
    <div className="space-y-4">
      <div className="flex gap-3 max-w-sm">
        <input type="number" value={val} onChange={(e) => setVal(Number(e.target.value))} className="flex-1 p-2 rounded-lg border border-border bg-surface font-mono" />
        <select value={unit} onChange={(e) => setUnit(e.target.value)} className="p-2 rounded-lg border border-border bg-surface">
          {Object.keys(table).map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(table).map(([u, factor]) => (
          <div key={u} className="p-3 rounded-xl border border-border bg-surface-2">
            <div className="text-xs text-muted">{u}</div>
            <div className="font-mono font-bold text-sm">{(base / factor).toLocaleString(undefined, { maximumFractionDigits: 6 })}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScientificCalcPanel({ onStatus }: { onStatus: (m: string) => void }) {
  const [expr, setExpr] = useState("sin(30) + sqrt(144)");
  const [deg, setDeg] = useState(true);
  const [history, setHistory] = useState<string[]>([]);

  const evalExpr = (raw: string): string => {
    try {
      const toRad = (x: number) => (deg ? (x * Math.PI) / 180 : x);
      const sin = (x: number) => Math.sin(toRad(x));
      const cos = (x: number) => Math.cos(toRad(x));
      const tan = (x: number) => Math.tan(toRad(x));
      const sqrt = Math.sqrt;
      const log = Math.log10;
      const ln = Math.log;
      const pi = Math.PI;
      const e = Math.E;
      const clean = raw.replace(/\^/g, "**").replace(/π/g, "pi").replace(/√/g, "sqrt");
      const val = Function("sin", "cos", "tan", "sqrt", "log", "ln", "pi", "e", `"use strict"; return (${clean});`)(
        sin, cos, tan, sqrt, log, ln, pi, e
      );
      if (typeof val === "number" && !isNaN(val)) return Number(val.toPrecision(12)).toString();
      return String(val);
    } catch {
      return "Error";
    }
  };

  const result = evalExpr(expr);
  const pushKey = (k: string) => {
    if (k === "AC") setExpr("");
    else if (k === "DEL") setExpr((p) => p.slice(0, -1));
    else if (k === "=") {
      const r = evalExpr(expr);
      if (r !== "Error") setHistory((h) => [`${expr} = ${r}`, ...h.slice(0, 7)]);
      onStatus(`${expr} = ${r}`);
    } else {
      setExpr((p) => p + k);
    }
  };

  const keys = [
    ["sin(", "cos(", "tan(", "DEL", "AC"],
    ["ln(", "log(", "sqrt(", "(", ")"],
    ["7", "8", "9", "/", "^"],
    ["4", "5", "6", "*", "pi"],
    ["1", "2", "3", "-", "e"],
    ["0", ".", "%", "+", "="],
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-7 brutal-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => setDeg((d) => !d)} className="px-2.5 py-1 brutal-btn bg-[var(--paper)] mono-label text-[10px] font-bold">
            {deg ? "DEG" : "RAD"}
          </button>
          <span className="mono-label text-[10px] text-[var(--ink-muted)]">SCIENTIFIC KEYPAD</span>
        </div>
        <input value={expr} onChange={(e) => setExpr(e.target.value)} className="w-full p-3 rounded-lg border-[1.5px] border-[var(--border-ink)] bg-[var(--paper)] font-mono text-base font-bold text-right" />
        <div className="p-3 rounded-lg border border-[var(--border-ink)] bg-[var(--paper-3)] font-mono text-2xl font-black text-right">
          = {result}
        </div>
        <div className="grid grid-cols-5 gap-2">
          {keys.flat().map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => pushKey(k)}
              className={`py-2.5 rounded-lg font-mono text-xs font-bold brutal-btn ${
                k === "="
                  ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)]"
                  : k === "AC" || k === "DEL"
                  ? "bg-[#ff7e6b] text-[#111]"
                  : "bg-[var(--paper-2)]"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
      <div className="lg:col-span-5 brutal-card p-4 space-y-2">
        <div className="mono-label font-bold text-[var(--ink-muted)]">HISTORY</div>
        {history.length === 0 ? (
          <p className="text-xs text-[var(--ink-muted)]">Press = to save expressions to history.</p>
        ) : (
          <div className="space-y-1.5 font-mono text-xs">
            {history.map((h, i) => (
              <button key={i} type="button" onClick={() => setExpr(h.split(" = ")[0])} className="w-full text-left p-2 rounded border border-[var(--border-ink)] bg-[var(--paper)] hover:bg-[var(--paper-3)]">
                {h}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MathTool({ slug, onStatus }: ToolProps) {
  const [a, setA] = useState(25);
  const [b, setB] = useState(200);
  const [c, setC] = useState(-10);
  const [listInput, setListInput] = useState("10, 20, 30, 40, 50");

  const resultCards = useMemo(() => {
    const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
    switch (slug) {
      case "percentage-calculator":
        return [[`${a}% of ${b}`, ((a / 100) * b).toFixed(4)], [`${a} is what % of ${b}`, `${((a / Math.max(1e-9, b)) * 100).toFixed(2)}%`]];
      case "percentage-change":
        return [["Change %", `${(((b - a) / Math.max(1e-9, Math.abs(a))) * 100).toFixed(2)}%`], ["Difference", (b - a).toFixed(4)]];
      case "ratio-calculator":
      case "proportion-calculator": {
        const g = gcd(Math.round(a), Math.round(b)) || 1;
        return [["Simplified Ratio", `${Math.round(a) / g} : ${Math.round(b) / g}`], ["Decimal", (a / Math.max(1e-9, b)).toFixed(4)]];
      }
      case "unit-price":
        return [["Price per Unit", `$${(a / Math.max(1e-9, b)).toFixed(4)}`]];
      case "average-calculator":
      case "weighted-average": {
        const nums = listInput.split(/[\s,]+/).map(Number).filter((n) => !isNaN(n));
        const sum = nums.reduce((s, n) => s + n, 0);
        const sorted = [...nums].sort((x, y) => x - y);
        const mid = sorted.length ? (sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : 0;
        return [["Mean", nums.length ? (sum / nums.length).toFixed(4) : "0"], ["Median", String(mid)], ["Sum", String(sum)], ["Count", String(nums.length)]];
      }
      case "prime-checker": {
        const n = Math.max(0, Math.floor(a));
        let prime = n >= 2;
        for (let i = 2; i * i <= n; i++) if (n % i === 0) { prime = false; break; }
        return [["Number", String(n)], ["Is Prime?", prime ? "YES (Prime)" : "NO (Composite)"]];
      }
      case "gcd-lcm": {
        const x = Math.max(1, Math.round(a)), y = Math.max(1, Math.round(b));
        const g = gcd(x, y);
        return [["GCD", String(g)], ["LCM", String((x * y) / g)]];
      }
      case "factorial-calculator": {
        let f = BigInt(1);
        for (let i = 2; i <= Math.min(100, Math.max(0, Math.floor(a))); i++) f *= BigInt(i);
        return [[`${Math.min(100, Math.max(0, Math.floor(a)))}!`, f.toString()]];
      }
      case "exponent-calculator":
        return [[`${a}^${b}`, String(Math.pow(a, b))], [`√${a}`, Math.sqrt(Math.max(0, a)).toFixed(6)]];
      case "logarithm-calculator":
        return [[`ln(${a})`, Math.log(Math.max(1e-9, a)).toFixed(6)], [`log10(${a})`, Math.log10(Math.max(1e-9, a)).toFixed(6)], [`log2(${a})`, Math.log2(Math.max(1e-9, a)).toFixed(6)]];
      case "modulo-calculator":
        return [[`${a} mod ${b}`, String(b !== 0 ? a % b : 0)]];
      case "quadratic-solver": {
        const disc = b * b - 4 * a * c;
        if (a === 0) return [["Linear root", String(-c / Math.max(1e-9, b))]];
        if (disc >= 0) {
          return [["x₁", ((-b + Math.sqrt(disc)) / (2 * a)).toFixed(4)], ["x₂", ((-b - Math.sqrt(disc)) / (2 * a)).toFixed(4)], ["Discriminant", disc.toFixed(2)]];
        }
        return [["x₁, x₂", `${(-b / (2 * a)).toFixed(3)} ± ${(Math.sqrt(-disc) / (2 * a)).toFixed(3)}i`]];
      }
      case "fraction-calculator": {
        const g = gcd(Math.round(a), Math.round(b)) || 1;
        return [["Simplified", `${Math.round(a) / g}/${Math.round(b) / g}`], ["Decimal", (a / Math.max(1e-9, b)).toFixed(6)]];
      }
      default:
        return [];
    }
  }, [slug, a, b, c, listInput]);

  if (slug === "scientific-calculator" || slug === "scientific-calculator-pro") {
    return <ScientificCalcPanel onStatus={onStatus} />;
  }

  return (
    <div className="space-y-4">
      {slug === "average-calculator" || slug === "weighted-average" ? (
        <input value={listInput} onChange={(e) => setListInput(e.target.value)} className="w-full p-3 rounded-xl border border-border bg-surface font-mono text-sm" />
      ) : (
        <div className="grid sm:grid-cols-3 gap-3 max-w-lg">
          <label className="text-xs font-semibold">Value A<input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface font-mono" /></label>
          {!["prime-checker", "factorial-calculator", "logarithm-calculator"].includes(slug) && (
            <label className="text-xs font-semibold">Value B<input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface font-mono" /></label>
          )}
          {slug === "quadratic-solver" && (
            <label className="text-xs font-semibold">Value C<input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface font-mono" /></label>
          )}
        </div>
      )}
      <div className="grid sm:grid-cols-3 gap-3">
        {resultCards.map(([k, v]) => (
          <div key={k} className="p-3 rounded-xl border border-border bg-surface-2">
            <div className="text-xs text-muted">{k}</div>
            <div className="font-mono font-bold text-lg break-all">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FinanceHealthTool({ slug }: ToolProps) {
  const [p, setP] = useState(10000);
  const [r, setR] = useState(8);
  const [t, setT] = useState(5);

  const cards = useMemo(() => {
    switch (slug) {
      case "loan-calculator":
      case "emi-calculator": {
        const monthlyR = r / 12 / 100;
        const n = Math.max(1, t * 12);
        const emi = monthlyR === 0 ? p / n : (p * monthlyR * Math.pow(1 + monthlyR, n)) / (Math.pow(1 + monthlyR, n) - 1);
        return [["Monthly Payment", emi.toFixed(2)], ["Total Payment", (emi * n).toFixed(2)], ["Total Interest", (emi * n - p).toFixed(2)]];
      }
      case "cagr-calculator": {
        const cagr = (Math.pow(Math.max(1, r) / Math.max(1, p), 1 / Math.max(1, t)) - 1) * 100;
        return [["CAGR", `${cagr.toFixed(2)}%`]];
      }
      case "sip-calculator": {
        const i = r / 12 / 100;
        const n = t * 12;
        const fv = p * ((Math.pow(1 + i, n) - 1) / Math.max(1e-9, i)) * (1 + i);
        return [["Future Value", fv.toFixed(0)], ["Invested", (p * n).toFixed(0)]];
      }
      case "rule-of-72":
        return [["Years to Double", (72 / Math.max(0.1, r)).toFixed(2)]];
      case "discount-calculator":
        return [["Final Price", (p * (1 - r / 100)).toFixed(2)], ["You Save", ((p * r) / 100).toFixed(2)]];
      case "tip-calculator":
      case "split-bill": {
        const total = p * (1 + r / 100);
        return [["Total w/ Tip", total.toFixed(2)], [`Per Person (${Math.max(1, t)})`, (total / Math.max(1, t)).toFixed(2)]];
      }
      case "inflation-calculator":
        return [["Future Cost", (p * Math.pow(1 + r / 100, t)).toFixed(2)]];
      case "savings-goal":
        return [["Monthly Saving Needed", (p / Math.max(1, t * 12)).toFixed(2)]];
      case "bmi-calculator": {
        const hM = Math.max(0.5, r / 100);
        const bmi = p / (hM * hM);
        return [["BMI", bmi.toFixed(1)], ["Category", bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese"]];
      }
      case "calorie-calculator":
        return [["Est. Maintenance (TDEE)", `${Math.round((10 * p + 6.25 * r - 5 * t + 5) * 1.45)} kcal/day`]];
      case "fuel-cost-calculator":
        return [["Fuel Cost", ((p / Math.max(1, r)) * t).toFixed(2)]];
      case "electricity-cost-calculator":
        return [["Cost", (((p * r) / 1000) * t).toFixed(2)]];
      case "pace-calculator": {
        const minPerKm = t / Math.max(0.1, p);
        const min = Math.floor(minPerKm);
        const sec = Math.round((minPerKm - min) * 60);
        return [["Pace", `${min}:${String(sec).padStart(2, "0")} /km`], ["Speed", `${((p / Math.max(0.1, t)) * 60).toFixed(2)} km/h`]];
      }
      default:
        return [];
    }
  }, [slug, p, r, t]);

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3 max-w-lg">
        <label className="text-xs font-semibold">{slug === "bmi-calculator" || slug === "calorie-calculator" ? "Weight (kg)" : slug === "pace-calculator" ? "Distance (km)" : "Principal / Amount"}<input type="number" value={p} onChange={(e) => setP(Number(e.target.value))} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface font-mono" /></label>
        <label className="text-xs font-semibold">{slug === "bmi-calculator" || slug === "calorie-calculator" ? "Height (cm)" : "Rate / % / Watts"}<input type="number" value={r} onChange={(e) => setR(Number(e.target.value))} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface font-mono" /></label>
        <label className="text-xs font-semibold">{slug === "pace-calculator" ? "Minutes" : slug === "split-bill" || slug === "tip-calculator" ? "People" : "Years / Age / Price"}<input type="number" value={t} onChange={(e) => setT(Number(e.target.value))} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface font-mono" /></label>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        {cards.map(([k, v]) => (
          <div key={k} className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">{k}</div><div className="font-mono font-bold text-lg">{v}</div></div>
        ))}
      </div>
    </div>
  );
}

function TimeAndClockTool({ slug, onStatus }: ToolProps) {
  const [dateA, setDateA] = useState(new Date().toISOString().slice(0, 10));
  const [dateB, setDateB] = useState(new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10));
  const [daysDelta, setDaysDelta] = useState(30);
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(slug === "pomodoro-timer" ? 25 * 60 * 1000 : slug === "countdown-timer" ? 5 * 60 * 1000 : 0);

  useEffect(() => {
    if (!running) return;
    const isCountDown = slug === "pomodoro-timer" || slug === "countdown-timer";
    const id = window.setInterval(() => {
      setElapsedMs((prev) => (isCountDown ? Math.max(0, prev - 1000) : prev + 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [running, slug]);

  if (slug === "stopwatch" || slug === "pomodoro-timer" || slug === "countdown-timer") {
    const totalSec = Math.floor(elapsedMs / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return (
      <div className="space-y-4">
        <div className="text-5xl font-mono font-black tracking-tight">{String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}</div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setRunning((v) => !v)} className="btn-primary flex items-center gap-2">
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />} {running ? "Pause" : "Start"}
          </button>
          <button type="button" onClick={() => { setRunning(false); setElapsedMs(slug === "pomodoro-timer" ? 25 * 60 * 1000 : slug === "countdown-timer" ? 5 * 60 * 1000 : 0); }} className="btn-secondary flex items-center gap-2">
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>
      </div>
    );
  }

  if (slug === "world-clock" || slug === "timezone-converter") {
    const zones = ["UTC", "America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"];
    const now = new Date();
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {zones.map((z) => (
          <div key={z} className="p-3 rounded-xl border border-border bg-surface-2">
            <div className="text-xs text-muted">{z}</div>
            <div className="font-mono font-bold text-base mt-1">{new Intl.DateTimeFormat("en-GB", { timeZone: z, dateStyle: "short", timeStyle: "medium" }).format(now)}</div>
          </div>
        ))}
      </div>
    );
  }

  const d1 = new Date(dateA);
  const d2 = new Date(dateB);
  const diffDays = Math.round((d2.getTime() - d1.getTime()) / 86400_000);
  const added = new Date(d1.getTime() + daysDelta * 86400_000);
  const startOfYear = new Date(d1.getFullYear(), 0, 1);
  const weekNum = Math.ceil(((d1.getTime() - startOfYear.getTime()) / 86400_000 + startOfYear.getDay() + 1) / 7);

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3 max-w-xl">
        <label className="text-xs font-semibold">Date A<input type="date" value={dateA} onChange={(e) => { setDateA(e.target.value); onStatus("Updated"); }} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface" /></label>
        <label className="text-xs font-semibold">Date B<input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface" /></label>
        <label className="text-xs font-semibold">Add Days<input type="number" value={daysDelta} onChange={(e) => setDaysDelta(Number(e.target.value))} className="mt-1 w-full p-2 rounded-lg border border-border bg-surface font-mono" /></label>
      </div>
      <div className="grid sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Day Difference</div><div className="font-mono font-bold">{diffDays} days</div></div>
        <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">ISO 8601</div><div className="font-mono font-bold text-xs">{d1.toISOString()}</div></div>
        <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Unix Epoch (s)</div><div className="font-mono font-bold">{Math.floor(d1.getTime() / 1000)}</div></div>
        <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Week # / Added Date</div><div className="font-mono font-bold text-xs">W{weekNum} · {added.toISOString().slice(0, 10)}</div></div>
      </div>
    </div>
  );
}

function RandomAndBaseTool({ slug, onStatus }: ToolProps) {
  const [val, setVal] = useState("255");
  const [fromBase, setFromBase] = useState(10);
  const [out, setOut] = useState("");
  const [items, setItems] = useState("Pizza\nSushi\nTacos\nPasta");

  const runRandom = () => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    if (slug === "random-color") {
      const hex = `#${(arr[0] & 0xffffff).toString(16).padStart(6, "0")}`;
      setOut(hex);
      onStatus(`Generated ${hex}`);
    } else if (slug === "dice-roller") {
      setOut(`Dice (d6): ${(arr[0] % 6) + 1} · Coin: ${arr[0] % 2 === 0 ? "Heads" : "Tails"}`);
    } else if (slug === "random-name") {
      const first = ["Ada", "Alan", "Grace", "Linus", "Margaret", "Ken", "Tim", "Barbara"];
      const last = ["Lovelace", "Turing", "Hopper", "Torvalds", "Hamilton", "Thompson", "Berners-Lee", "Liskov"];
      setOut(`${first[arr[0] % first.length]} ${last[(arr[0] >> 4) % last.length]}`);
    } else if (slug === "random-picker") {
      const list = items.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      setOut(list.length ? list[arr[0] % list.length] : "");
    } else {
      setOut(String((arr[0] % 100) + 1));
    }
  };

  if (slug === "number-to-words") {
    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    const toWords = (n: number): string => {
      if (n === 0) return "Zero";
      if (n < 20) return ones[n];
      if (n < 100) return `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`;
      if (n < 1000) return `${ones[Math.floor(n / 100)]} Hundred${n % 100 ? " " + toWords(n % 100) : ""}`;
      if (n < 1_000_000) return `${toWords(Math.floor(n / 1000))} Thousand${n % 1000 ? " " + toWords(n % 1000) : ""}`;
      if (n < 1_000_000_000) return `${toWords(Math.floor(n / 1_000_000))} Million${n % 1_000_000 ? " " + toWords(n % 1_000_000) : ""}`;
      return "Number too large";
    };
    const parsed = Math.max(0, Math.floor(Number(val.replace(/,/g, "")) || 0));
    const words = toWords(parsed);
    return (
      <div className="brutal-card p-5 space-y-4">
        <input value={val} onChange={(e) => setVal(e.target.value)} className="w-full p-3 rounded-lg border-[1.5px] border-[var(--border-ink)] bg-[var(--paper)] font-mono text-lg font-bold" />
        <div className="p-4 rounded-lg border border-[var(--border-ink)] bg-[var(--paper-3)] font-bold text-lg">{words}</div>
        <button type="button" onClick={() => { navigator.clipboard.writeText(words); onStatus("Copied words"); }} className="px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn text-xs font-bold inline-flex items-center gap-2">
          <Copy className="w-3.5 h-3.5" /> Copy Words
        </button>
      </div>
    );
  }

  if (slug === "number-base-converter" || slug === "roman-numerals") {
    const num = parseInt(val, fromBase) || 0;
    const toRoman = (n: number) => {
      if (n <= 0 || n >= 4000) return "1–3999 only";
      const map: [number, string][] = [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
      let res = "", rem = n;
      for (const [v, sym] of map) while (rem >= v) { res += sym; rem -= v; }
      return res;
    };
    return (
      <div className="space-y-4">
        <div className="flex gap-3 max-w-md">
          <input value={val} onChange={(e) => setVal(e.target.value)} className="flex-1 p-2 rounded-lg border border-border bg-surface font-mono" />
          {slug === "number-base-converter" && (
            <select value={fromBase} onChange={(e) => setFromBase(Number(e.target.value))} className="p-2 rounded-lg border border-border bg-surface">
              <option value={2}>Bin (2)</option><option value={8}>Oct (8)</option><option value={10}>Dec (10)</option><option value={16}>Hex (16)</option>
            </select>
          )}
        </div>
        <div className="grid sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Decimal</div><div className="font-mono font-bold">{num}</div></div>
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Hex</div><div className="font-mono font-bold">0x{num.toString(16).toUpperCase()}</div></div>
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Binary</div><div className="font-mono font-bold text-xs break-all">{num.toString(2)}</div></div>
          <div className="p-3 rounded-xl border border-border bg-surface-2"><div className="text-xs text-muted">Roman</div><div className="font-mono font-bold">{toRoman(num)}</div></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {slug === "random-picker" && (
        <textarea value={items} onChange={(e) => setItems(e.target.value)} rows={5} className="w-full max-w-md p-3 rounded-xl border border-border bg-surface text-sm" />
      )}
      <button type="button" onClick={runRandom} className="btn-primary">Generate</button>
      {out && (
        <div className="p-4 rounded-xl border border-border bg-surface-2 font-mono text-2xl font-bold flex items-center gap-3">
          {slug === "random-color" && <span className="w-8 h-8 rounded-lg border border-border" style={{ backgroundColor: out }} />}
          <span>{out}</span>
        </div>
      )}
    </div>
  );
}

function QrBarcodeTool({ slug, onStatus }: ToolProps) {
  const [fieldA, setFieldA] = useState(slug === "wifi-qr" ? "MyWiFiNetwork" : slug === "vcard-qr" ? "Ada Lovelace" : "4006381333931");
  const [fieldB, setFieldB] = useState(slug === "wifi-qr" ? "SuperSecretPass" : "ada@example.com");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [scanned, setScanned] = useState("");

  useEffect(() => {
    if (slug === "wifi-qr" || slug === "vcard-qr") {
      const payload = slug === "wifi-qr" ? `WIFI:T:WPA;S:${fieldA};P:${fieldB};;` : `BEGIN:VCARD\nVERSION:3.0\nFN:${fieldA}\nEMAIL:${fieldB}\nEND:VCARD`;
      QRCode.toDataURL(payload, { width: 280, margin: 2 }).then(setQrDataUrl).catch(() => {});
    }
  }, [slug, fieldA, fieldB]);

  const scanFile = async (f: File) => {
    if ("BarcodeDetector" in window) {
      try {
        // @ts-expect-error Browser BarcodeDetector API
        const detector = new window.BarcodeDetector({ formats: ["qr_code", "ean_13", "upc_a", "code_128"] });
        const bmp = await createImageBitmap(f);
        const hits = await detector.detect(bmp);
        bmp.close();
        setScanned(hits.map((h: { rawValue: string }) => h.rawValue).join("\n") || "No QR/barcode found in image.");
        onStatus(`Detected ${hits.length} code(s)`);
        return;
      } catch {}
    }
    setScanned("BarcodeDetector API is not supported in this browser engine.");
  };

  if (slug === "qr-scanner") {
    return (
      <div className="space-y-4">
        <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) scanFile(f); }} />
        {scanned && <pre className="p-4 rounded-xl border border-border bg-surface-2 font-mono text-xs">{scanned}</pre>}
      </div>
    );
  }

  if (slug === "ean-barcode" || slug === "upc-barcode") {
    const digits = fieldA.replace(/\D/g, "").slice(0, slug === "upc-barcode" ? 12 : 13);
    return (
      <div className="space-y-4">
        <input value={fieldA} onChange={(e) => setFieldA(e.target.value)} className="px-3 py-2 rounded-lg border border-border bg-surface font-mono" />
        <div className="p-4 rounded-xl border border-border bg-white inline-block">
          <svg width="240" height="80" viewBox="0 0 240 80">
            {digits.split("").map((d, i) => {
              const w = ((Number(d) % 3) + 1) * 2;
              return <rect key={i} x={14 + i * 16} y={8} width={w} height={54} fill="#000" />;
            })}
            <text x="120" y="75" textAnchor="middle" fontSize="12" fontFamily="monospace" fill="#000">{digits}</text>
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3 max-w-md">
        <input value={fieldA} onChange={(e) => setFieldA(e.target.value)} placeholder={slug === "wifi-qr" ? "SSID" : "Full Name"} className="px-3 py-2 rounded-lg border border-border bg-surface text-sm" />
        <input value={fieldB} onChange={(e) => setFieldB(e.target.value)} placeholder={slug === "wifi-qr" ? "Password" : "Email"} className="px-3 py-2 rounded-lg border border-border bg-surface text-sm" />
      </div>
      {qrDataUrl && (
        <div className="space-y-2">
          <img src={qrDataUrl} alt="QR Code" className="rounded-xl border border-border" />
          <a href={qrDataUrl} download={`${slug}.png`} className="btn-primary inline-flex items-center gap-2"><Download className="w-4 h-4" /> Download PNG</a>
        </div>
      )}
    </div>
  );
}

export function UtilitiesParityRenderer(props: ToolProps) {
  const kind = UTIL_KIND[props.slug];
  if (!kind) return null;
  if (kind === "unit") return <UnitTool {...props} />;
  if (kind === "math") return <MathTool {...props} />;
  if (kind === "finance") return <FinanceHealthTool {...props} />;
  if (kind === "time") return <TimeAndClockTool {...props} />;
  if (kind === "random") return <RandomAndBaseTool {...props} />;
  return <QrBarcodeTool {...props} />;
}
