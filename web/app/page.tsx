"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ContactForm from "./ContactForm";
import { ArrowUpRight, Folder, LinkIcon, Mail } from "@/components/icons";
import { Card, EmptyState, Notice, Skeleton, cx, focusRing } from "@/components/ui";

type Project = { name: string; description?: string; url?: string };
type Profile = { name: string; title: string; bio: string; cv_text: string; projects: Project[] };
type HubLink = { id: number; title: string; url: string };

// "Alex Example" -> "AE"
function initials(name: string) {
  return name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

// "https://www.github.com/x" -> "github.com" (shown under each link)
function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{eyebrow}</p>
      <h2 className="mt-1 font-serif text-3xl text-stone-900">{title}</h2>
    </div>
  );
}

// Public page: profile, links, projects, CV and contact form. No login needed.
export default function Home() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [links, setLinks] = useState<HubLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/profile/profile"),
      // Without ?all=true the Links service returns only visible links, already in order.
      fetch("/api/links/links"),
    ])
      .then(async ([p, l]) => {
        if (p.ok) setProfile(await p.json());
        if (l.ok) setLinks(await l.json());
        if (!p.ok && !l.ok) setFailed(true);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  const name = profile?.name ?? "";
  const navItems = [
    ["Links", "#links"],
    ["Projects", "#projects"],
    ["CV", "#cv"],
    ["Contact", "#contact"],
  ];

  return (
    <div className="min-h-full">
      {/* Navigation: stays at the top while scrolling */}
      <header className="sticky top-0 z-20 border-b border-stone-200/70 bg-stone-50/85 backdrop-blur">
        <nav className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-5">
          <a href="#top" className={cx("flex items-center gap-2 rounded-md font-semibold", focusRing)}>
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-stone-900 text-xs text-white">
              {name ? initials(name) : "·"}
            </span>
            <span className="hidden sm:inline">{name}</span>
          </a>
          <div className="ml-auto hidden items-center gap-1 md:flex">
            {navItems.map(([label, href]) => (
              <a key={href} href={href} className={cx("rounded-md px-3 py-1.5 text-sm text-stone-600 transition hover:text-stone-900", focusRing)}>
                {label}
              </a>
            ))}
          </div>
          <Link
            href="/login"
            className={cx("ml-auto rounded-md px-3 py-1.5 text-sm text-stone-500 transition hover:text-stone-900 md:ml-2", focusRing)}
          >
            Owner login
          </Link>
        </nav>
      </header>

      <main id="top" className="mx-auto max-w-5xl px-5">
        {failed && (
          <div className="pt-10">
            <Notice type="error">This page could not be loaded right now. Please try again in a moment.</Notice>
          </div>
        )}

        {/* Hero */}
        <section className="grid gap-10 py-16 sm:py-24 md:grid-cols-[1fr_auto] md:items-center">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-12 w-3/4" />
              <Skeleton className="h-5 w-full max-w-lg" />
              <Skeleton className="h-5 w-2/3 max-w-md" />
            </div>
          ) : (
            profile && (
              <>
                <div>
                  <p className="text-sm font-medium text-accent">{profile.title}</p>
                  <h1 className="mt-3 font-serif text-5xl leading-[1.05] tracking-tight text-stone-900 sm:text-6xl">
                    {profile.name}
                  </h1>
                  <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-600">{profile.bio}</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <a
                      href="#contact"
                      className={cx("inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-accent-hover", focusRing)}
                    >
                      <Mail /> Get in touch
                    </a>
                    <a
                      href="#links"
                      className={cx("inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-800 shadow-sm transition hover:bg-stone-50", focusRing)}
                    >
                      <LinkIcon /> My links
                    </a>
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className="hidden h-44 w-44 items-center justify-center rounded-full border border-stone-200 bg-white font-serif text-5xl text-stone-800 shadow-sm md:flex"
                >
                  {initials(profile.name)}
                </div>
              </>
            )
          )}
        </section>

        {/* Links */}
        <section id="links" className="scroll-mt-20 pb-20">
          <SectionTitle eyebrow="Find me online" title="Links" />
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[72px] rounded-xl" />)}
            </div>
          ) : links.length === 0 ? (
            <Card><EmptyState icon={<LinkIcon />} title="No links yet" text="Links added in the admin page will appear here." /></Card>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {links.map((link) => (
                <li key={link.id}>
                  {/* Each link goes through /go/:id so the click is counted, then redirects. */}
                  <a
                    href={`/api/links/go/${link.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cx(
                      "group flex items-center gap-4 rounded-xl border border-stone-200 bg-white px-5 py-4 shadow-[0_1px_2px_rgba(28,25,23,0.04)]",
                      "transition hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md",
                      focusRing
                    )}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                      <LinkIcon />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-stone-900">{link.title}</span>
                      <span className="block truncate text-sm text-stone-500">{hostname(link.url)}</span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-stone-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Projects */}
        {profile && profile.projects.length > 0 && (
          <section id="projects" className="scroll-mt-20 pb-20">
            <SectionTitle eyebrow="Selected work" title="Projects" />
            <ul className="grid gap-4 md:grid-cols-2">
              {profile.projects.map((p) => (
                <li key={p.name}>
                  <Card className="flex h-full flex-col p-6">
                    <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-stone-100 text-stone-600">
                      <Folder />
                    </span>
                    <h3 className="font-semibold text-stone-900">{p.name}</h3>
                    {p.description && <p className="mt-2 flex-1 text-sm leading-relaxed text-stone-600">{p.description}</p>}
                    {/* Only http(s) URLs become links, so a "javascript:" URL can't run code here. */}
                    {p.url?.startsWith("http") && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cx("mt-4 inline-flex items-center gap-1 self-start rounded text-sm font-medium text-accent hover:underline", focusRing)}
                      >
                        View project <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* CV */}
        {profile?.cv_text && (
          <section id="cv" className="scroll-mt-20 pb-20">
            <SectionTitle eyebrow="Background" title="Curriculum vitae" />
            <Card className="p-6 sm:p-8">
              {/* whitespace-pre-line keeps the line breaks typed in the admin form */}
              <p className="whitespace-pre-line leading-relaxed text-stone-700">{profile.cv_text}</p>
            </Card>
          </section>
        )}

        {/* Contact */}
        <section id="contact" className="scroll-mt-20 pb-24">
          <div className="grid gap-8 md:grid-cols-[1fr_1.4fr]">
            <div>
              <SectionTitle eyebrow="Say hello" title="Get in touch" />
              <p className="max-w-sm leading-relaxed text-stone-600">
                Have a question, an opportunity or just want to connect? Send a message and I&apos;ll get back to you.
              </p>
            </div>
            <Card className="p-6 sm:p-8">
              <ContactForm />
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-sm text-stone-500">
          <span>© {name}</span>
          <Link href="/login" className={cx("rounded hover:text-stone-900", focusRing)}>Owner login</Link>
        </div>
      </footer>
    </div>
  );
}
