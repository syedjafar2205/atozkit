"use client";

export function BrandLogo({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="8" y="8" width="240" height="240" rx="48" fill="#141418" />
      <rect x="18" y="18" width="220" height="220" rx="40" fill="#ff6b35" />
      <path d="M18 148 L238 72 V218 C238 230 228 238 216 238 H40 C28 238 18 228 18 216 Z" fill="#141418" />
      <path
        d="M52 184 L86 72 L120 184 M64 148 H108"
        stroke="#ffffff"
        strokeWidth="20"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M142 78 H206 L142 178 H206"
        stroke="#ffd166"
        strokeWidth="20"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
