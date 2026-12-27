import { type NextRequest, NextResponse } from "next/server";

/**
 * Passes API calls on to the backend. The browser then talks to one origin only, so the session
 * cookie can be strict and the backend needs no public address.
 */
export function proxy(request: NextRequest) {
  const target = process.env.API_URL ?? "http://127.0.0.1:8000";
  return NextResponse.rewrite(new URL(request.nextUrl.pathname + request.nextUrl.search, target));
}

export const config = { matcher: "/api/:path*" };
