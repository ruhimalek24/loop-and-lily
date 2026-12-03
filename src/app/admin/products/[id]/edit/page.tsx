import { notFound } from "next/navigation";
import { Suspense } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import ProductForm from "@/components/admin/ProductForm";
import { getAllCategories } from "@/lib/catalog";
import { requireAdmin } from "@/server/auth/admin";
import { getProductById } from "@/server/products/service";

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]/edit">) {
  return (
    <>
      <AdminHeader title="Edit product" />
      <Suspense fallback={<div className="skeleton mt-8 h-[40rem] rounded-[1.75rem]!" />}>
        <EditProductForm params={params} />
      </Suspense>
    </>
  );
}

async function EditProductForm({ params }: Pick<PageProps<"/admin/products/[id]/edit">, "params">) {
  await requireAdmin();
  const { id } = await params;
  const [product, categories] = await Promise.all([getProductById(id), getAllCategories()]);
  if (!product) notFound();
  return <ProductForm product={product} categories={categories.map(({ slug, name }) => ({ slug, name }))} />;
}
