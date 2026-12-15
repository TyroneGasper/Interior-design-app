import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { getDb } from "./db";

// The cookie holds only a pointer (user id + session version), signed with
// JWT_SECRET. The user is re-read from the database on every request, so a
// deleted account or a bumped session_version ends the session at once.
const COOKIE = "app2_session";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

function secret(): Uint8Array {
  const s = process.env.JWT_SECRET?.trim();
  if (!s || s.length < 32) throw new Error("JWT_SECRET must be set (at least 32 characters).");
  return new TextEncoder().encode(s);
}

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
}

export async function startSession(userId: string, sessionVersion: number): Promise<void> {
  const token = await new SignJWT({ sv: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  let sub: string | undefined;
  let sv: unknown;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    sub = payload.sub;
    sv = payload.sv;
  } catch {
    return null;
  }
  if (!sub || typeof sv !== "number" || !/^[0-9a-f-]{36}$/.test(sub)) return null;
  const user = await getDb()
    .selectFrom("users")
    .select(["id", "email", "display_name", "session_version"])
    .where("id", "=", sub)
    .executeTakeFirst();
  if (!user || user.session_version !== sv) return null;
  return { id: user.id, email: user.email, displayName: user.display_name };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
