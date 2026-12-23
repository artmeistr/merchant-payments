import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>This page doesn&apos;t exist</h1>
      <p className="lead">The link may be old, or the payment ID may be mistyped.</p>
      <Link href="/payments">See all payments</Link>
    </main>
  );
}
