import { NextResponse } from "next/server";

// Origins the static Capacitor app can run from. The web app is same-origin and
// does not need CORS, but including it keeps direct API calls working.
const DEFAULT_ORIGINS = [
  "https://dropbin.vercel.app",
  "https://localhost",
  "http://localhost",
  "capacitor://localhost",
];

const ALLOWED_METHODS = "GET, POST, OPTIONS";
const ALLOWED_HEADERS = "Content-Type, Authorization, x-dropbin-device-id";

function allowedOrigins(): Set<string> {
  const configured = (process.env.CORS_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  return new Set([...DEFAULT_ORIGINS, ...configured]);
}

function corsHeaders(request: Request): Headers {
  const headers = new Headers({ Vary: "Origin" });
  const origin = request.headers.get("origin");

  // Echo only known origins. Never answer "*" together with credentials.
  if (origin && allowedOrigins().has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", ALLOWED_METHODS);
    headers.set("Access-Control-Allow-Headers", ALLOWED_HEADERS);
    headers.set("Access-Control-Max-Age", "86400");
  }

  return headers;
}

export function withCors(
  request: Request,
  response: NextResponse,
): NextResponse {
  corsHeaders(request).forEach((value, key) => {
    response.headers.set(key, value);
  });
  return response;
}

export function corsJson(
  request: Request,
  body: unknown,
  init?: ResponseInit,
): NextResponse {
  return withCors(request, NextResponse.json(body, init));
}

export function corsPreflight(request: Request): NextResponse {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}
