"use client";

import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, unwrap } from "@/lib/api/client";
import type { Role } from "@/lib/api/types";

export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: () => unwrap(api.GET("/api/auth/session")),
  staleTime: 60_000,
});

/** The signed-in user. Only for components inside the application frame. */
export function useSession() {
  const { data } = useQuery(sessionQuery);
  if (!data) throw new Error("useSession needs a signed-in user");
  return data;
}

export const useHasRole = (role: Role) => useSession().role === role;

export function useSignOut() {
  const client = useQueryClient();
  return async () => {
    try {
      await unwrap(api.POST("/api/auth/sign-out"));
    } finally {
      // Nothing of this user may be shown to the next one.
      client.clear();
      window.location.replace("/sign-in");
    }
  };
}
