"use client";

import { useId, useState, type ReactNode } from "react";
import styles from "./ChamberTabs.module.css";

/** Senate / Assembly / U.S. House switch over panels rendered on the server. */
export function ChamberTabs({ tabs }: { tabs: { key: string; label: string; panel: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0].key);
  const id = useId();
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (next == null) return;
    const t = tabs[(next + tabs.length) % tabs.length];
    setActive(t.key);
    document.getElementById(`${id}-tab-${t.key}`)?.focus();
  };
  return (
    <>
      <div role="tablist" aria-label="Chamber" className={styles.tabs}>
        {tabs.map((t, i) => (
          <button
            key={t.key}
            id={`${id}-tab-${t.key}`}
            role="tab"
            type="button"
            aria-selected={active === t.key}
            aria-controls={`${id}-panel-${t.key}`}
            tabIndex={active === t.key ? 0 : -1}
            className={styles.tab}
            onClick={() => setActive(t.key)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div
          key={t.key}
          id={`${id}-panel-${t.key}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${t.key}`}
          hidden={active !== t.key}
        >
          {t.panel}
        </div>
      ))}
    </>
  );
}
