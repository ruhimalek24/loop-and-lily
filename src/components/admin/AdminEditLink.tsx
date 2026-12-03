import { Pencil } from "lucide-react";
import Link from "next/link";
import { isAdmin } from "@/server/auth/admin";

/** "Edit this product" on the product page, for a logged-in admin only. */
export default async function AdminEditLink({ productId }: { productId: string }) {
  if (!(await isAdmin())) return null;
  return (
    <Link
      href={`/admin/products/${productId}/edit`}
      className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1.5 text-xs font-medium text-charcoal hover:bg-sage/40"
    >
      <Pencil size={13} aria-hidden="true" /> Edit this product (admin)
    </Link>
  );
}
