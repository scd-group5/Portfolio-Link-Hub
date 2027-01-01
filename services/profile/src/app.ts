import express from "express";
import { pool } from "./db";
import { requireRole } from "./requireRole";
import { errorHandler } from "./errorHandler";

const app = express();
app.use(express.json());

const FIELDS = "name, title, bio, cv_text, projects";

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// GET /profile -> the owner's profile (public)
app.get("/profile", async (_req, res) => {
  const result = await pool.query(`SELECT ${FIELDS} FROM profile ORDER BY id LIMIT 1`);
  if (!result.rows[0]) {
    return res.status(404).json({ error: "Profile not found" });
  }
  res.json(result.rows[0]);
});

// Each project needs a name; description and url are optional text.
function isValidProjects(projects: unknown) {
  return (
    Array.isArray(projects) &&
    projects.every(
      (p) =>
        p && typeof p.name === "string" && p.name.trim() !== "" &&
        (p.description === undefined || typeof p.description === "string") &&
        (p.url === undefined || typeof p.url === "string")
    )
  );
}

// PUT /profile {name, title, bio, cv_text, projects} -> the updated profile (admin or editor)
app.put("/profile", requireRole("admin", "editor"), async (req, res) => {
  const { name, title = "", bio = "", cv_text = "", projects = [] } = req.body || {};
  if (typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({ error: "name is required" });
  }
  if (![title, bio, cv_text].every((v) => typeof v === "string") || !isValidProjects(projects)) {
    return res.status(400).json({ error: "title, bio and cv_text must be text; projects a list with names" });
  }

  // The table only ever holds one row, so no WHERE is needed.
  const result = await pool.query(
    `UPDATE profile SET name = $1, title = $2, bio = $3, cv_text = $4, projects = $5
     RETURNING ${FIELDS}`,
    [name.trim(), title, bio, cv_text, JSON.stringify(projects)]
  );
  res.json(result.rows[0]);
});

// Must come after all routes: catches any error they throw.
app.use(errorHandler);

export default app;
