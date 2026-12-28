"use client";

import { useQuery } from "@tanstack/react-query";

import { chainInterval } from "@/components/ui/chain-state";
import { api, unwrap } from "@/lib/api/client";
import type { OwnerRequest, RequestState, ResearcherRequest } from "@/lib/api/types";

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

type Decided = Pick<OwnerRequest | ResearcherRequest, "chain" | "models">;

/** Refresh while the decision on the access or on a model is on its way to the blockchain. */
const requestInterval = (request?: Decided) =>
  chainInterval(request?.chain, ...(request?.models.map((item) => item.chain) ?? []));

export const useIncomingRequests = (query: ListQuery & { open_model_question?: boolean }) =>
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
    refetchInterval: ({ state }) => requestInterval(state.data),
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
    refetchInterval: ({ state }) => requestInterval(state.data),
  });

/** Approved requests in which the researcher now asks for a model of their own (OM-10). */
export const useModelQuestions = () =>
  useIncomingRequests({ page: 1, state: "Approved", open_model_question: true });
