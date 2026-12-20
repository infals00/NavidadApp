import { GiftForm } from "@/components/GiftForm";
import { SubHeader } from "@/components/SubHeader";
import { loadKidsAndGivers } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { addGift } from "../actions";

export const maxDuration = 120;

export default async function NewGiftPage({ searchParams }: PageProps<"/nuevo">) {
  const { nino } = await searchParams;
  const supabase = await createClient();
  const { kids, givers } = await loadKidsAndGivers(supabase);
  const child = kids.find((k) => k.slug === nino) ?? kids[0];

  return (
    <main className="mx-auto w-full max-w-lg flex-1">
      <SubHeader title="Añadir regalo" back={child ? `/?nino=${child.slug}` : "/"} />
      <div className="p-4">
        <GiftForm
          action={addGift}
          kids={kids}
          givers={givers}
          defaultChildId={child?.id}
          submitLabel="Guardar regalo"
        />
      </div>
    </main>
  );
}
