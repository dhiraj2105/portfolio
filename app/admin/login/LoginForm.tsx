"use client";

import { useActionState } from "react";

import { login, type LoginState } from "../actions";

const field =
  "mt-2 block w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-[15px] text-fg outline-none transition-colors placeholder:text-dim focus:border-accent/60";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);
  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <label className="block text-sm text-muted">
        Email
        <input
          // Re-mount after a failed attempt so the email stays filled in.
          key={state?.email ?? ""}
          defaultValue={state?.email}
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          className={field}
        />
      </label>
      <label className="block text-sm text-muted">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
          className={field}
        />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-fg">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-fg px-5 py-2.5 text-[15px] font-medium text-canvas transition-opacity disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
