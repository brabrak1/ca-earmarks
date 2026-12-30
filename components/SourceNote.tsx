import Link from "next/link";
import { data } from "@/lib/data";
import { formatDate } from "@/lib/format";
import styles from "./Charts.module.css";

/** Where a chart's figures come from and how current they are. */
export function SourceNote({
  state = true,
  residents,
  method,
}: {
  /** False for charts of federal earmarks alone. */
  state?: boolean;
  residents?: boolean;
  /** The methodology section to link, e.g. "recipients". */
  method?: string;
}) {
  const fed = `federal Community Project Funding disclosure tables, as of ${formatDate(data.federal.asOf)}`;
  return (
    <p className={`small secondary ${styles.source}`}>
      {state
        ? `Sources: state Budget Acts, as amended through ${formatDate(data.state.asOf)}; ${fed}.`
        : `Source: ${fed}.`}
      {residents ? " Residents: U.S. Census Bureau American Community Survey 5-year estimates." : null}
      {method ? (
        <>
          {" "}
          <Link href={`/methodology#${method}`}>How this is worked out</Link>
        </>
      ) : null}
    </p>
  );
}
