import type { Metadata } from "next";
import AuthPage from "@/components/account/AuthPage";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function CustomerRegisterPage({ searchParams }: PageProps<"/account/register">) {
  return <AuthPage mode="register" searchParams={searchParams} />;
}
