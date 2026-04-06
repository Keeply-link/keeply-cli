import { describe, it, expect } from "vitest";
import { paginate } from "./format.js";

describe("paginate", () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  it("returns the correct slice for page 1", () => {
    const result = paginate(items, 1, 3);
    expect(result.items).toEqual([1, 2, 3]);
  });

  it("returns the correct slice for page 2", () => {
    const result = paginate(items, 2, 3);
    expect(result.items).toEqual([4, 5, 6]);
  });

  it("returns the correct slice for the last partial page", () => {
    const result = paginate(items, 4, 3);
    expect(result.items).toEqual([10]);
  });

  it("calculates total and pages correctly", () => {
    const result = paginate(items, 1, 3);
    expect(result.total).toBe(10);
    expect(result.pages).toBe(4);
  });

  it("returns all items when limit is 0", () => {
    const result = paginate(items, 1, 0);
    expect(result.items).toEqual(items);
    expect(result.pages).toBe(1);
  });

  it("returns empty array for out-of-range page", () => {
    const result = paginate(items, 99, 5);
    expect(result.items).toEqual([]);
  });
});
