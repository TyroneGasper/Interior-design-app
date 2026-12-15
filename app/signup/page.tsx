import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signUp } from "@/lib/actions";
import { getCurrentUser } from "@/lib/session";
import { Alert, Shell, buttonClass, inputClass } from "../ui";

export const metadata: Metadata = { title: "Create your account" };

const ERRORS: Record<string, string> = {
  name: "Enter your name.",
  email: "Enter a valid email address.",
  password: "Use a password of 10 to 72 characters.",
  taken: "An account with that email already exists. Try signing in.",
};

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  if (await getCurrentUser()) redirect("/studio");
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  return (
    <Shell>
      <main className="mx-auto w-full max-w-md flex-1 px-6 py-12">
        <h1 className="text-3xl font-bold">Create your account</h1>
        <p className="mt-2 text-muted">Free to start: your first 3 redesigns are on us.</p>
        {message && <Alert kind="error">{message}</Alert>}
        <form action={signUp} className="mt-6 space-y-4">
          <label className="block">
            Your name
            <input name="name" required autoComplete="name" maxLength={80} className={inputClass} />
          </label>
          <label className="block">
            Email
            <input name="email" type="email" required autoComplete="email" className={inputClass} />
          </label>
          <label className="block">
            Password <span className="text-sm text-muted">(at least 10 characters)</span>
            <input name="password" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className={inputClass} />
          </label>
          <button type="submit" className={buttonClass}>Create account</button>
        </form>
        <p className="mt-6 text-sm">
          Already have an account? <Link href="/login" className="text-accent underline">Sign in</Link>
        </p>
      </main>
    </Shell>
  );
}
