"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import { checkPassword, dummyCheck, hashPassword, passwordProblem } from "./passwords";
import { endSession, requireUser, startSession } from "./session";
import { clientIp } from "./request-ip";
import { clearLoginFailures, isLoginThrottled, recordLoginFailure } from "./throttle";
import { getStorage } from "./storage";
import { PhotoError, processPhoto } from "./photos";
import type { PhotoKind } from "./db-types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(fd: FormData, name: string): string {
  const v = fd.get(name);
  return typeof v === "string" ? v : "";
}

function back(path: string, error: string): never {
  const q = new URLSearchParams({ error });
  redirect(`${path}?${q.toString()}`);
}

export async function signUp(fd: FormData): Promise<void> {
  const name = field(fd, "name").trim().slice(0, 80);
  const email = field(fd, "email").trim().toLowerCase();
  const password = field(fd, "password");
  if (!name) back("/signup", "name");
  if (!EMAIL_RE.test(email) || email.length > 320) back("/signup", "email");
  if (passwordProblem(password)) back("/signup", "password");
  const db = getDb();
  const exists = await db.selectFrom("users").select("id").where((eb) => eb(eb.fn("lower", ["email"]), "=", email)).executeTakeFirst();
  if (exists) back("/signup", "taken");
  const hash = await hashPassword(password);
  let user: { id: string; session_version: number };
  try {
    user = await db
      .insertInto("users")
      .values({ email, display_name: name, password_hash: hash })
      .returning(["id", "session_version"])
      .executeTakeFirstOrThrow();
  } catch (err) {
    if ((err as { code?: string }).code === "23505") back("/signup", "taken");
    throw err;
  }
  await startSession(user.id, user.session_version);
  redirect("/studio");
}

export async function signIn(fd: FormData): Promise<void> {
  const email = field(fd, "email").trim().toLowerCase();
  const password = field(fd, "password");
  const ip = await clientIp();
  if (!email || !password) back("/login", "invalid");
  if (await isLoginThrottled(email, ip)) back("/login", "throttled");
  const user = await getDb()
    .selectFrom("users")
    .select(["id", "password_hash", "session_version"])
    .where((eb) => eb(eb.fn("lower", ["email"]), "=", email))
    .executeTakeFirst();
  const ok = user ? await checkPassword(password, user.password_hash) : await dummyCheck(password);
  if (!user || !ok) {
    await recordLoginFailure(email, ip);
    back("/login", "invalid");
  }
  await clearLoginFailures(email);
  await startSession(user.id, user.session_version);
  redirect("/studio");
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect("/");
}

export async function uploadPhoto(fd: FormData): Promise<void> {
  const user = await requireUser();
  const storage = getStorage();
  if (!storage) back("/studio", "storage");
  const kindRaw = field(fd, "kind");
  const kind: PhotoKind = kindRaw === "exterior" ? "exterior" : "room";
  const file = fd.get("photo");
  if (!(file instanceof File) || file.size === 0) back("/studio", "nofile");
  let processed;
  try {
    processed = await processPhoto(new Uint8Array(await file.arrayBuffer()));
  } catch (err) {
    if (err instanceof PhotoError) back("/studio", err.code === "empty" ? "nofile" : err.code);
    throw err;
  }
  const key = `users/${user.id}/photos/${randomUUID()}.jpg`;
  await storage.put(key, processed.bytes, "image/jpeg");
  await getDb()
    .insertInto("photos")
    .values({ user_id: user.id, kind, storage_key: key, width: processed.width, height: processed.height, bytes: processed.bytes.byteLength })
    .execute();
  revalidatePath("/studio");
  redirect("/studio?uploaded=1");
}

export async function deletePhoto(fd: FormData): Promise<void> {
  const user = await requireUser();
  const id = field(fd, "id");
  if (!/^[0-9a-f-]{36}$/.test(id)) back("/studio", "notfound");
  const row = await getDb()
    .deleteFrom("photos")
    .where("id", "=", id)
    .where("user_id", "=", user.id)
    .returning("storage_key")
    .executeTakeFirst();
  if (!row) back("/studio", "notfound");
  await getStorage()?.delete(row.storage_key);
  revalidatePath("/studio");
  redirect("/studio?deleted=1");
}
