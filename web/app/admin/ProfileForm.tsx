"use client";

import { useEffect, useState, FormEvent } from "react";
import { api } from "@/lib/api";
import { Button, Card, CardHeader, Field, Input, Notice, Skeleton, Textarea } from "@/components/ui";

type Project = { name: string; description?: string; url?: string };

// Projects are edited as text, one per line: "Name | Description | URL".
function projectsToText(projects: Project[]) {
  return projects.map((p) => [p.name, p.description, p.url].filter(Boolean).join(" | ")).join("\n");
}

function textToProjects(text: string): Project[] {
  return text
    .split("\n")
    .map((line) => line.split("|").map((part) => part.trim()))
    .filter(([name]) => name)
    .map(([name, description, url]) => ({
      name,
      ...(description && { description }),
      ...(url && { url }),
    }));
}

export default function ProfileForm() {
  const [form, setForm] = useState({ name: "", title: "", bio: "", cv_text: "", projects: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    api("/profile/profile").then(async (res) => {
      if (res.ok) {
        const p = await res.json();
        setForm({ name: p.name, title: p.title, bio: p.bio, cv_text: p.cv_text, projects: projectsToText(p.projects) });
      } else {
        setMessage({ type: "error", text: "Could not load the profile." });
      }
      setLoading(false);
    });
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const res = await api("/profile/profile", {
      method: "PUT",
      body: JSON.stringify({ ...form, projects: textToProjects(form.projects) }),
    });
    const body = await res.json().catch(() => ({}));
    setSaving(false);
    setMessage(res.ok ? { type: "success", text: "Profile saved." } : { type: "error", text: body.error || "Save failed." });
  }

  // One handler for every field: the input's name says which field changed.
  function update(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  if (loading) {
    return (
      <Card className="space-y-4 p-6">
        {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10" />)}
      </Card>
    );
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <Card>
        <CardHeader title="About you" description="Shown at the top of your public page." />
        <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
          <Field label="Name">
            <Input name="name" required value={form.name} onChange={update} />
          </Field>
          <Field label="Title">
            <Input name="title" placeholder="e.g. Software Engineer" value={form.title} onChange={update} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Bio">
              <Textarea name="bio" rows={3} value={form.bio} onChange={update} />
            </Field>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="CV and projects" />
        <div className="space-y-5 p-5 sm:p-6">
          <Field label="CV" hint="Line breaks are kept on the public page.">
            <Textarea name="cv_text" rows={6} value={form.cv_text} onChange={update} />
          </Field>
          <Field label="Projects" hint="One project per line: Name | Description | URL. Description and URL are optional.">
            <Textarea name="projects" rows={4} value={form.projects} onChange={update} className="font-mono text-[13px]" />
          </Field>
        </div>
      </Card>

      {message && <Notice type={message.type}>{message.text}</Notice>}

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>Save profile</Button>
      </div>
    </form>
  );
}
