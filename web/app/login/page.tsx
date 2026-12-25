"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, saveToken } from "@/lib/api";
import { Lock } from "@/components/icons";
import { Button, Card, Field, Input, Notice, cx, focusRing } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError(res.status === 401 ? "Wrong email or password." : "Login failed, try again.");
        return;
      }
      const { token } = await res.json();
      saveToken(token);
      router.push("/admin");
    } catch {
      setError("Could not reach the server, try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-stone-900 text-white">
            <Lock className="h-5 w-5" />
          </span>
          <h1 className="font-serif text-3xl text-stone-900">Welcome back</h1>
          <p className="mt-1 text-sm text-stone-500">Log in to manage your site.</p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Email">
              <Input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            {error && <Notice type="error">{error}</Notice>}
            <Button type="submit" loading={loading} className="w-full">
              Log in
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm">
          <Link href="/" className={cx("rounded text-stone-500 hover:text-stone-900", focusRing)}>
            ← Back to the public page
          </Link>
        </p>
      </div>
    </main>
  );
}
