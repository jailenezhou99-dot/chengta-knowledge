import { expect, test } from "@playwright/test";

test("finance manager can create, review, publish, and archive a knowledge document", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("http://localhost:3001");

  await expect(page.getByText("请选择财务管理账号进入知识管理。")).toBeVisible();
  await page.getByRole("button", { name: /财务管理（模拟）/ }).click();

  await expect(page.getByRole("heading", { name: "运营与知识后台" })).toBeVisible();
  await page.getByRole("button", { name: "知识管理" }).click();
  await expect(page.getByLabel("财务知识空间").getByText("财务－L4 受限")).toBeVisible();

  await page.getByLabel("资料名称").fill("测试合同付款制度");
  await page.getByLabel("权限空间").selectOption("finance-l1");
  await page
    .getByLabel("模拟正文")
    .fill("合同付款前须提交已审批合同、付款申请单和合规发票，由财务复核后执行。");
  await page.getByRole("button", { name: "创建资料" }).click();

  const document = page.getByRole("article").filter({ hasText: "测试合同付款制度" });
  await expect(document.getByText("DRAFT")).toBeVisible();
  await document.getByRole("button", { name: "提交审核" }).click();
  await expect(document.getByText("PENDING_REVIEW")).toBeVisible();

  await document.getByRole("button", { name: "通过内容审核" }).click();
  await expect(document.getByText("内容审核 ✓")).toBeVisible();
  await document.getByRole("button", { name: "通过权限审核" }).click();
  await expect(document.getByText("权限审核 ✓")).toBeVisible();

  await document.getByRole("button", { name: "发布" }).click();
  await expect(document.getByText("PUBLISHED")).toBeVisible();
  await page.screenshot({ path: "test-results/knowledge-admin-published.png", fullPage: true });

  await document.getByRole("button", { name: "作废" }).click();
  await expect(document.getByText("ARCHIVED")).toBeVisible();
});
