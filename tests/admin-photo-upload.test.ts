/**
 * The photo-upload branches of saveProductAction (admin product form). The product service is mocked, so
 * this checks only what the action decides: which file reaches the service, and which errors come back.
 */
import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieJar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name) } : undefined) }),
}));
vi.mock("next/server", async (importOriginal) => ({ ...(await importOriginal<object>()), connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock("@/server/products/service", async () => {
  const { ProductServiceError } = await import("@/server/products/errors");
  return { ProductServiceError, createProduct: vi.fn(), updateProduct: vi.fn(), deleteProduct: vi.fn() };
});

const { saveProductAction } = await import("@/app/admin/actions");
const service = await import("@/server/products/service");
const { ADMIN_COOKIE, createAdminToken } = await import("@/server/auth/admin-session");

const admin = { password: randomBytes(16).toString("base64url"), secret: randomBytes(48).toString("base64url") };
const initial = { status: "idle" as const, attempt: 0 };
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3];
const form = (fields: Record<string, string>, photo?: File) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.append(key, value);
  if (photo) data.append("photo", photo);
  return data;
};

beforeEach(() => {
  vi.stubEnv("ADMIN_PASSWORD", admin.password);
  vi.stubEnv("ADMIN_SESSION_SECRET", admin.secret);
  cookieJar.set(ADMIN_COOKIE, createAdminToken(admin));
  vi.clearAllMocks();
  vi.mocked(service.createProduct).mockResolvedValue({ slug: "new-piece" } as never);
  vi.mocked(service.updateProduct).mockResolvedValue({ slug: "old-piece" } as never);
});
afterEach(() => vi.unstubAllEnvs());

describe("saveProductAction: product photo", () => {
  it("a valid photo reaches the service with the type detected from its bytes", async () => {
    const photo = new File([new Uint8Array(PNG)], "pic.jpg", { type: "image/jpeg" });
    await expect(saveProductAction(null, initial, form({ name: "Bear", imageSource: "photo" }, photo))).rejects.toThrow("REDIRECT:/admin/products?saved=new-piece");
    const upload = vi.mocked(service.createProduct).mock.calls[0][1];
    expect(upload?.contentType).toBe("image/png");
  });

  it("'Upload photo' on a NEW product without a file → error on the photo field, nothing saved", async () => {
    const state = await saveProductAction(null, initial, form({ name: "Bear", imageSource: "photo" }));
    expect(state).toMatchObject({ status: "error", fieldErrors: { photo: ["Choose a photo to upload"] }, attempt: 1 });
    expect(service.createProduct).not.toHaveBeenCalled();
  });

  it("a fake image (SVG renamed to .png) → error on the photo field, nothing saved", async () => {
    const svg = new File(["<svg onload=alert(1)></svg>"], "pic.png", { type: "image/png" });
    const state = await saveProductAction(null, initial, form({ name: "Bear", imageSource: "photo" }, svg));
    expect(state).toMatchObject({ fieldErrors: { photo: ["Upload a JPEG, PNG or WebP image."] } });
    expect(service.createProduct).not.toHaveBeenCalled();
  });

  it("editing with 'Upload photo' but no new file keeps the current photo (no upload sent)", async () => {
    await expect(saveProductAction("cprod001", initial, form({ name: "Bear", imageSource: "photo" }))).rejects.toThrow("REDIRECT:");
    expect(vi.mocked(service.updateProduct).mock.calls[0][2]).toBeNull();
  });

  it("with 'Illustration' selected, a file that was also chosen is ignored", async () => {
    const photo = new File([new Uint8Array(PNG)], "pic.png", { type: "image/png" });
    await expect(saveProductAction("cprod001", initial, form({ name: "Bear", imageSource: "illustration", motif: "bear" }, photo))).rejects.toThrow("REDIRECT:");
    const [, input, upload] = vi.mocked(service.updateProduct).mock.calls[0];
    expect(upload).toBeNull();
    expect(input).toMatchObject({ image: { kind: "illustration", motif: "bear" } });
  });
});
