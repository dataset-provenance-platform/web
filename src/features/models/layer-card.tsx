import type { ReactNode } from "react";

import { Icon, type IconName } from "@/components/ui/icon";
import type { DesignCheck, LayerOption } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";

import { shape } from "./design";
import { Setting } from "./setting";

type LayerCardProps = {
  index: number;
  count: number;
  option?: LayerOption;
  view?: DesignCheck["layers"][number];
  problem?: string;
  onMove: (to: number) => void;
  onRemove: () => void;
};

/** One layer with its settings, its place and what comes out of it. */
export function LayerCard({
  index,
  count,
  option,
  view,
  problem,
  onMove,
  onRemove,
}: LayerCardProps) {
  const { title = "Unknown layer", settings = [] } = option ?? {};
  const called = `layer ${index + 1}, ${title}`;
  return (
    <li
      aria-label={`Layer ${index + 1}: ${title}`}
      className={`rounded-card border p-6 ${problem ? "border-wait" : "border-line"}`}
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-ink text-white"
        >
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[22px]">{title}</h3>
          <p className="mt-1 text-sm text-muted">{option?.explanation}</p>
        </div>
        <div className="flex gap-1.5">
          <Action
            icon="up"
            label={`Move ${called} up`}
            disabled={index === 0}
            onClick={() => onMove(index - 1)}
          />
          <Action
            icon="down"
            label={`Move ${called} down`}
            disabled={index === count - 1}
            onClick={() => onMove(index + 1)}
          />
          <Action icon="close" label={`Remove ${called}`} onClick={onRemove} />
        </div>
      </div>
      <div className="mt-6 -mb-4 grid items-end gap-x-6 md:grid-cols-2">
        {settings.map((setting) => (
          <Setting
            key={setting.name}
            name={`design.layers.${index}.${setting.name}`}
            setting={setting}
          />
        ))}
        {view && !problem && (
          // Beside a single setting, or below a full row of them.
          <dl
            className={cn(
              "flex flex-wrap gap-x-8 gap-y-2 rounded-md bg-soft px-4 py-3 text-[13px]",
              settings.length % 2 ? "mb-7" : "mb-4 md:col-span-2",
            )}
          >
            <Fact title={view.positions === null ? "Gives values" : "Gives pieces × values"}>
              {shape(view.positions, view.size)}
            </Fact>
            {view.learnedNumbers > 0 && (
              <Fact title="Learns numbers">{formatNumber(view.learnedNumbers)}</Fact>
            )}
          </dl>
        )}
      </div>
      {problem && (
        <p className="mt-4 rounded-[14px] bg-wait-pale px-4 py-3 text-sm text-wait">{problem}</p>
      )}
    </li>
  );
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-muted">{title}</dt>
      <dd className="font-medium tabular-nums">{children}</dd>
    </div>
  );
}

type ActionProps = { icon: IconName; label: string; disabled?: boolean; onClick: () => void };

function Action({ icon, label, disabled, onClick }: ActionProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-full border border-line hover:border-ink disabled:cursor-not-allowed disabled:border-transparent disabled:text-field"
    >
      <Icon name={icon} className="size-4" />
    </button>
  );
}
