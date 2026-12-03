import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function CustomerLoginPage({ searchParams }: PageProps<"/account/login">) {
  return <AuthPage mode="login" searchParams={searchParams} />;
}
