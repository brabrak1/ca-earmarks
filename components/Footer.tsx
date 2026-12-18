import Link from "next/link";
import { data } from "@/lib/data";
import { formatDate } from "@/lib/format";
import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div>
          <h2 className="label">Data sources</h2>
          <p className={styles.text}>
            State projects: {data.state.source}, Budget Acts of {data.state.firstYear} through{" "}
            {data.state.lastYear}, as amended through bills chaptered {formatDate(data.state.asOf)}.
          </p>
          <p className={styles.text}>
            Federal projects: {data.federal.source}, fiscal years{" "}
            {data.federal.years[0]} through {data.federal.years[data.federal.years.length - 1]}, as
            of {formatDate(data.federal.asOf)}.
          </p>
          <p className={styles.text}>
            Projects are placed in districts by{" "}
            <a href="https://districtpulse.vercel.app">District Pulse</a>, a companion site that
            shows how each California district is doing.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className={styles.links}>
            <li>
              <Link href="/methodology">Methodology</Link>
            </li>
            <li>
              <a href="https://districtpulse.vercel.app">District Pulse</a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
