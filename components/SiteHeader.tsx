import Link from "next/link";
import { Brand } from "./Brand";
import styles from "./SimpleHeader.module.css";

const NAV = [
  { href: "/projects", label: "All projects" },
  { href: "/districts", label: "Districts" },
  { href: "/members", label: "Members of Congress" },
  { href: "/methodology", label: "Methodology" },
];

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Brand />
        <nav aria-label="Main">
          <ul className={styles.nav}>
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href}>{n.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
