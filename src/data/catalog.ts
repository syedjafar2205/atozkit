export type CategoryId =
  | "images"
  | "pdf"
  | "data"
  | "developer"
  | "text"
  | "design"
  | "files"
  | "utilities"
  | "business"
  | "social"
  | "security"
  | "media";

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  description: string;
  badgeColor: string;
  badgeText: string;
  order: string;
}

export type InputKind = "Text" | "Image" | "PDF" | "File" | "Audio" | "Video" | "None";

export interface ToolMeta {
  slug: string;
  name: string;
  category: CategoryId;
  secondaryCategories?: CategoryId[];
  description: string;
  inputKinds: InputKind[];
  popular?: boolean;
  mostUsedRank?: number;
  keywords: string[];
  mode: "editor" | "dropzone" | "studio";
  howTo: [string, string, string];
  faq: { q: string; a: string }[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "images",
    name: "Images",
    description: "Compress, convert, resize, filter, inspect EXIF, and craft screenshots locally.",
    badgeColor: "#8ea8ff",
    badgeText: "#101010",
    order: "01",
  },
  {
    id: "pdf",
    name: "PDF",
    description: "Merge, split, rotate, watermark, inspect metadata, and turn images into PDFs.",
    badgeColor: "#ff7e6b",
    badgeText: "#101010",
    order: "02",
  },
  {
    id: "data",
    name: "Data",
    description: "Format, validate, inspect, and convert JSON, CSV, YAML, XML, and SQL.",
    badgeColor: "#8be26b",
    badgeText: "#101010",
    order: "03",
  },
  {
    id: "developer",
    name: "Developer",
    description: "Regex, diffing, JWTs, Base64, hashes, UUIDs, URLs, cron, and HTTP codes.",
    badgeColor: "#c49bff",
    badgeText: "#101010",
    order: "04",
  },
  {
    id: "text",
    name: "Text",
    description: "Markdown editing, word counting, cleaning, deduplicating, and slugging.",
    badgeColor: "#f5d90a",
    badgeText: "#101010",
    order: "05",
  },
  {
    id: "design",
    name: "Design",
    description: "Color conversion, gradients, palettes, WCAG contrast, and CSS shadows.",
    badgeColor: "#ff85c0",
    badgeText: "#101010",
    order: "06",
  },
  {
    id: "files",
    name: "Files",
    description: "Inspect magic bytes & hashes, extract ZIPs, and bundle local archives.",
    badgeColor: "#5eead4",
    badgeText: "#101010",
    order: "07",
  },
  {
    id: "utilities",
    name: "Utilities",
    description: "QR codes, unit conversions, Unix timestamps, and financial math.",
    badgeColor: "#ffa94d",
    badgeText: "#101010",
    order: "08",
  },
  {
    id: "business",
    name: "Business",
    description: "Generate printable invoices, receipts, margin math, and expense splits.",
    badgeColor: "#74c0fc",
    badgeText: "#101010",
    order: "09",
  },
  {
    id: "social",
    name: "Social",
    description: "Design OG/social cards, check platform limits, and format captions.",
    badgeColor: "#f783ac",
    badgeText: "#101010",
    order: "10",
  },
  {
    id: "security",
    name: "Security",
    description: "Generate high-entropy passwords, redact PII, and compute HMAC signatures.",
    badgeColor: "#3dd68c",
    badgeText: "#101010",
    order: "11",
  },
  {
    id: "media",
    name: "Media",
    description: "Inspect audio waveforms, trim clips to WAV, and extract video frames.",
    badgeColor: "#ffd43b",
    badgeText: "#101010",
    order: "12",
  },
];

