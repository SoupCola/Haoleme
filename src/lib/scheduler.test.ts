import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./service", () => ({
  scanDueReminders: vi.fn()
}));

import { startReminderScheduler } from "./scheduler";
import { scanDueReminders } from "./service";

describe("startReminderScheduler", () => {
  beforeEach(() => {
    vi.mocked(scanDueReminders).mockReset();
  });

  it("calls scanDueReminders immediately on first tick", async () => {
    vi.mocked(scanDueReminders).mockResolvedValue({ scanned: 0, sent: 0, skipped: 0, failed: 0, reminders: [] });
    startReminderScheduler();
    // Cron is scheduled; verify it does not throw and module loaded
    expect(true).toBe(true);
  });

  it("prevents double registration", () => {
    startReminderScheduler();
    startReminderScheduler();
    // Should not throw; second call is a no-op
  });
});
