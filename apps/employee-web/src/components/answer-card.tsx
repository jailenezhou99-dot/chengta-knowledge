"use client";

import type { ChatResponse } from "@chengta/shared";
import { useState } from "react";
import { api, type EmployeeDocument } from "../lib/api";

const sectionLabels: Array<[keyof NonNullable<ChatResponse["sections"]>, string]> = [
  ["scenario", "适用场景"],
  ["process", "办理流程"],
  ["materials", "所需材料"],
  ["standard", "制度标准"],
  ["exceptions", "异常处理"],
  ["contact", "表单或咨询对象"],
];

export function AnswerCard({ answer }: { answer: ChatResponse }) {
  const [document, setDocument] = useState<EmployeeDocument | null>(null);
  const [documentError, setDocumentError] = useState<string | null>(null);
  const [loadingDocument, setLoadingDocument] = useState(false);

  async function viewDocument(documentId: string) {
    setLoadingDocument(true);
    setDocumentError(null);
    try {
      setDocument(await api.document(documentId));
    } catch {
      setDocumentError("原文暂时无法读取，可能已作废或超出当前权限。");
    } finally {
      setLoadingDocument(false);
    }
  }

  if (answer.status !== "answered" || !answer.sections) {
    return (
      <section className="answer-card answer-state" aria-live="polite">
        <h2>暂时无法提供正式答案</h2>
        <p>{answer.message ?? "请补充信息或联系财务确认。"}</p>
      </section>
    );
  }

  return (
    <section className="answer-card" aria-live="polite">
      <div className="answer-heading">
        <div>
          <p className="answer-kicker">AI回答</p>
          <h2>根据已授权财务资料整理</h2>
        </div>
        <span className="safe-badge">已校验引用</span>
      </div>

      <div className="answer-sections">
        {sectionLabels.map(([key, label], index) => (
          <article key={key} className="answer-section">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <div>
              <h3>{label}</h3>
              <p>{answer.sections?.[key]}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="citations">
        <h3>引用资料</h3>
        {answer.citations.map((citation) => (
          <article key={`${citation.documentId}-${citation.versionId}`}>
            <div>
              <strong>{citation.title}</strong>
              <span>
                {citation.version} · 生效日期 {citation.effectiveDate}
              </span>
            </div>
            <button
              type="button"
              disabled={loadingDocument}
              onClick={() => void viewDocument(citation.documentId)}
            >
              {loadingDocument ? "读取中…" : "查看原文"}
            </button>
          </article>
        ))}
        {documentError ? <p className="document-error">{documentError}</p> : null}
        {document ? (
          <section className="source-document" aria-label="资料原文">
            <div>
              <div>
                <strong>{document.title}</strong>
                <span>
                  {document.version ?? "当前版本"} · {document.visibilityLevel ?? "已授权"}
                </span>
              </div>
              <button type="button" onClick={() => setDocument(null)}>
                关闭
              </button>
            </div>
            <pre>{document.content}</pre>
          </section>
        ) : null}
      </div>
    </section>
  );
}
