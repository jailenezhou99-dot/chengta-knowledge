import type { AuthProvider, UserContext } from "./provider.js";

const developmentUsers: UserContext[] = [
  {
    id: "user-general",
    email: "general@example.invalid",
    name: "普通员工（模拟）",
    homeDepartmentId: "sales",
    access: [{ departmentId: "finance", maxLevel: "L1" }],
  },
  {
    id: "user-finance",
    email: "finance@example.invalid",
    name: "财务员工（模拟）",
    homeDepartmentId: "finance",
    access: [{ departmentId: "finance", maxLevel: "L2" }],
  },
  {
    id: "user-finance-manager",
    email: "finance-manager@example.invalid",
    name: "财务管理（模拟）",
    homeDepartmentId: "finance",
    access: [{ departmentId: "finance", maxLevel: "L3" }],
  },
  {
    id: "user-finance-restricted",
    email: "finance-restricted@example.invalid",
    name: "财务受限账号（模拟）",
    homeDepartmentId: "finance",
    access: [{ departmentId: "finance", maxLevel: "L4" }],
  },
  {
    id: "user-hr-manager",
    email: "hr-manager@example.invalid",
    name: "其他部门管理（模拟）",
    homeDepartmentId: "hr",
    access: [
      { departmentId: "hr", maxLevel: "L3" },
      { departmentId: "finance", maxLevel: "L1" },
    ],
  },
];

export class DevAuthProvider implements AuthProvider {
  async findUserById(userId: string): Promise<UserContext | null> {
    return developmentUsers.find((user) => user.id === userId) ?? null;
  }

  async listDevelopmentUsers(): Promise<UserContext[]> {
    return structuredClone(developmentUsers);
  }
}
