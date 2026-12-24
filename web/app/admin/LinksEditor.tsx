"use client";

import { useEffect, useState, FormEvent } from "react";
import { api } from "@/lib/api";

type Link = { id: number; title: string; url: string; position: number; visible: boolean };

// Show the error message a service sent back, e.g. {"error": "..."}.
async function errorText(res: Response) {
  const body = await res.json().catch(() => ({}));
  return body.error || `Request failed (${res.status})`;
}

export default function LinksEditor() {
  const [links, setLinks] = useState<Link[]>([]);
  const [error, setError] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [editing, setEditing] = useState<Link | null>(null); // the link being edited, if any

  // Load every link, hidden ones included.
  async function load() {
    const res = await api("/links/links?all=true");
    if (res.ok) setLinks(await res.json());
    else setError(await errorText(res));
  }

  useEffect(() => {
    load();
  }, []);

  // Run a request; on success reload the list, otherwise show the error.
  async function send(path: string, method: string, body?: object) {
    setError("");
    const res = await api(path, { method, body: body && JSON.stringify(body) });
    if (!res.ok) {
      setError(await errorText(res));
      return false;
    }
    await load();
    return true;
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await send("/links/links", "POST", { title: newTitle, url: newUrl })) {
      setNewTitle("");
      setNewUrl("");
    }
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const { id, title, url } = editing;
    if (await send(`/links/links/${id}`, "PUT", { title, url })) setEditing(null);
  }

  // Swap a link with its neighbour, then save the new order of ids.
  function move(index: number, step: -1 | 1) {
    const ids = links.map((l) => l.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    send("/links/links/reorder", "PATCH", { ids });
  }

  return (
    <section className="mb-12">
      <h2 className="mb-4 text-xl font-semibold">Links</h2>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <table className="mb-6 w-full text-left text-sm">
        <thead>
          <tr className="border-b">
            <th className="py-2">Title</th>
            <th>URL</th>
            <th>Order</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {links.map((link, i) =>
            editing?.id === link.id ? (
              <tr key={link.id} className="border-b">
                <td className="py-2 pr-2">
                  <input
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className="w-full rounded border px-2 py-1"
                  />
                </td>
                <td className="pr-2">
                  <input
                    value={editing.url}
                    onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                    className="w-full rounded border px-2 py-1"
                  />
                </td>
                <td />
                <td className="space-x-2">
                  <button onClick={saveEdit} className="underline">Save</button>
                  <button onClick={() => setEditing(null)} className="underline">Cancel</button>
                </td>
              </tr>
            ) : (
              <tr key={link.id} className={`border-b ${link.visible ? "" : "text-gray-400"}`}>
                <td className="py-2">{link.title}{!link.visible && " (hidden)"}</td>
                <td className="max-w-xs truncate">{link.url}</td>
                <td className="space-x-1">
                  <button disabled={i === 0} onClick={() => move(i, -1)} className="disabled:opacity-30">↑</button>
                  <button disabled={i === links.length - 1} onClick={() => move(i, 1)} className="disabled:opacity-30">↓</button>
                </td>
                <td className="space-x-2">
                  <button onClick={() => setEditing(link)} className="underline">Edit</button>
                  <button
                    onClick={() => send(`/links/links/${link.id}`, "PUT", { visible: !link.visible })}
                    className="underline"
                  >
                    {link.visible ? "Hide" : "Show"}
                  </button>
                  <button
                    onClick={() => confirm(`Delete "${link.title}"?`) && send(`/links/links/${link.id}`, "DELETE")}
                    className="text-red-600 underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            )
          )}
          {links.length === 0 && (
            <tr>
              <td colSpan={4} className="py-4 text-gray-500">No links yet.</td>
            </tr>
          )}
        </tbody>
      </table>

      <form onSubmit={add} className="flex gap-2">
        <input
          required
          placeholder="Title"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          className="flex-1 rounded border px-3 py-2"
        />
        <input
          required
          type="url"
          placeholder="https://..."
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          className="flex-1 rounded border px-3 py-2"
        />
        <button type="submit" className="rounded bg-black px-4 py-2 text-white">Add link</button>
      </form>
    </section>
  );
}
