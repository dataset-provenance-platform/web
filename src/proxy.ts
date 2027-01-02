import { type NextRequest, NextResponse } from "next/server";

/**
 * Content-Security-Policy for our own pages. A script runs only if it carries the per-request
 * nonce, so a script that was smuggled into a page (for example through stored input) does
 * nothing. `strict-dynamic` lets the nonced Next.js bootstrap load the chunks it needs, and
 * replaces the host allow-list on browsers that understand it. Inline styles stay allowed: React
 * writes them, the first page has one for browsers without scripts, and a style cannot run code.
 * Everything else is limited to our own origin. In development, Fast Refresh needs `eval` and a
 * web socket; the production policy has neither.
 */
function pageCsp(nonce: string): string {
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/**
 * `/api/docs` is the backend's API reference. It loads its script and style from a public CDN and
 * runs an inline start-up script, so it gets its own policy instead of the strict one above.
 */
const DOCS_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "img-src 'self' data: https://fastapi.tiangolo.com",
  "font-src 'self' https://cdn.jsdelivr.net",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

/**
 * Passes API calls on to the backend and sets the Content-Security-Policy on every page. The
 * browser then talks to one origin only, so the session cookie can be strict and the backend
 * needs no public address.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // API calls (the backend's /api/docs included) are forwarded to the backend.
  if (pathname.startsWith("/api/")) {
    const target = process.env.API_URL ?? "http://127.0.0.1:8000";
    const response = NextResponse.rewrite(new URL(pathname + search, target));
    if (pathname === "/api/docs" || pathname === "/api/redoc") {
      response.headers.set("Content-Security-Policy", DOCS_CSP);
    }
    return response;
  }

  // A fresh nonce for each page. Passing it on the request lets Next.js add it to its own scripts.
  const nonce = btoa(crypto.randomUUID());
  const csp = pageCsp(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Every route except Next.js internals and static files, which need no nonce.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
