import type { Chain } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";

import { Hash } from "./hash";
import { State } from "./state";

/**
 * The blockchain state of an action, with its transaction hash once confirmed (UI-7).
 * The short form is for long lists.
 */
export function ChainState({ chain, short }: { chain?: Chain | null; short?: boolean }) {
  if (!chain) return <span className="text-muted">Not sent to the blockchain</span>;
  return (
    <div
      className={cn(
        "flex items-start gap-1",
        short ? "flex-wrap justify-between gap-x-4" : "flex-col",
      )}
    >
      <span className="flex flex-wrap items-center gap-2">
        <State>{chain.state}</State>
        {chain.blockNumber != null && (
          <span className="text-sm text-muted">
            Block {chain.blockNumber}, {formatDateTime(chain.confirmedAt)}
          </span>
        )}
      </span>
      {chain.transactionHash && (
        <Hash value={chain.transactionHash} label="transaction hash" short={short} />
      )}
      {chain.failureReason && <span className="text-sm text-bad">{chain.failureReason}</span>}
    </div>
  );
}

/** Refresh while a blockchain write is on its way. */
export const chainInterval = (...chains: (Chain | null | undefined)[]) =>
  chains.some((chain) => chain?.state === "Pending") ? 3_000 : false;
