/** Topics a customer can pick in the contact form. */
export type ContactTopic = "order" | "custom" | "wholesale" | "other";

export interface ContactFormValues {
  name: string;
  email: string;
  topic: ContactTopic | "";
  message: string;
}

/** Field name → error message. `Partial` makes every key optional. */
export type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;

/**
 * Result of submitting the form. A discriminated union on `status`:
 * each state carries only the data that makes sense for it.
 */
export type ContactFormState =
  | { status: "idle" }
  | { status: "error"; message: string; errors: ContactFormErrors; values: ContactFormValues }
  | { status: "success"; message: string };
