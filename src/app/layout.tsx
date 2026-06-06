import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "薅了么",
  description: "每天的羊毛日历"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
