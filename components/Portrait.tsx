import Image from "next/image";
import { initials, portraitFor } from "@/lib/portraits";
import styles from "./Portrait.module.css";

const SIZES = { small: 32, medium: 64, large: 96 } as const;

/**
 * A round portrait, or the person's initials when there's no photo. The initials
 * are hidden from screen readers: the name is always written next to them.
 */
export function Portrait({
  personKey,
  name,
  title,
  size = "medium",
}: {
  /** Bioguide ID for House members, seat ID ("sd-26") for state legislators. */
  personKey: string | null | undefined;
  name: string;
  /** "Rep.", "Senator", "Assemblymember". */
  title: string;
  size?: keyof typeof SIZES;
}) {
  const px = SIZES[size];
  const src = portraitFor(personKey);
  const className = `${styles.portrait} ${styles[size]}`;
  if (!src) {
    return (
      <span className={`${className} ${styles.initials}`} aria-hidden="true">
        {initials(name)}
      </span>
    );
  }
  return (
    <Image
      className={className}
      src={src}
      alt={`Portrait of ${title} ${name}`}
      width={px}
      height={px}
      // Already resized to 160x160 WebP during sync.
      unoptimized
    />
  );
}
