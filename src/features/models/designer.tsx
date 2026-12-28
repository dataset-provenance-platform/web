"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FormPart } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/page";
import { ApiError } from "@/lib/api/client";
import type { Design, DesignCheck, DesignOptions } from "@/lib/api/types";
import { useSettled } from "@/lib/use-settled";

import { type DesignValues, newLayer, placeFor, toDesign, toValues } from "./design";
import { CodeButton, OpenDesign } from "./design-files";
import { LayerCard } from "./layer-card";
import { useDesignCheck } from "./queries";
import { Setting } from "./setting";
import { Meter, Stack } from "./stack";

type Problem = { field?: string | null; message: string };
type FormValues = { design: DesignValues };

/** The design part of the form, and beside it what the design means. */
export function Designer({ options, children }: { options: DesignOptions; children: ReactNode }) {
  const { control, setValue } = useFormContext<FormValues>();
  const layers = useFieldArray({ control, name: "design.layers" });
  const values = useWatch({ control, name: "design" });
  const { check, problems } = useCheck(values, options);
  const [replaced, setReplaced] = useState<DesignValues | null>(null);

  const show = (next: DesignValues) => {
    setValue("design.text", next.text);
    layers.replace(next.layers);
  };
  const start = (design: Design) => {
    setReplaced(values);
    show(toValues(design, options));
  };
  const general = problems.filter(({ field }) => !field || field === "design.layers");

  return (
    <div className="grid items-start gap-x-12 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="mb-8 min-w-0">
        <FormPart title="Start" about="Choose a design that already works, then change it.">
          <ul className="mb-7 grid gap-3 md:grid-cols-2">
            {options.startingDesigns.map((item) => (
              <li key={item.title}>
                <button
                  type="button"
                  onClick={() => start(item.design)}
                  className="flex h-full w-full flex-col rounded-[20px] border border-line px-5 py-4 text-left hover:border-ink"
                >
                  <span className="font-serif text-[19px]">{item.title}</span>
                  <span className="mt-1 block text-[13px] text-muted">{item.explanation}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mb-7 flex flex-wrap items-start gap-3">
            <OpenDesign onOpen={start} />
            {replaced && (
              <Button
                small
                onClick={() => {
                  show(replaced);
                  setReplaced(null);
                }}
              >
                Undo the replacement
              </Button>
            )}
          </div>
        </FormPart>
        <FormPart title="Text" about="A model reads numbers. This says how a text becomes numbers.">
          <div className="grid items-end gap-x-6 md:grid-cols-2">
            {options.textSettings.map((setting) => (
              <Setting key={setting.name} name={`design.text.${setting.name}`} setting={setting} />
            ))}
          </div>
        </FormPart>
        <FormPart
          title="Layers"
          about={`Each layer works on the result of the one above it. Use up to ${options.maxLayers}.`}
        >
          <ol className="grid gap-4">
            {layers.fields.map((field, index) => (
              <LayerCard
                key={field.id}
                index={index}
                count={layers.fields.length}
                option={options.layers.find((item) => item.type === field.type)}
                view={check?.layers.find((item) => item.index === index)}
                problem={problems.find((item) => item.field === `design.layers.${index}`)?.message}
                onMove={(to) => layers.move(index, to)}
                onRemove={() => layers.remove(index)}
              />
            ))}
          </ol>
          <p id="add-layer" className="mt-7 mb-2 text-[15px] font-medium">
            Add a layer
          </p>
          <ul aria-labelledby="add-layer" className="mb-7 flex flex-wrap gap-2">
            {options.layers.map((option) => (
              <li key={option.type}>
                <button
                  type="button"
                  title={option.explanation}
                  disabled={layers.fields.length >= options.maxLayers}
                  onClick={() =>
                    layers.insert(placeFor(option, layers.fields), newLayer(option), {
                      shouldFocus: false,
                    })
                  }
                  className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line px-4 text-sm hover:border-ink disabled:cursor-not-allowed disabled:text-muted"
                >
                  <Icon name="add" className="size-4" />
                  {option.title}
                </button>
              </li>
            ))}
          </ul>
        </FormPart>
        {children}
        <div aria-live="polite" className="mt-2 grid gap-3">
          {general.map((item) => (
            <Notice key={item.message} tone="wait">
              {item.message}
            </Notice>
          ))}
          {general.length === 0 && problems.length > 0 && (
            <Notice tone="wait">
              The design cannot be trained yet. The reason stands beside the layer or setting.
            </Notice>
          )}
        </div>
      </div>
      <aside
        aria-label="Your design"
        className="grid gap-7 rounded-card bg-pale p-7 max-xl:mb-8 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto"
      >
        <Stack design={toDesign(values, options)} options={options} check={check} />
        {check && (
          <div className="grid gap-4 border-t border-field/40 pt-6">
            <Meter
              label="Numbers it learns"
              value={check.learnedNumbers}
              limit={check.maxLearnedNumbers}
            />
            <Meter
              label="Values per text"
              value={check.intermediateValues}
              limit={check.maxIntermediateValues}
            />
          </div>
        )}
        <CodeButton design={() => toDesign(values, options)} disabled={problems.length > 0} />
      </aside>
    </div>
  );
}

/** Asks the backend about the design a moment after the last change (OM-04). */
function useCheck(
  values: DesignValues,
  options: DesignOptions,
): { check?: DesignCheck; problems: Problem[] } {
  const { setError, clearErrors } = useFormContext<FormValues>();
  const { data, error } = useDesignCheck(
    useSettled(JSON.stringify(toDesign(values, options)), 300),
  );
  const problems = useMemo<Problem[]>(() => {
    if (data) return data.problems;
    if (!(error instanceof ApiError)) return [];
    return error.details.length ? error.details : [{ message: error.message }];
  }, [data, error]);

  useEffect(() => {
    clearErrors("design");
    for (const { field, message } of problems) {
      // Problems of a whole layer or of the whole design are shown by the designer itself.
      if (field && !/^design\.layers(\.\d+)?$/.test(field))
        setError(field as "design", { message });
    }
  }, [problems, setError, clearErrors]);

  return { check: data, problems };
}
