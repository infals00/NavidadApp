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
  giver: Pick<Giver, "id" | "name"> | null;
};
