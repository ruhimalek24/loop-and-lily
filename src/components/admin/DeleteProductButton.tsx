"use client";

import { Trash2 } from "lucide-react";
import { useFormStatus } from "react-dom";
import { deleteProductAction } from "@/app/admin/actions";

function SubmitButton({ name }: { name: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="inline-flex items-center gap-1 text-sm text-rose-deep hover:underline disabled:opacity-50">
      <Trash2 size={14} aria-hidden="true" />
      {pending ? "Deleting…" : "Delete"}
      <span className="sr-only"> {name}</span>
    </button>
  );
}

/** Deleting is permanent, so the admin confirms first (the browser's confirm box). */
export default function DeleteProductButton({ id, name }: { id: string; name: string }) {
  return (
    <form
      action={deleteProductAction}
      onSubmit={(event) => {
        if (!window.confirm(`Delete "${name}" permanently? This cannot be undone.`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton name={name} />
    </form>
  );
}
