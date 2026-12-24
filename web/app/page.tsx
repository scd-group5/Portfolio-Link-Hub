import Link from "next/link";

// Placeholder until the public page (profile, links, contact form) is built.
export default function Home() {
  return (
    <main className="mx-auto mt-24 max-w-xl px-4">
      <p>Public page coming soon.</p>
      <Link href="/login" className="underline">Owner login</Link>
    </main>
  );
}
