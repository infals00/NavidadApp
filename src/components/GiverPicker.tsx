"use client";

import { useState } from "react";

type Option = { id: string; name: string };

export function GiverPicker({
  givers,
  defaultValue,
}: {
  givers: Option[];
  defaultValue?: string | null;
}) {
  const [value, setValue] = useState(
    defaultValue ?? (givers.length ? "" : "__new"),
  );
  return (
    <div className="flex flex-col gap-2">
      <select
        name="giver_id"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="input"
      >
        <option value="">Sin asignar todavía</option>
        {givers.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
        <option value="__new">➕ Otra persona…</option>
      </select>
      {value === "__new" && (
        <input
          name="new_giver_name"
          required
          maxLength={80}
          placeholder="Nombre (p. ej. Tía Ana)"
          className="input"
          autoFocus
        />
      )}
    </div>
  );
}
