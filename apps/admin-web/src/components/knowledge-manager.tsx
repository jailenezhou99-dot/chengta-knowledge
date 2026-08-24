"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import { type AdminUser, adminApi, type KnowledgeDocument, type KnowledgeSpace } from "../lib/api";

export function KnowledgeManager({ user }: { user: AdminUser }) {
  const [spaces, setSpaces] = useState<KnowledgeSpace[]>([]);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [spaceId, setSpaceId] = useState("finance-l1");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [nextSpaces, nextDocuments] = await Promise.all([
      adminApi.spaces(),
      adminApi.documents(),
    ]);
    setSpaces(nextSpaces);
    setDocuments(nextDocuments);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function perform(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      await load();
      setMessage(success);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "操作失败");
    } finally {
      setBusy(false);
    }
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    const space = spaces.find((item) => item.id === spaceId);
    if (!space || !title.trim() || !content.trim()) return;
    await perform(
      () =>
        adminApi.createDocument({
          departmentId: "finance",
          knowledgeSpaceId: space.id,
          title: title.trim(),
          documentType: "POLICY",
          ownerId: user.id,
          version: "V1.0",
          content: content.trim(),
          visibilityLevel: space.visibilityLevel,
        }),
      "资料草稿已创建",
    );
    setTitle("");
    setContent("");
  }

  return (
    <>
      <section className="spaces" aria-label="财务知识空间">
        {spaces.map((space) => (
          <article key={space.id}>
            <span>{space.visibilityLevel}</span>
            <strong>{space.name}</strong>
          </article>
        ))}
      </section>

      <section className="create-card">
        <h2>创建资料草稿</h2>
        <form onSubmit={create}>
          <label>
            资料名称
            <input value={title} onChange={(event) => setTitle(event.target.value)} required />
          </label>
          <label>
            权限空间
            <select value={spaceId} onChange={(event) => setSpaceId(event.target.value)}>
              {spaces.map((space) => (
                <option key={space.id} value={space.id}>
                  {space.name}
                </option>
              ))}
            </select>
          </label>
          <label className="wide">
            模拟正文
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={4}
              required
            />
          </label>
          <button type="submit" disabled={busy || spaces.length === 0}>
            创建资料
          </button>
        </form>
        {message ? <p className="operation-message">{message}</p> : null}
      </section>

      <section className="documents">
        <div className="section-heading">
          <h2>资料与版本</h2>
          <span>{documents.length} 份资料</span>
        </div>
        {documents.length === 0 ? <p className="empty">尚未创建资料。</p> : null}
        {documents.map((document) => {
          const version = document.versions.at(-1);
          if (!version) return null;
          const contentApproved = version.reviews.some(
            (review) => review.type === "CONTENT" && review.decision === "APPROVED",
          );
          const permissionApproved = version.reviews.some(
            (review) => review.type === "PERMISSION" && review.decision === "APPROVED",
          );
          return (
            <article
              key={document.id}
              className="document-card"
              data-testid={`document-${document.id}`}
            >
              <div>
                <span className={`status status-${version.status.toLowerCase()}`}>
                  {version.status}
                </span>
                <h3>{document.title}</h3>
                <p>
                  {document.knowledgeSpaceId} · {version.version} · {version.visibilityLevel}
                </p>
              </div>
              <div className="review-state">
                <span>内容审核 {contentApproved ? "✓" : "—"}</span>
                <span>权限审核 {permissionApproved ? "✓" : "—"}</span>
              </div>
              <div className="actions">
                {["DRAFT", "REJECTED"].includes(version.status) ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void perform(() => adminApi.submit(version.id), "已提交审核")}
                  >
                    提交审核
                  </button>
                ) : null}
                {version.status === "PENDING_REVIEW" && !contentApproved ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void perform(() => adminApi.review(version.id, "CONTENT"), "内容审核已通过")
                    }
                  >
                    通过内容审核
                  </button>
                ) : null}
                {version.status === "PENDING_REVIEW" && !permissionApproved ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void perform(
                        () => adminApi.review(version.id, "PERMISSION"),
                        "权限审核已通过",
                      )
                    }
                  >
                    通过权限审核
                  </button>
                ) : null}
                {version.status === "PENDING_REVIEW" && contentApproved && permissionApproved ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void perform(() => adminApi.publish(version.id), "资料已发布")}
                  >
                    发布
                  </button>
                ) : null}
                {version.status === "PUBLISHED" ? (
                  <button
                    type="button"
                    className="secondary"
                    disabled={busy}
                    onClick={() => void perform(() => adminApi.archive(version.id), "资料已作废")}
                  >
                    作废
                  </button>
                ) : null}
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}
