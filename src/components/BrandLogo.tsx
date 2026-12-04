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
        <radialGradient id="azBrandBg" cx="30%" cy="20%" r="85%">
          <stop offset="0%" stopColor="#17253d" />
          <stop offset="100%" stopColor="#070b12" />
        </radialGradient>
        <linearGradient id="azBrandRing" x1="16" y1="16" x2="240" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.7" />
          <stop offset="50%" stopColor="#6366f1" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#34d399" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id="azBrandLeft" x1="36" y1="196" x2="128" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="azBrandRight" x1="132" y1="192" x2="216" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <rect width="256" height="256" rx="60" fill="url(#azBrandBg)" />
      <rect x="6" y="6" width="244" height="244" rx="56" stroke="url(#azBrandRing)" strokeWidth="5" />
      <path
        d="M40 190 L78 66 L116 190"
        stroke="url(#azBrandLeft)"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M55 152 H101"
        stroke="#38bdf8"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <path
        d="M140 70 H214 L140 186 H214"
        stroke="url(#azBrandRight)"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
