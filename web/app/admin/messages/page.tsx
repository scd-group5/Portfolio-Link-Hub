"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, getRole } from "@/lib/api";
import { Lock, Mail } from "@/components/icons";
import { Card, CardHeader, EmptyState, Notice, Skeleton, cx, focusRing } from "@/components/ui";

type Message = { id: number; name: string; email: string; message: string; created_at: string };

// "2026-12-24T12:10:03Z" -> "24 Dec 2026, 13:10" (in the viewer's own time zone)
function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
}

// Contact-form messages, newest first. The same messages are also e-mailed to the owner.
export default function MessagesPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const admin = getRole() === "admin";
    setIsAdmin(admin);
    if (!admin) return;
    api("/notification/messages")
      .then(async (res) => {
        if (res.ok) setMessages(await res.json());
        else setError(res.status === 403 ? "Only admins can read messages." : "Could not load the messages.");
      })
      .finally(() => setLoading(false));
  }, []);

  if (isAdmin === null) return null;
  if (!isAdmin) {
    // Editors can't open this page (the Notification service refuses them too).
    return (
      <Card>
        <EmptyState icon={<Lock />} title="Admins only" text="Contact messages are only available to admin accounts." />
        <div className="pb-8 text-center">
          <Link href="/admin" className="text-sm font-medium text-accent hover:underline">Back to links</Link>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {error && <Notice type="error">{error}</Notice>}

      <Card>
        <CardHeader
          title="Inbox"
          description={loading ? "Loading…" : `${messages.length} message${messages.length === 1 ? "" : "s"} from the contact form`}
        />
        {loading ? (
          <div className="space-y-4 p-6">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}
          </div>
        ) : messages.length === 0 ? (
          <EmptyState icon={<Mail />} title="No messages yet" text="Messages sent through the contact form on your public page will appear here." />
        ) : (
          <ul className="divide-y divide-stone-100">
            {messages.map((m) => (
              <li key={m.id} className="px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <div className="min-w-0">
                    <span className="font-medium text-stone-900">{m.name}</span>{" "}
                    {/* mailto: opens the admin's e-mail app with a reply to the visitor */}
                    <a
                      href={`mailto:${m.email}`}
                      className={cx("break-all rounded text-sm text-accent hover:underline", focusRing)}
                    >
                      {m.email}
                    </a>
                  </div>
                  <time dateTime={m.created_at} className="shrink-0 text-xs text-stone-500">
                    {formatDate(m.created_at)}
                  </time>
                </div>
                {/* Shown as plain text (React escapes it), keeping the visitor's line breaks. */}
                <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-stone-700">{m.message}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
