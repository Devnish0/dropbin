"use client";

import Link from "next/link";
import {
  CloudFog,
  Download,
  Eye,
  FileIcon,
  Flame,
} from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { ShareButton } from "@/components/ShareButton";
import { IS_STATIC_MOBILE_BUILD } from "@/lib/client";

export interface DropViewData {
  code: string;
  type: "text" | "image" | "file";
  textContent: string | null;
  fileName: string | null;
  fileSize: number | null;
  mimeType: string | null;
  views: number;
  maxViews: number;
  downloadUrl?: string;
}

interface DropViewerProps {
  drop: DropViewData;
  /** Native builds pass a handler; the web keeps a link back to `/`. */
  onBack?: () => void;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return "Unknown size";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export function DropViewer({ drop, onBack }: DropViewerProps) {
  const lineCount = drop.textContent ? drop.textContent.split("\n").length : 0;

  const brand = (
    <>
      <div className="p-2 rounded-xl bg-primary text-accent shadow-xs group-hover:scale-105 transition-transform">
        <CloudFog className="w-4 h-4 stroke-[2.2]" />
      </div>
      <div>
        <h1 className="text-lg font-bold tracking-tight text-primary">
          Dropbin
        </h1>
        <p className="text-[11px] text-secondary font-mono">
          ← Back to Dropbin
        </p>
      </div>
    </>
  );

  return (
    <main className="max-w-4xl mx-auto w-full px-6 py-12 flex-1 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between pb-6 border-b border-border/80">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2.5 group text-left cursor-pointer"
          >
            {brand}
          </button>
        ) : (
          <Link href="/" className="flex items-center gap-2.5 group">
            {brand}
          </Link>
        )}

        {/* Status badges */}
        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e4e7e1] dark:bg-card border border-border text-secondary">
            <Eye className="w-3.5 h-3.5" />
            <span>
              {drop.views} / {drop.maxViews} views
            </span>
          </div>

          {drop.maxViews === 1 && (
            <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-danger/10 border border-danger/30 text-danger font-medium">
              <Flame className="w-3.5 h-3.5" />
              <span>Burn on read</span>
            </div>
          )}
        </div>
      </header>

      {/* Meta Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mt-8 mb-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-secondary font-semibold">
            {drop.type === "image"
              ? "Image Drop"
              : drop.type === "file"
                ? "File Drop"
                : "Text Drop"}
          </span>
          <h2 className="text-3xl font-serif font-bold text-primary mt-0.5">
            /{drop.code}
          </h2>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {drop.type === "text" && drop.textContent && (
            <CopyButton text={drop.textContent} />
          )}

          {drop.downloadUrl && (
            <a
              href={drop.downloadUrl}
              download={drop.fileName || "download"}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-surface text-primary-foreground text-xs font-semibold tracking-wide transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-accent" />
              <span>Download {drop.fileName ? drop.fileName : "File"}</span>
            </a>
          )}

          <ShareButton code={drop.code} />
        </div>
      </div>

      {/* Main Content Viewer */}
      {drop.type === "text" && drop.textContent && (
        <div className="rounded-2xl bg-[#f2f4ef] dark:bg-card/70 border border-border/80 overflow-hidden shadow-xs">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border/60 bg-white/40 dark:bg-black/20 font-mono text-xs text-secondary">
            <span>
              {drop.textContent.length} characters • {lineCount}{" "}
              {lineCount === 1 ? "line" : "lines"}
            </span>
            <span>UTF-8 Encoded</span>
          </div>
          <pre className="p-5 overflow-x-auto font-mono text-sm leading-relaxed text-foreground select-text whitespace-pre-wrap break-all">
            {drop.textContent}
          </pre>
        </div>
      )}

      {drop.type === "image" && (
        <div className="rounded-2xl bg-[#f2f4ef] dark:bg-card/70 border border-border/80 p-6 flex flex-col items-center">
          {drop.downloadUrl ? (
            <div className="max-h-[600px] overflow-hidden rounded-xl border border-border/60 bg-white dark:bg-black/20 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={drop.downloadUrl}
                alt={drop.fileName || "Uploaded Image"}
                className="max-h-[560px] object-contain rounded-lg"
              />
            </div>
          ) : (
            <p className="text-sm text-secondary">Image preview unavailable.</p>
          )}

          <div className="mt-4 flex items-center gap-4 text-xs font-mono text-secondary">
            <span>{drop.fileName}</span>
            <span>•</span>
            <span>{formatFileSize(drop.fileSize)}</span>
          </div>
        </div>
      )}

      {drop.type === "file" && (
        <div className="rounded-2xl bg-[#f2f4ef] dark:bg-card/70 border border-border/80 p-8 flex flex-col items-center text-center">
          <div className="p-4 rounded-2xl bg-white dark:bg-card shadow-xs text-primary mb-4">
            <FileIcon className="w-10 h-10 stroke-[1.8]" />
          </div>

          <h3 className="text-xl font-bold text-foreground font-mono">
            {drop.fileName || "Attached File"}
          </h3>
          <p className="mt-1 text-sm font-mono text-secondary">
            {formatFileSize(drop.fileSize)} •{" "}
            {drop.mimeType || "application/octet-stream"}
          </p>

          {drop.downloadUrl && (
            <a
              href={drop.downloadUrl}
              download={drop.fileName || "download"}
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-surface text-primary-foreground text-sm font-semibold tracking-wide transition-all shadow-xs"
            >
              <Download className="w-4 h-4 text-accent" />
              <span>Download File</span>
            </a>
          )}
        </div>
      )}
    </main>
  );
}
