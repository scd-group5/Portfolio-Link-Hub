"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { api, getRole } from "@/lib/api";
import { Chart, Download, Lock } from "@/components/icons";
import { Button, Card, CardHeader, EmptyState, Field, Input, Notice, Skeleton, Stat, cx } from "@/components/ui";

type Row = { day: string; count: number };
type HubLink = { id: number; title: string };

// The service only returns days that have clicks. For the chart, add the missing
// days in between with 0 clicks, so the bars form an honest timeline.
function fillGaps(rows: Row[]): Row[] {
  if (rows.length === 0) return [];
  const counts = new Map(rows.map((r) => [r.day, r.count]));
  const result: Row[] = [];
  const day = new Date(rows[0].day + "T00:00:00Z");
  const last = new Date(rows[rows.length - 1].day + "T00:00:00Z");
  while (day <= last) {
    const key = day.toISOString().slice(0, 10);
    result.push({ day: key, count: counts.get(key) ?? 0 });
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return result;
}

// "2026-12-24" -> "24 Dec"
function shortDate(day: string) {
  return new Date(day + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

function BarChart({ rows }: { rows: Row[] }) {
  const days = fillGaps(rows);
  const max = Math.max(...days.map((d) => d.count), 1);
  return (
    <div className="px-5 pb-5 pt-6 sm:px-6">
      {/* The table below has the same numbers in a form screen readers can read. */}
      <div aria-hidden="true" className="flex h-48 items-end gap-[3px]">
        {days.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t-[3px] bg-accent/80 transition-colors group-hover:bg-accent"
              style={{ height: `${(d.count / max) * 100}%`, minHeight: d.count ? 3 : 0 }}
            />
            {/* Hover label */}
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-stone-900 px-2 py-1 text-xs text-white shadow group-hover:block">
              {shortDate(d.day)}: {d.count}
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-stone-500">
        <span>{shortDate(days[0].day)}</span>
        <span>{shortDate(days[days.length - 1].day)}</span>
      </div>
    </div>
  );
}

export default function ReportPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [links, setLinks] = useState<HubLink[]>([]);
  const [filters, setFilters] = useState({ from: "", to: "", linkId: "" });
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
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
    setLoading(true);
    const res = await api(`/report/reports/clicks${queryString()}`);
    if (res.ok) setRows(await res.json());
    else setError(res.status === 403 ? "Only admins can see the report." : "Could not load the report.");
    setLoading(false);
  }

  // The file needs the Bearer token, so a plain <a href> can't download it.
  // Fetch it, turn it into a temporary browser URL and "click" a download link.
  async function exportExcel() {
    setExporting(true);
    const res = await api(`/report/reports/clicks/export${queryString()}`);
    setExporting(false);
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
  if (!isAdmin) {
    return (
      <Card>
        <EmptyState
          icon={<Lock />}
          title="Admins only"
          text="The link-click report is only available to admin accounts."
        />
        <div className="pb-8 text-center">
          <Link href="/admin" className="text-sm font-medium text-accent hover:underline">Back to links</Link>
        </div>
      </Card>
    );
  }

  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const busiest = rows.reduce<Row | null>((best, r) => (!best || r.count > best.count ? r : best), null);
  const selectedLink = links.find((l) => String(l.id) === filters.linkId);

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={loadReport} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-[1fr_1fr_1.3fr_auto_auto] lg:items-end">
          <Field label="From">
            <Input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
          </Field>
          <Field label="To">
            <Input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
          </Field>
          <Field label="Link">
            <select
              value={filters.linkId}
              onChange={(e) => setFilters({ ...filters, linkId: e.target.value })}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              <option value="">All links</option>
              {links.map((l) => (
                <option key={l.id} value={l.id}>{l.title}</option>
              ))}
            </select>
          </Field>
          <Button type="submit" loading={loading}>Apply filters</Button>
          <Button type="button" variant="secondary" loading={exporting} onClick={exportExcel}>
            {!exporting && <Download />} Export to Excel
          </Button>
        </form>
      </Card>

      {error && <Notice type="error">{error}</Notice>}

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Stat label="Total clicks" value={loading ? "–" : total} hint={selectedLink ? selectedLink.title : "All links"} />
        <Stat label="Days with clicks" value={loading ? "–" : rows.length} />
        <Stat
          label="Busiest day"
          value={loading || !busiest ? "–" : busiest.count}
          hint={busiest ? shortDate(busiest.day) : undefined}
        />
      </div>

      <Card>
        <CardHeader title="Clicks per day" description="Dates are in UTC." />
        {loading ? (
          <div className="p-6"><Skeleton className="h-48" /></div>
        ) : rows.length === 0 ? (
          <EmptyState icon={<Chart />} title="No clicks found" text="Try a wider date range or another link." />
        ) : (
          <>
            <BarChart rows={rows} />
            <div className="max-h-80 overflow-y-auto border-t border-stone-100">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white text-left text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-medium sm:px-6">Day</th>
                    <th scope="col" className="px-5 py-3 text-right font-medium sm:px-6">Clicks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {[...rows].reverse().map((r) => (
                    <tr key={r.day} className="hover:bg-stone-50/60">
                      <td className="px-5 py-2.5 text-stone-700 sm:px-6">{r.day}</td>
                      <td className={cx("px-5 py-2.5 text-right tabular-nums sm:px-6", r === busiest && "font-semibold text-accent")}>
                        {r.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-stone-200 font-semibold">
                  <tr>
                    <td className="px-5 py-3 sm:px-6">Total</td>
                    <td className="px-5 py-3 text-right tabular-nums sm:px-6">{total}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
