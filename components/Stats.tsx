import styles from "./Stats.module.css";

export type Tile = { label: string; value: string; note: string };

/** Headline numbers. */
export function Stats({ tiles }: { tiles: Tile[] }) {
  return (
    <ul className={styles.tiles}>
      {tiles.map((t) => (
        <li key={t.label} className={styles.tile}>
          <span className="label">{t.label}</span>
          <span className={styles.value}>{t.value}</span>
          <span className="small secondary">{t.note}</span>
        </li>
      ))}
    </ul>
  );
}
