import { createHmac, timingSafeEqual } from "node:crypto";

export interface Session {
  email: string;
  expiresAt: number;
}

const sign = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest();

/** Signed, not encrypted: keep nothing secret in the payload. */
export function sealSession(session: Session, secret: string): string {
  const body = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${body}.${sign(body, secret).toString("base64url")}`;
}

export function openSession(token: string | undefined, secret: string, now = Date.now()): Session | null {
  const [body, signature, extra] = token?.split(".") ?? [];
  if (!body || !signature || extra !== undefined) return null;
  const actual = Buffer.from(signature, "base64url");
  const expected = sign(body, secret);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  const session = JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
  return session.expiresAt > now ? session : null;
}
