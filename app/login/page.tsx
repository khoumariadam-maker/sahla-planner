"use client";

import { useFormState } from "react-dom";
import { Lock } from "lucide-react";
import { loginAction } from "@/app/actions";
import { SubmitButton } from "@/components/client";

export default function LoginPage() {
  const [state, action] = useFormState(loginAction, undefined);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4">
      <form action={action} className="w-full max-w-[360px] animate-fade-up space-y-6">
        <div className="flex flex-col items-center text-center">
          <span className="relative inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-ink text-2xl font-black text-white">
            S<span className="absolute right-2 top-2 h-[7px] w-[7px] rounded-full bg-brand" />
          </span>
          <h1 className="mt-4 text-2xl font-black tracking-[-0.03em]">Sahla Planner</h1>
          <p className="mt-1 text-sm text-muted">Plans, tasks and progress in one place</p>
        </div>
        <div className="space-y-3 rounded-2xl border border-line bg-paper p-5 shadow-soft">
          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus className="input pl-9" />
            </div>
          </div>
          {state?.error && <p className="animate-fade-in text-sm font-medium text-brand" role="alert">{state.error}</p>}
          <SubmitButton className="btn w-full py-2.5">Log in</SubmitButton>
        </div>
      </form>
    </main>
  );
}
