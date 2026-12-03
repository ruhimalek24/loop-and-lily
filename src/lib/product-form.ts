/**
 * Converts the admin product <form> (FormData: everything is a string) into the plain object the
 * product service validates. Kept separate and pure so it can be unit-tested.
 */
export type ProductFormValues = Record<string, string | string[]>;

export interface ProductFormState {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
  /** What the admin typed, so the form can be shown again after an error. */
  values?: ProductFormValues;
  /** Changes on every failed attempt; used as the form's React key so the fields re-mount with `values`. */
  attempt: number;
}

const text = (formData: FormData, key: string): string => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

/** "" → undefined (the schema reports "required"), "12.5" → 12.5, "abc" → NaN (schema reports "must be a number"). */
const toNumber = (value: string): number | undefined => (value.trim() === "" ? undefined : Number(value));

export function readProductForm(formData: FormData, { includeSlug }: { includeSlug: boolean }) {
  const compareAt = text(formData, "compareAtPrice").trim();
  const slug = text(formData, "slug").trim();

  const input = {
    name: text(formData, "name"),
    ...(includeSlug && slug !== "" && { slug }),
    category: text(formData, "category"),
    price: toNumber(text(formData, "price")),
    compareAtPrice: compareAt === "" ? null : Number(compareAt),
    shortDescription: text(formData, "shortDescription"),
    description: text(formData, "description"),
    details: text(formData, "details")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
    availability: text(formData, "availability"),
    badges: formData.getAll("badges").filter((value): value is string => typeof value === "string"),
    featured: formData.get("featured") === "on",
    makingHours: toNumber(text(formData, "makingHours")),
    stock: toNumber(text(formData, "stock")),
    // Only sent when the admin chose "Illustration". With "Upload photo" the file travels separately
    // (readImageUpload); with no new file on edit, the current image is kept.
    ...(text(formData, "imageSource") === "illustration" && {
      image: {
        kind: "illustration",
        motif: text(formData, "motif"),
        palette: { yarn: text(formData, "yarn"), accent: text(formData, "accent"), backdrop: text(formData, "backdrop") },
      },
    }),
  };

  const values: ProductFormValues = {};
  for (const key of new Set(formData.keys())) {
    const all = formData.getAll(key).filter((value): value is string => typeof value === "string");
    values[key] = key === "badges" ? all : (all[0] ?? "");
  }
  return { input, values };
}
