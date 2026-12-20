import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ShopLink } from "@/lib/types";

const STORES = ["Amazon", "Toys\"R\"Us", "Juguettos"] as const;
const STORE_DOMAINS = ["amazon.es", "toysrus.es", "juguettos.com"];

type Enrichment = {
  name: string | null;
  brand: string | null;
  price_eur: number | null;
  age: string | null;
  description: string | null;
  links: ShopLink[];
};

const PROMPT = (title: string) => `Busca en la web el juguete o regalo "${title}" en tiendas españolas.

Encuentra la ficha del producto en estas tiendas, si lo venden: ${STORES.join(", ")} (${STORE_DOMAINS.join(", ")}).
Usa solo URLs de producto que hayas visto en los resultados de búsqueda. Si una tienda no lo tiene, no la incluyas.

Responde únicamente con un bloque \`\`\`json con este formato:
{
  "name": "nombre comercial del producto",
  "brand": "marca",
  "price_eur": PVP recomendado en euros (número) o null,
  "age": "edad recomendada, p. ej. 6+ años" o null,
  "description": "una frase describiendo el producto",
  "links": [{ "store": "Amazon" | "Toys\\"R\\"Us" | "Juguettos", "url": "https://...", "price_eur": número o null }]
}`;

function parse(text: string): Enrichment | null {
  const match = text.match(/```json\s*([\s\S]*?)```/) ?? text.match(/(\{[\s\S]*\})/);
  if (!match) return null;
  try {
    const raw = JSON.parse(match[1]);
    const num = (v: unknown) =>
      typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null;
    const s = (v: unknown, max = 300) =>
      typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
    const links: ShopLink[] = Array.isArray(raw.links)
      ? raw.links
          .filter(
            (l: { url?: unknown; store?: unknown }) =>
              typeof l?.url === "string" &&
              l.url.startsWith("https://") &&
              STORE_DOMAINS.some((d) => new URL(l.url as string).hostname.endsWith(d)),
          )
          .slice(0, 6)
          .map((l: { store?: unknown; url: string; price_eur?: unknown }) => ({
            store: s(l.store, 40) ?? new URL(l.url).hostname,
            url: l.url,
            price_eur: num(l.price_eur),
          }))
      : [];
    return {
      name: s(raw.name, 200),
      brand: s(raw.brand, 80),
      price_eur: num(raw.price_eur),
      age: s(raw.age, 40),
      description: s(raw.description),
      links,
    };
  } catch {
    return null;
  }
}

async function search(title: string): Promise<Enrichment | null> {
  const client = new Anthropic();
  const tools: Anthropic.Beta.BetaToolUnion[] = [
    { type: "web_search_20260318", name: "web_search", max_uses: 6, user_location: { type: "approximate", country: "ES" } },
  ];
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: PROMPT(title) }];

  let container: string | undefined;
  for (let i = 0; i < 4; i++) {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      tools,
      messages,
      ...(container ? { container } : {}),
    });
    container = response.container?.id ?? container;

    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    if (response.stop_reason === "refusal") return null;

    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");
    return parse(text);
  }
  return null;
}

// Rellena marca, PVP y enlaces de compra de un regalo. No lanza errores.
export async function enrichGift(giftId: string, title: string) {
  const db = createAdminClient();
  if (!process.env.ANTHROPIC_API_KEY) {
    await db.from("gifts").update({ enrichment_status: "failed" }).eq("id", giftId);
    return;
  }
  try {
    const result = await search(title);
    if (!result) throw new Error("sin resultado");
    // No pisar el precio que haya puesto la familia a mano.
    const { data: current } = await db.from("gifts").select("price_eur").eq("id", giftId).single();
    await db
      .from("gifts")
      .update({
        brand: result.brand,
        price_eur: current?.price_eur ?? result.price_eur,
        links: result.links,
        details: { name: result.name, age: result.age, description: result.description },
        enrichment_status: "done",
      })
      .eq("id", giftId);
  } catch (err) {
    console.error("enrichGift", giftId, err);
    await db.from("gifts").update({ enrichment_status: "failed" }).eq("id", giftId);
  }
}
