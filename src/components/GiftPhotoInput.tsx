"use client";

import { useRef, useState } from "react";
import { shrinkImage } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";

// Sube la foto del producto al almacén privado y guarda su ruta en un campo oculto del formulario.
export function GiftPhotoInput({
  defaultPath,
  defaultUrl,
}: {
  defaultPath?: string | null;
  defaultUrl?: string | null;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [path, setPath] = useState(defaultPath ?? "");
  const [preview, setPreview] = useState(defaultUrl ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(false);
    try {
      const blob = await shrinkImage(file, 800);
      const newPath = `regalos/${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await createClient()
        .storage.from("fotos")
        .upload(newPath, blob, { contentType: "image/jpeg" });
      if (upErr) throw upErr;
      setPath(newPath);
      setPreview(URL.createObjectURL(blob));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }

  return (
    <div className="flex items-center gap-3">
      <input type="hidden" name="photo_path" value={path} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-stone-400 bg-white text-2xl"
        aria-label={preview ? "Cambiar la foto del producto" : "Añadir foto del producto"}
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-full w-full object-cover" />
        ) : (
          "📷"
        )}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs text-white">
            Subiendo…
          </span>
        )}
      </button>
      <div className="flex flex-col gap-1 text-sm">
        <span className="text-stone-600">
          {preview ? "Toca la foto para cambiarla" : "Foto del producto (opcional)"}
        </span>
        {preview && (
          <button
            type="button"
            onClick={() => {
              setPath("");
              setPreview(null);
            }}
            className="self-start text-red-700 underline"
          >
            Quitar foto
          </button>
        )}
        {error && <span className="text-red-700">No se pudo subir la foto</span>}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={onFile} />
    </div>
  );
}
