import { Hash } from "@/components/ui/hash";
import { Icon } from "@/components/ui/icon";
import type { License } from "@/lib/api/types";

/** A license with its conditions in plain words (FR-050, FR-051). */
export function LicenseDetails({ license, open }: { license: License; open?: boolean }) {
  return (
    <div className="grid gap-6">
      <div>
        <p className="font-serif text-[22px] leading-snug">{license.name}</p>
        <p className="mt-1 text-[13px] text-muted">
          {license.code}, version {license.version}
        </p>
        <p className="mt-4 text-sm">{license.summary}</p>
      </div>
      <ul className="grid gap-2">
        {license.conditions.map((condition) => (
          <li
            key={condition}
            className="flex items-start gap-3 rounded-md bg-pale px-4 py-3 text-sm"
          >
            <Icon name="license" className="mt-0.5 size-[18px] text-blue" />
            {condition}
          </li>
        ))}
      </ul>
      <dl className="grid gap-5 text-sm">
        {(
          [
            ["Additional conditions", license.additionalConditions],
            ["Attribution to use", license.attributionStatement],
          ] as const
        ).map(
          ([title, text]) =>
            text && (
              <div key={title}>
                <dt className="mb-1 text-muted">{title}</dt>
                <dd className="font-serif text-[17px] leading-relaxed break-words">{text}</dd>
              </div>
            ),
        )}
        <div>
          <dt className="mb-1 text-muted">License reference</dt>
          <dd>
            <Hash value={license.licenseReference} label="license reference" />
          </dd>
        </div>
      </dl>
      <details open={open} className="group border-y border-line py-3">
        <summary className="flex list-none items-center justify-between text-sm">
          Full license text
          <Icon name="add" className="size-4 transition-transform group-open:rotate-45" />
        </summary>
        <p className="mt-3 font-serif text-[17px] leading-relaxed whitespace-pre-line">
          {license.fullText}
        </p>
      </details>
      <p className="text-[13px] text-muted">{license.originalDataNotice}</p>
    </div>
  );
}
