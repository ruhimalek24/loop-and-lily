/**
 * GET /api/product-images/:productId → the uploaded photo, streamed from PostgreSQL (BYTEA).
 * Public, like the products themselves. The product's image URL carries ?v=<version>, which changes on
 * every upload, so the response can be cached by browsers for a long time.
 */
import type { NextRequest } from "next/server";
import { jsonError } from "@/server/http";
import { getProductPhoto } from "@/server/products/service";

export async function GET(_request: NextRequest, { params }: RouteContext<"/api/product-images/[productId]">) {
  const { productId } = await params;
  const photo = await getProductPhoto(productId);
  if (!photo) return jsonError(404, "Image not found.");

  return new Response(photo.bytes, {
    headers: {
      "Content-Type": photo.contentType, // only image/jpeg, png or webp can be stored (CHECK constraint)
      "Content-Length": String(photo.size),
      "X-Content-Type-Options": "nosniff", // the browser must not guess another type
      "Content-Security-Policy": "default-src 'none'",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
