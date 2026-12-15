// Shared bits of page chrome.
import Link from "next/link";

export function Shell({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <Link href="/" className="font-bold">APP2</Link>
          <nav aria-label="Account">{right}</nav>
        </div>
      </header>
      {children}
    </>
  );
}

export function Alert({ kind, children }: { kind: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`mt-4 rounded border px-3 py-2 text-sm ${kind === "error" ? "border-[#9b2c2c] text-[#9b2c2c]" : "border-[#276749] text-[#276749]"}`}
    >
      {children}
    </p>
  );
}

export const inputClass = "mt-1 block w-full rounded border border-[#8a8178] bg-surface px-3 py-2";
export const buttonClass = "rounded bg-accent px-4 py-2 font-semibold text-accent-foreground hover:opacity-90";
