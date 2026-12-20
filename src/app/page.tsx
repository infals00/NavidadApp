import Link from "next/link";
import { CopyButton } from "@/components/CopyButton";
import { ChildPhotoUpload } from "@/components/ChildPhotoUpload";
import { createClient } from "@/lib/supabase/server";
import { GIFT_COLUMNS, OCCASION_LABEL, type Child, type Gift, type Occasion } from "@/lib/types";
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

  let { data: children } = await supabase
    .from("children")
    .select("id, slug, name, photo_path")
    .order("sort")
    .returns<Child[]>();
  if (!children) {
    // Por si aún no se ha ejecutado la migración de fotos (0002).
    ({ data: children } = await supabase
      .from("children")
      .select("id, slug, name")
      .order("sort")
      .returns<Child[]>());
  }

  const kids = children ?? [];

  // Las fotos están en un bucket privado: enlaces firmados válidos 1 hora.
  const paths = kids.map((k) => k.photo_path).filter((p): p is string => !!p);
  const photoUrl: Record<string, string> = {};
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("fotos").createSignedUrls(paths, 3600);
    signed?.forEach((s) => {
      if (s.path && s.signedUrl) photoUrl[s.path] = s.signedUrl;
    });
  }
  const photoOf = (k: Child) => (k.photo_path ? photoUrl[k.photo_path] ?? null : null);
  const current = kids.find((k) => k.slug === params.nino) ?? kids[0];
  const filter = FILTERS.find((f) => f.key === params.filtro)?.key ?? "todos";

  const { data: giftsData } = current
    ? await supabase
        .from("gifts")
        .select(
          GIFT_COLUMNS,
        )
        .eq("child_id", current.id)
        .order("purchased")
        .order("created_at")
        .returns<Gift[]>()
    : { data: [] as Gift[] };

  const { count: pendingCount } = await supabase
    .from("givers")
    .select("id", { count: "exact", head: true })
    .is("user_id", null)
    .is("invited_at", null);
  const pending = pendingCount ?? 0;

  const all = giftsData ?? [];

  const giftPhotoPaths = all.map((g) => g.photo_path).filter((p): p is string => !!p);
  const giftPhoto: Record<string, string> = {};
  if (giftPhotoPaths.length) {
    const { data: signed } = await supabase.storage.from("fotos").createSignedUrls(giftPhotoPaths, 3600);
    signed?.forEach((s) => {
      if (s.path && s.signedUrl) giftPhoto[s.path] = s.signedUrl;
    });
  }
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
          <div className="flex items-center gap-4 text-sm">
            <Link href="/familia" className="text-red-100 underline">
              Familia{pending > 0 ? ` (${pending})` : ""}
            </Link>
            <form action="/auth/signout" method="post">
              <button className="text-red-100 underline">Salir</button>
            </form>
          </div>
        </div>
        <nav className="mt-3 flex">
          {kids.map((k) => (
            <Link
              key={k.id}
              href={href(k.slug, filter)}
              className={`flex flex-1 items-center justify-center gap-2 border-b-4 py-2 font-semibold ${
                k.id === current?.id
                  ? "border-white"
                  : "border-transparent text-red-200"
              }`}
            >
              {photoOf(k) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoOf(k)!}
                  alt=""
                  className={`h-8 w-8 rounded-full border-2 object-cover ${
                    k.id === current?.id ? "border-white" : "border-red-300 opacity-70"
                  }`}
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-800 text-sm">
                  {k.name[0]}
                </span>
              )}
              {k.name}
            </Link>
          ))}
        </nav>
      </header>

      {current && (
        <section className="px-4 pt-4">
          <div className="mb-4 flex justify-center">
            <ChildPhotoUpload
              key={current.id}
              childId={current.id}
              slug={current.slug}
              name={current.name}
              photoUrl={photoOf(current)}
            />
          </div>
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

          {pending > 0 && (
            <Link
              href="/familia"
              className="mt-4 block rounded-xl bg-amber-50 p-3 text-sm text-amber-900"
            >
              {pending === 1 ? "Hay 1 familiar" : `Hay ${pending} familiares`} sin
              invitar. Añade su email para que puedan entrar →
            </Link>
          )}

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
                {g.photo_path && giftPhoto[g.photo_path] && (
                  <Link href={`/regalo/${g.id}`} className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={giftPhoto[g.photo_path]}
                      alt=""
                      className="h-14 w-14 rounded-lg object-cover"
                    />
                  </Link>
                )}
                <Link href={`/regalo/${g.id}`} className="min-w-0 flex-1">
                  <p className={`font-semibold ${g.purchased ? "line-through" : ""}`}>
                    {g.title}
                  </p>
                  <p className="mt-1 text-sm text-stone-600">
                    {g.giver ? `Lo regala ${g.giver.name}` : "Sin asignar"}
                    {g.price_eur != null && ` · ${Number(g.price_eur).toFixed(2).replace(".", ",")} €`}
                    {g.enrichment_status === "pending" && " · 🔎 buscando precio"}
                  </p>
                  {(g.store || g.purchase_mode) && (
                    <p className="mt-0.5 text-sm text-stone-600">
                      {g.purchase_mode === "online" ? "🌐 Internet" : g.purchase_mode === "tienda" ? "🏬 En tienda" : ""}
                      {g.store && g.purchase_mode ? " · " : ""}
                      {g.store}
                    </p>
                  )}
                  {g.comment && (
                    <p className="mt-0.5 line-clamp-2 text-sm italic text-stone-500">“{g.comment}”</p>
                  )}
                </Link>
                <span
                  className={`chip shrink-0 ${
                    g.occasion === "reyes"
                      ? "border-amber-300 bg-amber-50 text-amber-800"
                      : "border-red-200 bg-red-50 text-red-800"
                  }`}
                >
                  {g.occasion === "reyes" ? "👑" : "🎅"} {OCCASION_LABEL[g.occasion]}
                </span>
                {g.product_url && (
                  <a
                    href={g.product_url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    aria-label="Abrir el enlace del producto"
                    className="-ml-1 shrink-0 self-center text-lg"
                  >
                    🔗
                  </a>
                )}
                {g.product_url && (
                  <CopyButton text={g.product_url} className="-ml-1 self-center text-lg" />
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link
        href={`/nuevo${current ? `?nino=${current.slug}` : ""}`}
        className="fixed bottom-6 right-6 rounded-full bg-red-700 px-5 py-4 font-semibold text-white shadow-lg active:bg-red-800"
      >
        ＋ Añadir regalo
      </Link>
    </main>
  );
}
