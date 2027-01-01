import request from "supertest";
import jwt from "jsonwebtoken";

// Fake database: tests run without PostgreSQL.
jest.mock("../src/db", () => ({ pool: { query: jest.fn() } }));
import { pool } from "../src/db";
import app from "../src/app";

const query = pool.query as jest.Mock;
process.env.JWT_SECRET = "test-secret";
const adminToken = jwt.sign({ sub: "1", email: "admin@example.com", role: "admin" }, "test-secret");

test("broken JSON gets a short JSON 400, with no stack trace", async () => {
  const res = await request(app).post("/anything").set("Content-Type", "application/json").send("{bad json");
  expect(res.status).toBe(400);
  expect(res.headers["content-type"]).toContain("application/json");
  expect(res.body.error).toMatch(/^Invalid request/);
  expect(res.text).not.toContain("node_modules"); // no file paths leak out
});

test("a database failure gets a generic JSON 500", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {}); // keep the test output clean
  query.mockRejectedValue(new Error("connection refused at /secret/path"));
  const res = await request(app).get("/reports/clicks").set("Authorization", `Bearer ${adminToken}`);
  expect(res.status).toBe(500);
  expect(res.body).toEqual({ error: "Internal server error" });
});
