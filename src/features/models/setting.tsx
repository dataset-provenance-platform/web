import { CheckField, SelectField, TextField } from "@/components/ui/form";
import type { SettingOption } from "@/lib/api/types";
import { formatNumber } from "@/lib/format";

/** The field for one setting of a layer. The backend says which kinds and limits there are. */
export function Setting({ name, setting }: { name: string; setting: SettingOption }) {
  const { title, explanation, kind, minimum, maximum, maxItems, choices } = setting;
  if (kind === "switch") return <CheckField name={name} label={title} hint={explanation} />;
  if (kind === "choice") {
    return <SelectField name={name} label={title} hint={explanation} options={choices} />;
  }
  const limits = `${formatNumber(minimum)} to ${formatNumber(maximum)}`;
  if (kind === "list") {
    return (
      <TextField
        name={name}
        label={title}
        hint={`${explanation} Up to ${maxItems} numbers with commas between them, each ${limits}.`}
      />
    );
  }
  return (
    <TextField
      name={name}
      label={title}
      hint={`${explanation} ${limits}.`}
      type="number"
      step={kind === "whole" ? 1 : "any"}
    />
  );
}
