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
      <rect x="8" y="8" width="240" height="240" rx="36" fill="#111111" />
      <rect x="24" y="24" width="96" height="96" rx="14" fill="#f5d90a" />
      <rect x="136" y="24" width="96" height="96" rx="14" fill="#6d7ff2" />
      <rect x="24" y="136" width="96" height="96" rx="14" fill="#ff6b5b" />
      <rect x="136" y="136" width="96" height="96" rx="14" fill="#8be26b" />
    </svg>
  );
}
