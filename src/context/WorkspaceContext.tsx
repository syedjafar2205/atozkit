"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { LangCode } from "@/data/i18n";

export interface RecentFileEntry {
  id: string;
  name: string;
  size: number;
  type: string;
  toolSlug: string;
  timestamp: number;
}

interface WorkspaceContextValue {
  theme: "dark" | "light";
  toggleTheme: () => void;
  setTheme: (t: "dark" | "light") => void;
  favorites: string[];
  toggleFavorite: (slug: string) => void;
  isFavorite: (slug: string) => boolean;
  recentTools: string[];
  recordToolUse: (slug: string) => void;
  recentFiles: RecentFileEntry[];
  recordFileUse: (file: File, toolSlug: string) => void;
  clearWorkspaceData: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  localModalOpen: boolean;
  setLocalModalOpen: (v: boolean) => void;
  coffeeModalOpen: boolean;
  setCoffeeModalOpen: (v: boolean) => void;
  pendingFile: File | null;
  setPendingFile: (f: File | null) => void;
  pendingText: string | null;
  setPendingText: (t: string | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  lang: LangCode;
  setLang: (l: LangCode) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const STORAGE_KEY = "localkit_workspace_v1";

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<"dark" | "light">("light");
  const [favorites, setFavorites] = useState<string[]>(["json-formatter", "image-compress", "pdf-merge"]);
  const [recentTools, setRecentTools] = useState<string[]>([]);
  const [recentFiles, setRecentFiles] = useState<RecentFileEntry[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localModalOpen, setLocalModalOpen] = useState(false);
  const [coffeeModalOpen, setCoffeeModalOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [lang, setLang] = useState<LangCode>("en");
  const [hydrated, setHydrated] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2200);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.theme === "light" || parsed.theme === "dark") {
          setThemeState(parsed.theme);
          document.documentElement.setAttribute("data-theme", parsed.theme);
        }
        if (Array.isArray(parsed.favorites)) setFavorites(parsed.favorites);
        if (Array.isArray(parsed.recentTools)) setRecentTools(parsed.recentTools);
        if (Array.isArray(parsed.recentFiles)) setRecentFiles(parsed.recentFiles);
        if (parsed.lang) setLang(parsed.lang);
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ theme, favorites, recentTools, recentFiles, lang })
      );
    } catch {
      // ignore storage errors
    }
  }, [theme, favorites, recentTools, recentFiles, lang, hydrated]);

  const setTheme = useCallback((t: "dark" | "light") => {
    setThemeState(t);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const toggleFavorite = useCallback((slug: string) => {
    setFavorites((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev]
    );
  }, []);

  const isFavorite = useCallback(
    (slug: string) => favorites.includes(slug),
    [favorites]
  );

  const recordToolUse = useCallback((slug: string) => {
    setRecentTools((prev) => [slug, ...prev.filter((s) => s !== slug)].slice(0, 20));
  }, []);

  const recordFileUse = useCallback((file: File, toolSlug: string) => {
    const entry: RecentFileEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
      toolSlug,
      timestamp: Date.now(),
    };
    setRecentFiles((prev) => [entry, ...prev].slice(0, 15));
  }, []);

  const clearWorkspaceData = useCallback(() => {
    setFavorites([]);
    setRecentTools([]);
    setRecentFiles([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        favorites,
        toggleFavorite,
        isFavorite,
        recentTools,
        recordToolUse,
        recentFiles,
        recordFileUse,
        clearWorkspaceData,
        sidebarCollapsed,
        setSidebarCollapsed,
        searchOpen,
        setSearchOpen,
        localModalOpen,
        setLocalModalOpen,
        coffeeModalOpen,
        setCoffeeModalOpen,
        pendingFile,
        setPendingFile,
        pendingText,
        setPendingText,
        toastMessage,
        showToast,
        lang,
        setLang,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
