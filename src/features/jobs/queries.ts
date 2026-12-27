"use client";

import { useQuery } from "@tanstack/react-query";

import { api, unwrap } from "@/lib/api/client";
import type { Job, JobState, ResearcherRequest } from "@/lib/api/types";

/** FR-082 asks for at most five seconds between two refreshes of an open monitor. */
export const JOB_REFRESH = 3_000;

export const isOpen = (state: JobState) => state === "Queued" || state === "Running";

export const useJobs = (query: { page: number; state?: JobState }) =>
  useQuery({
    queryKey: ["jobs", "mine", query],
    queryFn: () => unwrap(api.GET("/api/jobs", { params: { query } })),
    refetchInterval: 5_000,
  });

export const useJob = (id: string) =>
  useQuery({
    queryKey: ["jobs", id],
    queryFn: () => unwrap(api.GET("/api/jobs/{job_id}", { params: { path: { job_id: id } } })),
    refetchInterval: ({ state }) => (state.data && needsRefresh(state.data) ? JOB_REFRESH : false),
  });

const needsRefresh = (job: Job) =>
  isOpen(job.state) || job.chain.some((record) => record.state === "Pending");

export const useTemplates = () =>
  useQuery({
    queryKey: ["templates"],
    queryFn: () => unwrap(api.GET("/api/jobs/templates")),
  });

/** Every approved request that can start a job now, from all pages of the list. */
export const useUsableRequests = () =>
  useQuery({
    queryKey: ["requests", "usable"],
    queryFn: async () => {
      const usable: ResearcherRequest[] = [];
      for (let page = 1; ; page += 1) {
        const query = { page, state: "Approved" as const };
        const result = await unwrap(api.GET("/api/requests/mine", { params: { query } }));
        usable.push(...result.items.filter((request) => request.canStartJob));
        if (page * (result.pageSize ?? 20) >= result.total) return usable;
      }
    },
  });
