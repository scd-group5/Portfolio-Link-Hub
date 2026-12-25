"use client";

import { useState, FormEvent } from "react";
import { Button, Field, Input, Notice, Textarea } from "@/components/ui";

const empty = { name: "", email: "", message: "" };

// Sends {name, email, message} to the Notification service, which saves it and e-mails the owner.
export default function ContactForm() {
  const [form, setForm] = useState(empty);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setResult(null);
    try {
      const res = await fetch("/api/notification/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setForm(empty);
        setResult({ type: "success", text: "Thanks! Your message was sent." });
      } else {
        setResult({
          type: "error",
          text: res.status === 400 ? "Please fill in every field with a valid e-mail." : "Something went wrong, try again.",
        });
      }
    } catch {
      setResult({ type: "error", text: "Could not reach the server, try again." });
    } finally {
      setSending(false);
    }
  }

  function update(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <Input name="name" required autoComplete="name" value={form.name} onChange={update} />
        </Field>
        <Field label="E-mail">
          <Input name="email" type="email" required autoComplete="email" value={form.email} onChange={update} />
        </Field>
      </div>
      <Field label="Message">
        <Textarea name="message" required rows={5} value={form.message} onChange={update} />
      </Field>
      {result && <Notice type={result.type}>{result.text}</Notice>}
      <Button type="submit" loading={sending} className="w-full sm:w-auto">
        {sending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
