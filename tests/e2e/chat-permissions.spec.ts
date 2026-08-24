import { expect, test } from "@playwright/test";

const api = "http://127.0.0.1:4000";
const question = {
  sessionId: "e2e-chat-session",
  departmentId: "finance",
  question: "合同付款需要什么材料？",
};

test("chat requires a session and returns only validated evidence after login", async ({
  request,
}) => {
  const unauthorized = await request.post(`${api}/api/chat/messages`, { data: question });
  expect(unauthorized.status()).toBe(401);

  const login = await request.post(`${api}/api/auth/dev-login`, {
    data: { userId: "user-general" },
  });
  expect(login.ok()).toBeTruthy();

  const answered = await request.post(`${api}/api/chat/messages`, { data: question });
  expect(answered.status()).toBe(200);
  expect(await answered.json()).toMatchObject({
    status: "answered",
    citations: [
      {
        documentId: "mock-document",
        versionId: "mock-version",
        title: "模拟财务制度",
      },
    ],
  });

  const outOfScope = await request.post(`${api}/api/chat/messages`, {
    data: { ...question, departmentId: "hr" },
  });
  expect(outOfScope.status()).toBe(200);
  expect(await outOfScope.json()).toMatchObject({ status: "out_of_scope", citations: [] });
});
