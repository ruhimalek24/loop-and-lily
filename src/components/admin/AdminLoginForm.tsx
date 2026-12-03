"use client";

import { LogIn } from "lucide-react";
import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";

const initialState: LoginState = {};

export default function AdminLoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="mt-8 space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-charcoal">Password</span>
        <input
          type="password"
          name="password"
          required
          autoComplete="current-password"
          maxLength={200}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined}
          className="input-field mt-2"
        />
      </label>
      {state.error && (
        <p id="login-error" role="alert" className="text-sm text-rose-deep">
          {state.error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending} icon={<LogIn size={16} />}>
        {pending ? "Checking…" : "Log in"}
      </Button>
    </form>
  );
}
