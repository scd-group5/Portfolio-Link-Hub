"use client";

import { useEffect, useState, FormEvent } from "react";
import { api } from "@/lib/api";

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
  const [message, setMessage] = useState("");

  useEffect(() => {
    api("/profile/profile").then(async (res) => {
      if (!res.ok) return setMessage("Could not load the profile");
      const p = await res.json();
      setForm({ name: p.name, title: p.title, bio: p.bio, cv_text: p.cv_text, projects: projectsToText(p.projects) });
    });
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    const res = await api("/profile/profile", {
      method: "PUT",
      body: JSON.stringify({ ...form, projects: textToProjects(form.projects) }),
    });
    const body = await res.json().catch(() => ({}));
    setMessage(res.ok ? "Profile saved" : body.error || "Save failed");
  }

  // One handler for every field: the input's name says which field changed.
  function update(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  const box = "w-full rounded border px-3 py-2";

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Profile</h2>
      <form onSubmit={save} className="space-y-3">
        <label className="block">Name<input name="name" required value={form.name} onChange={update} className={box} /></label>
        <label className="block">Title<input name="title" value={form.title} onChange={update} className={box} /></label>
        <label className="block">Bio<textarea name="bio" rows={3} value={form.bio} onChange={update} className={box} /></label>
        <label className="block">CV<textarea name="cv_text" rows={5} value={form.cv_text} onChange={update} className={box} /></label>
        <label className="block">
          Projects <span className="text-sm text-gray-500">(one per line: Name | Description | URL)</span>
          <textarea name="projects" rows={4} value={form.projects} onChange={update} className={box} />
        </label>
        <div className="flex items-center gap-4">
          <button type="submit" className="rounded bg-black px-4 py-2 text-white">Save profile</button>
          {message && <span className="text-sm">{message}</span>}
        </div>
      </form>
    </section>
  );
}
