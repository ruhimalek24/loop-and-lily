/**
 * Unit tests for the contact form: validation (shared by browser and server) and the Server Action.
 * Nothing is stored or emailed by this feature, so no mocks are needed.
 */
import { describe, expect, it } from "vitest";
import { sendContactMessage } from "@/app/contact/actions";
import { MESSAGE_MAX, MESSAGE_MIN, readContactForm, validateContact } from "@/lib/contact-validation";

const valid = { name: "Asha Rao", email: "asha@example.com", topic: "custom" as const, message: "I would love a custom tote in sage green." };
const form = (entries: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.append(key, value);
  return data;
};

describe("validateContact", () => {
  it("a complete form has no errors", () => {
    expect(validateContact(valid)).toEqual({});
  });

  it.each([
    ["name too short", { name: " A " }, "name"],
    ["name too long", { name: "x".repeat(81) }, "name"],
    ["email missing", { email: "  " }, "email"],
    ["email without a domain", { email: "asha@example" }, "email"],
    ["no topic", { topic: "" as const }, "topic"],
    ["message too short (spaces don't count)", { message: `   ${"x".repeat(MESSAGE_MIN - 1)}   ` }, "message"],
    ["message too long", { message: "x".repeat(MESSAGE_MAX + 1) }, "message"],
  ])("%s → error on %s", (_label, change, field) => {
    expect(Object.keys(validateContact({ ...valid, ...change }))).toEqual([field]);
  });

  it("boundary lengths are allowed", () => {
    expect(validateContact({ ...valid, message: "x".repeat(MESSAGE_MIN) })).toEqual({});
    expect(validateContact({ ...valid, message: "x".repeat(MESSAGE_MAX) })).toEqual({});
  });
});

describe("readContactForm", () => {
  it("an unknown topic (e.g. a tampered request) becomes empty, so validation reports it", () => {
    const values = readContactForm(form({ name: "Asha", email: "a@b.co", topic: "admin", message: "hello" }));
    expect(values.topic).toBe("");
  });

  it("missing fields become empty strings, never undefined", () => {
    expect(readContactForm(new FormData())).toEqual({ name: "", email: "", topic: "", message: "" });
  });
});

describe("sendContactMessage (Server Action)", () => {
  it("returns the errors and the typed values when something is wrong", async () => {
    const state = await sendContactMessage({ status: "idle" }, form({ ...valid, email: "nope" }));
    expect(state).toMatchObject({ status: "error", errors: { email: expect.any(String) }, values: { email: "nope" } });
  });

  it("succeeds for a valid form and greets by first name", async () => {
    const state = await sendContactMessage({ status: "idle" }, form(valid));
    expect(state).toMatchObject({ status: "success", message: expect.stringContaining("Thank you, Asha!") });
  });
});
