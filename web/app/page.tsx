"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ContactForm from "./ContactForm";

type Project = { name: string; description?: string; url?: string };
type Profile = { name: string; title: string; bio: string; cv_text: string; projects: Project[] };
type HubLink = { id: number; title: string };

// Public page: profile, projects, visible links and the contact form. No login needed.
export default function Home() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [links, setLinks] = useState<HubLink[]>([]);

  useEffect(() => {
    fetch("/api/profile/profile").then(async (res) => res.ok && setProfile(await res.json()));
    // Without ?all=true the Links service returns only visible links, already in order.
    fetch("/api/links/links").then(async (res) => res.ok && setLinks(await res.json()));
  }, []);

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-12">
      {profile && (
        <header className="mb-10 text-center">
          <h1 className="text-3xl font-bold">{profile.name}</h1>
          <p className="text-gray-600">{profile.title}</p>
          <p className="mt-4">{profile.bio}</p>
        </header>
      )}

      <section className="mb-10 space-y-3">
        {links.map((link) => (
          // Each link goes through /go/:id so the click is counted, then redirects.
          <a
            key={link.id}
            href={`/api/links/go/${link.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded border px-4 py-3 text-center hover:bg-gray-50"
          >
            {link.title}
          </a>
        ))}
      </section>

      {profile && profile.projects.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-xl font-semibold">Projects</h2>
          <ul className="space-y-3">
            {profile.projects.map((p) => (
              <li key={p.name}>
                {/* Only http(s) URLs become links, so a "javascript:" URL can't run code here. */}
                {p.url?.startsWith("http") ? <a href={p.url} className="font-medium underline">{p.name}</a> : <span className="font-medium">{p.name}</span>}
                {p.description && <p className="text-sm text-gray-600">{p.description}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {profile?.cv_text && (
        <section className="mb-10">
          <h2 className="mb-3 text-xl font-semibold">CV</h2>
          {/* whitespace-pre-line keeps the line breaks typed in the admin form */}
          <p className="whitespace-pre-line text-sm">{profile.cv_text}</p>
        </section>
      )}

      <ContactForm />

      <footer className="mt-12 text-center text-sm">
        <Link href="/login" className="text-gray-500 underline">Owner login</Link>
      </footer>
    </main>
  );
}
