export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const val = bytes / Math.pow(k, i);
  return `${val < 10 && i > 0 ? val.toFixed(1) : Math.round(val)} ${sizes[i]}`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, filename: string, mime = "text/plain;charset=utf-8") {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

export function detectBestToolForFile(file: File): string {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  if (type.startsWith("image/") || /\.(png|jpe?g|webp|avif|gif|bmp)$/.test(name)) {
    if (name.endsWith(".svg") || type.includes("svg")) return "svg-to-png";
    return "image-compress";
  }
  if (type === "application/pdf" || name.endsWith(".pdf")) {
    return "pdf-split";
  }
  if (name.endsWith(".json") || type === "application/json") {
    return "json-formatter";
  }
  if (name.endsWith(".csv") || type === "text/csv") {
    return "csv-studio";
  }
  if (name.endsWith(".yaml") || name.endsWith(".yaml")) {
    return "yaml-json";
  }
  if (name.endsWith(".xml") || type === "text/xml" || type === "application/xml") {
    return "xml-formatter";
  }
  if (name.endsWith(".md") || name.endsWith(".markdown")) {
    return "markdown-editor";
  }
  if (name.endsWith(".zip") || type === "application/zip") {
    return "zip-tool";
  }
  if (type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac)$/.test(name)) {
    return "audio-inspector";
  }
  if (type.startsWith("video/") || /\.(mp4|webm|mov|mkv)$/.test(name)) {
    return "video-frames";
  }
  return "file-inspector";
}

export function detectBestToolForText(text: string): string {
  const trimmed = text.trim();
  if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
    try {
      JSON.parse(trimmed);
      return "json-formatter";
    } catch {
      // fall through
    }
  }
  if (/^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(trimmed)) {
    return "jwt-decoder";
  }
  if (trimmed.startsWith("<svg")) {
    return "svg-to-png";
  }
  if (trimmed.startsWith("<") && trimmed.endsWith(">")) {
    return "xml-formatter";
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return "url-encoder";
  }
  if (trimmed.includes(",") && trimmed.includes("\n")) {
    return "csv-studio";
  }
  if (/^#{1,6}\s/m.test(trimmed) || trimmed.includes("```")) {
    return "markdown-editor";
  }
  return "word-counter";
}
