export type Occasion = "papa_noel" | "reyes";

export const OCCASION_LABEL: Record<Occasion, string> = {
  papa_noel: "Papá Noel",
  reyes: "Reyes",
};

export type Child = { id: string; slug: string; name: string; photo_path?: string | null };

export type Giver = {
  id: string;
  name: string;
  email: string | null;
  user_id: string | null;
  invited_at: string | null;
};

export type ShopLink = { store: string; url: string; price_eur: number | null };

export type Gift = {
  id: string;
  child_id: string;
  title: string;
  giver_id: string | null;
  occasion: Occasion;
  purchased: boolean;
  brand: string | null;
  price_eur: number | null;
  links: ShopLink[];
  details: { name?: string | null; age?: string | null; description?: string | null };
  enrichment_status: "pending" | "done" | "failed";
  store: string | null;
  purchase_mode: "online" | "tienda" | null;
  product_url: string | null;
  photo_path: string | null;
  comment: string | null;
  giver: Pick<Giver, "id" | "name"> | null;
};

export const GIFT_COLUMNS =
  "id, child_id, title, giver_id, occasion, purchased, brand, price_eur, links, details, enrichment_status, store, purchase_mode, product_url, photo_path, comment, giver:givers(id, name)";

export const STORE_SUGGESTIONS = ["Amazon", "Toys\"R\"Us", "Juguettos", "El Corte Inglés", "Carrefour", "Imaginarium"];
