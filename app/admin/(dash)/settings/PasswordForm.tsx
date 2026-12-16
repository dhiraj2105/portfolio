"use client";

import { useActionState } from "react";

import { changePassword, type PasswordState } from "@/app/admin/actions";

const field =
  "mt-1 block w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-fg outline-none transition-colors focus:border-accent/60";

export default function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, undefined);
  return (
    <form action={action} className="max-w-sm space-y-4">
      <label className="block text-sm text-muted">
        Current password
        <input name="current" type="password" autoComplete="current-password" required maxLength={128} className={field} />
      </label>
      <label className="block text-sm text-muted">
        New password
        <input name="next" type="password" autoComplete="new-password" required minLength={15} maxLength={128} className={field} aria-describedby="pw-rule" />
      </label>
      <label className="block text-sm text-muted">
        New password again
        <input name="confirm" type="password" autoComplete="new-password" required minLength={15} maxLength={128} className={field} />
      </label>
      <p id="pw-rule" className="text-xs text-dim">
        15 to 128 characters, not containing your email. A long passphrase from a password manager is best.
      </p>
      <p aria-live="polite" className={`text-sm ${state?.error ? "text-fg" : "text-accent"}`}>
        {state?.error ?? state?.ok ?? ""}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="rounded-full border border-line px-4 py-2 text-sm text-fg transition-colors hover:border-accent/60 disabled:opacity-50"
      >
        {pending ? "Changing…" : "Change password"}
      </button>
    </form>
  );
}
