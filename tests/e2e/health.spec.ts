import { expect, test } from "@playwright/test";

test("all three applications expose health endpoints", async ({ request }) => {
  const employee = await request.get("http://127.0.0.1:3000/health");
  expect(employee.ok()).toBeTruthy();
  expect(await employee.text()).toContain("employee-web:ok");

  const admin = await request.get("http://127.0.0.1:3001/health");
  expect(admin.ok()).toBeTruthy();
  expect(await admin.text()).toContain("admin-web:ok");

  const api = await request.get("http://127.0.0.1:4000/health");
  expect(api.ok()).toBeTruthy();
  expect(await api.json()).toEqual({ status: "ok", service: "api" });
});
