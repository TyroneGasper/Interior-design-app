// Applies db/schema.sql (idempotent). Runs during the Render build.
import { readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("db-setup: DATABASE_URL not set, skipping.");
  process.exit(0);
}
const sql = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(sql);
  console.log("db-setup: schema applied.");
} finally {
  await client.end();
}
