const STYLES = ["Scandinavian", "Nordic", "Japandi", "Mid-century modern", "Industrial", "Boho", "Coastal", "Urban contemporary"];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-wide text-accent">Coming soon</p>
      <h1 className="mt-2 text-4xl font-bold">Redesign your room in your own style</h1>
      <p className="mt-4 text-lg text-muted">
        Upload a photo of a room, blend the styles you love, and shop the pieces you see.
      </p>
      <h2 className="mt-10 text-xl font-semibold">Mix styles like</h2>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Example styles">
        {STYLES.map((s) => (
          <li key={s} className="rounded-full border border-border bg-surface px-3 py-1 text-sm">
            {s}
          </li>
        ))}
      </ul>
    </main>
  );
}
