import { Suspense } from "react";
import CustomerAuthForm from "./CustomerAuthForm";
import { safeNextPath } from "@/server/customers/session";

interface AuthPageProps {
  mode: "login" | "register";
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Shared layout of /account/login and /account/register. */
export default function AuthPage({ mode, searchParams }: AuthPageProps) {
  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto max-w-md rounded-[2rem] bg-white/80 p-8 shadow-soft">
        <p className="eyebrow">Your account</p>
        <h1 className="mt-3 font-display text-4xl font-medium text-charcoal">{mode === "login" ? "Log in" : "Create an account"}</h1>
        <p className="mt-3 text-sm text-cocoa">
          {mode === "login"
            ? "Log in to check out and see your orders. Your cart stays saved in this browser."
            : "An account lets you place orders and see your order history."}
        </p>
        {/* The ?next= value is only known per request, so the form waits for it inside <Suspense>. */}
        <Suspense fallback={<div className="skeleton mt-8 h-64 rounded-2xl!" />}>
          <FormWithNext mode={mode} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function FormWithNext({ mode, searchParams }: AuthPageProps) {
  const { next } = await searchParams;
  return <CustomerAuthForm mode={mode} next={safeNextPath(Array.isArray(next) ? next[0] : next)} />;
}
