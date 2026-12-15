import "server-only";
import { headers } from "next/headers";

// Client IP for throttling. Render's proxy appends the connecting address to
// X-Forwarded-For; TRUSTED_PROXY_HOPS says how many entries from the right are
// ours. Anything further left was written by the client and is ignored.
export async function clientIp(): Promise<string> {
  const h = await headers();
  const hops = Number.parseInt(process.env.TRUSTED_PROXY_HOPS ?? "0", 10);
  const xff = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (hops > 0 && xff.length >= hops) return xff[xff.length - hops];
  return "unknown";
}
