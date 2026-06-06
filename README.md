# 薅了么

> 把每天能领的、急用时能找的，都收进一个轻快的小日历。

<p align="center">
  <strong>日常薅</strong> — 每日签到、领积分、打卡，一个不漏<br>
  <strong>即用薅</strong> — 急用时快速查找，按场景分类<br>
  <strong>邮件提醒</strong> — 到点自动发邮件，再也不忘
</p>

---

## 功能

- 📅 **日历视图** — 一眼看到每天有几件事要做，已完成几件
- ✅ **任务管理** — 支持日常/即用两种类型，按日/周/月/年重复
- 🔔 **邮件提醒** — 设置执行时间和提前量，自动发送提醒邮件
- 🎯 **场景分类** — 即用薅按场景分组，快速定位
- 🔐 **用户系统** — 注册/登录/修改密码，数据隔离
- 📱 **响应式设计** — 手机、平板、桌面均可使用

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Next.js 16 · React · TypeScript · Tailwind CSS · Framer Motion |
| 后端 | Next.js Server Actions · Prisma ORM |
| 数据库 | SQLite |
| 邮件 | Nodemailer (QQ SMTP) |
| 定时任务 | node-cron |
| 部署 | PM2 · Nginx · Let's Encrypt |

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装

```bash
git clone https://github.com/your-username/haoleme.git
cd haoleme
npm install
```

### 配置

```bash
cp .env.example .env
```

编辑 `.env`，填入以下配置：

```env
DATABASE_URL="file:./dev.db"
REMINDER_CRON_SECRET="your-random-secret"
QQ_SMTP_HOST="smtp.qq.com"
QQ_SMTP_PORT="465"
QQ_SMTP_USER="your-email@qq.com"
QQ_SMTP_PASSWORD="your-smtp-password"
QQ_SMTP_FROM="your-email@qq.com"
QQ_SMTP_FROM_NAME="薅了么"
```

### 初始化数据库

```bash
npx prisma db push
```

### 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 生产部署

```bash
npx next build
npx next start -p 3000
```

推荐使用 PM2 管理进程：

```bash
npm install -g pm2
pm2 start "npx next start -p 3000" --name haoleme
pm2 save
pm2 startup
```

### Nginx 反向代理

```nginx
server {
    server_name haoleme.example.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 项目结构

```
src/
├── app/
│   ├── actions.ts          # Server Actions
│   ├── api/reminders/      # 提醒扫描 API
│   ├── layout.tsx          # 根布局
│   └── page.tsx            # 首页（服务端渲染）
├── components/
│   └── haoleme-app.tsx     # 主应用组件
├── lib/
│   ├── service.ts          # 业务逻辑层
│   ├── reminders.ts        # 提醒计算逻辑
│   ├── scheduler.ts        # 定时调度器
│   ├── deals.ts            # 任务筛选
│   ├── dates.ts            # 日期工具
│   └── types.ts            # TypeScript 类型
├── instrumentation.ts      # Next.js 启动钩子
└── app/globals.css         # 全局样式
```

## 许可证

MIT
