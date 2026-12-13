// Client-side configuration shared by the web and static mobile builds.
//
// The web build leaves NEXT_PUBLIC_API_BASE_URL empty and calls same-origin
// routes. The static Capacitor build sets it to the hosted app URL.

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(
  /\/$/,
  "",
);

const APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL ?? "https://dropbin.vercel.app"
).replace(/\/$/, "");

export const IS_STATIC_MOBILE_BUILD = API_BASE_URL.length > 0;

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export function getPublicDropUrl(code: string): string {
  if (typeof window !== "undefined" && !IS_STATIC_MOBILE_BUILD) {
    return `${window.location.origin}/${code}`;
  }

  return `${APP_URL}/${code}`;
}

const DEVICE_ID_KEY = "dropbin_device_id";

export function getDeviceId(): string {
  if (typeof window === "undefined") return "";

  try {
    const existing = window.localStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;

    const id = crypto.randomUUID();
    window.localStorage.setItem(DEVICE_ID_KEY, id);
    return id;
  } catch {
    return "";
  }
}

/**
 * Native builds identify the user with a device UUID because cross-origin
 * cookies are unreliable in the WebView. Web keeps using its cookie session.
 */
export function deviceHeaders(): Record<string, string> {
  if (!IS_STATIC_MOBILE_BUILD) return {};

  const deviceId = getDeviceId();
  return deviceId ? { "x-dropbin-device-id": deviceId } : {};
}
