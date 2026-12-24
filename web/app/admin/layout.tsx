"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getRole, logout, Role } from "@/lib/api";

// Shared frame for every /admin page: checks the login and shows the menu.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);

  useEffect(() => {
    const r = getRole();
    if (!r) logout(); // not logged in -> go to /login
    else setRole(r);
  }, []);

  if (!role) return null; // render nothing until we know who is logged in

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <nav className="mb-8 flex items-center gap-6 border-b pb-3">
        <Link href="/admin" className="font-semibold">Admin</Link>
        {/* Editors don't see the report link (the Report service refuses them too). */}
        {role === "admin" && <Link href="/admin/report">Report</Link>}
        <Link href="/">Public page</Link>
        <span className="ml-auto text-sm text-gray-500">Logged in as {role}</span>
        <button onClick={logout} className="text-sm underline">Log out</button>
      </nav>
      {children}
    </div>
  );
}
