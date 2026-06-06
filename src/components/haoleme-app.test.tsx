import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";

import { saveReminderSettingsAction } from "@/app/actions";
import { HaolemeApp } from "./haoleme-app";
import type { Completion, Deal } from "@/lib/types";

vi.mock("@/app/actions", () => ({
  changePasswordAction: vi.fn(),
  completeDealAction: vi.fn(),
  deleteDealAction: vi.fn(),
  saveDealAction: vi.fn(),
  saveReminderSettingsAction: vi.fn(),
  signOutAction: vi.fn()
}));

function buildDeal(overrides: Partial<Deal> = {}): Deal {
  return {
    id: "deal-1",
    title: "测试任务",
    platform: "测试平台",
    category: "测试分类",
    scenario: null,
    type: "DAILY",
    steps: "测试步骤",
    url: null,
    note: null,
    startDate: "2026-06-06",
    endDate: "2026-06-30",
    recurrenceType: "DAILY",
    weekdays: [],
    monthDays: [],
    periodQuota: 1,
    reminderEnabled: true,
    reminderTaskTime: "09:00",
    reminderLeadMins: 30,
    ...overrides
  };
}

const deal = buildDeal();

function renderApp(overrides: { deals?: Deal[]; dailyDeals?: Deal[]; visibleDailyDeals?: Deal[]; completedDailyDeals?: Deal[]; onDemandDeals?: Deal[]; completions?: Completion[] } = {}) {
  const deals = overrides.deals ?? [deal];
  const dailyDeals = overrides.dailyDeals ?? deals;
  const visibleDailyDeals = overrides.visibleDailyDeals ?? deals;

  return render(
    <HaolemeApp
      today="2026-06-06"
      selectedDate="2026-06-06"
      user={{ id: "user-1", account: "haoleme", email: "user@example.com" }}
      deals={deals}
      dailyDeals={dailyDeals}
      visibleDailyDeals={visibleDailyDeals}
      completedDailyDeals={overrides.completedDailyDeals ?? []}
      onDemandDeals={overrides.onDemandDeals ?? []}
      completions={overrides.completions ?? []}
    />
  );
}

describe("HaolemeApp reminder settings", () => {
  beforeEach(() => {
    vi.mocked(saveReminderSettingsAction).mockReset();
  });

  it("shows a close reminder action for enabled reminders and submits disabled settings", async () => {
    vi.mocked(saveReminderSettingsAction).mockResolvedValue(undefined);
    const user = userEvent.setup();

    renderApp();

    expect(screen.queryByRole("button", { name: "保存提醒" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "关闭提醒" }));

    await waitFor(() => expect(saveReminderSettingsAction).toHaveBeenCalledTimes(1));
    const formData = vi.mocked(saveReminderSettingsAction).mock.calls[0][0] as FormData;
    expect(formData.get("dealId")).toBe("deal-1");
    expect(formData.get("enabled")).toBeNull();
    expect(formData.get("taskTime")).toBe("09:00");
    expect(formData.get("leadMinutes")).toBe("30");
    expect(await screen.findByText("已关闭")).toBeInTheDocument();
  });

  it("saves the selected preset lead time and shows confirmation", async () => {
    vi.mocked(saveReminderSettingsAction).mockResolvedValue(undefined);
    const user = userEvent.setup();

    renderApp({ deals: [buildDeal({ reminderEnabled: false })] });

    await user.selectOptions(screen.getByLabelText("提前提醒"), "5");
    await user.click(screen.getByRole("button", { name: "保存提醒" }));

    await waitFor(() => expect(saveReminderSettingsAction).toHaveBeenCalledTimes(1));
    const formData = vi.mocked(saveReminderSettingsAction).mock.calls[0][0] as FormData;
    expect(formData.get("leadMinutes")).toBe("5");
    expect(await screen.findByText("已保存")).toBeInTheDocument();
  });

  it("submits the selected preset even if the hidden lead value is stale", async () => {
    vi.mocked(saveReminderSettingsAction).mockResolvedValue(undefined);
    const user = userEvent.setup();
    const { container } = renderApp({ deals: [buildDeal({ reminderEnabled: false })] });

    await user.selectOptions(screen.getByLabelText("提前提醒"), "5");
    const hiddenLeadInput = container.querySelector('input[name="leadMinutes"]') as HTMLInputElement;
    hiddenLeadInput.value = "30";

    await user.click(screen.getByRole("button", { name: "保存提醒" }));

    await waitFor(() => expect(saveReminderSettingsAction).toHaveBeenCalledTimes(1));
    const formData = vi.mocked(saveReminderSettingsAction).mock.calls[0][0] as FormData;
    expect(formData.get("leadMinutes")).toBe("5");
  });

  it("keeps the saved preset selected after refreshed deal props arrive", async () => {
    vi.mocked(saveReminderSettingsAction).mockResolvedValue(undefined);
    const user = userEvent.setup();
    const { rerender } = renderApp({ deals: [buildDeal({ reminderEnabled: false })] });

    await user.selectOptions(screen.getByLabelText("提前提醒"), "5");
    await user.click(screen.getByRole("button", { name: "保存提醒" }));
    await screen.findByText("已保存");

    const refreshedDeal = buildDeal({ reminderEnabled: false, reminderLeadMins: 5 });
    rerender(
      <HaolemeApp
        today="2026-06-06"
        selectedDate="2026-06-06"
        user={{ id: "user-1", account: "haoleme", email: "user@example.com" }}
        deals={[refreshedDeal]}
        dailyDeals={[refreshedDeal]}
        visibleDailyDeals={[refreshedDeal]}
        completedDailyDeals={[]}
        onDemandDeals={[]}
        completions={[]}
      />
    );

    expect(screen.getByLabelText("提前提醒")).toHaveValue("5");
    expect(screen.getByText("已保存")).toBeInTheDocument();
  });
});
