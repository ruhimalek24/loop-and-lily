/**
 * JSON API: /api/products/:id
 * GET    → one product (public)
 * PUT    → replace the editable fields (admin only; the slug can't change)
 * DELETE → delete the product          (admin only)
 */
import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { checkAdminRequest, handleServiceError, jsonError, readJsonBody } from "@/server/http";
import { deleteProduct, getProductById, updateProduct } from "@/server/products/service";

type Context = RouteContext<"/api/products/[id]">;

export async function GET(_request: NextRequest, { params }: Context) {
  const { id } = await params;
  try {
    const product = await getProductById(id);
    return product ? NextResponse.json({ product }) : jsonError(404, "Product not found.");
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function PUT(request: NextRequest, { params }: Context) {
  const denied = checkAdminRequest(request);
  if (denied) return denied;

  const parsed = await readJsonBody(request);
  if ("response" in parsed) return parsed.response;

  const { id } = await params;
  try {
    const product = await updateProduct(id, parsed.body);
    revalidateTag("products", { expire: 0 });
    return NextResponse.json({ product });
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const denied = checkAdminRequest(request);
  if (denied) return denied;

  const { id } = await params;
  try {
    await deleteProduct(id);
    revalidateTag("products", { expire: 0 });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleServiceError(error);
  }
}
