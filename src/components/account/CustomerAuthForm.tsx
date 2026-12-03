"use client";
// Client Component: customer login / registration form (Server Actions through useActionState).

import { LogIn, UserPlus } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { customerLoginAction, registerAction, type AccountFormState } from "@/app/account/actions";
import { Button } from "@/components/ui/Button";

interface CustomerAuthFormProps {
  mode: "login" | "register";
  /** Where to continue after success (checked again on the server). */
  next: string;
}

const initialState: AccountFormState = {};

export default function CustomerAuthForm({ mode, next }: CustomerAuthFormProps) {
  const [state, formAction, pending] = useActionState(mode === "login" ? customerLoginAction : registerAction, initialState);
  const errors = state.fieldErrors ?? {};
  const other = mode === "login" ? "register" : "login";

  const field = (name: "name" | "email" | "password", label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className="block">
      <span className="text-sm font-medium text-charcoal">{label}</span>
      <input
        name={name}
        required
        defaultValue={name === "password" ? undefined : state.values?.[name]}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        className="input-field mt-2"
        {...props}
      />
      {errors[name] && (
        <span id={`${name}-error`} className="mt-1.5 block text-sm text-rose-deep">
          {errors[name].join(". ")}
        </span>
      )}
    </label>
  );

  return (
    <form action={formAction} className="mt-8 space-y-4">
      <input type="hidden" name="next" value={next} />
      {mode === "register" && field("name", "Name", { autoComplete: "name", maxLength: 80 })}
      {field("email", "Email", { type: "email", autoComplete: "email", maxLength: 254 })}
      {field("password", "Password", {
        type: "password",
        autoComplete: mode === "login" ? "current-password" : "new-password",
        minLength: mode === "register" ? 10 : undefined,
        maxLength: 128,
      })}
      {state.error && (
        <p role="alert" className="text-sm text-rose-deep">
          {state.error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending} icon={mode === "login" ? <LogIn size={16} /> : <UserPlus size={16} />}>
        {pending ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
      </Button>
      <p className="text-center text-sm text-cocoa">
        {mode === "login" ? "New to Loop & Lily? " : "Already have an account? "}
        <Link href={`/account/${other}?next=${encodeURIComponent(next)}`} className="font-medium text-charcoal underline underline-offset-4">
          {mode === "login" ? "Create an account" : "Log in"}
        </Link>
      </p>
    </form>
  );
}
