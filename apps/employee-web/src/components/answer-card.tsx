import type { ChatResponse } from "@chengta/shared";

const sectionLabels: Array<[keyof NonNullable<ChatResponse["sections"]>, string]> = [
  ["scenario", "适用场景"],
  ["process", "办理流程"],
  ["materials", "所需材料"],
  ["standard", "制度标准"],
  ["exceptions", "异常处理"],
  ["contact", "表单或咨询对象"],
];

export function AnswerCard({ answer }: { answer: ChatResponse }) {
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
            <strong>{citation.title}</strong>
            <span>
              {citation.version} · 生效日期 {citation.effectiveDate}
            </span>
          </article>
        ))}
      </div>
    </section>
  );
}
