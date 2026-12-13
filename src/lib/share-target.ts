import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import {
  CapacitorShareTarget,
  type SharedFile,
} from "@capgo/capacitor-share-target";

export interface IncomingShare {
  text: string;
  file: File | null;
  notices: string[];
}

async function sharedFileToFile(file: SharedFile): Promise<File> {
  // Android hands us an absolute cache path; Capacitor exposes it through the
  // local file bridge so the WebView can fetch it.
  const response = await fetch(Capacitor.convertFileSrc(file.uri));
  if (!response.ok) {
    throw new Error("Could not read shared file");
  }

  const blob = await response.blob();
  return new File([blob], file.name || "shared-file", {
    type: file.mimeType || blob.type || "application/octet-stream",
  });
}

/**
 * Subscribe to content shared into the app from the Android share sheet.
 * Returns a no-op unsubscribe on the web. The plugin retains the last share so
 * this also receives content that launched the app from a cold start.
 */
export function subscribeToShareTarget(
  onShare: (share: IncomingShare) => void,
): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let handle: PluginListenerHandle | null = null;
  let removed = false;

  CapacitorShareTarget.addListener("shareReceived", (event) => {
    void (async () => {
      const notices: string[] = [];
      const files = event.files ?? [];
      const firstFile = files[0] ?? null;

      if (files.length > 1) {
        notices.push(
          "Dropbin accepts one file per drop. Using the first file.",
        );
      }

      const text = (event.texts ?? [])
        .map((value) => value.trim())
        .filter(Boolean)
        .join("\n");

      if (firstFile && text) {
        notices.push(
          "Dropbin accepts one item per drop. Using the shared file and ignoring the text.",
        );
      }

      let file: File | null = null;
      if (firstFile) {
        try {
          file = await sharedFileToFile(firstFile);
        } catch {
          notices.push("Could not read the shared file. Try sharing it again.");
        }
      }

      if (!file && !text) {
        notices.push("Nothing shareable was found in the share.");
      }

      // A file wins over text, per the one-item-per-drop rule.
      onShare({ text: file ? "" : text, file, notices });
    })();
  })
    .then((listener) => {
      if (removed) {
        void listener.remove();
      } else {
        handle = listener;
      }
    })
    .catch(() => {
      // Sharing is optional; ignore plugin registration failures.
    });

  return () => {
    removed = true;
    if (handle) {
      void handle.remove();
    }
  };
}
