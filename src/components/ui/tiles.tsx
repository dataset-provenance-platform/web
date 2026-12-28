import { GEEZ } from "@/features/landing/letters";
import { cn } from "@/lib/cn";

type Tile = { text: string; look: "record" | "tinted" | "letter" };

/**
 * One tile of the public page's picture: mostly Ge'ez letters, with a few blue record characters.
 * The same digits always give the same tiles.
 */
function tile(digit: string, next: string, index: number): Tile {
  const value = parseInt(digit, 16);
  const text = GEEZ[(value * 16 + parseInt(next, 16) + index * 7) % GEEZ.length]!;
  if (value < 4) return { text: next, look: "record" };
  return { text, look: value < 7 ? "tinted" : "letter" };
}

const fills = { record: "fill-blue", tinted: "fill-blue/15", letter: "fill-white" };
const SIDE = 5;
const STEP = 20;

/** The picture of a dataset, made from its ID, so it can be recognised on every page. */
export function DatasetMark({ id, className }: { id: string; className?: string }) {
  const digits = id.replaceAll("-", "");
  const size = SIDE * STEP;
  return (
    <svg
      viewBox={`-3 -3 ${size + 4} ${size + 4}`}
      aria-hidden
      className={cn("size-14 shrink-0", className)}
    >
      {Array.from({ length: SIDE * SIDE }, (_, index) => {
        const { text, look } = tile(digits[index]!, digits[index + 1]!, index);
        const x = (index % SIDE) * STEP;
        const y = Math.floor(index / SIDE) * STEP;
        const isRecord = look === "record";
        return (
          <g
            key={index}
            transform={
              isRecord ? `rotate(${index % 2 ? 7 : -7} ${x + STEP / 2} ${y + STEP / 2})` : undefined
            }
          >
            <rect
              x={x}
              y={y}
              width={STEP - 2}
              height={STEP - 2}
              rx={2}
              strokeWidth={0.8}
              className={cn(fills[look], isRecord ? "stroke-blue" : "stroke-field/50")}
            />
            <text
              x={x + STEP / 2 - 1}
              y={y + STEP / 2 - 0.5}
              dy="0.35em"
              textAnchor="middle"
              className={cn(
                "text-[10px]",
                isRecord ? "fill-white font-mono font-medium" : "fill-ink font-serif",
              )}
            >
              {text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const PLATES = 5;

/** The picture of a researcher's own model: layers whose colors follow from its fingerprint. */
export function ModelMark({ fingerprint, className }: { fingerprint: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn("size-14 shrink-0", className)}>
      {Array.from({ length: PLATES }, (_, index) => {
        const value = parseInt(fingerprint[index] ?? "0", 16);
        const isRecord = value < 6;
        const y = 76 - index * 13;
        return (
          <path
            key={index}
            d={`M50 ${y - 20}L94 ${y}L50 ${y + 20}L6 ${y}Z`}
            strokeWidth={1}
            strokeLinejoin="round"
            className={cn(
              isRecord ? "fill-blue stroke-white" : "stroke-field",
              !isRecord && (value < 11 ? "fill-pale" : "fill-white"),
            )}
          />
        );
      })}
    </svg>
  );
}

const COLUMNS = 16;
const ROWS = 9;
// Any fixed row of digits: this picture stands for no dataset.
const PATTERN = "9a3f8c71e5d2b8f64a90cd7be3158fa62dc9b4e7081f5ad36";

/** The field of letters behind the head of the dashboard, as on the public page. */
export function TileField({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${COLUMNS * STEP} ${ROWS * STEP}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className={className}
    >
      <g transform="translate(-34 58) rotate(-13) skewX(-10)">
        {Array.from({ length: (COLUMNS + 4) * (ROWS + 4) }, (_, index) => {
          const { text, look } = tile(
            PATTERN[(index * 5) % PATTERN.length]!,
            PATTERN[(index * 3 + (index >> 2)) % PATTERN.length]!,
            index,
          );
          const x = (index % (COLUMNS + 4)) * STEP;
          const y = (Math.floor(index / (COLUMNS + 4)) - 2) * STEP;
          const isRecord = look === "record" && index % 3 === 0;
          return (
            <g
              key={index}
              transform={isRecord ? `rotate(${index % 2 ? 12 : -9} ${x + 9} ${y + 9})` : undefined}
            >
              <rect
                x={x}
                y={y}
                width={STEP - 2.5}
                height={STEP - 2.5}
                rx={1.5}
                strokeWidth={0.6}
                className={isRecord ? "fill-blue stroke-blue" : "fill-white stroke-field/50"}
              />
              <text
                x={x + 8.7}
                y={y + 8.7}
                dy="0.35em"
                textAnchor="middle"
                className={cn(
                  "text-[9px]",
                  isRecord ? "fill-white font-mono font-medium" : "fill-ink font-serif",
                )}
              >
                {isRecord ? text : GEEZ[(index * 13) % GEEZ.length]}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** A pseudonym on the blue record tiles. A space is a tile whose character is not known yet. */
export function PseudonymTiles({ text }: { text: string }) {
  return (
    <p className="flex flex-wrap gap-1.5">
      {text.trim().length === text.length && <span className="sr-only">{text}</span>}
      {[...text].map((character, index) => (
        <span
          key={index}
          aria-hidden
          className={cn(
            "grid size-10 place-items-center rounded-[4px] border text-xl font-medium transition-colors xl:size-12",
            character === " "
              ? "border-field/50 bg-white"
              : cn("border-blue bg-blue text-white", index % 3 === 1 ? "-rotate-6" : "rotate-3"),
          )}
        >
          {character}
        </span>
      ))}
    </p>
  );
}
