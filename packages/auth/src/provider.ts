import type { DepartmentAccess } from "./index.js";

export interface UserContext {
  id: string;
  email: string;
  name: string;
  homeDepartmentId: string;
  access: DepartmentAccess[];
}

export interface AuthProvider {
  findUserById(userId: string): Promise<UserContext | null>;
  listDevelopmentUsers(): Promise<UserContext[]>;
}
