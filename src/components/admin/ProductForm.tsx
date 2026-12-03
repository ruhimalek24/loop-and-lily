"use client";
/*
 * Create / edit form for one product. It submits to the saveProductAction Server Action, which validates
 * everything again on the server (the browser checks below only make typing errors visible sooner).
 * Image: either an uploaded photo (JPEG / PNG / WebP, max 2 MB, stored in PostgreSQL) or an illustration
 * picked from the store's motifs and yarn colours. Editing without choosing a new photo keeps the current one.
 */

import { AlertCircle, Save } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProductAction } from "@/app/admin/actions";
import ProductImage from "@/components/product/ProductImage";
import { Button } from "@/components/ui/Button";
import { backdrop, yarn } from "@/data/palettes";
import { ART_MOTIFS, AVAILABILITIES, PRODUCT_BADGES } from "@/lib/catalog-options";
import { availabilityInfo } from "@/lib/format";
import type { ProductFormState, ProductFormValues } from "@/lib/product-form";
import { IMAGE_ACCEPT, MAX_IMAGE_BYTES } from "@/lib/product-image-upload";
import { MAX_STOCK } from "@/lib/product-schema";
import type { Category, Product } from "@/types/product";

interface ProductFormProps {
  /** Missing → create a new product. */
  product?: Product;
  categories: Pick<Category, "slug" | "name">[];
}

const initialState: ProductFormState = { status: "idle", attempt: 0 };

const colourName = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

/** Starting values: what the admin typed last (after an error), else the saved product, else blanks. */
function defaultsFor(product: Product | undefined): ProductFormValues {
  if (!product) {
    // New products default to "Upload photo", so each one gets its own picture.
    return { availability: "in-stock", badges: [], stock: "0", imageSource: "photo", motif: "tote", yarn: yarn.rose, accent: yarn.cocoa, backdrop: backdrop.blush };
  }
  const image = product.image.kind === "illustration" ? product.image : null;
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    price: String(product.price),
    compareAtPrice: product.compareAtPrice === undefined ? "" : String(product.compareAtPrice),
    shortDescription: product.shortDescription,
    description: product.description,
    details: product.details.join("\n"),
    // The admin's own label (product.availability shows "sold-out" whenever stock is 0).
    availability: product.availabilitySetting,
    stock: String(product.stock),
    imageSource: product.image.kind,
    badges: product.badges,
    featured: product.featured ? "on" : "",
    makingHours: String(product.makingHours),
    motif: image?.motif ?? "tote",
    yarn: image?.palette.yarn ?? yarn.rose,
    accent: image?.palette.accent ?? yarn.cocoa,
    backdrop: image?.palette.backdrop ?? backdrop.blush,
  };
}

