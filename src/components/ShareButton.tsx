"use client";

import { useState } from "react";
import { Share } from "@capacitor/share";
import { Clipboard } from "@capacitor/clipboard";
import { IS_STATIC_MOBILE_BUILD, getPublicDropUrl } from "@/lib/client";

interface ShareButtonProps {
  code: string;
  dropUrl?: string;
}

export function ShareButton({ code, dropUrl }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shareUrl = dropUrl ?? getPublicDropUrl(code);

  const handleShare = async () => {
    setError(null);
    try {
      if (IS_STATIC_MOBILE_BUILD) {
        await Share.share({
          title: "Dropbin",
          text: "Shared via Dropbin",
          url: shareUrl,
        });
      } else if (navigator.share) {
        await navigator.share({
          title: "Dropbin",
          text: "Shared via Dropbin",
          url: shareUrl,
        });
      } else {
        await Clipboard.write({ string: shareUrl });
        setCopied(true);
      }
    } catch (err: unknown) {
      // User cancelled the share sheet is not an error
      const message =
        err instanceof Error ? err.message : "Could not share";
      if (!message.toLowerCase().includes("cancelled")) {
        setError(message);
      }
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary hover:bg-surface text-primary-foreground text-xs font-semibold tracking-wide transition-colors cursor-pointer"
      >
        <ShareIcon className="w-3.5 h-3.5 text-accent" />
        <span>Share</span>
      </button>
      {copied && (
        <span className="text-xs text-accent font-mono animate-pulse">
          Copied!
        </span>
      )}
      {error && (
        <span className="text-xs text-danger font-mono" role="alert">
          {error}
        </span>
      )}
    </>
  );
}

function ShareIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}
