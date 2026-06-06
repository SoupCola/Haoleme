import { describe, expect, it, vi } from "vitest";

import { GET } from "./route";
import { scanDueReminders } from "@/lib/service";

vi.mock("@/lib/service", () => ({
  scanDueReminders: vi.fn()
}));

describe("GET /api/reminders/send-due", () => {
  it("rejects requests without the cron secret", async () => {
    vi.stubEnv("REMINDER_CRON_SECRET", "secret-token");

    const response = await GET(new Request("http://localhost/api/reminders/send-due"));

    expect(response.status).toBe(401);
    expect(scanDueReminders).not.toHaveBeenCalled();
  });

  it("scans due reminders when the cron secret matches", async () => {
    vi.stubEnv("REMINDER_CRON_SECRET", "secret-token");
    vi.mocked(scanDueReminders).mockResolvedValue({
      scanned: 1,
      sent: 1,
      skipped: 0,
      failed: 0,
      reminders: [
        {
          dealId: "deal-1",
          taskDate: "2026-06-05",
          scheduledAt: new Date("2026-06-05T08:30:00.000Z"),
          status: "SENT"
        }
      ]
    });

    const response = await GET(new Request("http://localhost/api/reminders/send-due?secret=secret-token"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(scanDueReminders).toHaveBeenCalledTimes(1);
    expect(body).toEqual({
      count: 1,
      scanned: 1,
      sent: 1,
      skipped: 0,
      failed: 0,
      reminders: [
        {
          dealId: "deal-1",
          taskDate: "2026-06-05",
          scheduledAt: "2026-06-05T08:30:00.000Z",
          status: "SENT"
        }
      ]
    });
  });
});
