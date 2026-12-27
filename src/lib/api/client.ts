import createClient, { type Middleware } from "openapi-fetch";

import type { paths } from "./schema";

/** An error in the backend's format: `{code, message, details, correlationId}`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: { field?: string | null; message: string }[] = [],
    readonly reference?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const CSRF_COOKIE = "csrf";

function cookie(name: string): string {
  const found = document.cookie.split("; ").find((item) => item.startsWith(`${name}=`));
  return found ? decodeURIComponent(found.slice(name.length + 1)) : "";
}

const csrf: Middleware = {
  onRequest({ request }) {
    if (request.method !== "GET") request.headers.set("X-CSRF-Token", cookie(CSRF_COOKIE));
    return request;
  },
};

const PUBLIC_PAGE = /^\/($|sign-in|create-account)/;

/** After the session ends, the sign-in page returns the user to where they were. */
const endedSession: Middleware = {
  onResponse({ response }) {
    const { pathname, search } = window.location;
    if (response.status === 401 && !PUBLIC_PAGE.test(pathname)) {
      window.location.replace(`/sign-in?ended=1&next=${encodeURIComponent(pathname + search)}`);
    }
    return response;
  },
};

export const api = createClient<paths>({ credentials: "same-origin" });
api.use(csrf, endedSession);

type Result<T> = { data?: T; error?: unknown; response: Response };

/** Returns the data of an API call, or throws an ApiError. */
export async function unwrap<T>(call: Promise<Result<T>>): Promise<T> {
  let result: Result<T>;
  try {
    result = await call;
  } catch {
    throw new ApiError(0, "offline", "The platform did not answer. Check your connection.");
  }
  if (result.response.ok) return result.data as T;
  const body = (typeof result.error === "object" ? result.error : null) as Partial<{
    code: string;
    message: string;
    details: ApiError["details"];
    correlationId: string;
  }> | null;
  throw new ApiError(
    result.response.status,
    body?.code ?? "unavailable",
    body?.message ?? "The platform did not answer. Try again in a moment.",
    body?.details,
    body?.correlationId,
  );
}
