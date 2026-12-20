import type { createClient } from "@/lib/supabase/server";
import type { Child, Giver } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export async function loadKidsAndGivers(supabase: Supabase) {
  const [{ data: kids }, { data: givers }] = await Promise.all([
    supabase.from("children").select("id, slug, name").order("sort").returns<Child[]>(),
    supabase.from("givers").select("id, name").order("name").returns<Pick<Giver, "id" | "name">[]>(),
  ]);
  return { kids: kids ?? [], givers: givers ?? [] };
}
