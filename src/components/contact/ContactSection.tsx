"use client";

import { useState } from "react";
import ContactForm from "./ContactForm";

/** Changing `key` remounts the form, which resets its fields and the Server Action state. */
export default function ContactSection() {
  const [formKey, setFormKey] = useState(0);
  return <ContactForm key={formKey} onReset={() => setFormKey((key) => key + 1)} />;
}
