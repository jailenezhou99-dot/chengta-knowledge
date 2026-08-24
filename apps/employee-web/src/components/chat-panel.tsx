"use client";

import type { ChatResponse } from "@chengta/shared";
import { type FormEvent, useState } from "react";
import { ApiRequestError, api, type DepartmentScopes } from "../lib/api";
import { financeTopics } from "../lib/app-info";
import { useAnalyticsTracking } from "../lib/use-analytics-tracking";
import { AnswerCard } from "./answer-card";

export function ChatPanel({ scopes }: { scopes: DepartmentScopes }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<ChatResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [localFeedback, setLocalFeedback] = useState<"solved" | "unsolved" | null>(null);
  const [feedbackError, setFeedbackError] = useState(false);
  const analytics = useAnalyticsTracking();

  async function submit(event: FormEvent) {
    event.preventDefault();
    const normalized = question.trim();
    if (!normalized || loading) return;
    setLoading(true);
    setError(null);
    setLocalFeedback(null);
    setFeedbackError(false);
    try {
      const sessionId = await analytics.startIssue(normalized, scopes.maxLevel);
      const response = await api.ask({
        sessionId,
        departmentId: "finance",
        question: normalized,
      });
      setAnswer(response);
      await analytics.answerRendered(response.status, response.citations.length);
    } catch (requestError) {
      setError(
        requestError instanceof ApiRequestError
          ? requestError.message
          : "问答服务暂时不可用，请稍后重试。",
      );
    } finally {
      setLoading(false);
    }
  }

  async function submitFeedback(status: "solved" | "unsolved") {
    setFeedbackError(false);
    if (await analytics.submitFeedback(status)) {
      setLocalFeedback(status);
    } else {
      setFeedbackError(true);
    }
  }

  return (
    <>
      <section className="topics" aria-label="财务问题分类">
        {financeTopics.map((topic) => (
          <button
            key={topic}
            type="button"
            className="topic-card"
            onClick={() => setQuestion(topic)}
          >
            {topic}
          </button>
        ))}
      </section>

      <section className="chat-shell">
        <div className="permission-strip">
          <span>财务知识权限</span>
          <strong>{scopes.maxLevel}</strong>
          <small>可查询 {scopes.allowedLevels.join("、")}</small>
        </div>
        <form onSubmit={submit} className="question-form">
          <label htmlFor="finance-question">你想了解什么财务问题？</label>
          <div>
            <textarea
              id="finance-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="例如：合同付款需要准备哪些材料？"
              rows={3}
            />
            <button type="submit" disabled={!question.trim() || loading}>
              {loading ? "正在查询…" : "发送问题"}
            </button>
          </div>
        </form>
        {error ? (
          <div className="error-panel" role="alert">
            <strong>未能完成查询</strong>
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)}>
              关闭
            </button>
          </div>
        ) : null}
      </section>

      {answer ? (
        <>
          <AnswerCard answer={answer} />
          <section className="feedback-card">
            <h2>以上回答是否解决了你的问题？</h2>
            <div>
              <button
                type="button"
                disabled={localFeedback !== null}
                onClick={() => void submitFeedback("solved")}
              >
                已解决
              </button>
              <button
                type="button"
                className="secondary"
                disabled={localFeedback !== null}
                onClick={() => void submitFeedback("unsolved")}
              >
                未解决
              </button>
            </div>
            <p>
              {localFeedback
                ? `反馈已记录：“${localFeedback === "solved" ? "已解决" : "未解决"}”。`
                : feedbackError
                  ? "反馈暂未保存，请稍后重试；该选项仍然不是必填项。"
                  : "反馈非必选；直接离开将记为未评价。"}
            </p>
          </section>
        </>
      ) : null}
    </>
  );
}
