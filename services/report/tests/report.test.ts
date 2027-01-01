import request from "supertest";
import jwt from "jsonwebtoken";
import ExcelJS from "exceljs";

// Replace the real database with a fake, so tests run without PostgreSQL.
jest.mock("../src/db", () => ({ pool: { query: jest.fn() } }));
import { pool } from "../src/db";
import app from "../src/app";

const query = pool.query as jest.Mock;
process.env.JWT_SECRET = "test-secret";
process.env.INTERNAL_KEY = "test-internal-key";
const internal = { "X-Internal-Key": "test-internal-key" };

const token = (role: string) =>
  `Bearer ${jwt.sign({ sub: "1", email: `${role}@example.com`, role }, "test-secret")}`;

beforeEach(() => query.mockReset());

describe("POST /clicks", () => {
  test("saves the click and returns 201", async () => {
    query.mockResolvedValue({ rows: [] });
    const res = await request(app).post("/clicks").set(internal).send({ linkId: 3 });
    expect(res.status).toBe(201);
    expect(query).toHaveBeenCalledWith("INSERT INTO clicks (link_id) VALUES ($1)", [3]);
  });

  test("a missing linkId returns 400", async () => {
    const res = await request(app).post("/clicks").set(internal).send({});
    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  test("without the internal key returns 401 and saves nothing", async () => {
    const res = await request(app).post("/clicks").send({ linkId: 3 });
    expect(res.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  test("with a wrong internal key returns 401", async () => {
    const res = await request(app).post("/clicks").set("X-Internal-Key", "guess").send({ linkId: 3 });
    expect(res.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });
});

describe("GET /reports/clicks", () => {
  test("after one click, the admin sees a count of 1", async () => {
    query.mockResolvedValueOnce({ rows: [] }); // the INSERT
    await request(app).post("/clicks").set(internal).send({ linkId: 3 });

    query.mockResolvedValueOnce({ rows: [{ day: "2026-12-24", count: 1 }] }); // the report
    const res = await request(app)
      .get("/reports/clicks?from=2026-12-01&to=2026-12-31&linkId=3")
      .set("Authorization", token("admin"));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ day: "2026-12-24", count: 1 }]);
    // The filters are passed as SQL parameters, in order.
    expect(query.mock.calls[1][1]).toEqual(["2026-12-01", "2026-12-31", 3]);
  });

  test("an editor token gets 403", async () => {
    const res = await request(app).get("/reports/clicks").set("Authorization", token("editor"));
    expect(res.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });

  test("a badly formatted date returns 400", async () => {
    const res = await request(app).get("/reports/clicks?from=24-12-2026").set("Authorization", token("admin"));
    expect(res.status).toBe(400);
  });
});

describe("GET /reports/clicks/export", () => {
  test("returns an Excel file with the daily counts", async () => {
    query.mockResolvedValue({ rows: [{ day: "2026-12-23", count: 4 }, { day: "2026-12-24", count: 2 }] });

    const res = await request(app)
      .get("/reports/clicks/export")
      .set("Authorization", token("admin"))
      .buffer(true)
      .parse((r, cb) => {
        const chunks: Buffer[] = [];
        r.on("data", (c: Buffer) => chunks.push(c));
        r.on("end", () => cb(null, Buffer.concat(chunks)));
      });

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("spreadsheetml");

    // Open the file with ExcelJS and check its contents.
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(res.body);
    const sheet = workbook.getWorksheet("Clicks")!;
    expect(sheet.getRow(1).values).toEqual([, "Day", "Clicks"]);
    expect(sheet.getRow(2).values).toEqual([, "2026-12-23", 4]);
    expect(sheet.getRow(3).values).toEqual([, "2026-12-24", 2]);
  });

  test("an editor token gets 403", async () => {
    const res = await request(app).get("/reports/clicks/export").set("Authorization", token("editor"));
    expect(res.status).toBe(403);
  });
});
