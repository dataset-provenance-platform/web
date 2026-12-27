import { expect, it } from "vitest";

import { sha256 } from "./sha256";

it("gives the published SHA-256 value of a known text", async () => {
  expect(await sha256(new TextEncoder().encode("abc"))).toBe(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});
