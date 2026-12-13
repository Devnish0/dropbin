"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  CloudFog,
  Loader2,
  AlertCircle,
  ArrowLeft,
  Flame,
} from "lucide-react";
import { DropTypeToggle, DropType } from "@/components/DropTypeToggle";
import { PasteEditor } from "@/components/PasteEditor";
import { FileDropzone } from "@/components/FileDropzone";
import { DropSettings } from "@/components/DropSettings";
import { DropSuccessModal } from "@/components/DropSuccessModal";
import { DropViewer, DropViewData } from "@/components/DropViewer";
import {
  RecentDrops,
  saveDropToStorage,
  getStoredDrops,
} from "@/components/RecentDrops";
import { ExpiryDuration } from "@/lib/expiry";
import {
  apiUrl,
  deviceHeaders,
  getPublicDropUrl,
  IS_STATIC_MOBILE_BUILD,
} from "@/lib/client";
import {
  subscribeToShareTarget,
  type IncomingShare,
} from "@/lib/share-target";
import { App } from "@capacitor/app";

export default function Home() {
  const [dropType, setDropType] = useState<DropType>("text");
  const [textContent, setTextContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Settings
  const [customCode, setCustomCode] = useState("");
  const [duration, setDuration] = useState<ExpiryDuration>("30m");
  const [maxViews, setMaxViews] = useState(100);

  // Submission State
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshHistory, setRefreshHistory] = useState(0);
  const [dropCount, setDropCount] = useState<number | null>(null);
  const [createdDrop, setCreatedDrop] = useState<{
    code: string;
    type: "text" | "image" | "file";
    maxViews: number;
  } | null>(null);

  // Local viewer used by deep links and the static build (`/?code=...`).
  const [viewCode, setViewCode] = useState<string | null>(null);
  const [viewDrop, setViewDrop] = useState<DropViewData | null>(null);
  const [viewError, setViewError] = useState<string | null>(null);
  const [viewLoading, setViewLoading] = useState(false);

  // Content shared into the app from the Android share sheet.
  const [pendingShare, setPendingShare] = useState<IncomingShare | null>(null);
  const [shareNotices, setShareNotices] = useState<string[]>([]);
  const draftRef = useRef<{ text: string; file: File | null }>({
    text: "",
    file: null,
  });

  useEffect(() => {
    draftRef.current = { text: textContent, file: selectedFile };
  }, [textContent, selectedFile]);

  const applyShare = useCallback((share: IncomingShare) => {
    setViewCode(null);
    setCreatedDrop(null);
    setErrorMessage(null);
    setPendingShare(null);
    setShareNotices(share.notices);

    if (share.file) {
      setSelectedFile(share.file);
      setTextContent("");
      setDropType("file");
    } else {
      setTextContent(share.text);
      setSelectedFile(null);
      setDropType("text");
    }

    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    return subscribeToShareTarget((share) => {
      const hasDraft = Boolean(
        draftRef.current.text.trim() || draftRef.current.file,
      );

      if (hasDraft) {
        setViewCode(null);
        setShareNotices([]);
        setPendingShare(share);
        if (typeof window !== "undefined" && window.location.search) {
          window.history.replaceState({}, "", window.location.pathname);
        }
        return;
      }

      applyShare(share);
    });
  }, [applyShare]);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    // The query string is an external source; it can only be read after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (code) setViewCode(code);
  }, []);

  useEffect(() => {
    if (!viewCode) return;

    let cancelled = false;
    /* eslint-disable react-hooks/set-state-in-effect -- resetting viewer state for a new code is an external sync */
    setViewLoading(true);
    setViewError(null);
    setViewDrop(null);
    /* eslint-enable react-hooks/set-state-in-effect */

    fetch(apiUrl(`/api/drop/${encodeURIComponent(viewCode)}/view`), {
      method: "POST",
      headers: deviceHeaders(),
    })
      .then(async (response) => {
        const data = await response.json();
        if (cancelled) return;
        if (data.success) {
          setViewDrop(data as DropViewData);
        } else {
          setViewError(data.message || "Drop not found or expired.");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setViewError("Could not reach Dropbin. Check your connection.");
        }
      })
      .finally(() => {
        if (!cancelled) setViewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [viewCode]);

  const openDrop = (code: string) => {
    setViewCode(code);
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", `?code=${encodeURIComponent(code)}`);
    }
  };

  const closeDrop = () => {
    setViewCode(null);
    setViewDrop(null);
    setViewError(null);
    if (typeof window !== "undefined") {
      window.history.pushState({}, "", window.location.pathname);
    }
  };

  useEffect(() => {
    // localStorage is unavailable during SSR, so this must run after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDropCount(getStoredDrops().length);
  }, []);

  const handleReset = () => {
    setTextContent("");
    setSelectedFile(null);
    setCustomCode("");
    setErrorMessage(null);
    setCreatedDrop(null);
    setShareNotices([]);
  };

  // Android hardware back button: close the viewer or dismiss the pending share dialog.
  useEffect(() => {
    if (!IS_STATIC_MOBILE_BUILD) return;

    const listener = App.addListener("backButton", ({ canGoBack }) => {
      if (viewCode) {
        closeDrop();
      } else if (pendingShare) {
        setPendingShare(null);
        setShareNotices([]);
      } else if (shareNotices.length > 0) {
        setShareNotices([]);
      } else if (createdDrop) {
        handleReset();
      } else if (canGoBack) {
        // No overlays open; let the WebView navigate back or exit.
      }
    });

    return () => {
      void listener.then((l) => l.remove());
    };
  }, [
    IS_STATIC_MOBILE_BUILD,
    viewCode,
    pendingShare,
    shareNotices.length,
    createdDrop,
    closeDrop,
    handleReset,
  ]);

  const handleCreateDrop = async () => {
    setErrorMessage(null);
    setShareNotices([]);

    // Basic frontend checks
    if (dropType === "text" && !textContent.trim()) {
      setErrorMessage(
        "Please enter some text or secret note to create a drop.",
      );
      return;
    }
    if (dropType === "file" && !selectedFile) {
      setErrorMessage("Please select or drop a file to upload.");
      return;
    }

    setIsLoading(true);

    try {
      if (dropType === "text") {
        // -------------------------------------------------------------
        // Text Drop Flow
        // -------------------------------------------------------------
        const res = await fetch(apiUrl("/api/drop"), {
          method: "POST",
          headers: { "Content-Type": "application/json", ...deviceHeaders() },
          body: JSON.stringify({
            type: "text",
            textContent: textContent.trim(),
            code: customCode.trim() || undefined,
            duration,
            maxViews,
          }),
        });

        const data = await res.json();
        if (!data.success) {
          throw new Error(data.error || "Failed to create drop.");
        }

        setCreatedDrop({
          code: data.drop.code,
          type: "text",
          maxViews: data.drop.maxViews,
        });

        saveDropToStorage({
          code: data.drop.code,
          type: "text",
          createdAt: data.drop.createdAt,
          expiresAt: data.drop.expiresAt,
          maxViews: data.drop.maxViews,
        });
        setRefreshHistory((prev) => prev + 1);
      } else if (selectedFile) {
        // -------------------------------------------------------------
        // 3-Step Direct-to-R2 File Drop Flow
        // -------------------------------------------------------------
        // Step 1: Request presigned upload URL
        const presignRes = await fetch(apiUrl("/api/upload/presigned-url"), {
          method: "POST",
          headers: { "Content-Type": "application/json", ...deviceHeaders() },
          body: JSON.stringify({
            fileName: selectedFile.name,
            contentType: selectedFile.type || "application/octet-stream",
            fileSize: selectedFile.size,
          }),
        });

        const presignData = await presignRes.json();
        if (!presignData.uploadUrl) {
          throw new Error(
            presignData.error || "Failed to get upload authorization.",
          );
        }

        // Step 2: Upload raw file bytes directly to Cloudflare R2
        const uploadRes = await fetch(presignData.uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": selectedFile.type || "application/octet-stream",
          },
          body: selectedFile,
        });

        if (!uploadRes.ok) {
          throw new Error("Failed to upload file to Cloudflare storage.");
        }

        // Step 3: Register drop in PostgreSQL
        const isImage = selectedFile.type.startsWith("image/");
        const dropRes = await fetch(apiUrl("/api/drop"), {
          method: "POST",
          headers: { "Content-Type": "application/json", ...deviceHeaders() },
          body: JSON.stringify({
            type: isImage ? "image" : "file",
            fileKey: presignData.fileKey,
            fileName: selectedFile.name,
            fileSize: selectedFile.size,
            mimeType: selectedFile.type || "application/octet-stream",
            code: customCode.trim() || undefined,
            duration,
            maxViews,
          }),
        });

        const finalDropData = await dropRes.json();
        if (!finalDropData.success) {
          throw new Error(
            finalDropData.error || "Failed to save drop metadata.",
          );
        }

        setCreatedDrop({
          code: finalDropData.drop.code,
          type: finalDropData.drop.type,
          maxViews: finalDropData.drop.maxViews,
        });

        saveDropToStorage({
          code: finalDropData.drop.code,
          type: finalDropData.drop.type,
          fileName: finalDropData.drop.fileName || selectedFile.name,
          createdAt: finalDropData.drop.createdAt,
          expiresAt: finalDropData.drop.expiresAt,
          maxViews: finalDropData.drop.maxViews,
        });
        setRefreshHistory((prev) => prev + 1);
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (viewCode) {
    if (viewLoading) {
      return (
        <main className="max-w-4xl mx-auto w-full px-6 py-12 flex-1 flex flex-col">
          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-24 text-secondary font-mono text-sm">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span>Opening /{viewCode}...</span>
          </div>
        </main>
      );
    }

    if (viewError || !viewDrop) {
      return (
        <main className="max-w-2xl mx-auto w-full px-6 py-20 flex flex-col items-center justify-center text-center">
          <div className="p-4 rounded-2xl bg-danger/10 text-danger mb-4">
            <Flame className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-serif font-bold text-primary">
            Drop Not Found or Expired
          </h1>
          <p className="mt-2 text-sm text-secondary max-w-md">
            {viewError ??
              "This drop may have reached its view limit or passed its expiration time."}
          </p>
          <button
            type="button"
            onClick={closeDrop}
            className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs tracking-wider uppercase hover:bg-surface transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dropbin</span>
          </button>
        </main>
      );
    }

    return <DropViewer drop={viewDrop} onBack={closeDrop} />;
  }

  return (
    <main className="max-w-4xl mx-auto w-full px-6 py-12 flex-1 flex flex-col">
      {/* 1. Header */}
      <header className="flex items-center justify-between pb-8 border-b border-border/80">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-primary text-accent shadow-xs">
            <CloudFog className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-primary">
              Dropbin
            </h1>
            <p className="text-xs text-secondary font-mono">
              Secure Ephemeral Storage
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-mono font-medium text-primary">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>
              {dropCount !== null
                ? `${dropCount} ${dropCount === 1 ? "drop" : "drops"} made`
                : "0 drops made"}
            </span>
          </span>
        </div>
      </header>

      {/* 2. Headline & Toggle */}
      <div className="mt-8 mb-6">
        <h2 className="text-4xl sm:text-5xl font-serif text-primary leading-tight">
          Drop text, images, or files
        </h2>
        <p className="mt-2 text-sm text-secondary">
          Store with an optional custom code and share with an automatic
          expiration.
        </p>

        {!createdDrop && (
          <div className="mt-6">
            <DropTypeToggle value={dropType} onChange={setDropType} />
          </div>
        )}
      </div>

      {/* 3. Main Content Area */}
      {createdDrop ? (
        <DropSuccessModal
          code={createdDrop.code}
          type={createdDrop.type}
          maxViews={createdDrop.maxViews}
          onReset={handleReset}
          dropUrl={getPublicDropUrl(createdDrop.code)}
          onOpen={
            IS_STATIC_MOBILE_BUILD
              ? () => openDrop(createdDrop.code)
              : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-6">
          {pendingShare && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20">
              <div className="text-sm">
                <p className="font-semibold text-primary">
                  Content was shared to Dropbin.
                </p>
                <p className="text-xs text-secondary mt-0.5">
                  You have a draft. Use the shared content or keep your draft.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => applyShare(pendingShare)}
                  className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-surface transition-colors cursor-pointer"
                >
                  Use shared content
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingShare(null);
                    setShareNotices([]);
                  }}
                  className="px-3 py-2 rounded-lg border border-border text-xs font-semibold text-secondary hover:text-primary transition-colors cursor-pointer"
                >
                  Keep draft
                </button>
              </div>
            </div>
          )}

          {shareNotices.length > 0 && (
            <div className="flex items-start justify-between gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400">
              <div className="flex items-start gap-2 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <ul className="list-disc list-inside space-y-1">
                  {shareNotices.map((notice) => (
                    <li key={notice}>{notice}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setShareNotices([])}
                className="text-xs underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Active Editor */}
          {dropType === "text" ? (
            <PasteEditor value={textContent} onChange={setTextContent} />
          ) : (
            <FileDropzone file={selectedFile} onFileSelect={setSelectedFile} />
          )}

          {/* Settings Bar */}
          <DropSettings
            customCode={customCode}
            onCustomCodeChange={setCustomCode}
            duration={duration}
            onDurationChange={setDuration}
            maxViews={maxViews}
            onMaxViewsChange={setMaxViews}
          />

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="flex items-center gap-2.5 p-4 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={handleCreateDrop}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-primary hover:bg-surface text-primary-foreground font-semibold text-sm shadow-sm hover:shadow transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer group"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  <span>Storing...</span>
                </>
              ) : (
                <>
                  {/* <Sparkles className="w-4 h-4 text-accent transition-transform group-hover:scale-110" /> */}
                  <span>Create Drop</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* 4. Local Storage Drop History */}
      <RecentDrops
        refreshKey={refreshHistory}
        onCountChange={setDropCount}
        onOpenDrop={IS_STATIC_MOBILE_BUILD ? openDrop : undefined}
      />
    </main>
  );
}
