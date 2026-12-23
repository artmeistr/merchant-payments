import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { openSession, sealSession } from "@/lib/session-token";

const COOKIE = "session";
const MAX_AGE = 60 * 60 * 8;

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("Set SESSION_SECRET to a random string of at least 32 characters.");
  return value;
}

export async function startSession(email: string) {
  const token = sealSession({ email, expiresAt: Date.now() + MAX_AGE * 1000 }, secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export const getSession = cache(async () => openSession((await cookies()).get(COOKIE)?.value, secret()));

/** Every protected page and action calls this itself, so access never depends on a layout having run. */
export async function requireSession() {
  return (await getSession()) ?? redirect("/login");
}
