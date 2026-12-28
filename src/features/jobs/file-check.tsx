"use client";

import { type ChangeEvent, useId, useState } from "react";

import { fileInput } from "@/components/ui/form";
import { Notice } from "@/components/ui/page";
import { sha256 } from "@/lib/sha256";

/** Compares a downloaded model file with the recorded hash, inside the browser (FR-104). */
export function FileCheck({ expected }: { expected: string }) {
  const id = useId();
  const [result, setResult] = useState<{ name: string; matches: boolean } | null>(null);

  const check = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setResult(null);
    if (!file) return;
    setResult({ name: file.name, matches: (await sha256(await file.arrayBuffer())) === expected });
  };

  return (
    <div className="grid gap-3">
      <label htmlFor={id} className="font-serif text-[21px]">
        Check a downloaded model file
      </label>
      <p className="text-sm text-muted">The file stays on your computer.</p>
      <input id={id} type="file" onChange={(event) => void check(event)} className={fileInput} />
      <div aria-live="polite">
        {result && (
          <Notice
            tone={result.matches ? "good" : "bad"}
            title={result.matches ? "Verified" : "Mismatch"}
          >
            {result.matches
              ? `${result.name} is exactly the recorded model.`
              : `${result.name} differs from the recorded model. Download it again.`}
          </Notice>
        )}
      </div>
    </div>
  );
}
