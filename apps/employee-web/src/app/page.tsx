import { financeTopics } from "../lib/app-info";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">企业 AI 知识平台</p>
        <h1>成塔智库</h1>
        <p className="subtitle">财务制度与流程问答 MVP</p>
        <label className="question-box">
          <span>你想了解什么财务问题？</span>
          <input aria-label="财务问题" placeholder="例如：合同付款需要准备哪些材料？" />
        </label>
      </section>
      <section className="topics" aria-label="财务问题分类">
        {financeTopics.map((topic) => (
          <article key={topic} className="topic-card">
            {topic}
          </article>
        ))}
      </section>
    </main>
  );
}
