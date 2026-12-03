import type { Metadata } from "next";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = { title: "Admin login" };

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-md rounded-[2rem] bg-white/80 p-8 shadow-soft">
      <p className="eyebrow">Studio admin</p>
      <h1 className="mt-3 font-display text-4xl font-medium text-charcoal">Log in</h1>
      <p className="mt-3 text-sm text-cocoa">Enter the admin password from this project&rsquo;s <code>.env</code> file.</p>
      <AdminLoginForm />
    </div>
  );
}
