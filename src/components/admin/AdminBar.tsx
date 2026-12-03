import { Settings2 } from "lucide-react";
import Link from "next/link";
import { isAdmin } from "@/server/auth/admin";

/**
 * Server Component: a thin bar at the top of every page, shown ONLY when the admin cookie is valid.
 * Shoppers (and logged-in customers) get nothing: the admin area stays hidden from them.
 */
export default async function AdminBar() {
  if (!(await isAdmin())) return null;
  return (
    <div className="bg-sage-deep text-cream">
      <div className="container-page flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs">
        <span className="flex items-center gap-1.5">
          <Settings2 size={14} aria-hidden="true" /> You are logged in as the studio admin.
        </span>
        <span className="flex gap-4">
          <Link href="/admin/products" className="font-medium underline underline-offset-4 hover:text-white">
            Admin · Manage products
          </Link>
          <Link href="/admin/products/new" className="underline underline-offset-4 hover:text-white">
            Add product
          </Link>
        </span>
      </div>
    </div>
  );
}
