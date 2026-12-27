"use client";

import { AlertDialog, Dialog } from "radix-ui";
import { type ComponentProps, type ReactNode, useState } from "react";

import { Button } from "./button";
import { Icon } from "./icon";
import { ErrorNotice } from "./query-view";

const overlay = "fixed inset-0 z-40 bg-ink/45 backdrop-blur-[2px]";
const panel =
  "workspace fixed top-1/2 left-1/2 z-50 flex max-h-[88vh] w-[min(640px,calc(100vw-40px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-card bg-white";
const heading = "border-b border-line py-7 pr-20 pl-9";

/** Last in the dialog, so that the first field gets the focus when it opens. */
function CloseButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label="Close"
      title="Close"
      {...props}
      className="absolute top-6 right-6 grid size-10 place-items-center rounded-full border border-line bg-white hover:border-ink"
    >
      <Icon name="close" className="size-[18px]" />
    </button>
  );
}

type ConfirmProps = {
  trigger: ReactNode;
  title: string;
  /** Names the item that is affected (UI-8). */
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
};

/** Asks before an action that cannot be taken back. */
export function Confirm({ trigger, title, children, confirmLabel, onConfirm }: ConfirmProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Error | null>(null);

  const confirm = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (error) {
      setFailure(error as Error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={overlay} />
        <AlertDialog.Content className={panel}>
          <AlertDialog.Title className={`${heading} text-[30px]`}>{title}</AlertDialog.Title>
          <div className="min-h-0 overflow-y-auto px-9 pt-7 pb-8">
            <AlertDialog.Description asChild>
              <div className="mb-7 text-muted">{children}</div>
            </AlertDialog.Description>
            {failure && (
              <div className="mb-5">
                <ErrorNotice error={failure} />
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <Button look="danger" busy={busy} onClick={() => void confirm()}>
                {confirmLabel}
              </Button>
              <AlertDialog.Cancel asChild>
                <Button>Keep it</Button>
              </AlertDialog.Cancel>
            </div>
          </div>
          <CloseButton onClick={() => setOpen(false)} />
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

type FormDialogProps = {
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  /** A Form. Receives a function that closes the dialog, for use after a successful form. */
  children: (close: () => void) => ReactNode;
};

/** A short form in a dialog. */
export function FormDialog({ trigger, title, description, children }: FormDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={overlay} />
        <Dialog.Content className={panel}>
          <div className={heading}>
            <Dialog.Title className="text-[30px]">{title}</Dialog.Title>
            <Dialog.Description asChild>
              <div className="mt-2 text-sm text-muted">{description}</div>
            </Dialog.Description>
          </div>
          {children(() => setOpen(false))}
          <Dialog.Close asChild>
            <CloseButton />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
