import { describe, it, expect } from "vitest";
import { isNewer } from "./update-check.js";

describe("isNewer", () => {
  it("returns true when major version is higher", () => {
    expect(isNewer("2.0.0", "1.9.9")).toBe(true);
  });

  it("returns true when minor version is higher", () => {
    expect(isNewer("1.3.0", "1.2.9")).toBe(true);
  });

  it("returns true when patch version is higher", () => {
    expect(isNewer("1.2.4", "1.2.3")).toBe(true);
  });

  it("returns false when versions are equal", () => {
    expect(isNewer("1.2.3", "1.2.3")).toBe(false);
  });

  it("returns false when latest is older than current", () => {
    expect(isNewer("1.2.2", "1.2.3")).toBe(false);
  });

  it("returns false when major is lower even if minor/patch are higher", () => {
    expect(isNewer("1.9.9", "2.0.0")).toBe(false);
  });
});
