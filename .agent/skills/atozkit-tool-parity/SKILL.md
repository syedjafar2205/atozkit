---
name: atozkit-tool-parity
description: Use when adding, auditing, or fixing tools in the AtoZ Kit Next.js workspace (catalog schema, renderer wiring, Windows build commands, and parity tests)
---

# AtoZ Kit Tool Parity Workflow

## Architecture

1. **Catalog (`src/data/catalog.ts`)**:
   - Every tool requires unique `slug`, `name`, `category` (one of 12 `CategoryId`s), `description`, `inputKinds` (`"Text" | "Image" | "PDF" | "File" | "Audio" | "Video" | "None"`), `keywords`, `mode` (`"editor" | "dropzone" | "studio"`), `howTo` (`[string, string, string]`), and `faq`.
   - Cross-list shared tools via `secondaryCategories` instead of duplicating `slug`.
2. **Renderers (`src/components/tools/*.tsx`)**:
   - Export `<Domain>ParityRenderer(props: ToolProps)` returning `JSX.Element | null`.
   - Use a lookup map (`Record<string, ...>`) or `switch (props.slug)` so `tests/catalog.test.mjs` detects every slug.
   - Register the renderer in `src/app/tools/[slug]/page.tsx`.

## Windows Verification Commands

Always use `.cmd` shims in Windows PowerShell 5.1 (`;` instead of `&&`):

```powershell
npm.cmd test
.\node_modules\.bin\tsc.cmd --noEmit
npm.cmd run build
npm.cmd run start -- -p 3007
```
