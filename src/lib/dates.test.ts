import { describe, expect, it } from "vitest";

import { getSelectedDate } from "./dates";

describe("getSelectedDate", () => {
  it("uses a valid query date", () => {
    expect(getSelectedDate("2026-06-03", "2026-06-05")).toBe("2026-06-03");
  });

  it("falls back to today when the query date is missing or malformed", () => {
    expect(getSelectedDate(undefined, "2026-06-05")).toBe("2026-06-05");
    expect(getSelectedDate("2026/06/03", "2026-06-05")).toBe("2026-06-05");
  });
});
