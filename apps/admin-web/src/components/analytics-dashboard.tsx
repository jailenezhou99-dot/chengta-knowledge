"use client";

import type { VisibilityLevel } from "@chengta/shared";
import { useCallback, useEffect, useState } from "react";
import { type AdminUser, type AnalyticsReport, adminApi } from "../lib/api";

const emptyReport: AnalyticsReport = {
  uniqueVisitors: 0,
  visitCount: 0,
  questionCount: 0,
  feedbackCounts: { solved: 0, unsolved: 0, unrated: 0 },
  evaluationRate: 0,
  evaluatedResolutionRate: 0,
  conservativeResolutionRate: 0,
  averageConfirmedResolutionSeconds: 0,
  medianConfirmedResolutionSeconds: 0,
  isKpiQualified: false,
  issues: [],
};

function percent(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

function duration(seconds: number) {
  if (seconds < 60) return `${Math.round(seconds)} 秒`;
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60);
  return `${minutes} 分 ${remainder} 秒`;
}

const outcomeLabels = {
  solved: "已解决",
  unsolved: "未解决",
  unrated: "未评价",
  open: "进行中",
} as const;

export function AnalyticsDashboard({ user }: { user: AdminUser }) {
  const [days, setDays] = useState(30);
  const [knowledgeSpaceId, setKnowledgeSpaceId] = useState("");
  const [visibilityLevel, setVisibilityLevel] = useState<"" | VisibilityLevel>("");
  const [report, setReport] = useState<AnalyticsReport>(emptyReport);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const financeLevel =
    user.access.find((entry) => entry.departmentId === "finance")?.maxLevel ?? "L1";
  const levelOptions = (["L1", "L2", "L3", "L4"] as VisibilityLevel[]).slice(
    0,
    Number(financeLevel.slice(1)),
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReport(
        await adminApi.analytics({
          departmentId: "finance",
          knowledgeSpaceId: knowledgeSpaceId || undefined,
          visibilityLevel: visibilityLevel || undefined,
          from: new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString(),
        }),
      );
    } catch {
      setError("运营数据加载失败，请确认API服务和账号权限。 ");
    } finally {
      setLoading(false);
    }
  }, [days, knowledgeSpaceId, visibilityLevel]);

  useEffect(() => {
    void load();
  }, [load]);

  const ended =
    report.feedbackCounts.solved + report.feedbackCounts.unsolved + report.feedbackCounts.unrated;
  const distribution = [
    ["已解决", report.feedbackCounts.solved, "solved"],
    ["未解决", report.feedbackCounts.unsolved, "unsolved"],
    ["未评价", report.feedbackCounts.unrated, "unrated"],
  ] as const;

  return (
    <section className="analytics-dashboard" aria-label="运营数据总览">
      <div className="dashboard-toolbar">
        <div>
          <h2>财务问答运营总览</h2>
          <p>访问、问题、反馈和有效活跃时间均从原始事件实时复算。</p>
        </div>
        <div className="dashboard-filters">
          <label>
            周期
            <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
              <option value={7}>近 7 天</option>
              <option value={30}>近 30 天</option>
              <option value={90}>近 90 天</option>
            </select>
          </label>
          <label>
            知识空间
            <select
              value={knowledgeSpaceId}
              onChange={(event) => setKnowledgeSpaceId(event.target.value)}
            >
              <option value="">全部空间</option>
              {levelOptions.map((level) => (
                <option key={level} value={`finance-${level.toLowerCase()}`}>
                  财务 {level}
                </option>
              ))}
            </select>
          </label>
          <label>
            权限级别
            <select
              value={visibilityLevel}
              onChange={(event) => setVisibilityLevel(event.target.value as "" | VisibilityLevel)}
            >
              <option value="">全部级别</option>
              {levelOptions.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {error ? <p className="dashboard-error">{error}</p> : null}
      <div className={`metric-grid${loading ? " is-loading" : ""}`}>
        <article>
          <span>访问人数</span>
          <strong>{report.uniqueVisitors}</strong>
          <small>周期内去重员工</small>
        </article>
        <article>
          <span>访问次数</span>
          <strong>{report.visitCount}</strong>
          <small>独立访问会话</small>
        </article>
        <article>
          <span>问题总数</span>
          <strong>{report.questionCount}</strong>
          <small>首次提问数</small>
        </article>
        <article>
          <span>评价率</span>
          <strong>{percent(report.evaluationRate)}</strong>
          <small>已评价 ÷ 已结束</small>
        </article>
        <article className="accent">
          <span>已评价解决率</span>
          <strong>{percent(report.evaluatedResolutionRate)}</strong>
          <small>已解决 ÷ 已评价</small>
        </article>
        <article>
          <span>保守解决率</span>
          <strong>{percent(report.conservativeResolutionRate)}</strong>
          <small>未评价进入分母</small>
        </article>
        <article>
          <span>平均确认解决时间</span>
          <strong>{duration(report.averageConfirmedResolutionSeconds)}</strong>
          <small>仅统计已解决</small>
        </article>
        <article>
          <span>中位确认解决时间</span>
          <strong>{duration(report.medianConfirmedResolutionSeconds)}</strong>
          <small>仅统计已解决</small>
        </article>
      </div>

      <div className={`sample-note ${report.isKpiQualified ? "qualified" : "observing"}`}>
        <strong>{report.isKpiQualified ? "已达到正式判断样本门槛" : "当前仅展示观察值"}</strong>
        <span>
          正式判断需已解决不少于 30 个且评价率不低于 50%；当前已解决 {report.feedbackCounts.solved}{" "}
          个，评价率 {percent(report.evaluationRate)}。
        </span>
      </div>

      <div className="dashboard-columns">
        <section className="distribution-card">
          <div className="section-heading">
            <h2>反馈分布</h2>
            <span>{ended} 个已结束问题</span>
          </div>
          {distribution.map(([label, value, status]) => (
            <div className="distribution-row" key={status}>
              <div>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
              <div className="distribution-track">
                <span
                  className={status}
                  style={{ width: ended ? `${(value / ended) * 100}%` : "0%" }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="issue-card">
          <div className="section-heading">
            <h2>问题下钻</h2>
            <span>最近 {Math.min(report.issues.length, 20)} 条</span>
          </div>
          {report.issues.length === 0 ? <p className="empty">所选范围暂无问题记录。</p> : null}
          <div className="issue-list">
            {report.issues.slice(0, 20).map((issue) => (
              <article key={issue.issueSessionId}>
                <div>
                  <strong>{issue.question ?? "未记录问题文本"}</strong>
                  <span>
                    {issue.knowledgeSpaceId ?? issue.departmentId} · 有效{" "}
                    {duration(issue.activeSeconds)}
                  </span>
                </div>
                <span className={`outcome outcome-${issue.outcome}`}>
                  {outcomeLabels[issue.outcome]}
                </span>
              </article>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
