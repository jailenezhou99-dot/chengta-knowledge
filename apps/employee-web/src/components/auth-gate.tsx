"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiRequestError, api, type DepartmentScopes, type EmployeeUser } from "../lib/api";
import { ChatPanel } from "./chat-panel";

export function AuthGate() {
  const [user, setUser] = useState<EmployeeUser | null>(null);
  const [users, setUsers] = useState<EmployeeUser[]>([]);
  const [scopes, setScopes] = useState<DepartmentScopes | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCurrentUser = useCallback(async () => {
    try {
      const response = await api.me();
      setUser(response.user);
      setScopes(await api.scopes("finance"));
    } catch (requestError) {
      if (!(requestError instanceof ApiRequestError) || requestError.status !== 401) {
        setError("无法读取登录状态，请确认API服务已经启动。");
      }
      setUser(null);
      setScopes(null);
      try {
        setUsers(await api.listDevelopmentUsers());
      } catch {
        setError("开发登录不可用，请检查API地址和环境配置。");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCurrentUser();
  }, [loadCurrentUser]);

  async function login(userId: string) {
    setLoading(true);
    setError(null);
    try {
      const response = await api.login(userId);
      setUser(response.user);
      setScopes(await api.scopes("finance"));
    } catch {
      setError("登录失败，请重试。");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    await api.logout();
    setUser(null);
    setScopes(null);
    await loadCurrentUser();
  }

  if (loading) return <main className="loading-screen">正在加载成塔智库…</main>;

  if (!user || !scopes) {
    return (
      <main className="login-shell">
        <section className="login-card">
          <p className="eyebrow">企业 AI 知识平台</p>
          <h1>成塔智库</h1>
          <p>请选择模拟账号进入财务知识问答。</p>
          <div className="dev-warning">模拟账号仅供本地或受控 UAT，正式环境默认关闭。</div>
          {error ? <p className="login-error">{error}</p> : null}
          <div className="user-list">
            {users.map((candidate) => (
              <button key={candidate.id} type="button" onClick={() => void login(candidate.id)}>
                <strong>{candidate.name}</strong>
                <span>
                  {candidate.homeDepartmentId} · 财务权限{" "}
                  {candidate.access.find((item) => item.departmentId === "finance")?.maxLevel ??
                    "L1"}
                </span>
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
          <p className="eyebrow">企业 AI 知识平台</p>
          <h1>成塔智库</h1>
          <span className="app-subtitle">财务制度与流程问答 MVP</span>
        </div>
        <div className="user-menu">
          <strong>{user.name}</strong>
          <span>{user.homeDepartmentId}</span>
          <button type="button" onClick={() => void logout()}>
            退出
          </button>
        </div>
      </header>
      <ChatPanel scopes={scopes} />
    </main>
  );
}
