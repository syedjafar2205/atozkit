"use client";

export function BrandLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="azLogoGrad" x1="24" y1="24" x2="232" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a78bfa" />
        </linearGradient>
        <linearGradient id="azLogoAccent" x1="64" y1="180" x2="192" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <rect width="256" height="256" rx="60" fill="#090d16" />
      <rect x="8" y="8" width="240" height="240" rx="54" stroke="url(#azLogoGrad)" strokeOpacity="0.4" strokeWidth="4" />
      <path
        d="M44 192 L88 64 H114 L132 118"
        stroke="url(#azLogoGrad)"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M64 146 H112"
        stroke="url(#azLogoAccent)"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <path
        d="M126 68 H206 L130 188 H210"
        stroke="url(#azLogoAccent)"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
