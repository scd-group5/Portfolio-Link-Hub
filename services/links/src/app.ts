import express, { Request, Response, NextFunction } from "express";
import { pool } from "./db";
import { requireRole } from "./requireRole";
import { errorHandler } from "./errorHandler";

const app = express();
app.use(express.json());

const staff = requireRole("admin", "editor");

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// GET /links -> visible links only (public)
// GET /links?all=true -> every link, including hidden ones (admin or editor)
app.get(
  "/links",
  (req: Request, res: Response, next: NextFunction) =>
    req.query.all === "true" ? staff(req, res, next) : next(),
  async (req, res) => {
    const where = req.query.all === "true" ? "" : "WHERE visible = TRUE";
    const result = await pool.query(
      `SELECT id, title, url, position, visible FROM links ${where} ORDER BY position, id`
    );
    res.json(result.rows);
  }
);

// Accept only http(s) links, so nobody can store e.g. "javascript:" URLs.
function isValidUrl(url: unknown): url is string {
  return typeof url === "string" && /^https?:\/\/\S+$/.test(url);
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

// POST /links {title, url, visible?} -> 201 with the new link, added at the end
app.post("/links", staff, async (req, res) => {
  const { title, url, visible = true } = req.body || {};
  if (!isNonEmpty(title) || !isValidUrl(url) || typeof visible !== "boolean") {
    return res.status(400).json({ error: "title and a valid http(s) url are required" });
  }
  const result = await pool.query(
    `INSERT INTO links (title, url, visible, position)
     VALUES ($1, $2, $3, (SELECT COALESCE(MAX(position) + 1, 0) FROM links))
     RETURNING id, title, url, position, visible`,
    [title.trim(), url, visible]
  );
  res.status(201).json(result.rows[0]);
});

// PATCH /links/reorder {ids: [3, 1, 2]} -> position = place in the array
app.patch("/links/reorder", staff, async (req, res) => {
  const ids = req.body?.ids;
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every(Number.isInteger)) {
    return res.status(400).json({ error: "ids must be a non-empty array of integers" });
  }

  // A transaction: either every position is updated, or none is.
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (let i = 0; i < ids.length; i++) {
      await client.query("UPDATE links SET position = $1 WHERE id = $2", [i, ids[i]]);
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
  res.json({ ok: true });
});

// PUT /links/:id {title?, url?, visible?} -> updates only the fields sent
app.put("/links/:id", staff, async (req, res) => {
  const id = Number(req.params.id);
  const { title, url, visible } = req.body || {};
  if (
    !Number.isInteger(id) ||
    (title !== undefined && !isNonEmpty(title)) ||
    (url !== undefined && !isValidUrl(url)) ||
    (visible !== undefined && typeof visible !== "boolean")
  ) {
    return res.status(400).json({ error: "Invalid id or fields" });
  }
  // COALESCE keeps the old value when a field is not sent (null).
  const result = await pool.query(
    `UPDATE links SET
       title = COALESCE($1, title),
       url = COALESCE($2, url),
       visible = COALESCE($3, visible)
     WHERE id = $4
     RETURNING id, title, url, position, visible`,
    [title?.trim() ?? null, url ?? null, visible ?? null, id]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Link not found" });
  }
  res.json(result.rows[0]);
});

// DELETE /links/:id -> 204, or 404 if it does not exist
app.delete("/links/:id", staff, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid id" });
  }
  const result = await pool.query("DELETE FROM links WHERE id = $1", [id]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Link not found" });
  }
  res.status(204).end();
});

// GET /go/:id -> record the click in the Report service, then redirect to the link
app.get("/go/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid id" });
  }
  const result = await pool.query("SELECT url FROM links WHERE id = $1 AND visible = TRUE", [id]);
  const link = result.rows[0];
  if (!link) {
    return res.status(404).json({ error: "Link not found" });
  }

  // Tell Report about the click. If Report is down or slow (over 1 second),
  // only log it: the visitor must still be redirected.
  try {
    await fetch(`${process.env.REPORT_URL}/clicks`, {
      method: "POST",
      // The shared secret proves to Report that this request comes from Link Hub.
      headers: { "Content-Type": "application/json", "X-Internal-Key": process.env.INTERNAL_KEY ?? "" },
      body: JSON.stringify({ linkId: id }),
      signal: AbortSignal.timeout(1000),
    });
  } catch (err) {
    console.error(`Could not record click for link ${id}:`, (err as Error).message);
  }

  res.redirect(302, link.url);
});

// Must come after all routes: catches any error they throw.
app.use(errorHandler);

export default app;
