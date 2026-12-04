# AtoZ Kit

**500 private, offline-ready client-side browser tools** across **12 categories**—zero server uploads, zero accounts, and installable as a PWA on desktop and mobile.

Live App: [atozkit-seven.vercel.app](https://atozkit-seven.vercel.app)

## Features

- **100% Local Processing:** Files and text never leave your device. Powered by HTML5 Canvas, Web Crypto (`SubtleCrypto` / `getRandomValues`), Web Audio API, `pdf-lib`, `JSZip`, `qrcode`, and `js-yaml`.
- **Smart File Dropzone & Shortcuts:** Drop any file or press `Ctrl + K` (search), `Ctrl + O` (open file), or `Ctrl + V` (smart paste) to route straight to the matching tool.
- **62 Working Tools Across 12 Categories:**
  - **Images (7):** Image Compressor, Image Converter, Image Resizer, Photo Editor & Filters, Screenshot Studio, SVG to PNG Exporter, EXIF & Metadata Stripper
  - **PDF (7):** Compress PDF, Merge PDF, Split PDF, Rotate PDF, Images to PDF, PDF Watermark, PDF Metadata Editor
  - **Data (5):** JSON Formatter & Studio (Raw/Tree/Table/Schema/YAML/CSV), CSV Studio & Analyzer, YAML ↔ JSON Converter, SQL Formatter, XML Formatter
  - **Developer (12):** Regex Tester, Diff Checker, JWT Decoder, JWT Signer (HS256), Base64 Encoder/Decoder, UUID & NanoID Generator, URL & Query Parser, SHA Hash Generator, Cron Explainer, HTTP Status Reference, JSON to TypeScript, SVG Minifier
  - **Text (5):** Markdown Editor, Word Counter + Top Keywords, Text Cleaner, Lorem Ipsum, Slug & Case Converter
  - **Design (5):** Color Picker & Converter, CSS Gradient Generator, Palette Generator, WCAG Contrast Checker, Box Shadow Builder
  - **Files (3):** File Inspector (magic bytes + SHA-256), ZIP Extractor, ZIP Creator
  - **Utilities (6):** QR Code Generator (PNG & SVG), Unit Converter, Unix Timestamp, Compound Interest, Percentage Calculator, Focus & Pomodoro Timer
  - **Business (3):** Invoice Generator, Receipt Generator, Profit Margin Calculator
  - **Social (3):** Social & OG Image Maker (`1200×630`), Social Character Counter, Caption Formatter
  - **Security (3):** Password Generator, Text Redactor (PII Scrubber), HMAC Signer
  - **Media (3):** Audio Inspector & Waveform, Audio Trimmer (WAV export), Video Frame Extractor
- **PWA & Offline Ready:** Installable on Android, iOS ("Add to Home Screen"), and desktop with Service Worker caching (`public/sw.js`).
- **Multi-Language UI:** `EN`, `ES`, `FR`, `DE`, `HI`, `JA` switcher persisted in `localStorage`.
- **Dark & Light Themes:** Midnight Obsidian dark default + Alabaster light theme.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verification & Testing

```bash
npm test            # Verifies all 62 catalog slugs, 12 categories, and PWA/SEO assets
npx tsc --noEmit    # Strict TypeScript check
npm run build       # Production Next.js build
```

## Adding a New Tool

1. Add the tool metadata to `TOOLS` in `src/data/catalog.ts`.
2. Add a `case "<slug>":` implementation in the corresponding `src/components/tools/*.tsx` file.
3. Run `npm test` and `npm run build` to verify.
