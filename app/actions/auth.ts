"use server";
// Sign in / sign out server actions for staff.
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

export type LoginState = { error: string | null; username: string };

// Only our own staff areas are allowed as a "go back to" target, so a crafted
// link like /login?from=https://evil.example can't bounce users off-site.
const SAFE_FROM = /^\/(coordinator|depot)(\/[a-z-]*)?$/;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const from = String(formData.get("from") ?? "");

  if (!username || !password) return { error: "Enter your username and password.", username };

  try {
    // On success signIn() redirects (it throws Next's redirect signal, which we
    // must let through). "/login" then forwards to the user's own area.
    await signIn("credentials", { username, password, redirectTo: SAFE_FROM.test(from) ? from : "/login" });
    return { error: null, username };
  } catch (err) {
    // Same message for an unknown user and a wrong password.
    if (err instanceof AuthError) return { error: "Invalid username or password.", username };
    throw err; // the success redirect
  }
}

export async function logout(): Promise<void> {
  await signOut({ redirectTo: "/login?signedOut=1" });
}
