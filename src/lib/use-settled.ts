"use client";

import { useEffect, useState } from "react";

/** The value once it has not changed for a while, so that not every key press asks the backend. */
export function useSettled<T extends string | number>(value: T, milliseconds: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), milliseconds);
    return () => clearTimeout(timer);
  }, [value, milliseconds]);
  return settled;
}
