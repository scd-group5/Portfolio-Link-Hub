"use client";

import { useEffect, useState, FormEvent } from "react";
import { api } from "@/lib/api";
import { ArrowDown, ArrowUp, Eye, EyeOff, LinkIcon, Pencil, Plus, Trash } from "@/components/icons";
import { Badge, Button, Card, CardHeader, EmptyState, IconButton, Input, Notice, Skeleton, Stat, cx } from "@/components/ui";

type Link = { id: number; title: string; url: string; position: number; visible: boolean };
type Message = { type: "success" | "error"; text: string } | null;

// Show the error message a service sent back, e.g. {"error": "..."}.
async function errorText(res: Response) {
  const body = await res.json().catch(() => ({}));
  return body.error || `Request failed (${res.status})`;
}

export default function LinksEditor() {
  const [links, setLinks] = useState<Link[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false); // a change is being saved
  const [message, setMessage] = useState<Message>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [editing, setEditing] = useState<Link | null>(null); // the link being edited, if any

  // Load every link, hidden ones included.
  async function load() {
    const res = await api("/links/links?all=true");
    if (res.ok) setLinks(await res.json());
    else setMessage({ type: "error", text: await errorText(res) });
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  // Run a request; on success reload the list and show `done`, otherwise show the error.
  async function send(path: string, method: string, body: object | undefined, done: string) {
    setBusy(true);
    setMessage(null);
    const res = await api(path, { method, body: body && JSON.stringify(body) });
    setBusy(false);
    if (!res.ok) {
      setMessage({ type: "error", text: await errorText(res) });
      return false;
    }
    await load();
    setMessage({ type: "success", text: done });
    return true;
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    if (await send("/links/links", "POST", { title: newTitle, url: newUrl }, "Link added.")) {
      setNewTitle("");
      setNewUrl("");
    }
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const { id, title, url } = editing;
    if (await send(`/links/links/${id}`, "PUT", { title, url }, "Link updated.")) setEditing(null);
  }

  // Swap a link with its neighbour, then save the new order of ids.
  function move(index: number, step: -1 | 1) {
    const ids = links.map((l) => l.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    send("/links/links/reorder", "PATCH", { ids }, "Order saved.");
  }

  const visibleCount = links.filter((l) => l.visible).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Stat label="Total links" value={loading ? "–" : links.length} />
        <Stat label="Visible" value={loading ? "–" : visibleCount} hint="Shown on the public page" />
        <Stat label="Hidden" value={loading ? "–" : links.length - visibleCount} />
      </div>

      <Card>
        <CardHeader title="Add a link" description="New links are added at the end of the list." />
        <form onSubmit={add} className="flex flex-col gap-3 p-5 sm:flex-row sm:p-6">
          <Input required aria-label="Title" placeholder="Title, e.g. GitHub" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          <Input
            required
            type="url"
            aria-label="URL"
            placeholder="https://…"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
          />
          <Button type="submit" disabled={busy} className="shrink-0">
            <Plus /> Add link
          </Button>
        </form>
      </Card>

      {message && <Notice type={message.type}>{message.text}</Notice>}

      <Card>
        <CardHeader title="Your links" description="Use the arrows to change the order visitors see." />
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : links.length === 0 ? (
          <EmptyState icon={<LinkIcon />} title="No links yet" text="Add your first link above and it will appear on your public page." />
        ) : (
          <ul className="divide-y divide-stone-100">
            {links.map((link, i) =>
              editing?.id === link.id ? (
                <li key={link.id} className="bg-stone-50/60 px-5 py-4 sm:px-6">
                  <form onSubmit={saveEdit} className="flex flex-col gap-3 sm:flex-row">
                    <Input
                      required
                      aria-label="Title"
                      value={editing.title}
                      onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    />
                    <Input
                      required
                      type="url"
                      aria-label="URL"
                      value={editing.url}
                      onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                    />
                    <div className="flex shrink-0 gap-2">
                      <Button type="submit" loading={busy}>Save</Button>
                      <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
                    </div>
                  </form>
                </li>
              ) : (
                <li key={link.id} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-stone-50/60 sm:px-6">
                  <div className="flex flex-col">
                    <IconButton label={`Move ${link.title} up`} disabled={i === 0 || busy} onClick={() => move(i, -1)} className="h-6">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label={`Move ${link.title} down`}
                      disabled={i === links.length - 1 || busy}
                      onClick={() => move(i, 1)}
                      className="h-6"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                  <div className={cx("min-w-0 flex-1", !link.visible && "opacity-55")}>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-medium break-words text-stone-900">{link.title}</span>
                      {link.visible ? <Badge tone="accent">Visible</Badge> : <Badge>Hidden</Badge>}
                    </div>
                    <p className="truncate text-sm text-stone-500">{link.url}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <IconButton label={`Edit ${link.title}`} onClick={() => setEditing(link)}>
                      <Pencil />
                    </IconButton>
                    <IconButton
                      label={link.visible ? `Hide ${link.title}` : `Show ${link.title}`}
                      disabled={busy}
                      onClick={() =>
                        send(`/links/links/${link.id}`, "PUT", { visible: !link.visible }, link.visible ? "Link hidden." : "Link visible again.")
                      }
                    >
                      {link.visible ? <EyeOff /> : <Eye />}
                    </IconButton>
                    <IconButton
                      label={`Delete ${link.title}`}
                      disabled={busy}
                      className="hover:bg-red-50 hover:text-red-700"
                      onClick={() =>
                        confirm(`Delete "${link.title}"?`) && send(`/links/links/${link.id}`, "DELETE", undefined, "Link deleted.")
                      }
                    >
                      <Trash />
                    </IconButton>
                  </div>
                </li>
              )
            )}
          </ul>
        )}
      </Card>
    </div>
  );
}
