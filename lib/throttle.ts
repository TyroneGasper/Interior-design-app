import "server-only";
import { sql } from "kysely";
import { getDb } from "./db";

const WINDOW_MINUTES = 15;
export const MAX_FAILURES_PER_EMAIL = 5;
const MAX_FAILURES_PER_IP = 30;

export async function isLoginThrottled(email: string, ip: string): Promise<boolean> {
  const since = sql<Date>`now() - make_interval(mins => ${WINDOW_MINUTES})`;
  const db = getDb();
  const byEmail = await db
    .selectFrom("login_failures")
    .select((eb) => eb.fn.countAll<string>().as("n"))
    .where(sql`lower(email)`, "=", email.toLowerCase())
    .where("created_at", ">", since)
    .executeTakeFirstOrThrow();
  if (Number(byEmail.n) >= MAX_FAILURES_PER_EMAIL) return true;
  if (ip === "unknown") return false;
  const byIp = await db
    .selectFrom("login_failures")
    .select((eb) => eb.fn.countAll<string>().as("n"))
    .where("ip", "=", ip)
    .where("created_at", ">", since)
    .executeTakeFirstOrThrow();
  return Number(byIp.n) >= MAX_FAILURES_PER_IP;
}

export async function recordLoginFailure(email: string, ip: string): Promise<void> {
  await getDb().insertInto("login_failures").values({ email: email.toLowerCase().slice(0, 320), ip }).execute();
}

export async function clearLoginFailures(email: string): Promise<void> {
  await getDb().deleteFrom("login_failures").where(sql`lower(email)`, "=", email.toLowerCase()).execute();
}
