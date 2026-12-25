"use client";

import { useState, FormEvent } from "react";

const empty = { name: "", email: "", message: "" };

// Sends {name, email, message} to the Notification service, which saves it and e-mails the owner.
export default function ContactForm() {
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setStatus("Sending...");
    const res = await fetch("/api/notification/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm(empty);
      setStatus("Thanks! Your message was sent.");
    } else {
      setStatus(res.status === 400 ? "Please fill in every field with a valid e-mail." : "Something went wrong, try again.");
    }
  }

  function update(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  const box = "w-full rounded border px-3 py-2";

  return (
    <section>
      <h2 className="mb-3 text-xl font-semibold">Contact me</h2>
      <form onSubmit={submit} className="space-y-3">
        <input name="name" required placeholder="Your name" value={form.name} onChange={update} className={box} />
        <input name="email" type="email" required placeholder="Your e-mail" value={form.email} onChange={update} className={box} />
        <textarea name="message" required rows={4} placeholder="Message" value={form.message} onChange={update} className={box} />
        <div className="flex items-center gap-4">
          <button type="submit" className="rounded bg-black px-4 py-2 text-white">Send</button>
          {status && <span className="text-sm">{status}</span>}
        </div>
      </form>
    </section>
  );
}
