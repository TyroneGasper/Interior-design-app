import "server-only";
import bcrypt from "bcryptjs";

export const MIN_PASSWORD_LENGTH = 10;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything past 72 bytes.

export function passwordProblem(pw: string): string | null {
  if (pw.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (new TextEncoder().encode(pw).length > MAX_PASSWORD_BYTES) return "Use 72 characters or fewer.";
  return null;
}

export function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 12);
}

export function checkPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

// Compared against when the email is unknown, so timing doesn't reveal which emails have accounts.
let dummyHash: string | undefined;
export function dummyCheck(pw: string): Promise<boolean> {
  dummyHash ??= bcrypt.hashSync("not-a-real-password", 12);
  return bcrypt.compare(pw, dummyHash);
}
