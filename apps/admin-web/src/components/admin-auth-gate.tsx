"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, type AdminUser, adminApi } from "../lib/api";
import { AnalyticsDashboard } from "./analytics-dashboard";
import { KnowledgeManager } from "./knowledge-manager";

export function AdminAuthGate() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"analytics" | "knowledge">("analytics");

  const load = useCallback(async () => {
    try {
      setUser((await adminApi.me()).user);
    } catch (requestError) {
      if (!(requestError instanceof AdminApiError) || requestError.status !== 401) {
        setError("无法读取管理后台登录状态。");
      }
      setUser(null);
      try {
        setUsers(await adminApi.devUsers());
      } catch {
        setError("开发账号不可用，请检查API服务。");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function login(userId: string) {
    setLoading(true);
    setError(null);
    try {
      setUser((await adminApi.login(userId)).user);
    } catch {
      setError("登录失败，请使用财务管理或受限模拟账号。");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await adminApi.logout();
    setUser(null);
    await load();
  }

  if (loading) return <main className="loading-screen">正在加载管理后台…</main>;

  if (!user) {
    return (
      <main className="login-shell">
        <section className="login-card">
          <p className="eyebrow">成塔智库</p>
          <h1>管理后台</h1>
          <p>请选择财务管理账号进入知识管理。</p>
          {error ? <p className="error-text">{error}</p> : null}
          <div className="user-list">
            {users
              .filter((candidate) =>
                ["L3", "L4"].includes(
                  candidate.access.find((entry) => entry.departmentId === "finance")?.maxLevel ??
                    "L1",
                ),
              )
              .map((candidate) => (
                <button key={candidate.id} type="button" onClick={() => void login(candidate.id)}>
                  <strong>{candidate.name}</strong>
                  <span>{candidate.id}</span>
                </button>
              ))}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">成塔智库</p>
          <h1>运营与知识后台</h1>
          <span className="app-subtitle">财务问答成效、资料生命周期与四级权限</span>
        </div>
        <div className="user-menu">
          <strong>{user.name}</strong>
          <span>{user.homeDepartmentId}</span>
          <button type="button" onClick={() => void logout()}>
            退出
          </button>
        </div>
      </header>
      <nav className="workspace-tabs" aria-label="后台功能">
        <button
          type="button"
          className={activeTab === "analytics" ? "active" : ""}
          aria-pressed={activeTab === "analytics"}
          onClick={() => setActiveTab("analytics")}
        >
          数据总览
        </button>
        <button
          type="button"
          className={activeTab === "knowledge" ? "active" : ""}
          aria-pressed={activeTab === "knowledge"}
          onClick={() => setActiveTab("knowledge")}
        >
          知识管理
        </button>
      </nav>
      {activeTab === "analytics" ? (
        <AnalyticsDashboard user={user} />
      ) : (
        <KnowledgeManager user={user} />
      )}
    </main>
  );
}
