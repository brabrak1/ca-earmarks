import Link from "next/link";

export default function NotFound() {
  return (
    <section className="card">
      <h1 className="page-title">Page not found</h1>
      <p className="lede">
        That page isn&apos;t here. Try <Link href="/districts">the list of districts</Link> or{" "}
        <Link href="/projects">search every project</Link>.
      </p>
    </section>
  );
}
