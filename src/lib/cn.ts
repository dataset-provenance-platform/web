/** Joins class names and skips empty ones. */
export const cn = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(" ");
