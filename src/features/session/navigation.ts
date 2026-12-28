import type { IconName } from "@/components/ui/icon";
import type { Role } from "@/lib/api/types";

type Item = { href: string; label: string; icon: IconName };
type Group = { title?: string; items: Item[] };

const dashboard: Group = { items: [{ href: "/dashboard", label: "Dashboard", icon: "home" }] };
const own: Group = {
  title: "You",
  items: [
    { href: "/notifications", label: "Notifications", icon: "bell" },
    { href: "/profile", label: "Profile", icon: "person" },
  ],
};

/** The pages of each role (Table 3.2). Nothing else is shown in the menu (UI-1). */
export const menu: Record<Role, Group[]> = {
  "Dataset Owner": [
    dashboard,
    {
      title: "Your data",
      items: [
        { href: "/datasets", label: "My datasets", icon: "datasets" },
        { href: "/datasets/new", label: "Register dataset", icon: "add" },
        { href: "/datasets/jobs", label: "Training on my data", icon: "training" },
      ],
    },
    {
      title: "Access",
      items: [
        { href: "/incoming", label: "Incoming requests", icon: "inbox" },
        { href: "/catalog", label: "Catalog", icon: "catalog" },
      ],
    },
    own,
  ],
  Researcher: [
    dashboard,
    {
      title: "Datasets",
      items: [
        { href: "/catalog", label: "Catalog", icon: "catalog" },
        { href: "/requests", label: "My requests", icon: "key" },
      ],
    },
    {
      title: "Training",
      items: [
        { href: "/models", label: "My models", icon: "model" },
        { href: "/jobs", label: "Training jobs", icon: "jobs" },
        { href: "/jobs/new", label: "Create training job", icon: "add" },
      ],
    },
    own,
  ],
  Administrator: [
    dashboard,
    {
      title: "People",
      items: [
        { href: "/admin/users", label: "Users", icon: "people" },
        { href: "/admin/identity", label: "Identity lookup", icon: "identity" },
      ],
    },
    {
      title: "Records",
      items: [
        { href: "/admin/records", label: "Blockchain records", icon: "chain" },
        { href: "/admin/audit", label: "Audit log", icon: "log" },
        { href: "/admin/evaluation", label: "Evaluation", icon: "compare" },
      ],
    },
    {
      title: "Platform",
      items: [
        { href: "/admin/status", label: "System status", icon: "status" },
        { href: "/admin/nodes", label: "Data-owner nodes", icon: "node" },
        { href: "/admin/licenses", label: "License templates", icon: "license" },
        { href: "/admin/settings", label: "Settings", icon: "settings" },
        { href: "/catalog", label: "Catalog", icon: "catalog" },
      ],
    },
    own,
  ],
};

const itemsOf = (role: Role) => menu[role].flatMap((group) => group.items);

export const navigation: Record<Role, Item[]> = {
  "Dataset Owner": itemsOf("Dataset Owner"),
  Researcher: itemsOf("Researcher"),
  Administrator: itemsOf("Administrator"),
};

const areas: [string, Role[]][] = [
  ["/admin", ["Administrator"]],
  ["/datasets", ["Dataset Owner"]],
  ["/incoming", ["Dataset Owner"]],
  ["/requests", ["Researcher"]],
  ["/jobs", ["Researcher"]],
  ["/models", ["Researcher"]],
];

/** Hides pages of other roles. The backend checks every operation again. */
export function mayOpen(role: Role, path: string): boolean {
  if (/^\/catalog\/[^/]+\/request$/.test(path)) return role === "Researcher";
  const area = areas.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`));
  return area ? area[1].includes(role) : true;
}

/** The menu entry of a page: the longest address that the page's address starts with. */
export function currentItem(role: Role, path: string): string | undefined {
  return navigation[role]
    .map((item) => item.href)
    .filter((href) => path === href || path.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}
