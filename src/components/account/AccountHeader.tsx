import { LogOut } from "lucide-react";
import Link from "next/link";
import { customerLogoutAction } from "@/app/account/actions";
import { Button } from "@/components/ui/Button";
import type { PublicCustomer } from "@/server/customers/service";

export default function AccountHeader({ customer, title }: { customer: PublicCustomer; title: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cocoa/15 pb-6">
      <div>
        <p className="eyebrow">
          <Link href="/account/orders" className="hover:text-charcoal">
            Hello, {customer.name}
          </Link>
        </p>
        <h1 className="mt-2 font-display text-4xl font-medium text-charcoal md:text-5xl">{title}</h1>
      </div>
      <form action={customerLogoutAction}>
        <Button type="submit" variant="ghost" size="sm" icon={<LogOut size={14} />}>
          Log out
        </Button>
      </form>
    </div>
  );
}
