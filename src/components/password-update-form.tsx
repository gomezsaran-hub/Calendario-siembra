"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function PasswordUpdateForm({ locale }: { locale: "es" | "en" }) {
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const { error: updateError } = await createClient().auth.updateUser({ password });
      if (updateError) throw updateError;
      window.location.assign(`/${locale}/comunidad`);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "No se pudo actualizar la contraseña.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Siembra Lunar</p>
      <h1 className="mt-2 font-serif text-3xl font-bold">Elige una contraseña nueva</h1>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <label className="block space-y-1 text-sm font-semibold">
          Nueva contraseña
          <input
            required
            type="password"
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"
          />
        </label>
        <button disabled={pending} className="h-11 w-full rounded-full bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60">
          {pending ? "Actualizando…" : "Actualizar contraseña"}
        </button>
      </form>
      {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
    </section>
  );
}
