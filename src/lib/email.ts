import nodemailer from "nodemailer";

export type TaskReminderEmail = {
  to: string;
  taskTitle: string;
  taskDate: string;
  taskTime: string;
};

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`SMTP 配置不完整：缺少 ${name}`);
  }

  return value;
}

export async function sendTaskReminderEmail(email: TaskReminderEmail) {
  const host = getRequiredEnv("QQ_SMTP_HOST");
  const port = Number(getRequiredEnv("QQ_SMTP_PORT"));
  const user = getRequiredEnv("QQ_SMTP_USER");
  const pass = getRequiredEnv("QQ_SMTP_PASSWORD");
  const from = getRequiredEnv("QQ_SMTP_FROM");
  const fromName = process.env.QQ_SMTP_FROM_NAME || "Haoleme";

  if (!Number.isInteger(port)) {
    throw new Error("SMTP 配置不完整：QQ_SMTP_PORT 必须是数字");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });

  await transporter.sendMail({
    from: `"${fromName}" <${from}>`,
    to: email.to,
    subject: `任务提醒：${email.taskTitle}`,
    text: `你设置的任务「${email.taskTitle}」将在 ${email.taskDate} ${email.taskTime} 执行。`,
    html: `<p>你设置的任务「${email.taskTitle}」将在 <strong>${email.taskDate} ${email.taskTime}</strong> 执行。</p>`
  });
}
