"use client";

import { useEffect, useRef } from "react";

/** Puts the last saved values back into an uncontrolled settings form. */
export function RestoreFormValues({ values }: { values: Record<string, unknown> }) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = marker.current?.closest("form, [data-dashboard-form]");
    if (!container) return;
    container.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input[name], textarea[name], select[name]").forEach((field) => {
      const value = values[field.name];
      if (value === undefined || value === null) return;
      if (field instanceof HTMLInputElement && field.type === "checkbox") field.checked = value === true;
      else if (field instanceof HTMLInputElement && field.type === "radio") field.checked = field.value === String(value);
      else if (!(field instanceof HTMLInputElement && field.type === "file")) field.value = String(value);
    });
  }, [values]);

  return <span ref={marker} hidden />;
}
