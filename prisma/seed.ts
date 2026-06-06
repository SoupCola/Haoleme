import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL || "file:./dev.db" });
const prisma = new PrismaClient({ adapter });

function parseDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

async function main() {
  await prisma.reminderLog.deleteMany();
  await prisma.session.deleteMany();
  await prisma.completion.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.user.deleteMany();

  await prisma.deal.createMany({
    data: [
      {
        isTemplate: true,
        title: "支付宝签到领积分",
        platform: "支付宝",
        category: "支付",
        type: "DAILY",
        steps: "打开支付宝会员中心，完成签到并领取今日积分。",
        startDate: parseDate("2026-06-01"),
        endDate: parseDate("2026-06-30"),
        recurrenceType: "DAILY",
        weekdays: "[]",
        monthDays: "[]",
        periodQuota: 1
      },
      {
        isTemplate: true,
        title: "美团周三外卖券",
        platform: "美团",
        category: "外卖",
        scenario: "外卖",
        type: "DAILY",
        steps: "进入会员频道，领取周三专属满减券。",
        startDate: parseDate("2026-06-01"),
        endDate: parseDate("2026-06-30"),
        recurrenceType: "WEEKLY",
        weekdays: "[3]",
        monthDays: "[]",
        periodQuota: 1
      },
      {
        isTemplate: true,
        title: "京东每月 5 号领券",
        platform: "京东",
        category: "购物",
        scenario: "购物",
        type: "DAILY",
        steps: "打开京东领券中心，领取每月 5 号品类券。",
        startDate: parseDate("2026-06-01"),
        endDate: parseDate("2026-12-31"),
        recurrenceType: "MONTHLY",
        weekdays: "[]",
        monthDays: "[5]",
        periodQuota: 1
      },
      {
        isTemplate: true,
        title: "每月三次会员积分补签",
        platform: "通用",
        category: "会员",
        type: "DAILY",
        steps: "检查常用会员中心，把本月还没领完的积分、补签或成长值领完。",
        startDate: parseDate("2026-06-01"),
        endDate: parseDate("2026-12-31"),
        recurrenceType: "MONTHLY_QUOTA",
        weekdays: "[]",
        monthDays: "[]",
        periodQuota: 3
      },
      {
        isTemplate: true,
        title: "年度权益体检",
        platform: "通用",
        category: "会员",
        type: "DAILY",
        steps: "检查银行卡、运营商和会员账号里的年度权益，避免过期浪费。",
        startDate: parseDate("2026-01-01"),
        endDate: parseDate("2026-12-31"),
        recurrenceType: "YEARLY_QUOTA",
        weekdays: "[]",
        monthDays: "[]",
        periodQuota: 2
      },
      {
        isTemplate: true,
        title: "打车应急券",
        platform: "滴滴",
        category: "出行",
        scenario: "出行",
        type: "ON_DEMAND",
        steps: "用车前打开优惠券中心，查看是否有实时立减券或膨胀券。",
        startDate: parseDate("2026-06-01"),
        endDate: parseDate("2026-12-31"),
        recurrenceType: "DAILY",
        weekdays: "[]",
        monthDays: "[]",
        periodQuota: 1
      },
      {
        isTemplate: true,
        title: "临时咖啡券",
        platform: "瑞幸",
        category: "咖啡",
        scenario: "咖啡",
        type: "ON_DEMAND",
        steps: "下单前先检查账户券包和小程序弹窗券。",
        startDate: parseDate("2026-06-01"),
        endDate: parseDate("2026-12-31"),
        recurrenceType: "DAILY",
        weekdays: "[]",
        monthDays: "[]",
        periodQuota: 1
      }
    ]
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
