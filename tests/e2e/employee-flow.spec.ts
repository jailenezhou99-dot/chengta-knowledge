import { expect, test } from "@playwright/test";

test("employee can log in, ask a finance question, and see citations", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://localhost:3000");

  await expect(page.getByText("请选择模拟账号进入财务知识问答。")).toBeVisible();
  await page.getByRole("button", { name: /财务管理（模拟）/ }).click();

  await expect(page.getByText("财务制度与流程问答 MVP")).toBeVisible();
  await expect(page.getByText("可查询 L1、L2、L3")).toBeVisible();

  await page.getByLabel("你想了解什么财务问题？").fill("合同付款需要什么材料？");
  await page.getByRole("button", { name: "发送问题" }).click();

  await expect(page.getByText("AI回答")).toBeVisible();
  await expect(page.getByRole("heading", { name: "所需材料" })).toBeVisible();
  await expect(page.getByText("模拟财务制度")).toBeVisible();
  await page.getByRole("button", { name: "查看原文" }).click();
  await expect(page.getByLabel("资料原文")).toContainText("模拟资料正文");
  await expect(page.getByRole("button", { name: "已解决" })).toBeVisible();
  await expect(page.getByRole("button", { name: "未解决" })).toBeVisible();
  await page.getByRole("button", { name: "已解决" }).click();
  await expect(page.getByText("反馈已记录：“已解决”。")).toBeVisible();
  await page.screenshot({ path: "test-results/employee-flow-mobile.png", fullPage: true });
});