export const TOOLS: ToolMeta[] = [
  // IMAGES
  {
    slug: "image-compress",
    name: "Image Compressor",
    category: "images",
    description: "Shrink JPEG, PNG, and WebP file sizes in-browser with live quality preview.",
    inputKinds: ["Image"],
    popular: true,
    mostUsedRank: 1,
    keywords: ["compress", "optimize", "shrink", "jpeg", "webp", "png"],
    mode: "dropzone",
    howTo: [
      "Drop, paste, or pick any JPEG, PNG, or WebP image.",
      "Adjust the quality slider and optional max width.",
      "Compare before/after sizes and download immediately.",
    ],
    faq: [
      { q: "Are my images uploaded?", a: "No. Compression runs using the browser's Canvas API directly on your device." },
      { q: "Which output format is smallest?", a: "WebP typically achieves 25–35% smaller sizes than JPEG at similar visual quality." },
    ],
  },
  {
    slug: "image-convert",
    name: "Image Converter",
    category: "images",
    description: "Convert images between PNG, JPEG, and WebP formats instantly.",
    inputKinds: ["Image"],
    popular: true,
    mostUsedRank: 8,
    keywords: ["convert", "png", "jpg", "jpeg", "webp"],
    mode: "dropzone",
    howTo: [
      "Drop or choose a source image file.",
      "Select target format (PNG, JPEG, or WebP) and quality.",
      "Download the converted image.",
    ],
    faq: [
      { q: "Does transparency stay intact?", a: "PNG and WebP preserve alpha transparency. JPEG fills transparent areas with white." },
    ],
  },
  {
    slug: "image-resize",
    name: "Image Resizer",
    category: "images",
    description: "Resize images by exact pixels or percentage with aspect-ratio lock.",
    inputKinds: ["Image"],
    popular: true,
    keywords: ["resize", "scale", "dimensions", "width", "height"],
    mode: "dropzone",
    howTo: [
      "Load an image via drag-and-drop or file picker.",
      "Enter target width/height or choose a quick percentage preset.",
      "Export the resized image in your preferred format.",
    ],
    faq: [
      { q: "Can I preserve aspect ratio?", a: "Yes, aspect-ratio lock is enabled by default and can be toggled off." },
    ],
  },
  {
    slug: "image-filters",
    name: "Photo Editor & Filters",
    category: "images",
    description: "Adjust brightness, contrast, saturation, blur, grayscale, and sepia.",
    inputKinds: ["Image"],
    keywords: ["photo", "editor", "filter", "brightness", "contrast"],
    mode: "studio",
    howTo: [
      "Drop an image into the canvas.",
      "Tune sliders for brightness, contrast, saturation, hue, and blur.",
      "Export the edited image as PNG or JPEG.",
    ],
    faq: [
      { q: "Are edits non-destructive?", a: "Yes, sliders preview in real time and you can reset anytime before exporting." },
    ],
  },
  {
    slug: "screenshot-studio",
    name: "Screenshot Studio",
    category: "images",
    secondaryCategories: ["design"],
    description: "Frame screenshots with gradient backgrounds, rounded corners, and shadows.",
    inputKinds: ["Image"],
    popular: true,
    mostUsedRank: 11,
    keywords: ["screenshot", "mockup", "frame", "gradient", "padding"],
    mode: "studio",
    howTo: [
      "Drop or paste a screenshot (Ctrl V works directly).",
      "Pick a background gradient, padding, corner radius, and shadow.",
      "Download a crisp PNG ready for docs or social.",
    ],
    faq: [
      { q: "Can I paste directly from clipboard?", a: "Yes! Press Ctrl+V anywhere on the tool to load a copied screenshot." },
    ],
  },
  {
    slug: "svg-to-png",
    name: "SVG to PNG Exporter",
    category: "images",
    secondaryCategories: ["design"],
    description: "Render SVG code or files into crisp high-DPI PNG or WebP images.",
    inputKinds: ["Image", "Text"],
    keywords: ["svg", "png", "rasterize", "vector", "scale"],
    mode: "studio",
    howTo: [
      "Paste SVG markup or drop an .svg file.",
      "Choose output scale (1x, 2x, 4x) and format.",
      "Download the rendered raster image.",
    ],
    faq: [
      { q: "Does it support custom scale?", a: "Yes, you can export at 1x, 2x, 3x, or 4x resolution." },
    ],
  },
  {
    slug: "exif-remover",
    name: "EXIF & Metadata Stripper",
    category: "images",
    secondaryCategories: ["security"],
    description: "Inspect image dimensions and strip hidden EXIF/GPS metadata by re-encoding.",
    inputKinds: ["Image"],
    keywords: ["exif", "metadata", "gps", "strip", "privacy"],
    mode: "dropzone",
    howTo: [
      "Drop a JPEG or PNG photo.",
      "Review detected file info and re-encode cleanly without metadata chunks.",
      "Download the scrubbed image.",
    ],
    faq: [
      { q: "How does stripping work?", a: "Drawing to a clean Canvas buffer and re-encoding drops all EXIF, XMP, and IPTC metadata." },
    ],
  },
  {
    slug: "batch-images",
    name: "Batch Image Processor",
    category: "images",
    secondaryCategories: ["files"],
    description: "Compress and convert multiple images at once and download as a single ZIP.",
    inputKinds: ["Image"],
    popular: true,
    keywords: ["batch", "images", "zip", "compress", "webp", "bulk"],
    mode: "dropzone",
    howTo: [
      "Select multiple images at once.",
      "Pick output format (WebP/JPEG/PNG) and quality.",
      "Click Process & Download ZIP.",
    ],
    faq: [
      { q: "Are all images bundled?", a: "Yes, JSZip packages every processed image into one download." },
    ],
  },

  // PDF
  {
    slug: "pdf-compress",
    name: "Compress PDF",
    category: "pdf",
    description: "Optimize PDF structure and strip redundant metadata/streams locally.",
    inputKinds: ["PDF"],
    popular: true,
    keywords: ["pdf", "compress", "optimize", "shrink", "size"],
    mode: "dropzone",
    howTo: [
      "Drop or choose a PDF document.",
      "Click Compress PDF to rewrite with object streams and stripped bloat.",
      "Compare before/after sizes and download.",
    ],
    faq: [
      { q: "Does it upload my PDF?", a: "No, compression runs 100% locally in your browser using pdf-lib." },
    ],
  },
  {
    slug: "pdf-merge",
    name: "Merge PDF",
    category: "pdf",
    description: "Combine multiple PDF documents in any order completely offline.",
    inputKinds: ["PDF"],
    popular: true,
    mostUsedRank: 3,
    keywords: ["pdf", "merge", "combine", "join"],
    mode: "dropzone",
    howTo: [
      "Drop two or more PDF files into the list.",
      "Reorder files up or down as needed.",
      "Click Merge PDFs and download the combined document.",
    ],
    faq: [
      { q: "Is there a file count limit?", a: "No artificial limit—everything merges locally in browser memory via pdf-lib." },
    ],
  },
  {
    slug: "pdf-split",
    name: "Split PDF",
    category: "pdf",
    description: "Extract specific page ranges or split every page into separate PDFs.",
    inputKinds: ["PDF"],
    popular: true,
    keywords: ["pdf", "split", "extract", "pages"],
    mode: "dropzone",
    howTo: [
      "Drop a PDF file to see its total page count.",
      "Enter page ranges (e.g., 1-3, 5) or choose split-all.",
      "Download the extracted PDF or ZIP of pages.",
    ],
    faq: [
      { q: "How do I specify ranges?", a: "Use comma-separated pages or ranges like 1-3, 5, 7-9." },
    ],
  },
  {
    slug: "pdf-rotate",
    name: "Rotate PDF",
    category: "pdf",
    description: "Rotate all or selected PDF pages by 90°, 180°, or 270°.",
    inputKinds: ["PDF"],
    keywords: ["pdf", "rotate", "orientation"],
    mode: "dropzone",
    howTo: [
      "Load a PDF file.",
      "Pick rotation angle (90°, 180°, 270°) and target pages.",
      "Download the rotated PDF.",
    ],
    faq: [
      { q: "Does rotation degrade text quality?", a: "No, page rotation updates PDF page metadata without rasterizing text." },
    ],
  },
  {
    slug: "images-to-pdf",
    name: "Images to PDF",
    category: "pdf",
    secondaryCategories: ["images"],
    description: "Turn one or more PNG/JPEG images into a clean multi-page PDF.",
    inputKinds: ["Image"],
    popular: true,
    mostUsedRank: 9,
    keywords: ["images", "pdf", "jpg to pdf", "png to pdf"],
    mode: "dropzone",
    howTo: [
      "Drop one or more PNG/JPEG images.",
      "Reorder images and pick page fit mode.",
      "Generate and download your PDF.",
    ],
    faq: [
      { q: "What image types are supported?", a: "PNG and JPEG are embedded natively; WebP is auto-converted via Canvas." },
    ],
  },
  {
    slug: "pdf-watermark",
    name: "PDF Watermark",
    category: "pdf",
    description: "Stamp custom diagonal text watermarks across every page of a PDF.",
    inputKinds: ["PDF"],
    keywords: ["pdf", "watermark", "stamp", "confidential"],
    mode: "dropzone",
    howTo: [
      "Drop a PDF file.",
      "Type your watermark text, opacity, and font size.",
      "Download the watermarked PDF.",
    ],
    faq: [
      { q: "Can I customize opacity?", a: "Yes, adjust opacity from subtle 10% to bold 80%." },
    ],
  },
  {
    slug: "pdf-metadata",
    name: "PDF Metadata Editor",
    category: "pdf",
    description: "View and edit Title, Author, Subject, and Keywords inside a PDF.",
    inputKinds: ["PDF"],
    keywords: ["pdf", "metadata", "author", "title"],
    mode: "dropzone",
    howTo: [
      "Drop any PDF to read its embedded metadata.",
      "Edit title, author, subject, or keywords.",
      "Save and download the updated PDF.",
    ],
    faq: [
      { q: "Does it modify page content?", a: "No, only the document info dictionary is updated." },
    ],
  },

  // DATA
  {
    slug: "json-formatter",
    name: "JSON Formatter & Studio",
    category: "data",
    secondaryCategories: ["developer"],
    description: "Format, validate, inspect Tree/Table/Schema views, and convert JSON to YAML or CSV.",
    inputKinds: ["Text", "File"],
    popular: true,
    mostUsedRank: 2,
    keywords: ["json", "formatter", "validator", "beautify", "minify", "yaml", "csv", "tree"],
    mode: "editor",
    howTo: [
      "Paste JSON, drop a .json file, or load the built-in sample.",
      "Switch between Raw, Tree, Table, Schema, YAML, and CSV tabs.",
      "Adjust indentation, sort keys, or minify and copy/export.",
    ],
    faq: [
      { q: "What stats are computed?", a: "Byte size, max nesting depth, total keys, objects, arrays, and primitive values." },
      { q: "Can I convert JSON to YAML or CSV?", a: "Yes, use the YAML and CSV tabs right inside the editor." },
    ],
  },
  {
    slug: "csv-studio",
    name: "CSV Studio & Analyzer",
    category: "data",
    description: "Parse CSV into interactive tables, inspect column stats, and export JSON.",
    inputKinds: ["Text", "File"],
    popular: true,
    mostUsedRank: 12,
    keywords: ["csv", "table", "json", "analyzer", "spreadsheet"],
    mode: "editor",
    howTo: [
      "Paste CSV text or drop a .csv file.",
      "Inspect parsed rows, column counts, and empty-cell stats.",
      "Export cleanly to JSON or formatted CSV.",
    ],
    faq: [
      { q: "Does it handle quoted commas?", a: "Yes, the RFC-4180 style parser handles quoted fields and escaped quotes." },
    ],
  },
  {
    slug: "yaml-json",
    name: "YAML ↔ JSON Converter",
    category: "data",
    secondaryCategories: ["developer"],
    description: "Convert seamlessly between YAML and JSON with live syntax validation.",
    inputKinds: ["Text"],
    keywords: ["yaml", "json", "convert", "config"],
    mode: "editor",
    howTo: [
      "Paste YAML or JSON in the input pane.",
      "Choose conversion direction (YAML → JSON or JSON → YAML).",
      "Copy or download the converted output.",
    ],
    faq: [
      { q: "Are multi-line YAML strings supported?", a: "Yes, powered by js-yaml directly in the browser." },
    ],
  },
  {
    slug: "sql-formatter",
    name: "SQL Formatter",
    category: "data",
    secondaryCategories: ["developer"],
    description: "Clean up messy SQL queries with uppercase keywords and proper indentation.",
    inputKinds: ["Text"],
    keywords: ["sql", "format", "query", "postgres", "mysql"],
    mode: "editor",
    howTo: [
      "Paste any raw SQL query.",
      "Choose keyword casing and indentation.",
      "Copy the formatted SQL.",
    ],
    faq: [
      { q: "Which SQL dialects work?", a: "Standard ANSI SQL, PostgreSQL, MySQL, and SQLite clauses are supported." },
    ],
  },
  {
    slug: "xml-formatter",
    name: "XML Formatter & Validator",
    category: "data",
    description: "Pretty-print, minify, and validate XML documents using browser DOMParser.",
    inputKinds: ["Text"],
    keywords: ["xml", "format", "minify", "validate"],
    mode: "editor",
    howTo: [
      "Paste XML markup into the editor.",
      "View validation status and formatted or minified output.",
      "Copy or download the result.",
    ],
    faq: [
      { q: "How does validation work?", a: "It uses the browser's native XML DOMParser to catch unclosed tags and syntax errors." },
    ],
  },
  {
    slug: "json-diff",
    name: "Semantic JSON Diff",
    category: "data",
    secondaryCategories: ["developer"],
    description: "Compare two JSON objects by keys and values, ignoring key order and whitespace.",
    inputKinds: ["Text"],
    popular: true,
    keywords: ["json", "diff", "compare", "keys", "semantic"],
    mode: "editor",
    howTo: [
      "Paste Left JSON and Right JSON.",
      "View added, removed, and changed JSON paths.",
      "Ignore formatting differences automatically.",
    ],
    faq: [
      { q: "Does key order trigger false diffs?", a: "No, keys are compared semantically by path." },
    ],
  },
  {
    slug: "csv-analyzer",
    name: "CSV Column Profiler",
    category: "data",
    description: "Compute per-column unique counts, empty cells, and numeric min/max/average.",
    inputKinds: ["Text", "File"],
    keywords: ["csv", "profile", "stats", "columns", "analytics"],
    mode: "editor",
    howTo: [
      "Paste CSV data.",
      "Inspect per-column data types, uniqueness, and numeric averages.",
      "Spot missing cells immediately.",
    ],
    faq: [
      { q: "Does it support numeric stats?", a: "Yes, numeric columns show min, max, and mean automatically." },
    ],
  },

  // DEVELOPER
  {
    slug: "regex-tester",
    name: "Regex Tester",
    category: "developer",
    description: "Test JavaScript regular expressions with live match highlights and capture groups.",
    inputKinds: ["Text"],
    popular: true,
    mostUsedRank: 4,
    keywords: ["regex", "regexp", "match", "groups", "pattern"],
    mode: "editor",
    howTo: [
      "Enter a regex pattern and toggle flags (g, i, m, s).",
      "Paste test text below.",
      "Inspect highlighted matches, indices, and capture groups.",
    ],
    faq: [
      { q: "Which regex engine is used?", a: "Your browser's native ECMAScript RegExp engine." },
    ],
  },
  {
    slug: "diff-checker",
    name: "Diff Checker",
    category: "developer",
    secondaryCategories: ["text"],
    description: "Compare two blocks of text or code line-by-line with added/removed highlights.",
    inputKinds: ["Text"],
    popular: true,
    mostUsedRank: 6,
    keywords: ["diff", "compare", "text", "code", "changes"],
    mode: "editor",
    howTo: [
      "Paste original text on the left and modified text on the right.",
      "Review line-by-line additions and deletions.",
      "Toggle ignore-whitespace if needed.",
    ],
    faq: [
      { q: "Is any text sent to a server?", a: "No, diffing runs 100% locally in memory." },
    ],
  },
  {
    slug: "jwt-decoder",
    name: "JWT Decoder",
    category: "developer",
    secondaryCategories: ["security"],
    description: "Decode JSON Web Token headers, payloads, and expiration timestamps offline.",
    inputKinds: ["Text"],
    popular: true,
    mostUsedRank: 7,
    keywords: ["jwt", "token", "decode", "auth", "claims"],
    mode: "editor",
    howTo: [
      "Paste a JWT string (header.payload.signature).",
      "Inspect decoded Header and Payload JSON plus human-readable exp/iat dates.",
      "Copy any section with one click.",
    ],
    faq: [
      { q: "Is pasting production tokens safe?", a: "Yes—nothing leaves your browser tab." },
    ],
  },
  {
    slug: "base64",
    name: "Base64 Encoder / Decoder",
    category: "developer",
    description: "Encode or decode UTF-8 text and binary files to/from Base64 or Data URLs.",
    inputKinds: ["Text", "File"],
    popular: true,
    mostUsedRank: 10,
    keywords: ["base64", "encode", "decode", "dataurl"],
    mode: "editor",
    howTo: [
      "Type text or drop a file to encode, or paste Base64 to decode.",
      "Toggle URL-safe Base64 if needed.",
      "Copy the result.",
    ],
    faq: [
      { q: "Does it handle Unicode/emoji?", a: "Yes, text is encoded via TextEncoder UTF-8 bytes so emoji never break." },
    ],
  },
  {
    slug: "uuid-generator",
    name: "UUID & NanoID Generator",
    category: "developer",
    description: "Generate cryptographically random UUID v4 and NanoID strings in bulk.",
    inputKinds: ["None"],
    keywords: ["uuid", "guid", "nanoid", "id", "random"],
    mode: "studio",
    howTo: [
      "Choose UUID v4 or NanoID and quantity (1–100).",
      "Toggle uppercase or no-hyphens.",
      "Copy individual IDs or the entire list.",
    ],
    faq: [
      { q: "How random are the IDs?", a: "Generated with crypto.randomUUID() and crypto.getRandomValues()." },
    ],
  },
  {
    slug: "url-encoder",
    name: "URL Encoder & Query Parser",
    category: "developer",
    description: "Encode/decode URLs and break down query parameters into an editable table.",
    inputKinds: ["Text"],
    keywords: ["url", "encode", "decode", "query", "params"],
    mode: "editor",
    howTo: [
      "Paste a URL or query string.",
      "Inspect parsed protocol, host, path, and query parameters.",
      "Encode or decode components cleanly.",
    ],
    faq: [
      { q: "What's the difference between encodeURI and encodeURIComponent?", a: "Both modes are available so you can encode full URLs or individual values." },
    ],
  },
  {
    slug: "hash-generator",
    name: "Hash Generator (SHA)",
    category: "developer",
    secondaryCategories: ["security"],
    description: "Compute SHA-1, SHA-256, SHA-384, and SHA-512 hashes for text or files.",
    inputKinds: ["Text", "File"],
    keywords: ["hash", "sha256", "sha512", "checksum", "digest"],
    mode: "editor",
    howTo: [
      "Enter text or drop any file.",
      "View all SHA digests computed via Web Crypto API.",
      "Copy any hash in hex.",
    ],
    faq: [
      { q: "Can it hash large files?", a: "Yes, files are read as ArrayBuffers locally without uploading." },
    ],
  },
  {
    slug: "cron-parser",
    name: "Cron Expression Explainer",
    category: "developer",
    secondaryCategories: ["utilities"],
    description: "Translate 5-field cron expressions into plain English and preview next runs.",
    inputKinds: ["Text"],
    keywords: ["cron", "schedule", "crontab", "next runs"],
    mode: "editor",
    howTo: [
      "Enter a 5-part cron expression or pick a preset.",
      "Read the human-readable schedule summary.",
      "Inspect the next 10 upcoming run timestamps.",
    ],
    faq: [
      { q: "Which cron format is supported?", a: "Standard 5-field Unix cron (minute hour day-of-month month day-of-week)." },
    ],
  },
  {
    slug: "http-status",
    name: "HTTP Status Reference",
    category: "developer",
    description: "Searchable reference of HTTP status codes, meanings, and common causes.",
    inputKinds: ["None"],
    keywords: ["http", "status", "codes", "404", "500", "api"],
    mode: "studio",
    howTo: [
      "Search by code (e.g. 429) or keyword (e.g. rate limit).",
      "Filter by class (1xx–5xx).",
      "Click to copy code or description.",
    ],
    faq: [
      { q: "Does it work offline?", a: "Yes, the full reference table is bundled locally." },
    ],
  },
  {
    slug: "json-to-ts",
    name: "JSON to TypeScript",
    category: "developer",
    secondaryCategories: ["data"],
    description: "Generate clean TypeScript interfaces and types from any JSON payload.",
    inputKinds: ["Text"],
    popular: true,
    keywords: ["json", "typescript", "interface", "types", "codegen"],
    mode: "editor",
    howTo: [
      "Paste any JSON object or array.",
      "Set your root interface name.",
      "Copy the generated TypeScript definitions.",
    ],
    faq: [
      { q: "Are nested objects handled?", a: "Yes, nested objects generate separate named interfaces automatically." },
    ],
  },
  {
    slug: "jwt-generator",
    name: "JWT Signer (HS256)",
    category: "developer",
    secondaryCategories: ["security"],
    description: "Sign JSON Web Tokens (HS256) using Web Crypto SubtleCrypto in-browser.",
    inputKinds: ["Text"],
    keywords: ["jwt", "sign", "hs256", "token", "auth"],
    mode: "editor",
    howTo: [
      "Edit the JSON payload claims and secret key.",
      "Token signs automatically via HMAC-SHA256.",
      "Copy the signed JWT.",
    ],
    faq: [
      { q: "Is the secret sent anywhere?", a: "Never—signing uses your browser's native SubtleCrypto API." },
    ],
  },
  {
    slug: "svg-minifier",
    name: "SVG Optimizer & Minifier",
    category: "developer",
    secondaryCategories: ["design", "images"],
    description: "Strip comments, metadata, and redundant whitespace from SVG markup.",
    inputKinds: ["Text", "Image"],
    keywords: ["svg", "minify", "optimize", "clean", "vector"],
    mode: "editor",
    howTo: [
      "Paste raw SVG markup.",
      "View byte savings and live SVG preview.",
      "Copy or download the minified SVG.",
    ],
    faq: [
      { q: "Does it alter visual paths?", a: "No, it only removes comments, XML prolog, metadata, and extra whitespace." },
    ],
  },
  {
    slug: "gitignore-gen",
    name: ".gitignore Generator",
    category: "developer",
    description: "Combine clean .gitignore templates for Node, Next.js, Python, Go, Rust, and OS.",
    inputKinds: ["None"],
    keywords: ["gitignore", "git", "node", "python", "template"],
    mode: "studio",
    howTo: [
      "Toggle stacks and OS presets.",
      "Copy or download your combined .gitignore file.",
      "Drop straight into your repo root.",
    ],
    faq: [
      { q: "Can I combine multiple stacks?", a: "Yes, select as many stacks as your project uses." },
    ],
  },
  {
    slug: "chmod-calc",
    name: "Linux chmod Calculator",
    category: "developer",
    secondaryCategories: ["utilities"],
    description: "Interactive Owner/Group/Public permission matrix for octal (755) and symbolic modes.",
    inputKinds: ["None"],
    keywords: ["chmod", "linux", "permissions", "755", "unix"],
    mode: "studio",
    howTo: [
      "Toggle Read, Write, and Execute checkboxes.",
      "Copy the numeric octal (e.g. 755) or chmod command.",
      "Inspect symbolic notation (rwxr-xr-x).",
    ],
    faq: [
      { q: "Does it support instant presets?", a: "Yes, one-click 755, 644, 600, and 777 presets are included." },
    ],
  },
  {
    slug: "subnet-calc",
    name: "IPv4 CIDR & Subnet Calculator",
    category: "developer",
    secondaryCategories: ["utilities"],
    description: "Calculate network address, broadcast, netmask, and usable host range from CIDR.",
    inputKinds: ["Text"],
    keywords: ["cidr", "subnet", "ip", "ipv4", "network", "mask"],
    mode: "studio",
    howTo: [
      "Enter an IPv4 address and CIDR prefix (e.g. 192.168.1.0/24).",
      "View network, broadcast, wildcard, and host count.",
      "Copy any computed address.",
    ],
    faq: [
      { q: "Are /31 and /32 handled?", a: "Yes, host counts adjust accurately for all /0–/32 prefixes." },
    ],
  },

  // TEXT
  {
    slug: "markdown-editor",
    name: "Markdown Editor",
    category: "text",
    description: "Write Markdown with live split-pane HTML preview and export to .md or .html.",
    inputKinds: ["Text"],
    popular: true,
    mostUsedRank: 5,
    keywords: ["markdown", "md", "preview", "html", "editor"],
    mode: "editor",
    howTo: [
      "Write or paste Markdown on the left.",
      "Preview rendered HTML live on the right.",
      "Copy HTML or download .md / .html.",
    ],
    faq: [
      { q: "Are code blocks and tables supported?", a: "Yes, headings, lists, links, blockquotes, code blocks, and tables render live." },
    ],
  },
  {
    slug: "word-counter",
    name: "Word & Character Counter",
    category: "text",
    description: "Count words, characters, sentences, paragraphs, reading time, and top keywords.",
    inputKinds: ["Text"],
    popular: true,
    keywords: ["word", "character", "counter", "reading time"],
    mode: "editor",
    howTo: [
      "Paste or type any text.",
      "View live word, character, sentence, and reading-time metrics.",
      "Check top keyword frequency.",
    ],
    faq: [
      { q: "How is reading time calculated?", a: "Estimated at 200 words per minute." },
    ],
  },
  {
    slug: "text-cleaner",
    name: "Text Cleaner & Line Sorter",
    category: "text",
    description: "Trim whitespace, remove empty/duplicate lines, sort A–Z, and convert case.",
    inputKinds: ["Text"],
    keywords: ["clean", "dedupe", "sort", "trim", "case"],
    mode: "editor",
    howTo: [
      "Paste messy text or lists.",
      "Click one-tap transforms: deduplicate, sort, trim, or change case.",
      "Copy the cleaned output.",
    ],
    faq: [
      { q: "Can I chain multiple operations?", a: "Yes, each button transforms the current text so you can stack actions." },
    ],
  },
  {
    slug: "lorem-ipsum",
    name: "Lorem Ipsum Generator",
    category: "text",
    description: "Generate paragraphs, sentences, or words of placeholder copy.",
    inputKinds: ["None"],
    keywords: ["lorem", "ipsum", "placeholder", "dummy text"],
    mode: "studio",
    howTo: [
      "Choose paragraphs, sentences, or words and count.",
      "Click Generate.",
      "Copy the generated text.",
    ],
    faq: [
      { q: "Can I start with classic Lorem ipsum?", a: "Yes, toggle classic opening on or off." },
    ],
  },
  {
    slug: "slug-generator",
    name: "Slug & Case Converter",
    category: "text",
    secondaryCategories: ["developer"],
    description: "Convert strings to URL slugs, camelCase, snake_case, kebab-case, and PascalCase.",
    inputKinds: ["Text"],
    keywords: ["slug", "camelCase", "snake_case", "kebab-case"],
    mode: "editor",
    howTo: [
      "Type or paste any phrase or identifier.",
      "View all case conversions simultaneously.",
      "Click any output to copy.",
    ],
    faq: [
      { q: "Does it strip accents?", a: "Yes, Unicode characters are normalized and diacritics stripped for clean URL slugs." },
    ],
  },

  // DESIGN
  {
    slug: "color-tools",
    name: "Color Picker & Converter",
    category: "design",
    description: "Pick colors and convert between HEX, RGB, HSL, plus generate tint/shade scales.",
    inputKinds: ["None"],
    popular: true,
    mostUsedRank: 13,
    keywords: ["color", "hex", "rgb", "hsl", "picker", "shades"],
    mode: "studio",
    howTo: [
      "Use the color picker or enter a HEX/RGB value.",
      "Copy HEX, RGB, or HSL CSS values.",
      "Click any generated tint or shade swatch to copy.",
    ],
    faq: [
      { q: "Are CSS variables supported?", a: "Yes, you can copy ready-to-paste CSS custom properties." },
    ],
  },
  {
    slug: "gradient-generator",
    name: "CSS Gradient Generator",
    category: "design",
    description: "Build multi-stop linear and radial CSS gradients with angle and copyable CSS.",
    inputKinds: ["None"],
    keywords: ["gradient", "css", "linear", "radial"],
    mode: "studio",
    howTo: [
      "Pick linear or radial mode and angle.",
      "Adjust color stops.",
      "Copy the generated CSS background rule.",
    ],
    faq: [
      { q: "Can I randomize gradients?", a: "Yes, click Randomize for instant inspiration." },
    ],
  },
  {
    slug: "palette-generator",
    name: "Color Palette Generator",
    category: "design",
    description: "Generate harmonious 5-color palettes (complementary, analogous, triadic) and export CSS.",
    inputKinds: ["None"],
    keywords: ["palette", "colors", "harmony", "theme"],
    mode: "studio",
    howTo: [
      "Pick a base color and harmony rule.",
      "Lock any swatch you like and regenerate the rest.",
      "Export as CSS variables or JSON.",
    ],
    faq: [
      { q: "Can I lock individual colors?", a: "Yes, click the lock icon on any swatch." },
    ],
  },
  {
    slug: "contrast-checker",
    name: "WCAG Contrast Checker",
    category: "design",
    description: "Check foreground/background color pairs against WCAG 2.1 AA and AAA standards.",
    inputKinds: ["None"],
    keywords: ["contrast", "wcag", "accessibility", "a11y"],
    mode: "studio",
    howTo: [
      "Pick text and background colors.",
      "See the exact contrast ratio and AA/AAA pass badges.",
      "Swap colors with one click.",
    ],
    faq: [
      { q: "What ratio is required for AA?", a: "4.5:1 for normal text and 3:1 for large text." },
    ],
  },
  {
    slug: "box-shadow",
    name: "CSS Box Shadow Builder",
    category: "design",
    description: "Design soft or neo-brutalist hard-offset CSS shadows visually.",
    inputKinds: ["None"],
    keywords: ["shadow", "css", "box-shadow", "brutalist"],
    mode: "studio",
    howTo: [
      "Adjust X/Y offset, blur, spread, and color.",
      "Preview on a live card.",
      "Copy the CSS box-shadow declaration.",
    ],
    faq: [
      { q: "Can I make hard brutalist shadows?", a: "Yes, set blur to 0px and pick a solid offset." },
    ],
  },
  {
    slug: "css-flexbox",
    name: "CSS Flexbox Playground",
    category: "design",
    secondaryCategories: ["developer"],
    description: "Visually test flex-direction, justify-content, align-items, wrap, and gap.",
    inputKinds: ["None"],
    popular: true,
    keywords: ["flexbox", "css", "layout", "align", "justify"],
    mode: "studio",
    howTo: [
      "Adjust flex container properties and item count.",
      "Watch items reflow in real time.",
      "Copy the generated CSS rules.",
    ],
    faq: [
      { q: "Can I change item count?", a: "Yes, add or remove flex items from 2 to 8." },
    ],
  },

  // FILES
  {
    slug: "file-inspector",
    name: "File Inspector",
    category: "files",
    description: "Inspect any file's MIME type, magic-byte signature, size, and SHA-256 hash.",
    inputKinds: ["File"],
    popular: true,
    keywords: ["file", "inspector", "magic bytes", "mime", "sha256"],
    mode: "dropzone",
    howTo: [
      "Drop any file from your computer.",
      "View detected magic-byte signature, MIME type, modified date, and SHA-256.",
      "Preview hex header bytes.",
    ],
    faq: [
      { q: "What are magic bytes?", a: "The first few bytes of a file that identify its true format regardless of extension." },
    ],
  },
  {
    slug: "zip-tool",
    name: "ZIP Extractor & Inspector",
    category: "files",
    description: "Browse contents inside a .zip archive and extract individual files locally.",
    inputKinds: ["File"],
    popular: true,
    keywords: ["zip", "extract", "unzip", "archive"],
    mode: "dropzone",
    howTo: [
      "Drop a .zip archive.",
      "Browse all files and compressed vs. uncompressed sizes.",
      "Download any file individually.",
    ],
    faq: [
      { q: "Does it upload the ZIP?", a: "No, JSZip unpacks the archive entirely in browser memory." },
    ],
  },
  {
    slug: "zip-create",
    name: "ZIP Archive Creator",
    category: "files",
    description: "Bundle multiple local files into a single compressed .zip download.",
    inputKinds: ["File"],
    keywords: ["zip", "create", "compress", "bundle"],
    mode: "dropzone",
    howTo: [
      "Drop multiple files into the queue.",
      "Set an archive filename.",
      "Click Create ZIP and download.",
    ],
    faq: [
      { q: "What compression is used?", a: "DEFLATE compression via JSZip." },
    ],
  },
  {
    slug: "file-type-detector",
    name: "File Type Detector",
    category: "files",
    description: "Detect true file formats from magic bytes regardless of file extension.",
    inputKinds: ["File"],
    keywords: ["magic bytes", "file type", "signature", "mime"],
    mode: "dropzone",
    howTo: ["Drop any file.", "Inspect detected magic-byte signature.", "Compare against extension."],
    faq: [{ q: "Why magic bytes?", a: "Extensions can be renamed; header bytes reveal the actual format." }],
  },
  {
    slug: "file-size-analyzer",
    name: "File Size Analyzer",
    category: "files",
    description: "Compare multiple local files by size, share of total, and type breakdown.",
    inputKinds: ["File"],
    keywords: ["size", "analyzer", "storage", "breakdown"],
    mode: "dropzone",
    howTo: ["Select multiple files.", "View sorted size bars and total.", "Spot largest files instantly."],
    faq: [{ q: "Are files uploaded?", a: "No, only local File metadata is read." }],
  },
  {
    slug: "batch-rename",
    name: "Batch Rename",
    category: "files",
    description: "Rename multiple files with prefix, suffix, find/replace, or numbering and export as ZIP.",
    inputKinds: ["File"],
    keywords: ["rename", "batch", "prefix", "suffix", "zip"],
    mode: "dropzone",
    howTo: ["Select files to rename.", "Set prefix, suffix, or find/replace.", "Download renamed files as a ZIP."],
    faq: [{ q: "Why ZIP output?", a: "Browsers download multiple renamed files cleanly as one ZIP archive." }],
  },
  {
    slug: "duplicate-files",
    name: "Duplicate File Finder",
    category: "files",
    description: "Find exact byte-for-byte duplicate files using SHA-256 hashing.",
    inputKinds: ["File"],
    keywords: ["duplicate", "sha256", "dedupe", "files"],
    mode: "dropzone",
    howTo: ["Select multiple files.", "Compute SHA-256 for each file locally.", "View grouped duplicates."],
    faq: [{ q: "How are duplicates matched?", a: "By exact SHA-256 content hash, not filename." }],
  },
  {
    slug: "file-compare",
    name: "File Compare",
    category: "files",
    description: "Compare two local files by size, SHA-256 hash, and byte differences.",
    inputKinds: ["File"],
    keywords: ["compare", "diff", "binary", "checksum"],
    mode: "dropzone",
    howTo: ["Pick File A and File B.", "See instant match/mismatch status.", "Inspect SHA-256 hashes side by side."],
    faq: [{ q: "Does it work on binaries?", a: "Yes, any file type is supported." }],
  },
  {
    slug: "folder-inspector",
    name: "Folder Overview",
    category: "files",
    description: "Inspect a local folder's total file count, size, and extension breakdown.",
    inputKinds: ["File"],
    keywords: ["folder", "directory", "tree", "overview"],
    mode: "dropzone",
    howTo: ["Choose a local folder.", "View file count and total size.", "Inspect breakdown by extension."],
    faq: [{ q: "Is anything uploaded?", a: "No, folder scanning runs locally via webkitdirectory." }],
  },
  {
    slug: "zip-browser",
    name: "Archive Browser",
    category: "files",
    description: "Explore .zip archive trees, filter entries, and preview text files inside.",
    inputKinds: ["File"],
    keywords: ["archive", "zip", "browse", "preview"],
    mode: "dropzone",
    howTo: ["Open a .zip file.", "Search or click any entry.", "Preview text or extract files."],
    faq: [{ q: "Can I preview files before extracting?", a: "Yes, text/JSON/MD entries preview inline." }],
  },
  {
    slug: "hex-viewer",
    name: "Hex Viewer",
    category: "files",
    secondaryCategories: ["developer"],
    description: "Inspect raw hexadecimal bytes and ASCII representation of any file.",
    inputKinds: ["File"],
    keywords: ["hex", "binary", "bytes", "ascii", "viewer"],
    mode: "dropzone",
    howTo: ["Drop any file.", "Browse 16-byte aligned hex + ASCII rows.", "Inspect headers and magic bytes."],
    faq: [{ q: "How many bytes are shown?", a: "Displays the first 4 KB immediately for fast inspection." }],
  },
  {
    slug: "contact-sheet",
    name: "Contact Sheet Maker",
    category: "files",
    secondaryCategories: ["images"],
    description: "Combine multiple images into a clean grid contact sheet PNG.",
    inputKinds: ["Image"],
    keywords: ["contact sheet", "grid", "collage", "thumbnails"],
    mode: "dropzone",
    howTo: ["Select multiple images.", "Choose columns per row.", "Download the generated contact sheet PNG."],
    faq: [{ q: "What format is exported?", a: "High-resolution PNG rendered on Canvas." }],
  },
  {
    slug: "mime-lookup",
    name: "MIME Type Lookup",
    category: "files",
    secondaryCategories: ["developer"],
    description: "Searchable reference of file extensions and their standard MIME types.",
    inputKinds: ["None"],
    keywords: ["mime", "content-type", "extension", "lookup"],
    mode: "studio",
    howTo: ["Search by extension or MIME type.", "Click to copy any MIME string.", "Use in headers or accept attributes."],
    faq: [{ q: "Does it work offline?", a: "Yes, the full table is bundled locally." }],
  },
  {
    slug: "file-hash",
    name: "File Hash / Checksum",
    category: "files",
    secondaryCategories: ["security"],
    description: "Compute SHA-1, SHA-256, SHA-384, and SHA-512 checksums for any local file.",
    inputKinds: ["File"],
    keywords: ["checksum", "sha256", "sha512", "verify", "hash"],
    mode: "dropzone",
    howTo: ["Drop any file.", "Compute all SHA digests via Web Crypto.", "Copy checksums to verify downloads."],
    faq: [{ q: "Is the file uploaded?", a: "No, hashing runs locally on your device." }],
  },
  {
    slug: "encrypt-file",
    name: "Encrypt File (AES-GCM)",
    category: "files",
    secondaryCategories: ["security"],
    description: "Encrypt any file with a password using AES-256-GCM + PBKDF2 in-browser.",
    inputKinds: ["File"],
    keywords: ["encrypt", "aes", "password", "security", "file"],
    mode: "dropzone",
    howTo: ["Choose a file and enter a strong password.", "Click Encrypt File.", "Download the .enc encrypted file."],
    faq: [{ q: "What encryption is used?", a: "PBKDF2-SHA256 key derivation + AES-256-GCM via Web Crypto." }],
  },
  {
    slug: "decrypt-file",
    name: "Decrypt File (AES-GCM)",
    category: "files",
    secondaryCategories: ["security"],
    description: "Decrypt .enc files created with AtoZ Kit AES-256-GCM locally.",
    inputKinds: ["File"],
    keywords: ["decrypt", "aes", "password", "security", "file"],
    mode: "dropzone",
    howTo: ["Choose an .enc file.", "Enter the encryption password.", "Click Decrypt & Download."],
    faq: [{ q: "What if the password is wrong?", a: "AES-GCM authentication fails cleanly with an error message." }],
  },

  // UTILITIES
  {
    slug: "qr-generator",
    name: "QR Code Generator",
    category: "utilities",
    description: "Generate scannable QR codes for URLs, text, or Wi-Fi and export PNG or SVG.",
    inputKinds: ["Text"],
    popular: true,
    mostUsedRank: 14,
    keywords: ["qr", "qrcode", "barcode", "svg", "png"],
    mode: "studio",
    howTo: [
      "Enter a URL or any text.",
      "Customize foreground/background colors and size.",
      "Download as crisp PNG or vector SVG.",
    ],
    faq: [
      { q: "Do the QR codes expire?", a: "Never—they encode your data directly with no tracking redirects." },
    ],
  },
  {
    slug: "unit-converter",
    name: "Unit Converter",
    category: "utilities",
    description: "Convert length, weight, temperature, digital storage, speed, and time.",
    inputKinds: ["None"],
    keywords: ["unit", "converter", "length", "weight", "temperature", "bytes"],
    mode: "studio",
    howTo: [
      "Pick a category (Length, Weight, Temperature, Data, Speed).",
      "Enter a value and choose From/To units.",
      "Copy the instant conversion.",
    ],
    faq: [
      { q: "Are binary/SI data units supported?", a: "Yes, Bytes, KB, MB, GB, and TB are included." },
    ],
  },
  {
    slug: "unix-timestamp",
    name: "Unix Timestamp Converter",
    category: "utilities",
    secondaryCategories: ["developer"],
    description: "Convert Unix epoch seconds/milliseconds to ISO 8601 and local dates.",
    inputKinds: ["Text"],
    keywords: ["unix", "timestamp", "epoch", "date", "iso"],
    mode: "studio",
    howTo: [
      "View the live ticking Unix clock or paste an epoch timestamp.",
      "See UTC, ISO 8601, and local timezone equivalents.",
      "Convert any date string back to Unix epoch.",
    ],
    faq: [
      { q: "Does it auto-detect seconds vs milliseconds?", a: "Yes, 10-digit values are treated as seconds and 13-digit as milliseconds." },
    ],
  },
  {
    slug: "compound-interest",
    name: "Compound Interest Calculator",
    category: "utilities",
    secondaryCategories: ["business"],
    description: "Project savings or investment growth with monthly contributions and compounding.",
    inputKinds: ["None"],
    keywords: ["compound", "interest", "finance", "calculator"],
    mode: "studio",
    howTo: [
      "Enter principal, monthly contribution, annual rate, and years.",
      "Choose compounding frequency.",
      "Inspect final balance, total contributions, and interest earned.",
    ],
    faq: [
      { q: "Is inflation/tax included?", a: "It shows nominal compounded growth so you can compare scenarios cleanly." },
    ],
  },
  {
    slug: "percentage-calc",
    name: "Percentage Calculator",
    category: "utilities",
    description: "Quickly solve X% of Y, percentage change, and markup/discount math.",
    inputKinds: ["None"],
    keywords: ["percentage", "percent", "discount", "change"],
    mode: "studio",
    howTo: [
      "Fill in any of the three percentage calculators.",
      "See instant results as you type.",
      "Copy the calculated number.",
    ],
    faq: [
      { q: "Does it handle negative percentage change?", a: "Yes, decreases are clearly shown with a minus sign." },
    ],
  },
  {
    slug: "focus-timer",
    name: "Focus & Pomodoro Timer",
    category: "utilities",
    description: "Distraction-free 25/5 Pomodoro timer with Web Audio chime.",
    inputKinds: ["None"],
    keywords: ["pomodoro", "timer", "focus", "productivity"],
    mode: "studio",
    howTo: [
      "Pick Focus (25m) or Break (5m) mode.",
      "Click Start to begin countdown.",
      "Hear a gentle Web Audio chime when complete.",
    ],
    faq: [
      { q: "Does it need notification permissions?", a: "No, it plays a clean synthesized Web Audio chime directly in the tab." },
    ],
  },
  {
    slug: "bmi-calc",
    name: "BMI & Health Range Calculator",
    category: "utilities",
    description: "Calculate Body Mass Index (BMI) in metric or imperial units.",
    inputKinds: ["None"],
    keywords: ["bmi", "health", "weight", "height", "calculator"],
    mode: "studio",
    howTo: [
      "Enter height and weight.",
      "View BMI score and standard category range.",
      "Switch between metric (cm/kg) and imperial (ft/lb).",
    ],
    faq: [
      { q: "Is any health data stored?", a: "Never—calculations run strictly in memory." },
    ],
  },
  {
    slug: "morse-code",
    name: "Morse Code Translator & Audio",
    category: "utilities",
    secondaryCategories: ["text", "media"],
    description: "Convert text to Morse code and play dots/dashes via Web Audio.",
    inputKinds: ["Text"],
    keywords: ["morse", "code", "audio", "translator", "beep"],
    mode: "editor",
    howTo: [
      "Type text or Morse code.",
      "Copy the translation.",
      "Click Play Morse Audio to hear the signal.",
    ],
    faq: [
      { q: "How is audio generated?", a: "Synthesized in real time using a Web Audio oscillator." },
    ],
  },

  // BUSINESS
  {
    slug: "invoice-generator",
    name: "Invoice Generator",
    category: "business",
    description: "Create clean, printable invoices with line items, tax, and Print/PDF export.",
    inputKinds: ["None"],
    popular: true,
    mostUsedRank: 15,
    keywords: ["invoice", "billing", "pdf", "print", "freelance"],
    mode: "studio",
    howTo: [
      "Fill in your business info, client details, and invoice number.",
      "Add line items, quantities, prices, and tax rate.",
      "Click Print / Save as PDF.",
    ],
    faq: [
      { q: "Is my client data saved anywhere?", a: "Only in your own browser session; nothing is sent to any server." },
    ],
  },
  {
    slug: "receipt-generator",
    name: "Receipt Generator",
    category: "business",
    description: "Generate clean payment receipts ready to print or save as PDF.",
    inputKinds: ["None"],
    keywords: ["receipt", "payment", "print", "business"],
    mode: "studio",
    howTo: [
      "Enter merchant, payer, payment method, and items.",
      "Review the live formatted receipt.",
      "Print or save as PDF.",
    ],
    faq: [
      { q: "Can I customize currency?", a: "Yes, choose USD, EUR, GBP, INR, or any custom symbol." },
    ],
  },
  {
    slug: "profit-margin",
    name: "Profit Margin Calculator",
    category: "business",
    description: "Calculate gross margin, markup percentage, and net profit from cost and revenue.",
    inputKinds: ["None"],
    keywords: ["profit", "margin", "markup", "pricing"],
    mode: "studio",
    howTo: [
      "Enter item cost and selling price.",
      "View gross profit, margin %, and markup %.",
      "Adjust numbers to test pricing tiers.",
    ],
    faq: [
      { q: "Margin vs Markup?", a: "Margin is profit divided by revenue; markup is profit divided by cost." },
    ],
  },
  {
    slug: "expense-report",
    name: "Expense Report & Splitter",
    category: "business",
    description: "Track itemized expenses, split totals across people, and export CSV.",
    inputKinds: ["None"],
    keywords: ["expense", "split", "report", "csv", "team"],
    mode: "studio",
    howTo: [
      "Add expense items and amounts.",
      "Set number of people to split equally.",
      "Export summary as CSV.",
    ],
    faq: [
      { q: "Can I export to Excel?", a: "Yes, the downloaded CSV opens directly in Excel and Google Sheets." },
    ],
  },

  // SOCIAL
  {
    slug: "social-image-maker",
    name: "Social & OG Image Maker",
    category: "social",
    secondaryCategories: ["design", "images"],
    description: "Create 1200×630 Open Graph and social banner images with custom text and gradients.",
    inputKinds: ["None"],
    keywords: ["social", "og", "open graph", "banner", "twitter"],
    mode: "studio",
    howTo: [
      "Enter title, subtitle, and handle/domain.",
      "Pick a theme preset and accent color.",
      "Export a 1200×630 PNG.",
    ],
    faq: [
      { q: "What resolution does it export?", a: "Standard 1200×630px, ideal for X, LinkedIn, and Open Graph." },
    ],
  },
  {
    slug: "social-character-counter",
    name: "Social Character Counter",
    category: "social",
    secondaryCategories: ["text"],
    description: "Check post length against X/Twitter, LinkedIn, Instagram, and Bluesky limits.",
    inputKinds: ["Text"],
    keywords: ["social", "twitter", "linkedin", "instagram", "characters"],
    mode: "editor",
    howTo: [
      "Draft your post in the editor.",
      "Watch live progress bars for each social platform.",
      "Copy when it fits your target platforms.",
    ],
    faq: [
      { q: "Which limits are tracked?", a: "X (280), Bluesky (300), Threads (500), Instagram (2,200), LinkedIn (3,000)." },
    ],
  },
  {
    slug: "caption-formatter",
    name: "Caption & Hashtag Formatter",
    category: "social",
    secondaryCategories: ["text"],
    description: "Clean line breaks, add bullet spacing, and organize hashtags for social posts.",
    inputKinds: ["Text"],
    keywords: ["caption", "hashtags", "instagram", "formatting"],
    mode: "editor",
    howTo: [
      "Paste your caption draft and hashtags.",
      "Choose spacing style and clean extra whitespace.",
      "Copy the formatted post.",
    ],
    faq: [
      { q: "Why use clean line breaks?", a: "It prevents social apps from collapsing blank lines in your caption." },
    ],
  },

  // SECURITY
  {
    slug: "password-generator",
    name: "Password & Passphrase Generator",
    category: "security",
    description: "Generate cryptographically secure passwords and diceware-style passphrases.",
    inputKinds: ["None"],
    popular: true,
    mostUsedRank: 16,
    keywords: ["password", "passphrase", "security", "entropy", "random"],
    mode: "studio",
    howTo: [
      "Choose Password or Passphrase mode and length.",
      "Toggle character sets (uppercase, digits, symbols).",
      "Copy with one click—uses window.crypto.getRandomValues.",
    ],
    faq: [
      { q: "Is Math.random() used?", a: "Never. All randomness comes from the browser's CSPRNG (crypto.getRandomValues)." },
    ],
  },
  {
    slug: "passphrase-generator",
    name: "Passphrase Generator",
    category: "security",
    description: "Generate memorable multi-word passphrases using crypto.getRandomValues.",
    inputKinds: ["None"],
    keywords: ["passphrase", "diceware", "words", "security"],
    mode: "studio",
    howTo: [
      "Pick word count (4–8 words) and separator.",
      "Click Generate New.",
      "Copy your memorable passphrase.",
    ],
    faq: [
      { q: "Why passphrases?", a: "Long multi-word passphrases are easier to type while maintaining high entropy." },
    ],
  },
  {
    slug: "text-redactor",
    name: "Text Redactor (PII Scrubber)",
    category: "security",
    secondaryCategories: ["text"],
    description: "Automatically detect and mask emails, phone numbers, IPs, and API-like tokens.",
    inputKinds: ["Text"],
    keywords: ["redact", "pii", "mask", "privacy", "logs"],
    mode: "editor",
    howTo: [
      "Paste logs or text containing sensitive info.",
      "Toggle which PII patterns to redact (emails, phones, IPs, JWTs, cards).",
      "Copy the sanitized output.",
    ],
    faq: [
      { q: "Does it run offline?", a: "Yes, pattern matching runs locally in JavaScript." },
    ],
  },
  {
    slug: "hmac-generator",
    name: "HMAC Signer (Web Crypto)",
    category: "security",
    secondaryCategories: ["developer"],
    description: "Compute HMAC-SHA256 / SHA-512 signatures from a message and secret key.",
    inputKinds: ["Text"],
    keywords: ["hmac", "sha256", "signature", "webhook", "crypto"],
    mode: "editor",
    howTo: [
      "Enter your payload message and secret key.",
      "Select SHA-256 or SHA-512.",
      "Copy the hex or Base64 signature.",
    ],
    faq: [
      { q: "What API powers it?", a: "The browser's native SubtleCrypto HMAC implementation." },
    ],
  },

  // MEDIA
  {
    slug: "audio-inspector",
    name: "Audio Inspector & Waveform",
    category: "media",
    description: "Inspect audio duration, sample rate, channels, and render a live waveform.",
    inputKinds: ["Audio"],
    keywords: ["audio", "waveform", "mp3", "wav", "inspector"],
    mode: "dropzone",
    howTo: [
      "Drop an MP3, WAV, OGG, or M4A audio file.",
      "View decoded sample rate, channels, and duration.",
      "Play audio with the rendered waveform.",
    ],
    faq: [
      { q: "How is the waveform drawn?", a: "Web Audio API decodes the audio buffer locally and plots peak amplitudes." },
    ],
  },
  {
    slug: "audio-trimmer",
    name: "Audio Trimmer (WAV Export)",
    category: "media",
    description: "Trim start and end times of any audio file and export a clean WAV clip.",
    inputKinds: ["Audio"],
    keywords: ["audio", "trim", "cut", "wav", "clip"],
    mode: "dropzone",
    howTo: [
      "Drop an audio file to decode it locally.",
      "Set start and end seconds.",
      "Preview and download the trimmed WAV file.",
    ],
    faq: [
      { q: "Why WAV export?", a: "WAV can be encoded losslessly in pure JavaScript with zero external binaries." },
    ],
  },
  {
    slug: "video-frames",
    name: "Video Frame Extractor",
    category: "media",
    secondaryCategories: ["images"],
    description: "Scrub any local video and capture full-resolution PNG frames.",
    inputKinds: ["Video"],
    keywords: ["video", "frame", "capture", "png", "mp4", "webm"],
    mode: "dropzone",
    howTo: [
      "Drop an MP4 or WebM video file.",
      "Scrub to any timestamp or step frame-by-frame.",
      "Click Capture Frame to download a PNG.",
    ],
    faq: [
      { q: "Is the video uploaded?", a: "No, it plays via a local Object URL and captures frames with Canvas." },
    ],
  },
];

export function getCategory(id: string): CategoryMeta | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getTool(slug: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function getToolsForCategory(catId: CategoryId): ToolMeta[] {
  return TOOLS.filter(
    (t) => t.category === catId || t.secondaryCategories?.includes(catId)
  );
}

export function getRelatedTools(tool: ToolMeta, limit = 4): ToolMeta[] {
  return TOOLS.filter(
    (t) =>
      t.slug !== tool.slug &&
      (t.category === tool.category ||
        t.secondaryCategories?.includes(tool.category))
  ).slice(0, limit);
}
