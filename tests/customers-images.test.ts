/**
 * Unit tests (no database): image upload validation, customer passwords, customer sessions,
 * the safe redirect after login, and the separation between customer and admin sessions.
 */
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { registerSchema } from "@/lib/customer-schema";
import { detectImageType, MAX_IMAGE_BYTES, readImageUpload } from "@/lib/product-image-upload";
import { createAdminToken, verifyAdminToken } from "@/server/auth/admin-session";
import { hashPassword, verifyPassword } from "@/server/customers/password";
import { createCustomerToken, CUSTOMER_SESSION_SECONDS, readCustomerSecret, safeNextPath, verifyCustomerToken } from "@/server/customers/session";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13];
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 16];
const WEBP = [0x52, 0x49, 0x46, 0x46, 4, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50];
const file = (bytes: number[] | Uint8Array, name = "x.png", type = "image/png") => new File([new Uint8Array(bytes)], name, { type });

describe("image type detection (magic bytes)", () => {
  it.each([
    ["png", PNG, "image/png"],
    ["jpeg", JPEG, "image/jpeg"],
    ["webp", WEBP, "image/webp"],
  ])("%s", (_name, bytes, type) => expect(detectImageType(new Uint8Array(bytes))).toBe(type));

  it("rejects SVG, GIF, HTML and empty data", () => {
    for (const text of ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', "GIF89a....", "<!doctype html>", ""]) {
      expect(detectImageType(new TextEncoder().encode(text))).toBeNull();
    }
    expect(detectImageType(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x41, 0x56, 0x49, 0x20]))).toBeNull(); // RIFF but AVI
  });
});

describe("readImageUpload", () => {
  it("no file chosen → no upload", async () => {
    expect(await readImageUpload(null)).toEqual({ ok: true, upload: null });
    expect(await readImageUpload("")).toEqual({ ok: true, upload: null });
    expect(await readImageUpload(file([], "empty.png"))).toEqual({ ok: true, upload: null });
  });

  it("accepts a real PNG and uses the detected type, not the browser's claim", async () => {
    const result = await readImageUpload(file(PNG, "photo.jpg", "image/jpeg"));
    expect(result).toMatchObject({ ok: true, upload: { contentType: "image/png" } });
  });

  it("rejects an SVG renamed to .png, and files over 2 MB", async () => {
    expect(await readImageUpload(file([...new TextEncoder().encode("<svg></svg>")], "evil.png"))).toMatchObject({ ok: false });
    const big = new Uint8Array(MAX_IMAGE_BYTES + 1);
    big.set(PNG);
    expect(await readImageUpload(file(big))).toEqual({ ok: false, error: "The image must be 2 MB or smaller." });
    const exact = new Uint8Array(MAX_IMAGE_BYTES);
    exact.set(PNG);
    expect(await readImageUpload(file(exact))).toMatchObject({ ok: true });
  });
});

describe("customer passwords (scrypt)", () => {
  it("hashes with a random salt and verifies only the right password", async () => {
    const a = await hashPassword("correct horse battery");
    const b = await hashPassword("correct horse battery");
    expect(a).not.toBe(b);
    expect(a).not.toContain("correct horse");
    expect(a).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(await verifyPassword("correct horse battery", a)).toBe(true);
    expect(await verifyPassword("wrong horse battery", a)).toBe(false);
  });

  it("refuses malformed or tampered hashes", async () => {
    expect(await verifyPassword("x", "plain-text")).toBe(false);
    expect(await verifyPassword("x", "scrypt$99999999$8$1$c2FsdA$aGFzaA")).toBe(false);
  });
});

describe("customer session token", () => {
  const secret = randomBytes(48).toString("base64url");
  const now = Date.UTC(2026, 11, 3, 12);

  it("round-trips and expires", () => {
    const token = createCustomerToken("cabc123", secret, now);
    expect(verifyCustomerToken(token, secret, now)).toBe("cabc123");
    expect(verifyCustomerToken(token, secret, now + (CUSTOMER_SESSION_SECONDS - 1) * 1000)).toBe("cabc123");
    expect(verifyCustomerToken(token, secret, now + CUSTOMER_SESSION_SECONDS * 1000)).toBeNull();
  });

  it("rejects a changed customer id, a wrong secret and garbage", () => {
    const [, expiry, signature] = createCustomerToken("cabc123", secret, now).split(".");
    expect(verifyCustomerToken(`cother9.${expiry}.${signature}`, secret, now)).toBeNull();
    expect(verifyCustomerToken(createCustomerToken("cabc123", randomBytes(48).toString("base64url"), now), secret, now)).toBeNull();
    for (const bad of [undefined, "", "a.b.c", "x".repeat(500)]) expect(verifyCustomerToken(bad, secret, now)).toBeNull();
  });

  it("customer and admin tokens are not interchangeable, even with the same secret", () => {
    const admin = { password: "an-admin-password-123", secret };
    const adminToken = createAdminToken(admin, now);
    const customerToken = createCustomerToken("cabc123", secret, now);
    expect(verifyCustomerToken(adminToken, secret, now)).toBeNull();
    expect(verifyAdminToken(customerToken, admin, now)).toBe(false);
  });

  it("needs its own long secret, different from the admin secret", () => {
    const strong = randomBytes(48).toString("base64url");
    expect(readCustomerSecret({ CUSTOMER_SESSION_SECRET: strong })).toBe(strong);
    expect(readCustomerSecret({})).toBeNull();
    expect(readCustomerSecret({ CUSTOMER_SESSION_SECRET: "short" })).toBeNull();
    expect(readCustomerSecret({ CUSTOMER_SESSION_SECRET: "REPLACE_WITH_ANOTHER_LONG_RANDOM_SECRET" })).toBeNull();
    expect(readCustomerSecret({ CUSTOMER_SESSION_SECRET: strong, ADMIN_SESSION_SECRET: strong })).toBeNull();
  });
});

describe("safeNextPath (no open redirect after login)", () => {
  it.each([
    ["/checkout", "/checkout"],
    ["/account/orders", "/account/orders"],
    ["/account/orders/cabc123", "/account/orders/cabc123"],
    ["https://evil.example", "/account/orders"],
    ["//evil.example", "/account/orders"],
    ["/\\evil.example", "/account/orders"],
    ["/admin/products", "/account/orders"],
    ["/checkout?x=https://evil", "/account/orders"],
    ["javascript:alert(1)", "/account/orders"],
    [undefined, "/account/orders"],
  ])("%s → %s", (input, expected) => expect(safeNextPath(input)).toBe(expected));
});

describe("registration schema", () => {
  it("normalises the email and requires a 10+ character password", () => {
    expect(registerSchema.parse({ name: " Asha ", email: "  Asha@Example.COM ", password: "long enough pw" })).toEqual({
      name: "Asha",
      email: "asha@example.com",
      password: "long enough pw",
    });
    expect(registerSchema.safeParse({ name: "A", email: "not-an-email", password: "long enough pw" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "A", email: "a@b.co", password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "A", email: "a@b.co", password: "long enough pw", isAdmin: true }).success).toBe(false);
  });
});
