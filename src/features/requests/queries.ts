"use client";

import { useQuery } from "@tanstack/react-query";

import { chainInterval } from "@/components/ui/chain-state";
import { api, unwrap } from "@/lib/api/client";
import type { RequestState } from "@/lib/api/types";

export const REQUEST_STATES: RequestState[] = [
  "Pending",
  "Approved",
  "Rejected",
  "Withdrawn",
  "Expired",
  "Closed",
  "Revoked",
];

type ListQuery = { page: number; state?: RequestState };

export const useIncomingRequests = (query: ListQuery) =>
  useQuery({
    queryKey: ["requests", "incoming", query],
    queryFn: () => unwrap(api.GET("/api/requests/incoming", { params: { query } })),
    refetchInterval: 10_000,
  });

export const useIncomingRequest = (id: string) =>
  useQuery({
    queryKey: ["requests", "incoming", id],
    queryFn: () =>
      unwrap(
        api.GET("/api/requests/incoming/{request_id}", { params: { path: { request_id: id } } }),
      ),
    refetchInterval: ({ state }) => chainInterval(state.data?.chain),
  });

export const useOwnRequests = (query: ListQuery) =>
  useQuery({
    queryKey: ["requests", "mine", query],
    queryFn: () => unwrap(api.GET("/api/requests/mine", { params: { query } })),
    refetchInterval: 10_000,
  });

export const useOwnRequest = (id: string) =>
  useQuery({
    queryKey: ["requests", "mine", id],
    queryFn: () =>
      unwrap(api.GET("/api/requests/mine/{request_id}", { params: { path: { request_id: id } } })),
    refetchInterval: ({ state }) => chainInterval(state.data?.chain),
  });
