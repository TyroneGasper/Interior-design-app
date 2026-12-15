import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/lib/actions";
import { getCurrentUser } from "@/lib/session";
import { Alert, Shell, buttonClass, inputClass } from "../ui";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  invalid: "That email and password don't match.",
  throttled: "Too many tries. Wait 15 minutes, then try again.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/studio");
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  return (
    <Shell>
      <main className="mx-auto w-full max-w-md flex-1 px-6 py-12">
        <h1 className="text-3xl font-bold">Sign in</h1>
        {message && <Alert kind="error">{message}</Alert>}
        <form action={signIn} className="mt-6 space-y-4">
          <label className="block">
            Email
            <input name="email" type="email" required autoComplete="email" className={inputClass} />
          </label>
          <label className="block">
            Password
            <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
          </label>
          <button type="submit" className={buttonClass}>Sign in</button>
        </form>
        <p className="mt-6 text-sm">
          New here? <Link href="/signup" className="text-accent underline">Create an account</Link>
        </p>
      </main>
    </Shell>
  );
}
