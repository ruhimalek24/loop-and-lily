import { describe, expect, it } from "vitest";
import { assertDay15DatabaseUrl } from "@/server/database-url";

const url = (host: string, db: string) => `postgresql://user:secret@${host}:5432/${db}`;

describe("assertDay15DatabaseUrl (connection safety guard)", () => {
  it("accepts the local Day 15 databases", () => {
    expect(assertDay15DatabaseUrl(url("localhost", "day15_loop_lily"), "main")).toContain("day15_loop_lily");
    expect(assertDay15DatabaseUrl(url("127.0.0.1", "day15_loop_lily_test"), "test")).toContain("_test");
  });

  it.each([
    ["Day 12 database", url("localhost", "day12_prisma"), "main"],
    ["Day 11 database", url("localhost", "day11_store"), "main"],
    ["main DB used as test DB", url("localhost", "day15_loop_lily"), "test"],
    ["test DB used as main DB", url("localhost", "day15_loop_lily_test"), "main"],
    ["remote host", url("db.example.com", "day15_loop_lily"), "main"],
    ["non-postgres URL", "mysql://user:secret@localhost/day15_loop_lily", "main"],
    ["?host= override (pg uses it instead of localhost)", url("localhost", "day15_loop_lily") + "?host=db.example.com", "main"],
    ["?hostaddr= override", url("localhost", "day15_loop_lily") + "?hostaddr=10.0.0.5", "main"],
    ["look-alike host", url("localhost.evil.com", "day15_loop_lily"), "main"],
    ["encoded other database", url("localhost", "day12%5Fprisma"), "main"],
  ] as const)("refuses %s", (_label, value, target) => {
    expect(() => assertDay15DatabaseUrl(value, target)).toThrow();
  });

  it("allows harmless parameters such as ?schema=public", () => {
    expect(() => assertDay15DatabaseUrl(url("localhost", "day15_loop_lily") + "?schema=public", "main")).not.toThrow();
  });

  it("never puts the password in the error message", () => {
    expect(() => assertDay15DatabaseUrl(url("db.example.com", "day15_loop_lily"), "main")).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("secret") }),
    );
    expect(() => assertDay15DatabaseUrl(undefined, "main")).toThrow(/DATABASE_URL is missing/);
  });
});
