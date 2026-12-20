import type { Child, Gift, Giver } from "@/lib/types";
import { GiverPicker } from "./GiverPicker";

export function GiftForm({
  action,
  kids,
  givers,
  gift,
  defaultChildId,
  submitLabel,
}: {
  action: (formData: FormData) => Promise<void>;
  kids: Child[];
  givers: Pick<Giver, "id" | "name">[];
  gift?: Gift;
  defaultChildId?: string;
  submitLabel: string;
}) {
  const occasion = gift?.occasion ?? "reyes";
  return (
    <form action={action} className="flex flex-col gap-5">
      {gift && <input type="hidden" name="id" value={gift.id} />}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-stone-600">Para</legend>
        <div className="grid grid-cols-2 gap-2">
          {kids.map((k) => (
            <label key={k.id} className="cursor-pointer">
              <input
                type="radio"
                name="child_id"
                value={k.id}
                defaultChecked={(gift?.child_id ?? defaultChildId) === k.id}
                required
                className="peer sr-only"
              />
              <span className="block rounded-xl border border-stone-300 bg-white py-3 text-center font-semibold peer-checked:border-red-700 peer-checked:bg-red-700 peer-checked:text-white">
                {k.name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-stone-600">Regalo</span>
        <input
          name="title"
          required
          maxLength={200}
          defaultValue={gift?.title}
          placeholder="p. ej. LEGO City Camión de bomberos 60374"
          className="input"
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-stone-600">Quién lo regala</span>
        <GiverPicker givers={givers} defaultValue={gift?.giver_id} />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-stone-600">Cuándo</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            { v: "papa_noel", l: "🎅 Papá Noel" },
            { v: "reyes", l: "👑 Reyes" },
          ].map((o) => (
            <label key={o.v} className="cursor-pointer">
              <input
                type="radio"
                name="occasion"
                value={o.v}
                defaultChecked={occasion === o.v}
                className="peer sr-only"
              />
              <span className="block rounded-xl border border-stone-300 bg-white py-3 text-center peer-checked:border-red-700 peer-checked:bg-red-50 peer-checked:font-semibold">
                {o.l}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {gift && (
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            name="purchased"
            defaultChecked={gift.purchased}
            className="h-5 w-5 accent-green-600"
          />
          <span>Ya está comprado</span>
        </label>
      )}

      <button className="btn-primary">{submitLabel}</button>
    </form>
  );
}
