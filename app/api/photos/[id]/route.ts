import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getStorage } from "@/lib/storage";

export const dynamic = "force-dynamic";

// Serves a photo to its owner only. Anyone else (or a signed-out visitor)
// gets 404, so photo ids reveal nothing.
export async function GET(_req: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const { id } = await ctx.params;
  const notFound = () => new Response("Not found", { status: 404 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return notFound();
  const user = await getCurrentUser();
  if (!user) return notFound();
  const row = await getDb()
    .selectFrom("photos")
    .select("storage_key")
    .where("id", "=", id)
    .where("user_id", "=", user.id)
    .executeTakeFirst();
  if (!row) return notFound();
  const bytes = await getStorage()?.get(row.storage_key);
  if (!bytes) return notFound();
  return new Response(Uint8Array.from(bytes), {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "private, max-age=3600",
      "content-security-policy": "default-src 'none'; sandbox",
      "x-content-type-options": "nosniff",
    },
  });
}
