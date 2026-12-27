"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { filterInput } from "@/components/ui/filter";
import { cn } from "@/lib/cn";
import { sha256 } from "@/lib/sha256";

import styles from "./landing.module.css";

const REGISTERED = {
  title: "የአማርኛ ዜና ምደባ",
  description: "News articles in Amharic, each labeled with one of six topics.",
};

/** The same text form as the platform: NFC, trimmed and single-spaced. */
const collapse = (value: string) => value.normalize("NFC").trim().replace(/\s+/g, " ");

/** The exact text that is hashed. */
const canonical = ({ title, description }: typeof REGISTERED) =>
  JSON.stringify({ description: collapse(description), title: collapse(title) });

const fingerprint = (form: typeof REGISTERED) => sha256(new TextEncoder().encode(canonical(form)));

/** Visitors edit a description and see its real SHA-256 value change. */
export function FingerprintDemo() {
  const [form, setForm] = useState(REGISTERED);
  const [hashes, setHashes] = useState<{ registered: string; current: string } | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  useEffect(() => {
    let isOutdated = false;
    Promise.all([fingerprint(REGISTERED), fingerprint(form)]).then(
      ([registered, current]) => {
        if (!isOutdated) setHashes({ registered, current });
      },
      () => setIsSupported(false),
    );
    return () => {
      isOutdated = true;
    };
  }, [form]);

  const characters = [...(hashes?.current ?? " ".repeat(64))];
  const changed = hashes
    ? characters.filter((character, index) => character !== hashes.registered[index]).length
    : 0;

  return (
    <div className={styles.two}>
      <div>
        <label className="mb-5 block text-[15px] font-medium">
          Title
          <input
            value={form.title}
            autoComplete="off"
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            className={cn(filterInput, "mt-1.5 text-base font-normal")}
          />
        </label>
        <label className="mb-5 block text-[15px] font-medium">
          Description
          <textarea
            rows={9}
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            className={cn(filterInput, "mt-1.5 resize-y text-base font-normal")}
          />
        </label>
        <Button onClick={() => setForm(REGISTERED)}>Restore the registered text</Button>
      </div>
      <div>
        <div role="img" aria-label="SHA-256 fingerprint" className={styles.hash}>
          {characters.map((character, index) => (
            // A new key restarts the animation of the characters that changed.
            <span key={`${index}${character}`}>{character}</span>
          ))}
        </div>
        <p aria-live="polite" className="mt-4 min-h-13 text-[17px]">
          {!isSupported && "This browser cannot compute SHA-256 here."}
          {hashes && changed > 0 && (
            <>
              <strong className="font-semibold">{changed} of 64 characters differ</strong> from the
              registered fingerprint. This would count as a new description.
            </>
          )}
          {hashes && changed === 0 && (
            <>
              <strong className="font-semibold">Same as the registered fingerprint.</strong>{" "}
              Registering this again would be blocked as a duplicate.
            </>
          )}
        </p>
        <dl className={styles.compare}>
          <dt>Text that is hashed</dt>
          <dd className="max-h-24 overflow-y-auto break-words" tabIndex={0}>
            {canonical(form)}
          </dd>
          <dt>Registered fingerprint</dt>
          <dd className="break-all">
            {[...(hashes?.registered ?? "")].map((character, index) =>
              character === characters[index] ? (
                <span key={index}>{character}</span>
              ) : (
                <s key={index}>{character}</s>
              ),
            )}
          </dd>
        </dl>
      </div>
    </div>
  );
}
