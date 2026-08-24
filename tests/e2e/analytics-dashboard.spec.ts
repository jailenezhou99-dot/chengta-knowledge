import { expect, test } from "@playwright/test";

test("manager can inspect visits, solved feedback, and issue details", async ({
  page,
  request,
}) => {
  const api = "http://127.0.0.1:4000";
  const visitSessionId = crypto.randomUUID();
  const issueSessionId = crypto.randomUUID();
  const occurredAt = new Date().toISOString();

  await request.post(`${api}/api/auth/dev-login`, {
    data: { userId: "user-finance-restricted" },
  });
  for (const data of [
    {
      eventId: crypto.randomUUID(),
      eventType: "visit",
      visitSessionId,
      departmentId: "finance",
      knowledgeSpaceId: "finance-l4",
      visibilityLevel: "L4",
      occurredAt,
    },
    {
      eventId: crypto.randomUUID(),
      eventType: "issue_start",
      visitSessionId,
      issueSessionId,
      departmentId: "finance",
      knowledgeSpaceId: "finance-l4",
      visibilityLevel: "L4",
      occurredAt,
      metadata: { question: "端到端受限资金测试问题" },
    },
  ]) {
    expect((await request.post(`${api}/api/events`, { data })).status()).toBe(204);
  }
  expect(
    (
      await request.post(`${api}/api/feedback`, {
        data: { sessionId: issueSessionId, status: "solved" },
      })
    ).status(),
  ).toBe(204);
  await request.post(`${api}/api/auth/logout`);

  await page.goto("http://localhost:3001");
  await page.getByRole("button", { name: /财务受限账号（模拟）/ }).click();
  await expect(page.getByRole("heading", { name: "财务问答运营总览" })).toBeVisible();
  await page.getByLabel("知识空间").selectOption("finance-l4");
  await page.getByLabel("权限级别").selectOption("L4");

  await expect(page.getByText("端到端受限资金测试问题")).toBeVisible();
  await expect(page.getByText("当前仅展示观察值")).toBeVisible();
  await expect(page.getByText("1 个已结束问题")).toBeVisible();
  await page.screenshot({ path: "test-results/analytics-dashboard.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("heading", { name: "财务问答运营总览" })).toBeVisible();
  await page.screenshot({ path: "test-results/analytics-dashboard-mobile.png", fullPage: true });
});
