"use client";

import {
  Image as ImageIcon,
  FileText,
  Database,
  Code2,
  Type,
  Palette,
  FolderArchive,
  Wrench,
  Briefcase,
  Share2,
  ShieldCheck,
  Film,
} from "lucide-react";
import { CategoryId } from "@/data/catalog";

export function CategoryIcon({
  category,
  className = "w-4 h-4",
}: {
  category: CategoryId;
  className?: string;
}) {
  switch (category) {
    case "images":
      return <ImageIcon className={className} />;
    case "pdf":
      return <FileText className={className} />;
    case "data":
      return <Database className={className} />;
    case "developer":
      return <Code2 className={className} />;
    case "text":
      return <Type className={className} />;
    case "design":
      return <Palette className={className} />;
    case "files":
      return <FolderArchive className={className} />;
    case "utilities":
      return <Wrench className={className} />;
    case "business":
      return <Briefcase className={className} />;
    case "social":
      return <Share2 className={className} />;
    case "security":
      return <ShieldCheck className={className} />;
    case "media":
      return <Film className={className} />;
  }
}
