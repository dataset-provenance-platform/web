"use client";

import { useMutation } from "@tanstack/react-query";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { ErrorNotice } from "@/components/ui/query-view";
import { api, unwrap } from "@/lib/api/client";
import type { Design } from "@/lib/api/types";
import { cn } from "@/lib/cn";

/** Opens a design that was downloaded or written by hand (JSON). */
export function OpenDesign({ onOpen }: { onOpen: (design: Design) => void }) {
  const id = useId();
  const open = useMutation({
    mutationFn: async (file: File) => {
      let design: Design;
      try {
        design = JSON.parse(await file.text());
      } catch {
        throw new Error(
          "This is not a design file. Choose a .json file with a text part and layers.",
        );
      }
      // Unknown layers or settings are refused here, before they reach the form.
      await unwrap(api.POST("/api/models/check", { body: { design } }));
      return design;
    },
    onSuccess: onOpen,
  });
  return (
    <div className="grid gap-3">
      <div>
        <input
          id={id}
          type="file"
          accept=".json,application/json"
          className="peer sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) open.mutate(file);
            // The same file can be chosen again after it was changed.
            event.target.value = "";
          }}
        />
        <label
          htmlFor={id}
          className={cn(
            "inline-flex min-h-9 cursor-pointer items-center rounded-full border border-ink px-4 text-xs font-medium uppercase",
            "hover:bg-ink hover:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus",
          )}
        >
          Open a design file
        </label>
      </div>
      {open.error && <ErrorNotice error={open.error} />}
    </div>
  );
}

/** Downloads the design as PyTorch code, also before it is saved (OM-17). */
export function CodeButton({ design, disabled }: { design: () => Design; disabled: boolean }) {
  const code = useMutation({
    mutationFn: () =>
      unwrap(api.POST("/api/models/code", { body: { design: design() }, parseAs: "text" })),
    onSuccess: (text) => saveFile("model.py", String(text)),
  });
  return (
    <div className="grid gap-3">
      <Button busy={code.isPending} disabled={disabled} onClick={() => code.mutate()}>
        Download PyTorch code
      </Button>
      {code.error && <ErrorNotice error={code.error} />}
    </div>
  );
}

function saveFile(name: string, content: string) {
  const address = URL.createObjectURL(new Blob([content]));
  const link = Object.assign(document.createElement("a"), { href: address, download: name });
  link.click();
  URL.revokeObjectURL(address);
}
