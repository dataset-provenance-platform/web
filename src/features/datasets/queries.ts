"use client";

import { useQuery } from "@tanstack/react-query";

import { chainInterval } from "@/components/ui/chain-state";
import { api, unwrap } from "@/lib/api/client";

export function useOwnDataset(id: string) {
  return useQuery({
    queryKey: ["datasets", id],
    queryFn: () =>
      unwrap(api.GET("/api/datasets/{dataset_id}", { params: { path: { dataset_id: id } } })),
    refetchInterval: ({ state }) =>
      chainInterval(
        state.data?.withdrawalChain,
        ...(state.data?.versions.map((version) => version.chain) ?? []),
      ),
  });
}

export const useOwnNodes = () =>
  useQuery({
    queryKey: ["nodes", "mine"],
    queryFn: () => unwrap(api.GET("/api/nodes/mine")),
  });

/** The dataset files on a node, read from the node itself (FR-020). */
export const useNodeDatasets = (nodeId: string) =>
  useQuery({
    queryKey: ["nodes", nodeId, "datasets"],
    queryFn: () =>
      unwrap(api.GET("/api/nodes/{node_id}/datasets", { params: { path: { node_id: nodeId } } })),
    enabled: Boolean(nodeId),
    retry: false,
  });

export const useOfferedLicenses = () =>
  useQuery({
    queryKey: ["licenses", "offered"],
    queryFn: () => unwrap(api.GET("/api/licenses")),
  });

export const useSubjectAreas = () =>
  useQuery({
    queryKey: ["subject-areas"],
    queryFn: () => unwrap(api.GET("/api/datasets/subject-areas")),
  });
