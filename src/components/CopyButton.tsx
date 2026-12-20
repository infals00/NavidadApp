"use client";

import { useState } from "react";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Respaldo para navegadores sin permiso de portapapeles.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export function CopyButton({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const empty = text.trim() === "";

  return (
    <button
      type="button"
      disabled={empty}
      onClick={async () => {
        if (await copyText(text.trim())) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }
      }}
      aria-label={copied ? "Enlace copiado" : "Copiar el enlace"}
      title={copied ? "Copiado" : "Copiar enlace"}
      className={`shrink-0 disabled:opacity-30 ${className}`}
    >
      {copied ? "✅" : "📋"}
    </button>
  );
}

export function UrlFieldWithCopy({ defaultValue }: { defaultValue: string }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <div className="flex items-center gap-2">
      <input
        name="product_url"
        type="url"
        inputMode="url"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="https://..."
        className="input min-w-0 flex-1"
      />
      <CopyButton
        text={value}
        className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-lg"
      />
    </div>
  );
}
