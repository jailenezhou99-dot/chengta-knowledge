import { adminSections } from "../lib/app-info";

export default function AdminHomePage() {
  return (
    <main className="shell">
      <header>
        <p>成塔智库</p>
        <h1>管理后台</h1>
        <span>财务知识问答 MVP</span>
      </header>
      <section className="grid" aria-label="后台功能">
        {adminSections.map((section) => (
          <article key={section} className="card">
            {section}
          </article>
        ))}
      </section>
    </main>
  );
}
