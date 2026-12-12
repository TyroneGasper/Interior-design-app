import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

// Liveness + database check for Render and for us. Reveals no secrets.
export async function GET() {
  try {
    const row = await getDb().selectFrom("app_meta").select("value").where("key", "=", "schema_version").executeTakeFirst();
    return Response.json({ ok: true, db: "up", schemaVersion: row?.value ?? null });
  } catch {
    return Response.json({ ok: false, db: "down" }, { status: 503 });
  }
}
