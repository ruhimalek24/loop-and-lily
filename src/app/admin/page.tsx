import { redirect } from "next/navigation";

/* /admin has no page of its own: go straight to the product list. */
export default function AdminIndexPage() {
  redirect("/admin/products");
}
