import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import DeleteProductButton from "@/components/admin/DeleteProductButton";
import { ButtonLink } from "@/components/ui/Button";
import { getAllCategories } from "@/lib/catalog";
import { parseProductQuery } from "@/lib/catalog-options";
import { availabilityInfo, formatPrice, pluralize } from "@/lib/format";
import { requireAdmin } from "@/server/auth/admin";
import { findProducts } from "@/server/products/service";

/*
 * /admin/products: every product straight from the database (not cached, so the admin always sees the
 * latest data), with the same search and category filter as the shop. The filter form is a plain GET form.
 */
export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <>
      <AdminHeader
        title="Products"
        action={
          <ButtonLink href="/admin/products/new" size="sm" icon={<Plus size={14} />}>
            New product
          </ButtonLink>
        }
      />
      <Suspense fallback={<div className="skeleton mt-8 h-96 rounded-[1.75rem]!" />}>
        <ProductTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function ProductTable({ searchParams }: Pick<PageProps<"/admin/products">, "searchParams">) {
  await requireAdmin();
  const params = await searchParams;
  const query = parseProductQuery({ q: params.q, category: params.category, sort: "featured" });
  const [categories, products] = await Promise.all([getAllCategories(), findProducts(query)]);

  const saved = first(params.saved);
  const deleted = first(params.deleted);
  const notice = saved
    ? `Saved “${saved}”. The shop shows the change now.`
    : deleted
      ? `Deleted “${deleted}”.`
      : first(params.missing)
        ? "That product no longer exists."
        : null;

  return (
    <div className="mt-8 space-y-6">
      {notice && (
        <p role="status" className="rounded-2xl bg-sage-soft/80 px-5 py-3 text-sm text-charcoal">
          {notice}
        </p>
      )}

      <form className="flex flex-col gap-3 rounded-[1.75rem] bg-white/70 p-4 shadow-soft md:flex-row" role="search">
        <label className="flex-1">
          <span className="sr-only">Search products</span>
          <input type="search" name="q" defaultValue={query.search} placeholder="Search by name, description or category" className="input-field" />
        </label>
        <label className="md:w-56">
          <span className="sr-only">Category</span>
          <select name="category" defaultValue={query.category} className="input-field">
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-full bg-charcoal px-6 py-3 text-sm text-cream">
          Filter
        </button>
      </form>

      <p className="text-sm text-cocoa">{pluralize(products.length, "product")}</p>

      <div className="overflow-x-auto rounded-[1.75rem] bg-white/80 shadow-soft">
        <table className="w-full min-w-[50rem] text-left text-sm">
          <thead className="border-b border-cocoa/15 text-xs tracking-[0.12em] text-cocoa uppercase">
            <tr>
              <th className="px-5 py-4 font-medium">Product</th>
              <th className="px-5 py-4 font-medium">Category</th>
              <th className="px-5 py-4 font-medium">Price</th>
              <th className="px-5 py-4 font-medium">Stock</th>
              <th className="px-5 py-4 font-medium">Availability</th>
              <th className="px-5 py-4 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cocoa/10">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="px-5 py-4">
                  <Link href={`/products/${product.slug}`} className="font-medium text-charcoal hover:underline">
                    {product.name}
                  </Link>
                  <p className="text-xs text-cocoa/80">
                    {product.slug}
                    {product.featured && " · featured"}
                  </p>
                </td>
                <td className="px-5 py-4 text-cocoa">{product.categoryName}</td>
                <td className="px-5 py-4 whitespace-nowrap text-charcoal">{formatPrice(product.price)}</td>
                <td className={`px-5 py-4 font-medium ${product.stock === 0 ? "text-rose-deep" : "text-charcoal"}`}>
                  {product.stock === 0 ? "0 · sold out" : product.stock}
                </td>
                {/* The admin's own label; shoppers see "Sold out" while stock is 0. */}
                <td className="px-5 py-4 text-cocoa">{availabilityInfo[product.availabilitySetting].label}</td>
                <td className="px-5 py-4">
                  <div className="flex items-center justify-end gap-4">
                    <Link href={`/admin/products/${product.id}/edit`} className="text-sm text-charcoal hover:underline">
                      Edit<span className="sr-only"> {product.name}</span>
                    </Link>
                    <DeleteProductButton id={product.id} name={product.name} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && <p className="px-5 py-10 text-center text-cocoa">No products match this filter.</p>}
      </div>
    </div>
  );
}
