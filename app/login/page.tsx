"use client";

import { useFormState } from "react-dom";
import { loginAction } from "@/app/actions";
import { SubmitButton } from "@/components/client";

export default function LoginPage() {
  const [state, action] = useFormState(loginAction, undefined);
  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-4">
      <form action={action} className="card w-full max-w-sm space-y-4 p-6">
        <div className="flex items-center gap-2">
          <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg bg-ink font-black text-white">
            S<span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-brand" />
          </span>
          <h1 className="text-xl font-black">Sahla Planner</h1>
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus className="input" />
        </div>
        {state?.error && <p className="text-sm font-medium text-brand">{state.error}</p>}
        <SubmitButton className="btn w-full">Log in</SubmitButton>
      </form>
    </main>
  );
}
