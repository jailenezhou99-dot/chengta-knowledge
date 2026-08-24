import { createHmac, timingSafeEqual } from "node:crypto";

export interface SessionClaims {
  userId: string;
  issuedAt: number;
  expiresAt: number;
}

function encode(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

function decode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

export class SessionTokenService {
  constructor(private readonly secret: string) {
    if (secret.length < 16) {
      throw new Error("AUTH_SESSION_SECRET must contain at least 16 characters");
    }
  }

  sign(userId: string, ttlSeconds = 8 * 60 * 60, now = Date.now()): string {
    const issuedAt = Math.floor(now / 1000);
    const claims: SessionClaims = { userId, issuedAt, expiresAt: issuedAt + ttlSeconds };
    const payload = encode(JSON.stringify(claims));
    return `${payload}.${this.signature(payload)}`;
  }

  verify(token: string, now = Date.now()): SessionClaims | null {
    const [payload, providedSignature, extra] = token.split(".");
    if (!payload || !providedSignature || extra) return null;

    const expected = Buffer.from(this.signature(payload));
    const provided = Buffer.from(providedSignature);
    if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null;

    try {
      const claims = JSON.parse(decode(payload)) as Partial<SessionClaims>;
      if (
        typeof claims.userId !== "string" ||
        typeof claims.issuedAt !== "number" ||
        typeof claims.expiresAt !== "number" ||
        claims.expiresAt <= Math.floor(now / 1000)
      ) {
        return null;
      }
      return claims as SessionClaims;
    } catch {
      return null;
    }
  }

  private signature(payload: string): string {
    return createHmac("sha256", this.secret).update(payload).digest("base64url");
  }
}
