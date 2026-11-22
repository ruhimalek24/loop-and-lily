"use client";
/*
 * Client Component: the form tracks what the user types, validates on blur/submit, and shows a pending state.
 * Submitting calls the `sendContactMessage` Server Action through React's useActionState hook.
 */

import { AlertCircle, CheckCircle2, Send } from "lucide-react";
import { useActionState, useState, type FormEvent } from "react";
import { sendContactMessage } from "@/app/contact/actions";
import { Button } from "@/components/ui/Button";
import { contactTopics, isContactTopic, MESSAGE_MAX, validateContact } from "@/lib/contact-validation";
import type { ContactFormErrors, ContactFormState, ContactFormValues } from "@/types/contact";

const emptyValues: ContactFormValues = { name: "", email: "", topic: "", message: "" };
const initialState: ContactFormState = { status: "idle" };

type FieldName = keyof ContactFormValues;

interface ContactFormProps {
  /** Called from the success screen to start a fresh form. */
  onReset: () => void;
}

export default function ContactForm({ onReset }: ContactFormProps) {
  const [state, formAction, pending] = useActionState(sendContactMessage, initialState);
  const [values, setValues] = useState<ContactFormValues>(emptyValues);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  if (state.status === "success") {
    return (
      <div role="status" className="flex flex-col items-center rounded-[2rem] bg-sage-soft/80 px-8 py-14 text-center">
        <CheckCircle2 size={44} strokeWidth={1.5} className="text-sage-deep" aria-hidden="true" />
        <h2 className="mt-5 font-display text-3xl font-medium text-charcoal">Message received</h2>
        <p className="mt-3 max-w-md text-cocoa">{state.message}</p>
        <Button variant="outline" className="mt-8" onClick={onReset}>
          Send another message
        </Button>
      </div>
    );
  }

  // Client-side errors appear after a field is left (blur) or after the first submit attempt.
  const clientErrors = validateContact(values);
  const serverErrors: ContactFormErrors = state.status === "error" ? state.errors : {};
  const errorFor = (field: FieldName): string | undefined =>
    touched[field] || submitted ? (clientErrors[field] ?? serverErrors[field]) : undefined;

  const update = (field: FieldName, value: string) => setValues((current) => ({ ...current, [field]: value }));
  const markTouched = (field: FieldName) => setTouched((current) => ({ ...current, [field]: true }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    setSubmitted(true);
    // Stop here if the browser-side check fails: no need to ask the server.
    if (Object.keys(validateContact(values)).length > 0) event.preventDefault();
  };

  const field = (name: FieldName) => ({
    id: `contact-${name}`,
    name,
    value: values[name],
    "aria-invalid": Boolean(errorFor(name)),
    "aria-describedby": errorFor(name) ? `contact-${name}-error` : undefined,
    onBlur: () => markTouched(name),
  });

  const showSummary = submitted && Object.keys(clientErrors).length > 0;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="space-y-5">
      {(showSummary || state.status === "error") && (
        <p role="alert" className="flex items-start gap-2 rounded-2xl bg-rose-soft/80 px-4 py-3 text-sm text-[#8f3b4f]">
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          {state.status === "error" ? state.message : "Please fix the highlighted fields and try again."}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" error={errorFor("name")} htmlFor="contact-name">
          <input {...field("name")} type="text" autoComplete="name" placeholder="Lily Sharma" className="input-field" onChange={(e) => update("name", e.target.value)} />
        </Field>
        <Field label="Email" error={errorFor("email")} htmlFor="contact-email">
          <input {...field("email")} type="email" autoComplete="email" placeholder="you@example.com" className="input-field" onChange={(e) => update("email", e.target.value)} />
        </Field>
      </div>

      <Field label="What's it about?" error={errorFor("topic")} htmlFor="contact-topic">
        <select
          {...field("topic")}
          className="input-field"
          onChange={(e) => update("topic", isContactTopic(e.target.value) ? e.target.value : "")}
        >
          <option value="">Choose a topic…</option>
          {Object.entries(contactTopics).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Message" error={errorFor("message")} htmlFor="contact-message" hint={`${values.message.trim().length}/${MESSAGE_MAX}`}>
        <textarea
          {...field("message")}
          rows={6}
          placeholder="Tell us about the piece you love, or the one you're dreaming of…"
          className="input-field resize-y"
          onChange={(e) => update("message", e.target.value)}
        />
      </Field>

      <Button type="submit" size="lg" disabled={pending} icon={<Send size={17} />} className="w-full sm:w-auto">
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

function Field({ label, htmlFor, error, hint, children }: FieldProps) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={htmlFor} className="text-sm font-medium text-charcoal">
          {label}
        </label>
        {hint && <span className="text-xs text-cocoa/70 tabular-nums">{hint}</span>}
      </div>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-sm text-[#a23a50]">
          {error}
        </p>
      )}
    </div>
  );
}
