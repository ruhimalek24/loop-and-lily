import { LogOut, Store } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";
import { Button, ButtonLink } from "@/components/ui/Button";

export default function AdminHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cocoa/15 pb-6">
      <div>
        <p className="eyebrow">
          <Link href="/admin/products" className="hover:text-charcoal">
            Studio admin
          </Link>
        </p>
        <h1 className="mt-2 font-display text-4xl font-medium text-charcoal md:text-5xl">{title}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {action}
        <ButtonLink href="/shop" variant="ghost" size="sm" icon={<Store size={14} />}>
          View shop
        </ButtonLink>
        <form action={logoutAction}>
          <Button type="submit" variant="ghost" size="sm" icon={<LogOut size={14} />}>
            Log out
          </Button>
        </form>
      </div>
    </div>
  );
}
