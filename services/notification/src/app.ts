import express from "express";
import { pool } from "./db";
import { sendToOwner } from "./mailer";
import { requireRole } from "./requireRole";
import { errorHandler } from "./errorHandler";

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim() !== "" && value.length <= maxLength;
}

// POST /contact {name, email, message} -> 201, saves the message and e-mails the owner
app.post("/contact", async (req, res) => {
  const { name, email, message } = req.body || {};
  if (!isText(name, 100) || !isText(email, 200) || !EMAIL.test(email) || !isText(message, 5000)) {
    return res.status(400).json({ error: "name, a valid email and message are required" });
  }

  const msg = { name: name.trim(), email: email.trim(), message: message.trim() };
  await pool.query("INSERT INTO messages (name, email, message) VALUES ($1, $2, $3)", [
    msg.name,
    msg.email,
    msg.message,
  ]);

  // The message is already saved, so a mail problem should not lose it:
  // log the error and still answer 201 (the owner can read it at GET /messages).
  try {
    await sendToOwner(msg);
  } catch (err) {
    const e = err as Error & { code?: string };
    console.error("Could not e-mail the owner:", e.message || e.code);
  }

  res.status(201).json({ ok: true });
});

// GET /messages -> all contact messages, newest first (admin only)
app.get("/messages", requireRole("admin"), async (_req, res) => {
  const result = await pool.query(
    "SELECT id, name, email, message, created_at FROM messages ORDER BY created_at DESC"
  );
  res.json(result.rows);
});

// Must come after all routes: catches any error they throw.
app.use(errorHandler);

export default app;
