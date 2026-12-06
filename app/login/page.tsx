"use client";

import { useFormState } from "react-dom";
import { Lock } from "lucide-react";
import { loginAction } from "@/app/actions";
import { SubmitButton } from "@/components/client";

export default function LoginPage() {
  const [state, action] = useFormState(loginAction, undefined);
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-4">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand/30 blur-3xl animate-fade-in" />
      <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <form action={action} className="relative w-full max-w-sm space-y-5 rounded-3xl bg-paper p-7 shadow-lift animate-scale-in">
        <div className="flex items-center gap-3">
          <span className="relative inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-xl font-black text-white">
            S<span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand" />
          </span>
          <div>
            <h1 className="text-xl font-black leading-tight">Sahla Planner</h1>
            <p className="text-xs text-muted">Plans, tasks and progress in one place</p>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus className="input pl-9" />
          </div>
        </div>
        {state?.error && <p className="animate-fade-in rounded-xl bg-brand/10 px-3 py-2 text-sm font-medium text-brand">{state.error}</p>}
        <SubmitButton className="btn w-full py-2.5">Log in</SubmitButton>
      </form>
    </main>
  );
}
