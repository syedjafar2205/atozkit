"use client";

import React, { useRef } from "react";
import { Upload } from "lucide-react";

interface FilePickerButtonProps {
  label?: string;
  accept?: string;
  multiple?: boolean;
  selectedLabel?: string;
  onFiles: (files: File[]) => void;
}

export function FilePickerButton({
  label = "Choose File",
  accept,
  multiple = false,
  selectedLabel,
  onFiles,
}: FilePickerButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const list = Array.from(e.target.files || []);
          if (list.length > 0) onFiles(list);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase tracking-wide brutal-btn ring-2 ring-[var(--accent-yellow)]/30"
      >
        <Upload className="w-4 h-4" />
        {label}
      </button>
      {selectedLabel && (
        <span className="mono-label text-[var(--ink-muted)] truncate max-w-xs">
          {selectedLabel}
        </span>
      )}
    </div>
  );
}
