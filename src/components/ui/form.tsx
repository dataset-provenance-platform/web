"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type ComponentProps, type ReactNode, useId, useState } from "react";
import {
  type DefaultValues,
  type FieldValues,
  FormProvider,
  type Path,
  useForm,
  useFormContext,
} from "react-hook-form";
import type { ZodType } from "zod";

import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/cn";

import { Button } from "./button";
import { Icon } from "./icon";
import { ErrorNotice } from "./query-view";

type FormProps<Input extends FieldValues, Output> = {
  schema: ZodType<Output, Input>;
  defaults: DefaultValues<Input>;
  onSubmit: (values: Output) => Promise<unknown>;
  submitLabel: string;
  submitLook?: ComponentProps<typeof Button>["look"];
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * Checks every field before sending (UI-4). Errors of the backend appear beside their field
 * as well, and above the button when they concern the whole form.
 */
export function Form<Input extends FieldValues, Output>({
  schema,
  defaults,
  onSubmit,
  submitLabel,
  submitLook = "primary",
  actions,
  children,
  className,
}: FormProps<Input, Output>) {
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });
  const [failure, setFailure] = useState<Error | null>(null);

  const submit = form.handleSubmit(async (output) => {
    setFailure(null);
    try {
      await onSubmit(output);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      const details = error instanceof ApiError ? error.details : [];
      const values = form.getValues();
      // A nested field arrives as "hyperparameters.epochs".
      const known = details.filter((item) => item.field && item.field.split(".")[0]! in values);
      known.forEach((item, index) =>
        form.setError(
          item.field as Path<Input>,
          { message: item.message },
          { shouldFocus: index === 0 },
        ),
      );
      if (known.length === 0) setFailure(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        className={cn(
          "max-w-2xl dialog:flex dialog:min-h-0 dialog:max-w-none dialog:flex-col",
          className,
        )}
      >
        {/* In a dialog only the fields scroll: the buttons stay in view below them. */}
        <div className="dialog:min-h-0 dialog:overflow-y-auto dialog:overscroll-contain dialog:px-9 dialog:pt-7">
          {children}
        </div>
        <div className="dialog:border-t dialog:border-line dialog:px-9 dialog:py-5">
          {failure && (
            <div className="mb-5">
              <ErrorNotice error={failure} />
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" look={submitLook} busy={form.formState.isSubmitting}>
              {submitLabel}
            </Button>
            {actions}
          </div>
        </div>
      </form>
    </FormProvider>
  );
}

type FieldProps = { name: string; label: string; hint?: ReactNode; optional?: boolean };

function useField({ name, hint }: Pick<FieldProps, "name" | "hint">) {
  const id = useId();
  const form = useFormContext();
  const error = form.getFieldState(name, form.formState).error?.message;
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return {
    id,
    error,
    control: {
      id,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy,
      ...form.register(name),
    },
  };
}

const control =
  "w-full rounded-md border border-field bg-white px-3.5 py-2.5 leading-6 inside:px-4 inside:py-3 inside:hover:border-ink aria-invalid:border-bad aria-invalid:bg-bad-pale disabled:bg-soft disabled:text-muted";

export const fileInput =
  "w-full rounded-[20px] border border-dashed border-field p-4 text-sm file:mr-4 file:rounded-full file:border file:border-solid file:border-ink file:bg-white file:px-4 file:py-2 file:text-[13px] hover:border-ink aria-invalid:border-bad aria-invalid:bg-bad-pale";

type FrameProps = FieldProps & { id: string; error?: string; children: ReactNode };

function Frame({ id, label, hint, optional, error, children }: FrameProps) {
  return (
    <div className="mb-6 inside:mb-7">
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mb-2 text-[15px] text-muted">
          {hint}
        </p>
      )}
      {children}
      <FieldError id={id} error={error} />
    </div>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={`${id}-error`} className="mt-1.5 text-[15px] font-medium text-bad">
      {error}
    </p>
  ) : null;
}

export function TextField({
  name,
  label,
  hint,
  optional,
  ...input
}: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const field = useField({ name, hint });
  return (
    <Frame {...{ name, label, hint, optional }} id={field.id} error={field.error}>
      <input {...input} {...field.control} className={cn(control, input.className)} />
    </Frame>
  );
}

/** A secret that can be shown while typing. `called` names it on the button for screen readers. */
export function PasswordField({
  name,
  label,
  hint,
  called = "password",
  ...input
}: FieldProps & { called?: string } & Omit<ComponentProps<"input">, "name" | "type">) {
  const field = useField({ name, hint });
  const [shown, setShown] = useState(false);
  const action = `${shown ? "Hide" : "Show"} ${called}`;
  return (
    <Frame {...{ name, label, hint }} id={field.id} error={field.error}>
      <div className="relative">
        <input
          {...input}
          {...field.control}
          type={shown ? "text" : "password"}
          autoCapitalize="none"
          spellCheck={false}
          className={cn(control, "pr-14 [&::-ms-reveal]:hidden")}
        />
        <button
          type="button"
          aria-label={action}
          title={action}
          onClick={() => setShown(!shown)}
          className="absolute inset-y-0 right-1.5 my-auto grid size-10 place-items-center rounded-full text-muted hover:text-ink"
        >
          <Icon name={shown ? "eye-off" : "eye"} />
        </button>
      </div>
    </Frame>
  );
}

export function TextArea({
  name,
  label,
  hint,
  optional,
  ...input
}: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const field = useField({ name, hint });
  return (
    <Frame {...{ name, label, hint, optional }} id={field.id} error={field.error}>
      <textarea rows={5} {...input} {...field.control} className={cn(control, "resize-y")} />
    </Frame>
  );
}

export type Option = { value: string; label: string };

export function SelectField({
  name,
  label,
  hint,
  optional,
  options,
  placeholder = "Choose one",
  ...input
}: FieldProps & { options: Option[]; placeholder?: string } & Omit<
    ComponentProps<"select">,
    "name"
  >) {
  const field = useField({ name, hint });
  return (
    <Frame {...{ name, label, hint, optional }} id={field.id} error={field.error}>
      {/* Mounted again when the options arrive, so that it shows the value it already has. */}
      <select key={options.length} {...input} {...field.control} className={control}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Frame>
  );
}

type ChoiceProps = FieldProps & {
  options: (Option & { description?: ReactNode; disabled?: boolean })[];
  multiple?: boolean;
  /** One option per line in a frame, for options with a description. */
  cards?: boolean;
  /** Two cards beside each other. */
  columns?: boolean;
};

/** Radio buttons, or check boxes when several values are allowed. */
export function Choices({
  name,
  label,
  hint,
  options,
  multiple,
  cards = !multiple,
  columns,
}: ChoiceProps) {
  const { id, error, control: field } = useField({ name, hint });
  return (
    <fieldset
      className="mb-6 inside:mb-7"
      aria-describedby={field["aria-describedby"]}
      aria-invalid={error ? true : undefined}
    >
      <legend className="mb-1.5 text-[15px] font-medium">{label}</legend>
      {hint && (
        <p id={`${id}-hint`} className="mb-2 text-[15px] text-muted">
          {hint}
        </p>
      )}
      <div
        className={
          cards
            ? cn("grid gap-2 inside:gap-3", columns && "md:grid-cols-2")
            : "flex flex-wrap gap-x-6 gap-y-1 inside:gap-2.5"
        }
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex items-start gap-3",
              cards
                ? "rounded-md border border-line px-4 py-3 has-checked:border-blue has-checked:bg-pale inside:rounded-[20px] inside:px-5 inside:py-4 inside:hover:border-ink inside:has-checked:hover:border-blue"
                : "min-h-9 py-1.5 inside:rounded-full inside:border inside:border-line inside:px-4 inside:hover:border-ink inside:has-checked:border-blue inside:has-checked:bg-pale",
              option.disabled && "text-muted",
            )}
          >
            <input
              type={multiple ? "checkbox" : "radio"}
              value={option.value}
              disabled={option.disabled}
              {...{
                name: field.name,
                ref: field.ref,
                onBlur: field.onBlur,
                onChange: field.onChange,
              }}
              className="mt-1 size-4 shrink-0 accent-blue"
            />
            <span>
              <span className="font-medium">{option.label}</span>
              {option.description && (
                <span className="block text-[15px] text-muted">{option.description}</span>
              )}
            </span>
          </label>
        ))}
      </div>
      <FieldError id={id} error={error} />
    </fieldset>
  );
}

