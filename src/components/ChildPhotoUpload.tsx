"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { shrinkImage } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";

export function ChildPhotoUpload({
  childId,
  slug,
  name,
  photoUrl,
}: {
  childId: string;
  slug: string;
  name: string;
  photoUrl: string | null;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(false);
    try {
      const supabase = createClient();
      const path = `${slug}-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage
        .from("fotos")
        .upload(path, await shrinkImage(file, 512), { contentType: "image/jpeg" });
      if (upErr) throw upErr;
      const { error: dbErr } = await supabase
        .from("children")
        .update({ photo_path: path })
        .eq("id", childId);
      if (dbErr) throw dbErr;
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="relative h-24 w-24 overflow-hidden rounded-full border-4 border-white bg-red-100 shadow-md"
        aria-label={photoUrl ? `Cambiar la foto de ${name}` : `Subir una foto de ${name}`}
      >
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt={name} className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center text-red-700">
            <span className="text-3xl font-bold">{name[0]}</span>
            <span className="text-[10px]">📷 Añadir foto</span>
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-sm text-white">
            Subiendo…
          </span>
        )}
      </button>
      {error && <span className="text-xs text-red-700">No se pudo subir la foto</span>}
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={onFile} />
    </div>
  );
}
