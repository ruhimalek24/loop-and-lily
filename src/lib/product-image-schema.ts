/** Validation for product images (JSON column). Shared by the product schema (writes) and the mappers (reads). */
import { z } from "zod";
import { ART_MOTIFS } from "@/lib/catalog-options";

const hexColour = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Use a #RRGGBB colour");

export const illustrationImageSchema = z.strictObject({
  kind: z.literal("illustration"),
  motif: z.enum(ART_MOTIFS),
  palette: z.strictObject({ yarn: hexColour, accent: hexColour, backdrop: hexColour }),
});

export const productImageSchema = z.discriminatedUnion("kind", [
  illustrationImageSchema,
  z.strictObject({ kind: z.literal("photo"), src: z.string().min(1), alt: z.string() }),
]);
