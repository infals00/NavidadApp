"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SetPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("repeat"))) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setSaving(true);
    const { error } = await createClient().auth.updateUser({ password });
    setSaving(false);
    if (error) {
      setError("No se pudo guardar la contraseña. Prueba con otra más larga.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <div className="text-5xl">🎁</div>
        <h1 className="mt-2 text-2xl font-bold">Elige tu contraseña</h1>
        <p className="mt-1 text-sm text-stone-500">
          La usarás para entrar con tu email.
        </p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <input name="password" type="password" required minLength={8}
          autoComplete="new-password" placeholder="Contraseña (mín. 8)" className="input" />
        <input name="repeat" type="password" required minLength={8}
          autoComplete="new-password" placeholder="Repite la contraseña" className="input" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary" disabled={saving}>
          {saving ? "Guardando…" : "Guardar y entrar"}
        </button>
      </form>
    </main>
  );
}
