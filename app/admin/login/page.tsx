import { redirect } from "next/navigation";

import { currentAdmin } from "@/lib/server/auth/dal";

import LoginForm from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentAdmin()) redirect("/admin");
  return (
    <main className="container-page flex min-h-svh flex-col justify-center py-16">
      <div className="mx-auto w-full max-w-sm">
        <p className="route text-sm text-accent">~/admin</p>
        <h1 className="type-h3 mt-3">Sign in</h1>
        <p className="mt-2 text-sm text-muted">Analytics for this site. Owner only.</p>
        <LoginForm />
      </div>
    </main>
  );
}
