"use client";
// Staff sign-in form. Typed props via an interface.
import { useActionState } from "react";
import { login, type LoginState } from "@/app/actions/auth";

interface LoginFormProps {
  from: string; // the staff page to return to after signing in ("" = the user's own area)
}

export default function LoginForm({ from }: LoginFormProps) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, { error: null, username: "" });

  return (
    <form action={formAction} className="form form--narrow">
      <input type="hidden" name="from" value={from} />
      {state.error && (
        <p id="login-error" className="form__summary" role="alert">
          {state.error}
        </p>
      )}
      <div className="field">
        <label htmlFor="username">Username</label>
        {/* key resets the input to the last typed username after a failed attempt (React resets forms after actions) */}
        <input
          key={state.username}
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={50}
          defaultValue={state.username}
          aria-describedby={state.error ? "login-error" : undefined}
        />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={200}
          aria-describedby={state.error ? "login-error" : undefined}
        />
      </div>
      <button type="submit" className="button" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
