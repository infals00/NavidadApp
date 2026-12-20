import { SubHeader } from "@/components/SubHeader";
import { createClient } from "@/lib/supabase/server";
import type { Giver } from "@/lib/types";
import { inviteGiver, saveGiver } from "../actions";

const ERRORS: Record<string, string> = {
  email: "Ese email ya lo tiene otro familiar.",
  registered: "Esa persona ya tiene cuenta: puede entrar con su email y contraseña.",
  invite: "No se pudo enviar la invitación. Prueba de nuevo en un rato.",
  save: "No se pudo guardar. Revisa los datos.",
};

function status(g: Giver) {
  if (g.user_id) return { label: "Tiene acceso", cls: "bg-green-100 text-green-800" };
  if (g.invited_at)
    return {
      label: `Invitado el ${new Date(g.invited_at).toLocaleDateString("es-ES")}`,
      cls: "bg-amber-100 text-amber-800",
    };
  return { label: "Sin invitar", cls: "bg-stone-200 text-stone-700" };
}

export default async function FamilyPage({ searchParams }: PageProps<"/familia">) {
  const { error, invitado } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("givers")
    .select("id, name, email, user_id, invited_at")
    .order("name")
    .returns<Giver[]>();
  const givers = data ?? [];

  return (
    <main className="mx-auto w-full max-w-lg flex-1 pb-10">
      <SubHeader title="Familia" />
      <div className="flex flex-col gap-4 p-4">
        <p className="text-sm text-stone-600">
          Quien tenga email puede recibir una invitación para entrar en la app y elegir su contraseña.
        </p>
        {typeof error === "string" && ERRORS[error] && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{ERRORS[error]}</p>
        )}
        {typeof invitado === "string" && (
          <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
            Invitación enviada a {invitado}.
          </p>
        )}

        <ul className="flex flex-col gap-3">
          {givers.map((g) => {
            const s = status(g);
            return (
              <li key={g.id} className="rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{g.name}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${s.cls}`}>{s.label}</span>
                </div>
                {!g.user_id && (
                  <form action={inviteGiver} className="mt-3 flex gap-2">
                    <input type="hidden" name="id" value={g.id} />
                    <input
                      name="email"
                      type="email"
                      required
                      defaultValue={g.email ?? ""}
                      placeholder="email@ejemplo.com"
                      className="input py-2"
                    />
                    <button className="shrink-0 rounded-xl bg-red-700 px-4 font-semibold text-white">
                      {g.invited_at ? "Reenviar" : "Invitar"}
                    </button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>

        <details className="rounded-2xl bg-white p-4 shadow-sm">
          <summary className="cursor-pointer font-semibold">➕ Añadir familiar</summary>
          <form action={saveGiver} className="mt-3 flex flex-col gap-2">
            <input name="name" required maxLength={80} placeholder="Nombre" className="input" />
            <input name="email" type="email" placeholder="Email (opcional)" className="input" />
            <button className="btn-primary">Guardar</button>
          </form>
        </details>
      </div>
    </main>
  );
}
