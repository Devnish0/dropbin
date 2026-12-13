"use client";

import { useEffect, useRef } from "react";

interface ViewTrackerProps {
  code: string;
}

/**
 * Consumes one view for a drop after the viewer mounts. Server-rendered
 * content and link previews are read-only, so a preview cannot burn a drop.
 */
export function ViewTracker({ code }: ViewTrackerProps) {
  const consumed = useRef(false);

  useEffect(() => {
    if (consumed.current) return;
    consumed.current = true;

    fetch(`/api/drop/${encodeURIComponent(code)}/view`, {
      method: "POST",
      keepalive: true,
    }).catch(() => {
      // A dropped view is better than blocking the viewer on a network error.
    });
  }, [code]);

  return null;
}
