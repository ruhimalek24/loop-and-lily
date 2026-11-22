import { SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

/* Shown when products/[slug]/page.tsx calls notFound() for an unknown product slug. */
export default function ProductNotFound() {
  return (
    <div className="container-page py-20">
      <EmptyState
        icon={SearchX}
        title="We couldn't find that piece"
        description="It may have sold out for good, or the link may be mistyped. There's plenty more to love in the shop."
        action={
          <>
            <ButtonLink href="/shop">Browse the shop</ButtonLink>
            <ButtonLink href="/" variant="outline">
              Back home
            </ButtonLink>
          </>
        }
      />
    </div>
  );
}
