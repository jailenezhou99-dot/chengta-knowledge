import { expect, test } from "@playwright/test";

test("development login creates a scoped session and logout removes it", async ({ request }) => {
  const users = await request.get("http://127.0.0.1:4000/api/auth/dev-users");
  expect(users.ok()).toBeTruthy();
  expect(await users.json()).toEqual(
    expect.arrayContaining([expect.objectContaining({ id: "user-finance-manager" })]),
  );

  const login = await request.post("http://127.0.0.1:4000/api/auth/dev-login", {
    data: { userId: "user-finance-manager" },
  });
  expect(login.ok()).toBeTruthy();
  expect(login.headers()["set-cookie"]).toContain("ct_session=");

  const me = await request.get("http://127.0.0.1:4000/api/auth/me");
  expect(me.ok()).toBeTruthy();
  expect((await me.json()).user.id).toBe("user-finance-manager");

  const scopes = await request.get("http://127.0.0.1:4000/api/auth/scopes/finance");
  expect(scopes.ok()).toBeTruthy();
  expect((await scopes.json()).allowedLevels).toEqual(["L1", "L2", "L3"]);

  const logout = await request.post("http://127.0.0.1:4000/api/auth/logout");
  expect(logout.ok()).toBeTruthy();

  const afterLogout = await request.get("http://127.0.0.1:4000/api/auth/me");
  expect(afterLogout.status()).toBe(401);
});
