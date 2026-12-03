import { Suspense } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import ProductForm from "@/components/admin/ProductForm";
import { getAllCategories } from "@/lib/catalog";
import { requireAdmin } from "@/server/auth/admin";

export default function NewProductPage() {
  return (
    <>
      <AdminHeader title="New product" />
      <Suspense fallback={<div className="skeleton mt-8 h-[40rem] rounded-[1.75rem]!" />}>
        <NewProductForm />
      </Suspense>
    </>
  );
}

async function NewProductForm() {
  await requireAdmin();
  const categories = (await getAllCategories()).map(({ slug, name }) => ({ slug, name }));
  return <ProductForm categories={categories} />;
}
