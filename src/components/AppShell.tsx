"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Home,
  Clock,
  Star,
  Settings,
  Shield,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  ArrowRight,
  Coffee,
  Copy,
} from "lucide-react";
import QRCode from "qrcode";
import { CATEGORIES, TOOLS, getToolsForCategory } from "@/data/catalog";
import { LANGUAGES, LangCode, UI_STRINGS } from "@/data/i18n";
import { useWorkspace } from "@/context/WorkspaceContext";
import { CategoryIcon } from "./CategoryIcon";
import { BrandLogo } from "./BrandLogo";
import { PwaInstallButton } from "./PwaManager";
import { detectBestToolForFile, detectBestToolForText } from "@/lib/fileUtils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    sidebarCollapsed,
    setSidebarCollapsed,
    searchOpen,
    setSearchOpen,
    localModalOpen,
    setLocalModalOpen,
    coffeeModalOpen,
    setCoffeeModalOpen,
    showToast,
    recentTools,
    favorites,
    recentFiles,
    setPendingFile,
    setPendingText,
    toastMessage,
    lang,
    setLang,
  } = useWorkspace();
  const t = UI_STRINGS[lang];

  const [toolsExpanded, setToolsExpanded] = useState(true);
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [upiQr, setUpiQr] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (coffeeModalOpen && !upiQr) {
      QRCode.toDataURL("upi://pay?pa=syed2205@ybl&pn=AtoZ%20Kit&cu=INR", {
        width: 220,
        margin: 2,
      })
        .then(setUpiQr)
        .catch(() => {});
    }
  }, [coffeeModalOpen, upiQr]);

  // Global keyboard shortcuts: Ctrl+K (search), Ctrl+O (open file), Ctrl+V (paste on non-input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        fileInputRef.current?.click();
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setLocalModalOpen(false);
        setMobileMenuOpen(false);
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            const slug = detectBestToolForFile(file);
            setPendingFile(file);
            router.push(`/tools/${slug}`);
            return;
          }
        }
      }
      const text = e.clipboardData?.getData("text/plain");
      if (text && text.trim().length > 0 && pathname === "/") {
        e.preventDefault();
        const slug = detectBestToolForText(text);
        setPendingText(text);
        router.push(`/tools/${slug}`);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("paste", onPaste);
    };
  }, [searchOpen, setSearchOpen, setLocalModalOpen, setPendingFile, setPendingText, router, pathname]);

  useEffect(() => {
    if (searchOpen) {
      setQuery("");
      setSelectedIdx(0);
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [searchOpen]);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q))
    ).slice(0, 14);
  }, [query]);

  const handleGlobalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const slug = detectBestToolForFile(file);
    setPendingFile(file);
    router.push(`/tools/${slug}`);
    e.target.value = "";
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--paper-2)] text-[var(--ink)] select-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-4 h-14 border-b-2 border-[var(--border-ink)]">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 font-extrabold tracking-tight text-base"
        >
          <BrandLogo className="w-7 h-7 shrink-0" />
          {!sidebarCollapsed && <span>AtoZ Kit</span>}
        </Link>
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden md:inline-flex p-1.5 hover:bg-[var(--paper-3)] border border-transparent hover:border-[var(--border-ink)]"
        >
          {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="md:hidden p-1.5"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search trigger */}
      <div className="p-3 border-b-2 border-[var(--border-ink)]">
        <button
          onClick={() => {
            setSearchOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-[var(--paper-2)] brutal-btn text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Search everything</span>}
          </span>
          {!sidebarCollapsed && (
            <span className="flex items-center gap-1 shrink-0">
              <kbd className="mono-label px-1.5 py-0.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded text-[10px]">
                Ctrl
              </kbd>
              <kbd className="mono-label px-1.5 py-0.5 bg-[var(--paper)] border border-[var(--border-ink)] rounded text-[10px]">
                K
              </kbd>
            </span>
          )}
        </button>
      </div>

      {/* Primary Nav */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-bold border transition-colors ${
            pathname === "/"
              ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-transparent"
              : "border-transparent hover:bg-[var(--paper-3)]"
          }`}
        >
          <Home className="w-4 h-4 shrink-0" />
          {!sidebarCollapsed && <span>Home</span>}
        </Link>

        <Link
          href="/recent"
          onClick={() => setMobileMenuOpen(false)}
          className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-bold border transition-colors ${
            pathname === "/recent"
              ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-transparent"
              : "border-transparent hover:bg-[var(--paper-3)]"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Recent</span>}
          </span>
          {!sidebarCollapsed && recentTools.length > 0 && (
            <span className="mono-label text-[10px] opacity-75">{recentTools.length}</span>
          )}
        </Link>

        <Link
          href="/favorites"
          onClick={() => setMobileMenuOpen(false)}
          className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-bold border transition-colors ${
            pathname === "/favorites"
              ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-transparent"
              : "border-transparent hover:bg-[var(--paper-3)]"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Star className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Favorites</span>}
          </span>
          {!sidebarCollapsed && favorites.length > 0 && (
            <span className="mono-label text-[10px] opacity-75">{favorites.length}</span>
          )}
        </Link>

        {!sidebarCollapsed && (
          <div className="pt-3">
            <button
              onClick={() => setToolsExpanded(!toolsExpanded)}
              className="w-full flex items-center justify-between px-3 py-1.5 mono-label text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <span>TOOLS ({TOOLS.length})</span>
              {toolsExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            {toolsExpanded && (
              <div className="mt-1 space-y-0.5">
                {CATEGORIES.map((cat) => {
                  const catTools = getToolsForCategory(cat.id);
                  const count = catTools.length;
                  const active = pathname === `/category/${cat.id}`;
                  const isOpen = !!expandedCats[cat.id];
                  const previewTools = catTools.slice(0, 4);
                  return (
                    <div key={cat.id}>
                      <div
                        style={
                          active
                            ? {
                                backgroundColor: cat.badgeColor,
                                color: cat.badgeText,
                                boxShadow: "0 2px 0 0 var(--shadow-color)",
                              }
                            : undefined
                        }
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-sm border-[1.5px] transition-colors ${
                          active
                            ? "border-[var(--border-ink)] font-bold"
                            : isOpen
                            ? "bg-[var(--paper-3)] border-[var(--border-ink)] font-bold"
                            : "border-transparent hover:bg-[var(--paper-3)]"
                        }`}
                      >
                        <Link
                          href={`/category/${cat.id}`}
                          onClick={() => {
                            setExpandedCats((prev) => ({ ...prev, [cat.id]: true }));
                            setMobileMenuOpen(false);
                          }}
                          className="flex items-center gap-2.5 min-w-0 flex-1"
                        >
                          <span
                            className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
                            style={{ backgroundColor: cat.badgeColor, color: cat.badgeText }}
                          >
                            <CategoryIcon category={cat.id} className="w-3 h-3" />
                          </span>
                          <span className="truncate">{cat.name}</span>
                        </Link>
                        <button
                          type="button"
                          aria-label={`Toggle ${cat.name} tools`}
                          onClick={() =>
                            setExpandedCats((prev) => ({
                              ...prev,
                              [cat.id]: !prev[cat.id],
                            }))
                          }
                          className="flex items-center gap-1.5 mono-label text-[10px] text-[var(--ink-muted)] shrink-0 pl-2 py-0.5 hover:text-[var(--ink)]"
                        >
                          <span>{count}</span>
                          {isOpen ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                          )}
                        </button>
                      </div>

                      {isOpen && (
                        <div className="ml-4 pl-3 mt-1 mb-2 border-l border-[var(--border-ink)] space-y-0.5">
                          {previewTools.map((tool) => (
                            <Link
                              key={tool.slug}
                              href={`/tools/${tool.slug}`}
                              onClick={() => setMobileMenuOpen(false)}
                              className={`block px-2 py-1 rounded text-xs truncate transition-colors ${
                                pathname === `/tools/${tool.slug}`
                                  ? "text-[var(--accent-yellow)] font-bold"
                                  : "text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--paper-3)]"
                              }`}
                            >
                              {tool.name}
                            </Link>
                          ))}
                          <Link
                            href={`/category/${cat.id}`}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-2 py-1 rounded mono-label text-[10px] font-bold text-[var(--accent-yellow)] hover:underline"
                          >
                            ALL {count} →
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Links */}
      <div className="p-2 border-t-2 border-[var(--border-ink)] space-y-1">
        <button
          onClick={() => {
            setCoffeeModalOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn"
        >
          <Coffee className="w-4 h-4 shrink-0" />
          {!sidebarCollapsed && <span>Buy me a coffee</span>}
        </button>
        <Link
          href="/privacy"
          onClick={() => setMobileMenuOpen(false)}
          className={`flex items-center gap-2.5 px-3 py-2 text-xs font-bold border-2 ${
            pathname === "/privacy"
              ? "bg-[var(--paper-3)] border-[var(--border-ink)]"
              : "border-transparent hover:bg-[var(--paper-3)]"
          }`}
        >
          <Shield className="w-4 h-4 shrink-0 text-[var(--accent-mint)]" />
          {!sidebarCollapsed && <span>Privacy & Local</span>}
        </Link>
        <Link
          href="/settings"
          onClick={() => setMobileMenuOpen(false)}
          className={`flex items-center gap-2.5 px-3 py-2 text-xs font-bold border-2 ${
            pathname === "/settings"
              ? "bg-[var(--paper-3)] border-[var(--border-ink)]"
              : "border-transparent hover:bg-[var(--paper-3)]"
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          {!sidebarCollapsed && <span>Settings</span>}
        </Link>
        {!sidebarCollapsed && (
          <div className="mt-1 px-3 py-2 rounded-lg bg-[var(--paper-3)] border border-[var(--border-ink)] flex items-center justify-between gap-2">
            <span className="mono-label text-[10px] text-[var(--ink-muted)]">Developed by</span>
            <span className="font-mono text-[11px] font-bold text-[var(--accent-yellow)]">@syed_Jafar</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--paper)] text-[var(--ink)]">
      {/* Hidden global Ctrl+O file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleGlobalFile}
      />

      {/* Desktop Fixed Sidebar */}
      <aside
        className="hidden md:block shrink-0 border-e-2 border-[var(--border-ink)] sticky top-0 h-screen transition-all duration-150"
        style={{ width: sidebarCollapsed ? "70px" : "var(--sidebar-width)" }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="w-64 h-full border-e-2 border-[var(--border-ink)]">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-14 bg-[var(--paper)]/95 backdrop-blur border-b-2 border-[var(--border-ink)] px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 border-2 border-[var(--border-ink)] bg-[var(--paper-2)]"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="mono-label font-bold text-[var(--ink)] truncate">
              {pathname === "/"
                ? "DASHBOARD"
                : pathname.startsWith("/category/")
                ? `CATEGORY · ${pathname.replace("/category/", "").toUpperCase()}`
                : pathname.startsWith("/tools/")
                ? `TOOL · ${pathname.replace("/tools/", "").toUpperCase()}`
                : pathname.replace("/", "").toUpperCase()}
            </span>
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden lg:inline-flex items-center gap-3 px-3 py-1 rounded-lg bg-[var(--paper-2)] border border-[var(--border-ink)] hover:border-[var(--border-strong)] text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] ml-2 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search {TOOLS.length} tools...</span>
              <kbd className="mono-label text-[10px] px-1.5 py-0.5 rounded bg-[var(--paper-3)] border border-[var(--border-ink)]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PwaInstallButton />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as LangCode)}
              className="px-2 py-1 rounded-lg border border-[var(--border-ink)] bg-[var(--paper-2)] mono-label font-bold cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <button
              onClick={() => setLocalModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-[#8be26b] text-[#111111] brutal-btn mono-label font-bold"
            >
              <span className="w-2 h-2 rounded-full border border-[#111111] bg-white/70" />
              LOCAL
            </button>
            <button
              onClick={toggleTheme}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="p-1.5 border-2 border-[var(--border-ink)] bg-[var(--paper-2)] hover:bg-[var(--paper-3)]"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              href="/settings"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 border-2 border-[var(--border-ink)] bg-[var(--paper-2)] hover:bg-[var(--paper-3)] text-xs font-bold"
            >
              Settings
            </Link>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        {/* Global Footer */}
        <footer className="border-t-2 border-[var(--border-ink)] bg-[var(--paper-2)] px-4 md:px-8 py-8 mt-12">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-6">
            <div>
              <div className="font-black text-lg tracking-tight">AtoZ Kit. Nothing leaves your device.</div>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                {TOOLS.length} client-side tools across {CATEGORIES.length} categories · Offline-ready browser processing.
              </p>
              <button
                onClick={() => setCoffeeModalOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs brutal-btn"
              >
                <Coffee className="w-3.5 h-3.5" />
                Buy me a coffee (if you like it)
              </button>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold">
              {CATEGORIES.map((c) => (
                <Link
                  key={c.id}
                  href={`/category/${c.id}`}
                  className="hover:underline text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </footer>
      </div>

      {/* Ctrl+K Command Palette */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center pt-[12vh] px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl brutal-card overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b-2 border-[var(--border-ink)]">
              <Search className="w-4 h-4 text-[var(--ink-muted)]" />
              <input
                ref={searchInputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIdx(0);
                }}
                onKeyDown={(e) => {
                  const list = query.trim() ? filteredTools : CATEGORIES;
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSelectedIdx((i) => Math.min(i + 1, list.length - 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSelectedIdx((i) => Math.max(i - 1, 0));
                  } else if (e.key === "Enter" && list.length > 0) {
                    e.preventDefault();
                    if (query.trim()) {
                      const t = filteredTools[selectedIdx];
                      if (t) {
                        setSearchOpen(false);
                        router.push(`/tools/${t.slug}`);
                      }
                    } else {
                      const c = CATEGORIES[selectedIdx];
                      if (c) {
                        setSearchOpen(false);
                        router.push(`/category/${c.id}`);
                      }
                    }
                  }
                }}
                placeholder="Search tools, categories, keywords..."
                className="flex-1 bg-transparent outline-none text-sm"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="mono-label px-2 py-0.5 border border-[var(--border-ink)] bg-[var(--paper-3)]"
              >
                Esc
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {!query.trim() ? (
                <div>
                  <div className="mono-label text-[var(--ink-muted)] px-2 py-1">CATEGORIES</div>
                  <div className="grid grid-cols-2 gap-1.5 mt-1">
                    {CATEGORIES.map((cat, idx) => (
                      <Link
                        key={cat.id}
                        href={`/category/${cat.id}`}
                        onClick={() => setSearchOpen(false)}
                        className={`flex items-center justify-between px-3 py-2 text-sm border-2 ${
                          idx === selectedIdx
                            ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)] font-bold"
                            : "border-transparent hover:bg-[var(--paper-3)]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <CategoryIcon category={cat.id} className="w-4 h-4" />
                          <span>{cat.name}</span>
                        </span>
                        <span className="mono-label text-[10px] opacity-75">
                          {getToolsForCategory(cat.id).length}
                        </span>
                      </Link>
                    ))}
                  </div>
                  {recentFiles.length > 0 && (
                    <div className="mt-3">
                      <div className="mono-label text-[var(--ink-muted)] px-2 py-1">RECENT FILES</div>
                      {recentFiles.slice(0, 3).map((rf) => (
                        <Link
                          key={rf.id}
                          href={`/tools/${rf.toolSlug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center justify-between px-3 py-1.5 text-xs hover:bg-[var(--paper-3)]"
                        >
                          <span className="truncate font-medium">{rf.name}</span>
                          <span className="mono-label text-[10px] text-[var(--ink-muted)]">{rf.toolSlug}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : filteredTools.length === 0 ? (
                <div className="py-8 text-center text-sm text-[var(--ink-muted)]">
                  No matching tools for &ldquo;{query}&rdquo;
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="mono-label text-[var(--ink-muted)] px-2 py-1">
                    TOOLS ({filteredTools.length})
                  </div>
                  {filteredTools.map((tool, idx) => (
                    <Link
                      key={tool.slug}
                      href={`/tools/${tool.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className={`flex items-center justify-between px-3 py-2 border-2 ${
                        idx === selectedIdx
                          ? "bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] border-[var(--border-ink)]"
                          : "border-transparent hover:bg-[var(--paper-3)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{tool.name}</div>
                        <div className="text-xs opacity-80 truncate">{tool.description}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 shrink-0 ml-2" />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="px-4 py-2 border-t-2 border-[var(--border-ink)] bg-[var(--paper)] flex items-center justify-between mono-label text-[10px] text-[var(--ink-muted)]">
              <span>↑ ↓ navigate · Enter open</span>
              <span>{TOOLS.length} TOOLS · RUNS LOCALLY</span>
            </div>
          </div>
        </div>
      )}

      {/* ● LOCAL Privacy Modal */}
      {localModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLocalModalOpen(false)}
        >
          <div className="w-full max-w-md brutal-card modal-enter p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 bg-[var(--accent-mint-bg)] text-[var(--accent-mint)] border-2 border-[var(--border-ink)] mono-label font-bold">
                <span className="w-2 h-2 rounded-full bg-[var(--accent-mint)]" />
                100% LOCAL EXECUTION
              </span>
              <button onClick={() => setLocalModalOpen(false)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="font-black text-xl uppercase tracking-tight">Nothing leaves your device.</h3>
            <p className="text-sm text-[var(--ink-muted)] mt-2 leading-relaxed">
              Every tool in AtoZ Kit runs directly inside your browser using Web APIs (Canvas, Web Crypto, Web Audio, pdf-lib, JSZip). Files are never uploaded to any server.
            </p>
            <ul className="mt-4 space-y-2 text-xs">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-[var(--accent-mint)]" />
                Zero file uploads or server-side processing
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-[var(--accent-mint)]" />
                Favorites & recent history stored only in your browser localStorage
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-[var(--accent-mint)]" />
                No accounts, paywalls, or tracking required
              </li>
            </ul>
            <button
              onClick={() => setLocalModalOpen(false)}
              className="mt-5 w-full py-2 font-bold text-sm bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] brutal-btn"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Buy Me a Coffee (UPI) Modal */}
      {coffeeModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCoffeeModalOpen(false)}
        >
          <div className="w-full max-w-sm brutal-card modal-enter p-6 text-center space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] mono-label font-bold">
                <Coffee className="w-3.5 h-3.5" />
                SUPPORT ATOZ KIT
              </span>
              <button onClick={() => setCoffeeModalOpen(false)} className="p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="font-extrabold text-xl tracking-tight">Buy me a coffee</h3>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                If you like AtoZ Kit, scan the QR code or use the UPI ID below to support development.
              </p>
            </div>
            {upiQr && (
              <div className="flex justify-center">
                <img
                  src={upiQr}
                  alt="UPI QR Code for syed2205@ybl"
                  className="w-44 h-44 rounded-xl border border-[var(--border-ink)] bg-white p-1"
                />
              </div>
            )}
            <div className="p-2.5 rounded-lg bg-[var(--paper)] border border-[var(--border-ink)] flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold truncate">syed2205@ybl</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText("syed2205@ybl");
                  showToast("Copied UPI ID: syed2205@ybl");
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--paper-3)] border border-[var(--border-ink)] mono-label text-[10px] font-bold"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
            </div>
            <a
              href="upi://pay?pa=syed2205@ybl&pn=AtoZ%20Kit&cu=INR"
              className="block w-full py-2.5 bg-[var(--accent-yellow)] text-[var(--accent-yellow-ink)] font-bold text-xs uppercase brutal-btn"
            >
              Open UPI App
            </a>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 toast-enter px-4 py-2.5 rounded-xl bg-[var(--paper-2)] border border-[var(--border-strong)] shadow-lg flex items-center gap-2 text-xs font-bold">
          <span className="w-2 h-2 rounded-full bg-[var(--accent-mint)]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
