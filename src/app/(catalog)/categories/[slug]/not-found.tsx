import Link from "next/link";
import { Shapes } from "lucide-react";
import EmptyState from "@/components/ui/EmptyState";
import { getAllCategories } from "@/lib/catalog";

/* Shown when categories/[slug]/page.tsx calls notFound() for an unknown category. */
export default async function CategoryNotFound() {
  const categories = await getAllCategories();

  return (
    <div className="container-page py-20">
      <EmptyState
        icon={Shapes}
        title="That category doesn't exist"
        description="We don't have a collection at that address. Here are the ones we do make:"
        action={categories.map((category) => (
          <Link
            key={category.slug}
            href={`/categories/${category.slug}`}
            className="rounded-full border border-cocoa/20 px-4 py-2 text-sm text-cocoa transition hover:border-charcoal hover:text-charcoal"
          >
            {category.name}
          </Link>
        ))}
      />
    </div>
  );
}
