import type { Metadata } from "next";
import { deletePhoto, signOut, uploadPhoto } from "@/lib/actions";
import { getDb } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getStorage } from "@/lib/storage";
import { Alert, Shell, buttonClass } from "../ui";

export const metadata: Metadata = { title: "My photos" };

const ERRORS: Record<string, string> = {
  nofile: "Choose a photo to upload.",
  storage: "Photo upload isn't switched on yet on this server.",
  notfound: "That photo wasn't found.",
  toolarge: "That photo is over 15 MB. Try a smaller one.",
  unreadable: "That file isn't a photo we can read. Use a JPG, PNG or WebP.",
};

export default async function StudioPage({ searchParams }: PageProps<"/studio">) {
  const user = await requireUser();
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;
  const photos = await getDb()
    .selectFrom("photos")
    .select(["id", "kind", "width", "height", "created_at"])
    .where("user_id", "=", user.id)
    .orderBy("created_at", "desc")
    .execute();
  const uploadsOn = getStorage() !== null;

  return (
    <Shell
      right={
        <form action={signOut} className="flex items-center gap-3 text-sm">
          <span className="text-muted">{user.displayName}</span>
          <button type="submit" className="underline">Sign out</button>
        </form>
      }
    >
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <h1 className="text-3xl font-bold">My photos</h1>
        <p className="mt-2 text-muted">Upload a room or the outside of a house. Redesigns arrive in the next update.</p>
        {error && <Alert kind="error">{error}</Alert>}
        {sp.uploaded === "1" && !error && <Alert kind="ok">Photo uploaded. Location and camera details were removed.</Alert>}
        {sp.deleted === "1" && !error && <Alert kind="ok">Photo deleted.</Alert>}

        <section aria-labelledby="upload-heading" className="mt-8 rounded border border-border bg-surface p-5">
          <h2 id="upload-heading" className="text-xl font-semibold">Upload a photo</h2>
          {uploadsOn ? (
            <form action={uploadPhoto} className="mt-4 space-y-4">
              <fieldset>
                <legend className="font-medium">What is it?</legend>
                <div className="mt-2 flex gap-6">
                  <label className="flex items-center gap-2">
                    <input type="radio" name="kind" value="room" defaultChecked /> A room
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="radio" name="kind" value="exterior" /> Outside of a house
                  </label>
                </div>
              </fieldset>
              <label className="block">
                Photo <span className="text-sm text-muted">(JPG, PNG or WebP, up to 15 MB)</span>
                <input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" required className="mt-1 block" />
              </label>
              <button type="submit" className={buttonClass}>Upload</button>
            </form>
          ) : (
            <p className="mt-3">{ERRORS.storage}</p>
          )}
        </section>

        <section aria-labelledby="photos-heading" className="mt-10">
          <h2 id="photos-heading" className="text-xl font-semibold">Your uploads ({photos.length})</h2>
          {photos.length === 0 ? (
            <p className="mt-3 text-muted">No photos yet.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((p) => {
                const label = `${p.kind === "room" ? "Room" : "House exterior"} photo uploaded ${p.created_at.toLocaleDateString("en-US", { dateStyle: "medium" })}`;
                return (
                  <li key={p.id} className="overflow-hidden rounded border border-border bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element -- private, owner-only image route */}
                    <img src={`/api/photos/${p.id}`} alt={label} width={p.width} height={p.height} className="h-auto w-full" loading="lazy" />
                    <div className="flex items-center justify-between px-3 py-2 text-sm">
                      <span>{p.kind === "room" ? "Room" : "House exterior"}</span>
                      <form action={deletePhoto}>
                        <input type="hidden" name="id" value={p.id} />
                        <button type="submit" className="underline" aria-label={`Delete ${label}`}>Delete</button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </Shell>
  );
}
