"use client";

import { Settings, Trash2 } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";

export default function SettingsPage() {
  const { theme, setTheme, clearWorkspaceData, favorites, recentTools, recentFiles } =
    useWorkspace();

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-6 h-6" />
        <h1 className="font-black text-3xl uppercase tracking-tight">Settings</h1>
      </div>

      <div className="brutal-card p-6 space-y-4">
        <h2 className="font-black text-lg uppercase">Appearance</h2>
        <div className="flex gap-3">
          <button
            onClick={() => setTheme("dark")}
            className={`px-4 py-2 text-sm font-bold border-2 ${
              theme === "dark"
                ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                : "bg-[var(--paper)] border-[var(--border-ink)]"
            }`}
          >
            Dark Theme
          </button>
          <button
            onClick={() => setTheme("light")}
            className={`px-4 py-2 text-sm font-bold border-2 ${
              theme === "light"
                ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                : "bg-[var(--paper)] border-[var(--border-ink)]"
            }`}
          >
            Light Theme
          </button>
        </div>
      </div>

      <div className="brutal-card p-6 space-y-4">
        <h2 className="font-black text-lg uppercase">Local Browser Storage</h2>
        <p className="text-sm text-[var(--ink-muted)]">
          Currently storing {favorites.length} favorite tools, {recentTools.length} recent tools, and{" "}
          {recentFiles.length} recent file entries in your browser&apos;s localStorage.
        </p>
        <button
          onClick={clearWorkspaceData}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#ff7e6b] text-[#101010] font-bold text-sm brutal-btn"
        >
          <Trash2 className="w-4 h-4" />
          Clear all local history & favorites
        </button>
      </div>
    </div>
  );
}
