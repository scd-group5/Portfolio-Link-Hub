"use client";

import { useEffect, useState, FormEvent } from "react";
import { api, getRole } from "@/lib/api";

type Row = { day: string; count: number };
type Link = { id: number; title: string };

export default function ReportPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [links, setLinks] = useState<Link[]>([]);
  const [filters, setFilters] = useState({ from: "", to: "", linkId: "" });
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  // Only the filters that are filled in, e.g. "?from=2026-12-01&linkId=3".
  function queryString() {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => value && params.set(key, value));
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }

  async function loadReport(e?: FormEvent) {
    e?.preventDefault();
    setError("");
    const res = await api(`/report/reports/clicks${queryString()}`);
    if (res.ok) setRows(await res.json());
    else setError(res.status === 403 ? "Only admins can see the report." : "Could not load the report.");
  }

  // The file needs the Bearer token, so a plain <a href> can't download it.
  // Fetch it, turn it into a temporary browser URL and "click" a download link.
  async function exportExcel() {
    const res = await api(`/report/reports/clicks/export${queryString()}`);
    if (!res.ok) return setError("Export failed.");
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = "clicks-report.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    const admin = getRole() === "admin";
    setIsAdmin(admin);
    if (!admin) return;
    api("/links/links?all=true").then(async (res) => res.ok && setLinks(await res.json()));
    loadReport();
  }, []);

  if (isAdmin === null) return null;
  if (!isAdmin) return <p className="text-red-600">Only admins can see the report.</p>;

  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const box = "rounded border px-3 py-2";

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Link-click report</h2>

      <form onSubmit={loadReport} className="mb-6 flex flex-wrap items-end gap-3">
        <label className="flex flex-col text-sm">
          From
          <input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className={box} />
        </label>
        <label className="flex flex-col text-sm">
          To
          <input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className={box} />
        </label>
        <label className="flex flex-col text-sm">
          Link
          <select value={filters.linkId} onChange={(e) => setFilters({ ...filters, linkId: e.target.value })} className={box}>
            <option value="">All links</option>
            {links.map((l) => (
              <option key={l.id} value={l.id}>{l.title}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded bg-black px-4 py-2 text-white">Apply filters</button>
        <button type="button" onClick={exportExcel} className="rounded border px-4 py-2">Export to Excel</button>
      </form>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <table className="w-full max-w-md text-left text-sm">
        <thead>
          <tr className="border-b">
            <th className="py-2">Day</th>
            <th className="text-right">Clicks</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.day} className="border-b">
              <td className="py-2">{r.day}</td>
              <td className="text-right">{r.count}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={2} className="py-4 text-gray-500">No clicks for these filters.</td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="font-semibold">
            <td className="py-2">Total</td>
            <td className="text-right">{total}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
