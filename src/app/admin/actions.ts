"use server";
/*
 * Admin SERVER ACTIONS. Each one runs on the server as a POST request.
 * - Next.js already rejects Server Action calls from other websites (Origin vs Host check).
 * - Every action that changes data calls requireAdmin() itself: never rely on Proxy alone.
 * - After a change, updateTag("products") expires the cached catalogue, so the shop shows it at once.
 */
import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readImageUpload } from "@/lib/product-image-upload";
import { readProductForm, type ProductFormState } from "@/lib/product-form";
import { requireAdmin } from "@/server/auth/admin";
import { ADMIN_COOKIE, adminCookieOptions, checkAdminPassword, createAdminToken, readAdminConfig } from "@/server/auth/admin-session";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from "@/server/auth/rate-limit";
import { createProduct, deleteProduct, ProductServiceError, updateProduct } from "@/server/products/service";

/* ---------- Login / logout ---------- */

export interface LoginState {
  error?: string;
}

export async function loginAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const config = readAdminConfig();
  if (!config) return { error: "Admin login is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET in .env." };

  const key = "admin-login"; // global on purpose, see rate-limit.ts
  if (isLoginBlocked(key)) return { error: "Too many failed attempts. Try again in 15 minutes." };

  // Count the attempt BEFORE checking, so parallel requests can't slip past the limit; undo it on success.
  recordLoginFailure(key);
  if (!checkAdminPassword(formData.get("password"), config)) return { error: "Wrong password." };

  clearLoginFailures(key);
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, createAdminToken(config), adminCookieOptions);
  redirect("/admin/products");
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

/* ---------- Products ---------- */

/** Create (productId = null) or update. Bound with .bind(null, id) by the form, so the id isn't a form field. */
export async function saveProductAction(productId: string | null, previous: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await requireAdmin();

  const { input, values } = readProductForm(formData, { includeSlug: productId === null });
  const fail = (message: string, fieldErrors?: Record<string, string[]>): ProductFormState => ({
    status: "error",
    message,
    fieldErrors,
    values,
    attempt: previous.attempt + 1,
  });

  // The photo is only used when "Upload photo" is selected (file inputs can't be re-filled after an error).
  const wantsPhoto = formData.get("imageSource") === "photo";
  const image = wantsPhoto ? await readImageUpload(formData.get("photo")) : ({ ok: true, upload: null } as const);
  if (!image.ok) return fail("Please fix the highlighted fields.", { photo: [image.error] });
  if (wantsPhoto && productId === null && !image.upload) return fail("Please fix the highlighted fields.", { photo: ["Choose a photo to upload"] });

  let slug: string;
  try {
    const product = productId === null ? await createProduct(input, image.upload) : await updateProduct(productId, input, image.upload);
    slug = product.slug;
  } catch (error) {
    if (!(error instanceof ProductServiceError)) throw error;
    return fail(error.message, error.fieldErrors);
  }

  updateTag("products");
  // redirect() works by throwing, so it stays outside the try/catch above.
  redirect(`/admin/products?saved=${encodeURIComponent(slug)}`);
}

export async function deleteProductAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const id = formData.get("id");
  if (typeof id !== "string") redirect("/admin/products");

  let deleted: string;
  try {
    deleted = await deleteProduct(id);
  } catch (error) {
    if (error instanceof ProductServiceError && error.status === 404) redirect("/admin/products?missing=1");
    throw error;
  }

  updateTag("products");
  redirect(`/admin/products?deleted=${encodeURIComponent(deleted)}`);
}
