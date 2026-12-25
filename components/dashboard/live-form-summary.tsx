"use client";

import { useEffect, useState } from "react";

/** Side summary that mirrors what has been typed into the form on the same page. */
export function LiveFormSummary({ items }: { items: ReadonlyArray<readonly [name: string, label: string]> }) {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    const read = () =>
      setValues(
        Object.fromEntries(
          items.map(([name]) => [name, document.querySelector<HTMLInputElement>(`[name="${name}"]`)?.value.trim() ?? ""]),
        ),
      );
    read();
    document.addEventListener("input", read);
    return () => document.removeEventListener("input", read);
  }, [items]);

  return (
    <>
      {items.map(([name, label]) => (
        <p key={name} className="border-b border-[#eee4dc] py-2 text-xs font-bold text-[#6E6258]">
          {label}: {values[name] || "لم يتم تحديده"}
        </p>
      ))}
    </>
  );
}
