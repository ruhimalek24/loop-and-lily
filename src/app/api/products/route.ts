/**
 * JSON API: /api/products
 * GET  → public product search  (?q=&category=&sort=), same rules as the shop page
 * POST → create a product        (admin only: 401 without login, 403 cross-site)
 */
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { parseProductQuery } from "@/lib/catalog-options";
import { checkAdminRequest, handleServiceError, readJsonBody } from "@/server/http";
import { createProduct, findProducts } from "@/server/products/service";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = parseProductQuery({ q: params.get("q"), category: params.get("category"), sort: params.get("sort") });
  try {
    return NextResponse.json({ query, products: await findProducts(query) });
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = checkAdminRequest(request);
  if (denied) return denied;

  const parsed = await readJsonBody(request);
  if ("response" in parsed) return parsed.response;

  try {
    const product = await createProduct(parsed.body);
    // Route Handlers can't use updateTag (Server Actions only), so expire the tag immediately instead.
    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return handleServiceError(error);
  }
}
