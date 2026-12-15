// Small helpers for reading configuration. No "server-only": scripts use it too.
export function isDevOrTest(env: NodeJS.ProcessEnv = process.env): boolean {
  const v = (env.APP_ENV ?? "").trim().toLowerCase();
  return v === "development" || v === "test";
}
