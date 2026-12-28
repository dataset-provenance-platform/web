"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { chainInterval } from "@/components/ui/chain-state";
import { api, unwrap } from "@/lib/api/client";

export const useModels = () =>
  useQuery({ queryKey: ["models", "mine"], queryFn: () => unwrap(api.GET("/api/models")) });

export const useModel = (id: string) =>
  useQuery({
    queryKey: ["models", "one", id],
    queryFn: () =>
      unwrap(api.GET("/api/models/{model_id}", { params: { path: { model_id: id } } })),
    refetchInterval: ({ state }) =>
      chainInterval(...(state.data?.uses.map((use) => use.chain) ?? [])),
  });

export const useDesignOptions = () =>
  useQuery({
    queryKey: ["models", "options"],
    queryFn: () => unwrap(api.GET("/api/models/options")),
    staleTime: Infinity,
  });

/** The backend's opinion about a design (JSON), while it is made (OM-04). */
export const useDesignCheck = (design: string) =>
  useQuery({
    queryKey: ["models", "check", design],
    queryFn: () => unwrap(api.POST("/api/models/check", { body: { design: JSON.parse(design) } })),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    retry: false,
  });
