import { describe, expect, it } from "vitest";

import { currentItem, mayOpen, navigation } from "./navigation";

describe("menu (UI-1)", () => {
  it("lists only pages that the role may open", () => {
    for (const [role, items] of Object.entries(navigation)) {
      for (const item of items) expect(mayOpen(role as never, item.href)).toBe(true);
    }
  });

  it("keeps roles out of each other's areas", () => {
    expect(mayOpen("Researcher", "/admin/users")).toBe(false);
    expect(mayOpen("Researcher", "/datasets/new")).toBe(false);
    expect(mayOpen("Administrator", "/incoming/1")).toBe(false);
    expect(mayOpen("Dataset Owner", "/catalog/1/request")).toBe(false);
    expect(mayOpen("Dataset Owner", "/catalog/1")).toBe(true);
    expect(mayOpen("Dataset Owner", "/models/1")).toBe(false);
  });

  it("marks the closest entry", () => {
    expect(currentItem("Dataset Owner", "/datasets/new")).toBe("/datasets/new");
    expect(currentItem("Dataset Owner", "/datasets/abc/edit")).toBe("/datasets");
  });
});