/** A file whose content is sent with the form, as Base64 text. */
export function FileField({
  name,
  label,
  hint,
  optional,
  ...input
}: FieldProps & Omit<ComponentProps<"input">, "name" | "type">) {
  const { id, error, control: field } = useField({ name, hint });
  const { setValue } = useFormContext();
  const read = (file?: File) => {
    const set = (value: string | null) =>
      setValue(name, value, { shouldDirty: true, shouldValidate: Boolean(error) });
    if (!file) return set(null);
    const reader = new FileReader();
    // The text before the comma only names the type of the file.
    reader.onload = () => set(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(file);
  };
  return (
    <Frame {...{ name, label, hint, optional }} id={id} error={error}>
      <input
        {...input}
        id={id}
        type="file"
        aria-invalid={field["aria-invalid"]}
        aria-describedby={field["aria-describedby"]}
        onChange={(event) => read(event.target.files?.[0])}
        className={fileInput}
      />
    </Frame>
  );
}

/** One statement to accept or switch on. */
export function CheckField({ name, label, hint }: FieldProps) {
  const field = useField({ name, hint });
  return (
    <div className="mb-6 inside:mb-7">
      <label htmlFor={field.id} className="flex items-start gap-3">
        <input type="checkbox" {...field.control} className="mt-1 size-5 shrink-0 accent-blue" />
        <span>
          <span className="font-medium">{label}</span>
          {hint && (
            <span id={`${field.id}-hint`} className="block text-[15px] text-muted">
              {hint}
            </span>
          )}
        </span>
      </label>
      <FieldError id={field.id} error={field.error} />
    </div>
  );
}

/** One part of a long form: what it is about on the left, its fields on the right. */
export function FormPart({
  title,
  about,
  children,
}: {
  title: string;
  about: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-x-10 gap-y-5 border-t border-line py-9 first:border-t-0 first:pt-0 2xl:grid-cols-[13rem_minmax(0,1fr)]">
      <div>
        <h2 className="text-[26px]">{title}</h2>
        <p className="mt-2 max-w-[60ch] text-sm text-muted">{about}</p>
      </div>
      <div className="-mb-7">{children}</div>
    </section>
  );
}
