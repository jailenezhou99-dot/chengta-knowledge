import {
  type AuthProvider,
  resolveAllowedLevels,
  type SessionTokenService,
  type UserContext,
} from "@chengta/auth";
import { ForbiddenException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { AUTH_PROVIDER, AUTH_RUNTIME_OPTIONS, SESSION_TOKEN_SERVICE } from "./tokens.js";

export interface AuthRuntimeOptions {
  nodeEnv: string;
  allowDevelopmentLogin: boolean;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_PROVIDER) private readonly provider: AuthProvider,
    @Inject(SESSION_TOKEN_SERVICE) private readonly tokens: SessionTokenService,
    @Inject(AUTH_RUNTIME_OPTIONS) private readonly options: AuthRuntimeOptions,
  ) {}

  async listDevelopmentUsers() {
    this.assertDevelopmentLoginEnabled();
    return this.provider.listDevelopmentUsers();
  }

  async createDevelopmentSession(userId: string): Promise<{ token: string; user: UserContext }> {
    this.assertDevelopmentLoginEnabled();
    const user = await this.provider.findUserById(userId);
    if (!user) throw new UnauthorizedException("Unknown development user");
    return { token: this.tokens.sign(user.id), user };
  }

  async authenticate(token: string | undefined): Promise<UserContext> {
    if (!token) throw new UnauthorizedException("Authentication required");
    const claims = this.tokens.verify(token);
    if (!claims) throw new UnauthorizedException("Session expired or invalid");
    const user = await this.provider.findUserById(claims.userId);
    if (!user) throw new UnauthorizedException("Session user no longer exists");
    return user;
  }

  getDepartmentScopes(user: UserContext, departmentId: string) {
    const access = user.access.find((entry) => entry.departmentId === departmentId);
    const maxLevel = access?.maxLevel ?? "L1";
    return {
      departmentId,
      maxLevel,
      allowedLevels: resolveAllowedLevels(maxLevel),
      extraAuthorizedSpaceIds: access?.extraAuthorizedSpaceIds ?? [],
    };
  }

  private assertDevelopmentLoginEnabled() {
    if (this.options.nodeEnv === "production" && !this.options.allowDevelopmentLogin) {
      throw new ForbiddenException("Development login is disabled in production");
    }
  }
}
