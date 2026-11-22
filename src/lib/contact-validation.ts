import type { ContactFormErrors, ContactFormValues, ContactTopic } from "@/types/contact";

/** Labels for the topic dropdown. Record<ContactTopic, …> forces a label for every topic in the union. */
export const contactTopics: Record<ContactTopic, string> = {
  order: "A question about a piece",
  custom: "Custom order",
  wholesale: "Wholesale & stockists",
  other: "Something else",
};

export const MESSAGE_MIN = 20;
export const MESSAGE_MAX = 1000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isContactTopic = (value: string): value is ContactTopic => value in contactTopics;

/**
 * Validates the form. A pure function: same input → same output, no side effects.
 * Used by the browser (instant feedback) AND the server action (never trust the browser).
 */
export function validateContact(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};
  const name = values.name.trim();
  const message = values.message.trim();

  if (name.length < 2) errors.name = "Please enter your name (at least 2 characters).";
  else if (name.length > 80) errors.name = "Name must be 80 characters or fewer.";

  if (!values.email.trim()) errors.email = "Please enter your email address.";
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = "That email address doesn't look right.";

  if (!values.topic) errors.topic = "Please choose a topic.";

  if (message.length < MESSAGE_MIN) errors.message = `Please write at least ${MESSAGE_MIN} characters so we can help.`;
  else if (message.length > MESSAGE_MAX) errors.message = `Please keep your message under ${MESSAGE_MAX} characters.`;

  return errors;
}

/** Reads FormData (where every value is string | File | null) into our typed values object. */
export function readContactForm(formData: FormData): ContactFormValues {
  const text = (key: string): string => {
    const value = formData.get(key);
    return typeof value === "string" ? value : "";
  };
  const topic = text("topic");
  return {
    name: text("name"),
    email: text("email"),
    topic: isContactTopic(topic) ? topic : "",
    message: text("message"),
  };
}
