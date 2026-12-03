import { redirect } from "next/navigation";

/* /account has no page of its own: the account area starts with the order history. */
export default function AccountIndexPage() {
  redirect("/account/orders");
}
