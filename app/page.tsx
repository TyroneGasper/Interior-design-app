import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { Shell, buttonClass } from "./ui";

export const dynamic = "force-dynamic";

const STYLES = ["Scandinavian", "Nordic", "Japandi", "Mid-century modern", "Industrial", "Boho", "Coastal", "Modern farmhouse", "Craftsman", "Urban contemporary"];

export default async function Home() {
  const user = await getCurrentUser();
  return (
    <Shell
      right={
        user ? (
          <Link href="/studio" className="text-sm underline">My photos</Link>
        ) : (
          <Link href="/login" className="text-sm underline">Sign in</Link>
        )
      }
    >
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">Early access</p>
        <h1 className="mt-2 text-4xl font-bold">Redesign your room or home in your own style</h1>
        <p className="mt-4 text-lg text-muted">
          Upload a photo of a room or the outside of your house, blend the styles you love, and shop the pieces you see.
        </p>
        <p className="mt-8">
          <Link href={user ? "/studio" : "/signup"} className={buttonClass}>
            {user ? "Go to my photos" : "Get started free"}
          </Link>
        </p>
        <h2 className="mt-12 text-xl font-semibold">Mix styles like</h2>
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Example styles">
          {STYLES.map((s) => (
            <li key={s} className="rounded-full border border-border bg-surface px-3 py-1 text-sm">{s}</li>
          ))}
        </ul>
      </main>
    </Shell>
  );
}
