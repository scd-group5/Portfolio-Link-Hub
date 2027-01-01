import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "./db";
import { requireRole } from "./requireRole";
import { errorHandler } from "./errorHandler";

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// POST /login {email, password} -> 200 {token} or 401
app.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "email and password are required" });
  }

  const result = await pool.query(
    "SELECT id, email, password_hash, role FROM users WHERE email = $1",
    [email]
  );
  const user = result.rows[0];

  // Same 401 for "no such user" and "wrong password", so we don't reveal which emails exist.
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const token = jwt.sign(
    { sub: String(user.id), email: user.email, role: user.role },
    process.env.JWT_SECRET as string,
    { expiresIn: "1d" }
  );
  res.json({ token });
});

// GET /me -> the user stored in the token
app.get("/me", requireRole("admin", "editor"), (req, res) => {
  const { sub, email, role } = req.user!;
  res.json({ id: Number(sub), email, role });
});

// Must come after all routes: catches any error they throw.
app.use(errorHandler);

export default app;
