/** Validation for the customer registration and login forms. */
import { z } from "zod";

export const registerSchema = z.strictObject({
  name: z.string().trim().min(1, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address")),
  password: z.string().min(10, "Use at least 10 characters").max(128, "Use at most 128 characters"),
});

export const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(128),
});
