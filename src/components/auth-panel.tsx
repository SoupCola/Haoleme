"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";

import { signInAction, signUpAction } from "@/app/actions";

export function AuthPanel() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const isSignUp = mode === "signup";

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <div className="auth-copy">
          <p className="eyebrow">薅了么</p>
          <h1>登录后继续收集今天的羊毛</h1>
          <p>账号会保存你的教程、完成记录和邮件提醒设置，新用户会自动得到一个示例任务。</p>
        </div>
        <form className="auth-form" action={isSignUp ? signUpAction : signInAction}>
          <div className="panel-heading compact-heading">
            <div>
              <p className="eyebrow">{isSignUp ? "创建账号" : "欢迎回来"}</p>
              <h2>{isSignUp ? "注册" : "登录"}</h2>
            </div>
            <Sparkles size={22} />
          </div>
          <label>账号<input name="account" required minLength={2} maxLength={32} autoComplete="username" /></label>
          {isSignUp ? <label>邮箱<input name="email" required type="email" autoComplete="email" /></label> : null}
          <label>密码<input name="password" required type="password" minLength={isSignUp ? 8 : 1} autoComplete={isSignUp ? "new-password" : "current-password"} /></label>
          {isSignUp ? <label>确认密码<input name="confirmPassword" required type="password" minLength={8} autoComplete="new-password" /></label> : null}
          <button className="primary-button wide" type="submit">{isSignUp ? "注册并登录" : "登录"}</button>
          <button className="link-button" type="button" onClick={() => setMode(isSignUp ? "signin" : "signup")}>
            {isSignUp ? "已有账号，去登录" : "没有账号，创建一个"}
          </button>
        </form>
      </section>
    </main>
  );
}
