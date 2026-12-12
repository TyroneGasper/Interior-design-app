import "server-only";
import { Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";
import type { Database } from "./db-types";

declare global {
  var __app2Db: Kysely<Database> | undefined;
}

// Created on first use, so `next build` works without DATABASE_URL.
// One pool, reused across hot reloads in development.
export function getDb(): Kysely<Database> {
  if (!globalThis.__app2Db) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    globalThis.__app2Db = new Kysely<Database>({
      dialect: new PostgresDialect({ pool: new Pool({ connectionString }) }),
    });
  }
  return globalThis.__app2Db;
}
