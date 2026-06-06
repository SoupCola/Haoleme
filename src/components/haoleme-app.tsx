"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bell, CalendarDays, Check, ClipboardList, Edit3, KeyRound, LogOut, Plus, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

import { changePasswordAction, completeDealAction, deleteDealAction, saveDealAction, saveReminderSettingsAction, signOutAction } from "@/app/actions";
import { getDailyDealCount } from "@/lib/deals";
import { getMonthDates } from "@/lib/dates";
import type { Completion, Deal } from "@/lib/types";

type UserSummary = {
  id: string;
  account: string;
  email: string;
};

type HaolemeAppProps = {
  today: string;
  selectedDate: string;
  user: UserSummary;
  deals: Deal[];
  dailyDeals: Deal[];
  visibleDailyDeals: Deal[];
  completedDailyDeals: Deal[];
  onDemandDeals: Deal[];
  completions: Completion[];
};

const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
const weekdayOptions = [
  [1, "周一"],
  [2, "周二"],
  [3, "周三"],
  [4, "周四"],
  [5, "周五"],
  [6, "周六"],
  [0, "周日"]
] as const;
const monthDays = Array.from({ length: 31 }, (_, index) => index + 1);

export function HaolemeApp({ today, selectedDate, user, deals, dailyDeals, visibleDailyDeals, completedDailyDeals, onDemandDeals }: HaolemeAppProps) {
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [passwordEditorOpen, setPasswordEditorOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scenario, setScenario] = useState("全部");
  const [isPending, startTransition] = useTransition();
  const monthDates = getMonthDates(selectedDate);
  const selectedIsToday = selectedDate === today;
  const dateLabel = selectedIsToday ? "今天" : "选中日期";
  const scenarios = useMemo(() => ["全部", ...Array.from(new Set(onDemandDeals.map((deal) => deal.scenario || "临时救急")))], [onDemandDeals]);
  const filteredOnDemandDeals = scenario === "全部" ? onDemandDeals : onDemandDeals.filter((deal) => (deal.scenario || "临时救急") === scenario);

  function runAction(action: () => Promise<void>) {
    startTransition(() => {
      void action();
    });
  }

  return (
    <main className="shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">今天 {today} · 正在查看 {selectedDate}</p>
          <h1>薅了么</h1>
          <p className="subtitle">把每天能领的、急用时能找的，都收进一个轻快的小日历。</p>
        </div>
        <div className="topbar-actions">
          <div className="user-pill">
            <strong>{user.account}</strong>
            <span>{user.email}</span>
          </div>
          <button className="icon-button" type="button" title="修改密码" onClick={() => setPasswordEditorOpen(true)}>
            <KeyRound size={17} />
          </button>
          <form action={() => runAction(() => signOutAction())}>
            <button className="icon-button" type="submit" title="退出登录" disabled={isPending}>
              <LogOut size={17} />
            </button>
          </form>
          <button className="primary-button" type="button" onClick={() => setEditingDeal(createBlankDeal(selectedDate))}>
            <Plus size={18} />
            新增教程
          </button>
        </div>
      </section>

      <section className="dashboard">
        <div className="calendar-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">当月日历</p>
              <h2>{selectedDate.slice(0, 7)}</h2>
            </div>
            <CalendarDays size={24} />
          </div>
          <div className="weekday-row">
            {weekdays.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {monthDates.map((date) => {
              const count = getDailyDealCount(dailyDeals, date.value);
              const className = ["date-cell", date.value === today ? "today" : "", date.value === selectedDate ? "selected" : "", date.inMonth ? "" : "muted"]
                .filter(Boolean)
                .join(" ");

              return (
                <Link className={className} href={`/?date=${date.value}`} key={date.value} aria-label={`查看 ${date.value} 的任务`}>
                  <span>{date.day}</span>
                  {count > 0 ? <b>{count}</b> : null}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="today-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{dateLabel}剩余</p>
              <h2>{visibleDailyDeals.length} 项待薅</h2>
            </div>
            <div className="soft-badge">已完成 {completedDailyDeals.length}</div>
          </div>

          <AnimatePresence mode="popLayout">
            {visibleDailyDeals.length > 0 ? (
              visibleDailyDeals.map((deal) => (
                <motion.article
                  className="deal-card"
                  key={deal.id}
                  layout
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.94 }}
                >
                  <DealContent deal={deal} />
                  <div className="card-actions">
                    <button className="icon-button" type="button" title="编辑" onClick={() => setEditingDeal(deal)}>
                      <Edit3 size={16} />
                    </button>
                    <form action={() => runAction(() => completeDealAction(toCompletionFormData(deal.id, selectedDate)))}>
                      <button className="complete-button" type="submit" disabled={isPending}>
                        <Check size={16} />
                        完成
                      </button>
                    </form>
                  </div>
                </motion.article>
              ))
            ) : (
              <motion.div className="empty-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Sparkles size={28} />
                <p>{dateLabel}的日常薅已经清空啦。</p>
              </motion.div>
            )}
          </AnimatePresence>

          <section className="completed-section">
            <div className="section-title">
              <h3>{dateLabel}已完成</h3>
              <span>{selectedDate}</span>
            </div>
            {completedDailyDeals.length > 0 ? (
              <div className="completed-list">
                {completedDailyDeals.map((deal) => (
                  <article className="deal-card completed-card" key={deal.id}>
                    <DealContent deal={deal} />
                    <Check size={18} />
                  </article>
                ))}
              </div>
            ) : (
              <p className="empty-copy compact-empty">还没有完成记录。</p>
            )}
          </section>
        </div>
      </section>

      <section className="manage-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">教程管理</p>
            <h2>全部羊毛</h2>
          </div>
          <button className="secondary-button" type="button" onClick={() => setDrawerOpen(true)}>
            <ClipboardList size={17} />
            即用薅
          </button>
        </div>
        <div className="manage-list">
          {deals.map((deal) => (
            <article className="manage-row" key={deal.id}>
              <div>
                <strong>{deal.title}</strong>
                <span>{deal.platform} / {deal.category} / {deal.type === "DAILY" ? "日常薅" : "即用薅"}</span>
              </div>
              <div className="row-actions">
                <ReminderSettings deal={deal} isPending={isPending} />
                <button className="icon-button" type="button" title="编辑" onClick={() => setEditingDeal(deal)}>
                  <Edit3 size={16} />
                </button>
                <form action={() => runAction(() => deleteDealAction(toIdFormData(deal.id)))}>
                  <button className="icon-button danger" type="submit" title="删除" disabled={isPending}>
                    <Trash2 size={16} />
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>
      </section>

      <AnimatePresence>
        {editingDeal ? <DealEditor deal={editingDeal} onClose={() => setEditingDeal(null)} /> : null}
        {passwordEditorOpen ? <PasswordEditor onClose={() => setPasswordEditorOpen(false)} /> : null}
        {drawerOpen ? (
          <motion.aside className="drawer" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}>
            <div className="panel-heading">
              <div>
                <p className="eyebrow">急用入口</p>
                <h2>即用薅</h2>
              </div>
              <button className="icon-button" type="button" onClick={() => setDrawerOpen(false)}>×</button>
            </div>
            <div className="scenario-tabs">
              {scenarios.map((item) => (
                <button className={item === scenario ? "active" : ""} key={item} type="button" onClick={() => setScenario(item)}>
                  {item}
                </button>
              ))}
            </div>
            <div className="drawer-list">
              {filteredOnDemandDeals.map((deal) => (
                <article className="deal-card compact" key={deal.id}>
                  <DealContent deal={deal} />
                  <button className="secondary-button" type="button" onClick={() => setEditingDeal(deal)}>
                    <Edit3 size={15} />
                    编辑
                  </button>
                </article>
              ))}
              {filteredOnDemandDeals.length === 0 ? <p className="empty-copy">这个场景还没有收录羊毛。</p> : null}
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </main>
  );
}

function DealContent({ deal }: { deal: Deal }) {
  return (
    <div className="deal-content">
      <div className="deal-meta">
            <span>{deal.platform}</span>
            <span>{deal.category}</span>
            {deal.scenario ? <span>{deal.scenario}</span> : null}
            {deal.recurrenceType === "MONTHLY_QUOTA" ? <span>每月 {deal.periodQuota} 次</span> : null}
            {deal.recurrenceType === "YEARLY_QUOTA" ? <span>每年 {deal.periodQuota} 次</span> : null}
      </div>
      <h3>{deal.title}</h3>
      <p>{deal.steps}</p>
      <small>{deal.startDate} 至 {deal.endDate}</small>
    </div>
  );
}

function DealEditor({ deal, onClose }: { deal: Deal; onClose: () => void }) {
  return (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.form
        className="editor"
        action={async (formData) => {
          await saveDealAction(formData);
          onClose();
        }}
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
      >
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{deal.id ? "编辑教程" : "新增教程"}</p>
            <h2>{deal.id ? deal.title : "新的羊毛"}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose}>×</button>
        </div>
        <input name="id" type="hidden" defaultValue={deal.id} />
        <div className="form-grid">
          <label>标题<input name="title" required defaultValue={deal.title} /></label>
          <label>平台<input name="platform" required defaultValue={deal.platform} /></label>
          <label>分类<input name="category" required defaultValue={deal.category} /></label>
          <label>场景<input name="scenario" defaultValue={deal.scenario ?? ""} /></label>
          <label>类型<select name="type" defaultValue={deal.type}><option value="DAILY">日常薅</option><option value="ON_DEMAND">即用薅</option></select></label>
          <label>重复<select name="recurrenceType" defaultValue={deal.recurrenceType}><option value="DAILY">每天</option><option value="WEEKLY">按星期</option><option value="MONTHLY">每月日期</option><option value="MONTHLY_QUOTA">每月次数</option><option value="YEARLY_QUOTA">每年次数</option></select></label>
          <label>周期次数<input name="periodQuota" required type="number" min="1" defaultValue={deal.periodQuota} /></label>
          <label>开始日期<input name="startDate" required type="date" defaultValue={deal.startDate} /></label>
          <label>结束日期<input name="endDate" required type="date" defaultValue={deal.endDate} /></label>
        </div>
        <label className="full-label">教程步骤<textarea name="steps" required defaultValue={deal.steps} /></label>
        <div className="form-grid">
          <label>链接<input name="url" defaultValue={deal.url ?? ""} /></label>
          <label>备注<input name="note" defaultValue={deal.note ?? ""} /></label>
        </div>
        <div className="option-group">
          <span>星期</span>
          {weekdayOptions.map(([value, label]) => (
            <label key={value}><input name="weekdays" type="checkbox" value={value} defaultChecked={deal.weekdays.includes(value)} />{label}</label>
          ))}
        </div>
        <div className="month-day-grid">
          {monthDays.map((day) => (
            <label key={day}><input name="monthDays" type="checkbox" value={day} defaultChecked={deal.monthDays.includes(day)} />{day}</label>
          ))}
        </div>
        <button className="primary-button wide" type="submit">保存教程</button>
      </motion.form>
    </motion.div>
  );
}

function PasswordEditor({ onClose }: { onClose: () => void }) {
  return (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.form
        className="editor password-editor"
        action={async (formData) => {
          await changePasswordAction(formData);
          onClose();
        }}
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
      >
        <div className="panel-heading">
          <div>
            <p className="eyebrow">账号安全</p>
            <h2>修改密码</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose}>×</button>
        </div>
        <div className="form-grid">
          <label>当前密码<input name="currentPassword" required type="password" autoComplete="current-password" /></label>
          <label>新密码<input name="newPassword" required type="password" minLength={8} autoComplete="new-password" /></label>
          <label>确认新密码<input name="confirmPassword" required type="password" minLength={8} autoComplete="new-password" /></label>
        </div>
        <button className="primary-button wide" type="submit">保存新密码</button>
      </motion.form>
    </motion.div>
  );
}

function ReminderSettings({ deal, isPending }: { deal: Deal; isPending: boolean }) {
  const presetValues = ["5", "30", "60", "1440"];
  const initialLeadMinutes = String(deal.reminderLeadMins);
  const [leadMinutes, setLeadMinutes] = useState(initialLeadMinutes);
  const [leadOption, setLeadOption] = useState(presetValues.includes(initialLeadMinutes) ? initialLeadMinutes : "custom");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "closed" | "error">("idle");
  const saving = isPending || saveStatus === "saving";

  return (
    <form
      className="reminder-form"
      action={async (formData) => {
        formData.set("leadMinutes", leadMinutes);
        setSaveStatus("saving");

        try {
          await saveReminderSettingsAction(formData);
          setSaveStatus(deal.reminderEnabled ? "closed" : "saved");
        } catch {
          setSaveStatus("error");
        }
      }}
    >
      <input name="dealId" type="hidden" value={deal.id} />
      <input name="leadMinutes" type="hidden" value={leadMinutes} />
      <div className="reminder-heading">
        <Bell size={16} />
        <span>邮件提醒</span>
        <strong>{deal.reminderEnabled ? "已开启" : "未开启"}</strong>
      </div>
      {deal.reminderEnabled ? null : (
        <label className="reminder-toggle">
          <input name="enabled" type="checkbox" defaultChecked={deal.reminderEnabled} />
          开启
        </label>
      )}
      <label>
        执行时间
        <input name="taskTime" type="time" defaultValue={deal.reminderTaskTime} />
      </label>
      {leadOption === "custom" ? (
        <label>
          提前提醒（分钟）
          <input type="number" min="1" max="10080" value={leadMinutes} onChange={(event) => setLeadMinutes(event.target.value)} />
        </label>
      ) : (
        <label>
          提前提醒
          <select
            value={leadOption}
            onChange={(event) => {
              const nextOption = event.target.value;
              setSaveStatus("idle");
              setLeadOption(nextOption);

              if (nextOption !== "custom") {
                setLeadMinutes(nextOption);
              }
            }}
          >
            <option value="5">5min</option>
            <option value="30">30min</option>
            <option value="60">1h</option>
            <option value="1440">1天</option>
            <option value="custom">自定义</option>
          </select>
        </label>
      )}
      <button className="secondary-button compact-button" type="submit" disabled={saving}>{saveStatus === "saving" ? "保存中" : deal.reminderEnabled ? "关闭提醒" : "保存提醒"}</button>
      {saveStatus === "saved" ? <span className="save-status success">已保存</span> : null}
      {saveStatus === "closed" ? <span className="save-status success">已关闭</span> : null}
      {saveStatus === "error" ? <span className="save-status error">保存失败</span> : null}
    </form>
  );
}

function createBlankDeal(today: string): Deal {
  return {
    id: "",
    title: "",
    platform: "",
    category: "",
    scenario: "",
    type: "DAILY",
    steps: "",
    url: "",
    note: "",
    startDate: today,
    endDate: today,
    recurrenceType: "DAILY",
    weekdays: [],
    monthDays: [],
    periodQuota: 1,
    reminderEnabled: false,
    reminderTaskTime: "09:00",
    reminderLeadMins: 30
  };
}

function toIdFormData(id: string) {
  const formData = new FormData();
  formData.set("id", id);
  return formData;
}

function toCompletionFormData(dealId: string, completedDate: string) {
  const formData = new FormData();
  formData.set("dealId", dealId);
  formData.set("completedDate", completedDate);
  return formData;
}