export default function ProductForm({ product, categories }: ProductFormProps) {
  const action = saveProductAction.bind(null, product?.id ?? null);
  const [state, formAction, pending] = useActionState(action, initialState);

  const values = state.values ?? defaultsFor(product);
  const value = (key: string) => {
    const current = values[key];
    return Array.isArray(current) ? (current[0] ?? "") : (current ?? "");
  };
  const list = (key: string) => {
    const current = values[key];
    return Array.isArray(current) ? current : current ? [current] : [];
  };
  const errors = state.fieldErrors ?? {};
  const errorProps = (key: string) =>
    errors[key] ? { "aria-invalid": true as const, "aria-describedby": `${key}-error` } : {};
  const fieldError = (name: string) =>
    errors[name] ? (
      <p id={`${name}-error`} className="mt-1.5 text-sm text-rose-deep">
        {errors[name].join(". ")}
      </p>
    ) : null;

  const label = "text-sm font-medium text-charcoal";
  const [imageSource, setImageSource] = useState(value("imageSource") || "photo");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const hasPhoto = product?.image.kind === "photo";

  return (
    // The key re-mounts the fields after a failed attempt, so they show the values that were submitted.
    <form key={state.attempt} action={formAction} noValidate className="mt-8 grid gap-6 rounded-[2rem] bg-white/80 p-6 shadow-soft md:grid-cols-2 md:p-8">
      {state.status === "error" && (
        <p role="alert" className="flex items-start gap-2 rounded-2xl bg-rose/15 px-4 py-3 text-sm text-charcoal md:col-span-2">
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-deep" aria-hidden="true" />
          <span>
            {state.message}
            {errors._form && ` ${errors._form.join(". ")}`}
            {errors.image && ` Image: ${errors.image.join(". ")}`}
            {errors.photo && ` Photo: ${errors.photo.join(". ")}`}
          </span>
        </p>
      )}

      <label className="block">
        <span className={label}>Name</span>
        <input name="name" required minLength={2} maxLength={120} defaultValue={value("name")} className="input-field mt-2" {...errorProps("name")} />
        {fieldError("name")}
      </label>

      <label className="block">
        <span className={label}>Slug (web address)</span>
        <input
          name="slug"
          defaultValue={value("slug")}
          disabled={product !== undefined}
          maxLength={80}
          placeholder="Created from the name if left empty"
          className="input-field mt-2 disabled:opacity-60"
          {...errorProps("slug")}
        />
        <span className="mt-1.5 block text-xs text-cocoa">
          {product ? "The slug can't change: carts, wishlists and shared links use it." : "Lowercase letters, numbers and hyphens."}
        </span>
        {fieldError("slug")}
      </label>

      <label className="block">
        <span className={label}>Category</span>
        <select name="category" required defaultValue={value("category")} className="input-field mt-2" {...errorProps("category")}>
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((category) => (
            <option key={category.slug} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
        {fieldError("category")}
      </label>

      <label className="block">
        <span className={label}>Availability</span>
        <select name="availability" defaultValue={value("availability")} className="input-field mt-2" {...errorProps("availability")}>
          {AVAILABILITIES.map((option) => (
            <option key={option} value={option}>
              {availabilityInfo[option].label}
            </option>
          ))}
        </select>
        {fieldError("availability")}
      </label>

      <label className="block">
        <span className={label}>Price (₹, whole rupees)</span>
        <input name="price" type="number" inputMode="numeric" min={1} step={1} required defaultValue={value("price")} className="input-field mt-2" {...errorProps("price")} />
        {fieldError("price")}
      </label>

      <label className="block">
        <span className={label}>Compare-at price (optional, must be higher)</span>
        <input name="compareAtPrice" type="number" inputMode="numeric" min={1} step={1} defaultValue={value("compareAtPrice")} className="input-field mt-2" {...errorProps("compareAtPrice")} />
        {fieldError("compareAtPrice")}
      </label>

      <label className="block md:col-span-2">
        <span className={label}>Short description (shown on cards and in search)</span>
        <input name="shortDescription" required minLength={10} maxLength={200} defaultValue={value("shortDescription")} className="input-field mt-2" {...errorProps("shortDescription")} />
        {fieldError("shortDescription")}
      </label>

      <label className="block md:col-span-2">
        <span className={label}>Description</span>
        <textarea name="description" required minLength={20} maxLength={2000} rows={4} defaultValue={value("description")} className="input-field mt-2" {...errorProps("description")} />
        {fieldError("description")}
      </label>

      <label className="block md:col-span-2">
        <span className={label}>Details &amp; care (one per line)</span>
        <textarea name="details" rows={4} defaultValue={value("details")} className="input-field mt-2" {...errorProps("details")} />
        {fieldError("details")}
      </label>

      <label className="block">
        <span className={label}>Stock (pieces ready to sell)</span>
        <input name="stock" type="number" inputMode="numeric" min={0} max={MAX_STOCK} step={1} required defaultValue={value("stock")} className="input-field mt-2" {...errorProps("stock")} />
        <span className="mt-1.5 block text-xs text-cocoa">0 = sold out: shoppers can&apos;t buy it. Orders lower this number automatically.</span>
        {fieldError("stock")}
      </label>

      <label className="block">
        <span className={label}>Hours to make</span>
        <input name="makingHours" type="number" inputMode="numeric" min={1} max={500} step={1} required defaultValue={value("makingHours")} className="input-field mt-2" {...errorProps("makingHours")} />
        {fieldError("makingHours")}
      </label>

      <fieldset>
        <legend className={label}>Badges</legend>
        <div className="mt-3 flex flex-wrap gap-4">
          {PRODUCT_BADGES.map((badge) => (
            <label key={badge} className="flex items-center gap-2 text-sm text-cocoa">
              <input type="checkbox" name="badges" value={badge} defaultChecked={list("badges").includes(badge)} />
              {colourName(badge)}
            </label>
          ))}
          <label className="flex items-center gap-2 text-sm text-cocoa">
            <input type="checkbox" name="featured" defaultChecked={value("featured") === "on"} />
            Featured on the home page
          </label>
        </div>
        {fieldError("badges")}
      </fieldset>

      <fieldset className="rounded-2xl border border-cocoa/15 p-4 md:col-span-2">
        <legend className={`${label} px-1`}>Product image</legend>
        <div className="flex flex-wrap gap-5">
          {(["photo", "illustration"] as const).map((source) => (
            <label key={source} className="flex items-center gap-2 text-sm text-charcoal">
              <input type="radio" name="imageSource" value={source} checked={imageSource === source} onChange={() => setImageSource(source)} />
              {source === "photo" ? "Upload photo" : "Illustration"}
            </label>
          ))}
        </div>

        {imageSource === "photo" && (
          <div className="mt-4 flex flex-wrap items-start gap-5">
            {hasPhoto && (
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl" title="Current photo">
                <ProductImage image={product.image} label={product.name} sizes="112px" />
              </div>
            )}
            <label className="block min-w-60 flex-1">
              <span className="text-xs text-cocoa">
                JPEG, PNG or WebP, up to 2 MB.{hasPhoto && " Leave empty to keep the current photo."}
              </span>
              <input
                name="photo"
                type="file"
                accept={IMAGE_ACCEPT}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  setPhotoError(file && file.size > MAX_IMAGE_BYTES ? "This file is larger than 2 MB." : null);
                }}
                className="mt-2 block w-full text-sm text-cocoa file:mr-3 file:rounded-full file:border-0 file:bg-rose-soft file:px-4 file:py-2 file:text-charcoal"
                {...errorProps("photo")}
              />
              {photoError && <p className="mt-1.5 text-sm text-rose-deep">{photoError}</p>}
              {fieldError("photo")}
            </label>
          </div>
        )}

        <div className={imageSource === "illustration" ? "mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" : "hidden"}>
        <label className="block">
          <span className="text-xs text-cocoa">Motif</span>
          <select name="motif" defaultValue={value("motif")} className="input-field mt-1">
            {ART_MOTIFS.map((motif) => (
              <option key={motif} value={motif}>
                {colourName(motif.replace("-", " "))}
              </option>
            ))}
          </select>
        </label>
        {(["yarn", "accent"] as const).map((key) => (
          <label key={key} className="block">
            <span className="text-xs text-cocoa">{key === "yarn" ? "Main yarn" : "Second yarn"}</span>
            <select name={key} defaultValue={value(key)} className="input-field mt-1">
              {Object.entries(yarn).map(([name, hex]) => (
                <option key={name} value={hex}>
                  {colourName(name)}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label className="block">
          <span className="text-xs text-cocoa">Backdrop</span>
          <select name="backdrop" defaultValue={value("backdrop")} className="input-field mt-1">
            {Object.entries(backdrop).map(([name, hex]) => (
              <option key={name} value={hex}>
                {colourName(name)}
              </option>
            ))}
          </select>
        </label>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <Button type="submit" disabled={pending || photoError !== null} icon={<Save size={16} />}>
          {pending ? "Saving…" : product ? "Save changes" : "Create product"}
        </Button>
        <Link href="/admin/products" className="text-sm text-cocoa hover:text-charcoal">
          Cancel
        </Link>
      </div>
    </form>
  );
}
