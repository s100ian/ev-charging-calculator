import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getInitialBooleanState } from "./storage";

describe("getInitialBooleanState", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the default when nothing valid is stored", () => {
    expect(getInitialBooleanState("flag", true)).toBe(true);
    localStorage.setItem("flag", "maybe");
    expect(getInitialBooleanState("flag", true)).toBe(true);
  });

  it("returns the stored value over the default", () => {
    localStorage.setItem("flag", "false");
    expect(getInitialBooleanState("flag", true)).toBe(false);
    localStorage.setItem("flag", "true");
    expect(getInitialBooleanState("flag", false)).toBe(true);
  });

  it("returns the default when storage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage unavailable");
    });
    expect(getInitialBooleanState("flag", true)).toBe(true);
  });
});
