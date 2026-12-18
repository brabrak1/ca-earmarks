"use client";

import { useId } from "react";
import styles from "./ChamberTabs.module.css";

/**
 * A row of buttons where one is chosen, styled like ChamberTabs. A radio group:
 * Tab reaches the chosen button, arrow keys move between them.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { key: T; label: string }[];
  value: T;
  onChange: (key: T) => void;
}) {
  const id = useId();
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const step =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? -1
          : 0;
    if (!step) return;
    e.preventDefault();
    const o = options[(i + step + options.length) % options.length];
    onChange(o.key);
    document.getElementById(`${id}-${o.key}`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={styles.tabs}>
      {options.map((o, i) => (
        <button
          key={o.key}
          id={`${id}-${o.key}`}
          type="button"
          role="radio"
          aria-checked={value === o.key}
          tabIndex={value === o.key ? 0 : -1}
          className={styles.tab}
          onClick={() => onChange(o.key)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
