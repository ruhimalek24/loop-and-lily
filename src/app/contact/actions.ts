"use server";
/*
 * SERVER ACTION – this function runs only on the server, even though the contact form (a Client Component)
 * calls it. Next.js turns the call into a POST request behind the scenes.
 */

import { readContactForm, validateContact } from "@/lib/contact-validation";
import type { ContactFormState } from "@/types/contact";

export async function sendContactMessage(_previous: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const values = readContactForm(formData);
  const errors = validateContact(values);

  if (Object.keys(errors).length > 0) {
    return { status: "error", message: "Please fix the highlighted fields and try again.", errors, values };
  }

  // Simulate a short network round-trip so the "Sending…" state is visible.
  await new Promise((resolve) => setTimeout(resolve, 700));

  // Demo only: a real store would email the studio or save the message here. Nothing is stored or sent.
  const firstName = values.name.trim().split(/\s+/)[0];
  return {
    status: "success",
    message: `Thank you, ${firstName}! Your message passed all checks. This is a demo store, so it wasn't actually emailed.`,
  };
}
