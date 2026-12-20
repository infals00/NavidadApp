import type { Gift } from "@/lib/types";
import { retryEnrich } from "@/app/actions";

const eur = (n: number | null | undefined) =>
  n == null ? null : `${Number(n).toFixed(2).replace(".", ",")} €`;

// Abre Claude (la app si está instalada, si no claude.ai) con la búsqueda ya escrita.
function claudeOffersUrl(gift: Gift) {
  const name = gift.details?.name || gift.title;
  const extra = [
    gift.brand && `de la marca ${gift.brand}`,
    gift.product_url && `(este es el producto: ${gift.product_url})`,
  ]
    .filter(Boolean)
    .join(" ");
  const prompt =
    `Busca en internet las 5 mejores ofertas actuales en España para el juguete "${name}"${extra ? ` ${extra}` : ""}. ` +
    "Para cada una dime la tienda, el precio con envío incluido, si está disponible para llegar antes de Reyes y el enlace directo. " +
    "Ordénalas de más barata a más cara y presenta el resultado en una tabla.";
  return `https://claude.ai/new?q=${encodeURIComponent(prompt)}`;
}

export function GiftSheet({ gift }: { gift: Gift }) {
  const d = gift.details ?? {};
  const links = [...(gift.links ?? [])].sort(
    (a, b) => (a.price_eur ?? Infinity) - (b.price_eur ?? Infinity),
  );

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Ficha y dónde comprarlo</h2>
        {gift.enrichment_status !== "pending" && (
          <form action={retryEnrich}>
            <input type="hidden" name="id" value={gift.id} />
            <button className="text-sm text-red-700 underline">Buscar de nuevo</button>
          </form>
        )}
      </div>

      {gift.enrichment_status === "pending" && (
        <p className="mt-2 animate-pulse text-sm text-stone-500">
          🔎 Buscando precios y tiendas… vuelve en un minuto.
        </p>
      )}
      {gift.enrichment_status === "failed" && (
        <p className="mt-2 text-sm text-stone-500">
          No se encontró información. Prueba a escribir el nombre exacto del juguete.
        </p>
      )}

      {gift.enrichment_status === "done" && (
        <div className="mt-3 flex flex-col gap-3 text-sm">
          {d.name && <p className="font-medium">{d.name}</p>}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            {gift.brand && (<><dt className="text-stone-500">Marca</dt><dd>{gift.brand}</dd></>)}
            {gift.price_eur != null && (<><dt className="text-stone-500">PVP</dt><dd>{eur(gift.price_eur)}</dd></>)}
            {d.age && (<><dt className="text-stone-500">Edad</dt><dd>{d.age}</dd></>)}
          </dl>
          {d.description && <p className="text-stone-600">{d.description}</p>}
          {links.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {links.map((l) => (
                <li key={l.url}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="flex items-center justify-between rounded-xl border border-stone-200 px-3 py-2 active:bg-stone-50"
                  >
                    <span className="font-medium">{l.store}</span>
                    <span className="text-stone-600">{eur(l.price_eur) ?? "Ver precio"} ↗</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-stone-500">No se encontró en Amazon, Toys&quot;R&quot;Us ni Juguettos.</p>
          )}
          <p className="text-xs text-stone-400">Precios orientativos en el momento de la búsqueda.</p>
        </div>
      )}

      <a
        href={claudeOffersUrl(gift)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-orange-700 py-3 font-semibold text-white active:bg-orange-800"
      >
        ✨ Buscar ofertas con Claude
      </a>
    </section>
  );
}
