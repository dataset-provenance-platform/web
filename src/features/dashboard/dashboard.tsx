"use client";

import { useQuery } from "@tanstack/react-query";
import type { ComponentType } from "react";

import { QueryView } from "@/components/ui/query-view";
import { useSession } from "@/features/session/session";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import type { Role } from "@/lib/api/types";

import { AdministratorDashboard } from "./administrator";
import { OwnerDashboard } from "./owner";
import { ResearcherDashboard } from "./researcher";

export type Board = components["schemas"]["Dashboard"];

const boards: Record<Role, ComponentType<{ board: Board }>> = {
  "Dataset Owner": OwnerDashboard,
  Researcher: ResearcherDashboard,
  Administrator: AdministratorDashboard,
};

export function Dashboard() {
  const { role } = useSession();
  const board = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => unwrap(api.GET("/api/dashboard")),
    refetchInterval: 10_000,
  });
  const RoleDashboard = boards[role];
  return <QueryView query={board}>{(data) => <RoleDashboard board={data} />}</QueryView>;
}
