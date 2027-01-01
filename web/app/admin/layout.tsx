"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getRole, logout, Role } from "@/lib/api";
import { Chart, Close, Globe, LinkIcon, Logout, Mail, Menu, User } from "@/components/icons";
import { Badge, Spinner, cx, focusRing } from "@/components/ui";

const pages = [
  { href: "/admin", label: "Links", icon: LinkIcon, adminOnly: false },
  { href: "/admin/profile", label: "Profile", icon: User, adminOnly: false },
  // Editors don't see the report or messages (the services refuse them too).
  { href: "/admin/report", label: "Report", icon: Chart, adminOnly: true },
  { href: "/admin/messages", label: "Messages", icon: Mail, adminOnly: true },
];

// Shared frame for every /admin page: checks the login, shows the sidebar and the header.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [role, setRole] = useState<Role | null>(null);
  const [menuOpen, setMenuOpen] = useState(false); // mobile menu

  useEffect(() => {
    const r = getRole();
    if (!r) logout(); // not logged in -> go to /login
    else setRole(r);
  }, []);

  // Close the mobile menu after moving to another page.
  useEffect(() => setMenuOpen(false), [pathname]);

  if (!role) {
    return (
      <div className="flex flex-1 items-center justify-center text-stone-400">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  const visiblePages = pages.filter((p) => !p.adminOnly || role === "admin");
  const current = visiblePages.find((p) => p.href === pathname);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2 px-5 font-semibold">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-stone-900 text-white">
          <LinkIcon className="h-3.5 w-3.5" />
        </span>
        Link Hub
      </div>
      <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Admin">
        {visiblePages.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active ? "bg-accent-soft text-accent" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
                focusRing
              )}
            >
              <Icon /> {label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-stone-200 px-3 py-3">
        <Link
          href="/"
          target="_blank"
          className={cx("flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900", focusRing)}
        >
          <Globe /> View public page
        </Link>
        <button
          onClick={logout}
          className={cx("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900", focusRing)}
        >
          <Logout /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Sidebar on large screens */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-stone-200 bg-white lg:block">{sidebar}</aside>

      {/* Slide-in sidebar on small screens */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-stone-900/30" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-stone-200 bg-stone-50/85 px-4 backdrop-blur sm:px-8">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className={cx("rounded-md p-1.5 text-stone-600 hover:bg-stone-100 lg:hidden", focusRing)}
          >
            {menuOpen ? <Close className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <h1 className="text-lg font-semibold text-stone-900">{current?.label ?? "Admin"}</h1>
          <div className="ml-auto flex items-center gap-2">
            <Badge tone={role === "admin" ? "accent" : "neutral"}>{role}</Badge>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
