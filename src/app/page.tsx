import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { OCCASION_LABEL, type Child, type Gift, type Occasion } from "@/lib/types";
import { togglePurchased } from "./actions";

const FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "pendientes", label: "Por comprar" },
  { key: "papa_noel", label: "Papá Noel" },
  { key: "reyes", label: "Reyes" },
] as const;

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const supabase = await createClient();

  const { data: children } = await supabase
    .from("children")
    .select("id, slug, name")
    .order("sort")
    .returns<Child[]>();

  const kids = children ?? [];
  const current = kids.find((k) => k.slug === params.nino) ?? kids[0];
  const filter = FILTERS.find((f) => f.key === params.filtro)?.key ?? "todos";

  const { data: giftsData } = current
    ? await supabase
        .from("gifts")
        .select(
          "id, child_id, title, giver_id, occasion, purchased, brand, price_eur, links, giver:givers(id, name)",
        )
        .eq("child_id", current.id)
        .order("purchased")
        .order("created_at")
        .returns<Gift[]>()
    : { data: [] as Gift[] };

  const all = giftsData ?? [];
  const gifts = all.filter((g) =>
    filter === "todos"
      ? true
      : filter === "pendientes"
        ? !g.purchased
        : g.occasion === (filter as Occasion),
  );
  const bought = all.filter((g) => g.purchased).length;

  const href = (nino: string, filtro: string) =>
    `/?nino=${nino}${filtro !== "todos" ? `&filtro=${filtro}` : ""}`;

  return (
    <main className="mx-auto w-full max-w-lg flex-1 pb-24">
      <header className="sticky top-0 z-10 bg-red-700 px-4 pt-4 text-white shadow">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">🎄 Regalos</h1>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-red-100 underline">Salir</button>
          </form>
        </div>
        <nav className="mt-3 flex">
          {kids.map((k) => (
            <Link
              key={k.id}
              href={href(k.slug, filter)}
              className={`flex-1 border-b-4 py-2 text-center font-semibold ${
                k.id === current?.id
                  ? "border-white"
                  : "border-transparent text-red-200"
              }`}
            >
              {k.name}
            </Link>
          ))}
        </nav>
      </header>

      {current && (
        <section className="px-4 pt-4">
          <p className="text-sm text-stone-600">
            {all.length === 0
              ? `Aún no hay regalos para ${current.name}.`
              : `${bought} de ${all.length} comprados`}
          </p>
          {all.length > 0 && (
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full bg-green-600"
                style={{ width: `${(bought / all.length) * 100}%` }}
              />
            </div>
          )}

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((f) => (
              <Link
                key={f.key}
                href={href(current.slug, f.key)}
                className={`chip ${
                  f.key === filter
                    ? "border-red-700 bg-red-700 text-white"
                    : "border-stone-300 bg-white"
                }`}
              >
                {f.label}
              </Link>
            ))}
          </div>

          <ul className="mt-4 flex flex-col gap-3">
            {gifts.map((g) => (
              <li
                key={g.id}
                className={`flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm ${
                  g.purchased ? "opacity-70" : ""
                }`}
              >
                <form action={togglePurchased}>
                  <input type="hidden" name="id" value={g.id} />
                  <input type="hidden" name="purchased" value={String(g.purchased)} />
                  <button
                    aria-label={g.purchased ? "Marcar como no comprado" : "Marcar como comprado"}
                    className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                      g.purchased
                        ? "border-green-600 bg-green-600 text-white"
                        : "border-stone-300"
                    }`}
                  >
                    {g.purchased ? "✓" : ""}
                  </button>
                </form>
                <div className="min-w-0 flex-1">
                  <p className={`font-semibold ${g.purchased ? "line-through" : ""}`}>
                    {g.title}
                  </p>
                  <p className="mt-1 text-sm text-stone-600">
                    {g.giver ? `Lo regala ${g.giver.name}` : "Sin asignar"}
                    {g.price_eur != null && ` · ${Number(g.price_eur).toFixed(2)} €`}
                  </p>
                </div>
                <span
                  className={`chip shrink-0 ${
                    g.occasion === "reyes"
                      ? "border-amber-300 bg-amber-50 text-amber-800"
                      : "border-red-200 bg-red-50 text-red-800"
                  }`}
                >
                  {g.occasion === "reyes" ? "👑" : "🎅"} {OCCASION_LABEL[g.occasion]}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
