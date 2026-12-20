import { notFound } from "next/navigation";
import { GiftForm } from "@/components/GiftForm";
import { GiftSheet } from "@/components/GiftSheet";
import { SubHeader } from "@/components/SubHeader";
import { loadKidsAndGivers } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { Gift } from "@/lib/types";
import { deleteGift, updateGift } from "../../actions";

export const maxDuration = 120;

export default async function EditGiftPage({ params }: PageProps<"/regalo/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ kids, givers }, { data: gift }] = await Promise.all([
    loadKidsAndGivers(supabase),
    supabase
      .from("gifts")
      .select("id, child_id, title, giver_id, occasion, purchased, brand, price_eur, links, details, enrichment_status, giver:givers(id, name)")
      .eq("id", id)
      .maybeSingle<Gift>(),
  ]);
  if (!gift) notFound();
  const child = kids.find((k) => k.id === gift.child_id);

  return (
    <main className="mx-auto w-full max-w-lg flex-1">
      <SubHeader title="Editar regalo" back={child ? `/?nino=${child.slug}` : "/"} />
      <div className="flex flex-col gap-6 p-4">
        <GiftSheet gift={gift} />
        <GiftForm action={updateGift} kids={kids} givers={givers} gift={gift} submitLabel="Guardar cambios" />
        <form action={deleteGift}>
          <input type="hidden" name="id" value={gift.id} />
          <button className="w-full rounded-xl border border-red-300 py-3 text-red-700">
            Borrar regalo
          </button>
        </form>
      </div>
    </main>
  );
}
