"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, Suspense, useState } from "react";

import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/page";
import { QueryView } from "@/components/ui/query-view";
import { api, unwrap } from "@/lib/api/client";
import type { Session } from "@/lib/api/types";
import { cn } from "@/lib/cn";

import { currentItem, mayOpen, menu } from "./navigation";
import { sessionQuery, useSignOut } from "./session";

/** The frame of every page after sign-in. */
export function Shell({ children }: { children: ReactNode }) {
  const session = useQuery(sessionQuery);
  return (
    <div className="workspace min-h-screen bg-soft">
      {session.data ? (
        <Frame session={session.data}>{children}</Frame>
      ) : (
        <main className="mx-auto max-w-3xl px-6 py-16">
          <QueryView query={session}>{() => null}</QueryView>
        </main>
      )}
    </div>
  );
}

function Frame({ session, children }: { session: Session; children: ReactNode }) {
  const path = usePathname();
  // The menu closes itself when another page opens.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const isMenuOpen = menuPath === path;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-white focus:px-5 focus:py-2"
      >
        Skip to the content
      </a>
      <header className="sticky top-0 z-20 flex h-[72px] items-center gap-4 bg-soft/95 px-4 lg:col-start-2 lg:pr-6 lg:pl-2">
        <button
          type="button"
          aria-expanded={isMenuOpen}
          aria-controls="menu"
          onClick={() => setMenuPath(isMenuOpen ? null : path)}
          className="min-h-11 rounded-full border border-ink px-5 text-[13px] font-medium uppercase lg:hidden"
        >
          Menu
        </button>
        <Wordmark className="lg:hidden" />
        <QuickSearch />
        <Unread />
      </header>
      <div
        id="menu"
        className={cn(
          "flex-col px-4 pb-4 lg:sticky lg:top-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:h-screen",
          isMenuOpen ? "flex" : "hidden",
        )}
      >
        <div className="hidden h-[72px] shrink-0 items-center px-3 lg:flex">
          <Wordmark />
        </div>
        <nav
          aria-label="Main"
          className="grid content-start gap-x-4 gap-y-5 sm:max-lg:grid-cols-3 lg:-mx-2 lg:flex-1 lg:overflow-y-auto lg:px-2 lg:py-1"
        >
          {menu[session.role].map((group, index) => (
            <div key={group.title ?? index}>
              {group.title && <p className="mb-1 px-3 text-[13px] text-muted">{group.title}</p>}
              <ul className="grid gap-0.5">
                {group.items.map((item) => {
                  const isCurrent = currentItem(session.role, path) === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={isCurrent ? "page" : undefined}
                        className={cn(
                          "flex min-h-9 items-center gap-3 rounded-full border px-3 text-sm transition-colors",
                          isCurrent
                            ? "border-line bg-white font-medium"
                            : "border-transparent hover:bg-line/60",
                        )}
                      >
                        <Icon
                          name={item.icon}
                          className={cn("size-[18px]", isCurrent ? "text-blue" : "text-muted")}
                        />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <Identity session={session} />
      </div>
      <main
        id="content"
        tabIndex={-1}
        className="min-w-0 rounded-t-[32px] border border-b-0 border-line bg-white px-6 pt-9 pb-20 outline-none lg:col-start-2 lg:mr-4 xl:px-12 xl:pt-12"
      >
        <div className="mx-auto max-w-[1180px]">
          {mayOpen(session.role, path) ? <Suspense>{children}</Suspense> : <NotForThisRole />}
        </div>
      </main>
    </div>
  );
}

function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/dashboard"
      className={cn(
        "font-serif text-[22px] font-medium tracking-tight whitespace-nowrap",
        className,
      )}
    >
      Dataset Provenance
    </Link>
  );
}

function QuickSearch() {
  const router = useRouter();
  const path = usePathname();
  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const words = String(new FormData(event.currentTarget).get("words")).trim();
    router.push(words ? `/catalog?keyword=${encodeURIComponent(words)}` : "/catalog");
  };
  // The catalog has its own, larger search.
  if (path === "/catalog") return <div className="flex-1" />;
  return (
    <form onSubmit={search} className="flex min-w-0 flex-1">
      <label className="flex min-h-11 w-full max-w-md items-center gap-3 rounded-full border border-line bg-white px-4 focus-within:border-ink max-lg:ml-auto max-lg:max-w-56">
        <Icon name="search" className="size-[18px] text-muted" />
        <input
          name="words"
          type="search"
          maxLength={100}
          aria-label="Find in the catalog"
          placeholder="Find in the catalog"
          className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted"
        />
      </label>
    </form>
  );
}

/** Who is signed in, as the other side sees them. */
function Identity({ session }: { session: Session }) {
  const signOut = useSignOut();
  return (
    <div className="mt-4 shrink-0 rounded-[22px] border border-line bg-white p-4">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-[17px] font-medium">{session.pseudonym}</p>
          <p className="text-[13px] text-muted">{session.role}</p>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          aria-label="Sign out"
          title="Sign out"
          className="grid size-10 shrink-0 place-items-center rounded-full border border-line hover:border-ink"
        >
          <Icon name="signout" className="size-[18px]" />
        </button>
      </div>
    </div>
  );
}

function Unread() {
  const { data } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => unwrap(api.GET("/api/notifications/unread")),
    refetchInterval: 15_000,
  });
  const count = data?.unread ?? 0;
  return (
    <Link
      href="/notifications"
      className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-full border border-line bg-white px-4 text-sm hover:border-ink"
    >
      <Icon name="bell" className="size-[18px]" />
      <span className="max-md:sr-only">Notifications</span>
      <span
        aria-label={`${count} unread`}
        className={cn(
          "grid min-w-6 place-items-center rounded-full px-1.5 text-[13px]",
          count ? "bg-blue text-white" : "bg-soft text-muted",
        )}
      >
        {count}
      </span>
    </Link>
  );
}

function NotForThisRole() {
  return (
    <div className="grid max-w-xl justify-items-start gap-6">
      <h1 className="text-5xl">This page is not part of your role</h1>
      <Notice>Your account does not have access to this page.</Notice>
      <ButtonLink href="/dashboard">Go to the dashboard</ButtonLink>
    </div>
  );
}
