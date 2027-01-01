import express, { Request, Response } from "express";
import ExcelJS from "exceljs";
import { timingSafeEqual } from "node:crypto";
import { pool } from "./db";
import { requireRole } from "./requireRole";
import { errorHandler } from "./errorHandler";

const app = express();
app.use(express.json());

const adminOnly = requireRole("admin");

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// True if the request carries the shared secret in the X-Internal-Key header.
// timingSafeEqual compares in constant time, so the key can't be guessed by measuring
// how long the comparison takes. If INTERNAL_KEY isn't set, nothing is accepted.
function hasInternalKey(req: Request) {
  const expected = process.env.INTERNAL_KEY;
  const given = req.get("X-Internal-Key");
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// POST /clicks {linkId} -> 201. Only for the Link Hub service (on every /go/:id),
// which proves it with the internal key; visitors can't add fake clicks.
app.post("/clicks", async (req, res) => {
  if (!hasInternalKey(req)) {
    return res.status(401).json({ error: "Internal key missing or wrong" });
  }
  const linkId = req.body?.linkId;
  if (!Number.isInteger(linkId) || linkId < 1) {
    return res.status(400).json({ error: "linkId must be a positive integer" });
  }
  await pool.query("INSERT INTO clicks (link_id) VALUES ($1)", [linkId]);
  res.status(201).json({ ok: true });
});

const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Turn ?from=YYYY-MM-DD&to=YYYY-MM-DD&linkId=N into a SQL WHERE clause.
// Values go in params ($1, $2, ...), never straight into the SQL text.
function buildFilter(q: Request["query"]) {
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (q.from !== undefined) {
    if (typeof q.from !== "string" || !DATE.test(q.from)) return null;
    params.push(q.from);
    conditions.push(`clicked_at >= $${params.length}::date`);
  }
  if (q.to !== undefined) {
    if (typeof q.to !== "string" || !DATE.test(q.to)) return null;
    params.push(q.to);
    // "to" is inclusive: everything before the start of the next day.
    conditions.push(`clicked_at < $${params.length}::date + 1`);
  }
  if (q.linkId !== undefined) {
    const linkId = Number(q.linkId);
    if (!Number.isInteger(linkId)) return null;
    params.push(linkId);
    conditions.push(`link_id = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return { where, params };
}

// Number of clicks per day (UTC) that match the filters, oldest day first.
async function clicksPerDay(req: Request, res: Response) {
  const filter = buildFilter(req.query);
  if (!filter) {
    res.status(400).json({ error: "from/to must be YYYY-MM-DD and linkId an integer" });
    return null;
  }
  const result = await pool.query(
    `SELECT to_char(clicked_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
     FROM clicks ${filter.where}
     GROUP BY day ORDER BY day`,
    filter.params
  );
  return result.rows as { day: string; count: number }[];
}

// GET /reports/clicks?from=&to=&linkId= -> [{day, count}] (admin only)
app.get("/reports/clicks", adminOnly, async (req, res) => {
  const rows = await clicksPerDay(req, res);
  if (rows) res.json(rows);
});

// GET /reports/clicks/export?from=&to=&linkId= -> the same data as an .xlsx file (admin only)
app.get("/reports/clicks/export", adminOnly, async (req, res) => {
  const rows = await clicksPerDay(req, res);
  if (!rows) return;

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Clicks");
  sheet.columns = [
    { header: "Day", key: "day", width: 14 },
    { header: "Clicks", key: "count", width: 10 },
  ];
  sheet.addRows(rows);
  sheet.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="clicks-report.xlsx"');
  res.send(Buffer.from(buffer));
});

// Must come after all routes: catches any error they throw.
app.use(errorHandler);

export default app;
