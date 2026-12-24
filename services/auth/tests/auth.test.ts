import request from "supertest";
import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// Replace the real database with a fake, so tests run without PostgreSQL.
jest.mock("../src/db", () => ({ pool: { query: jest.fn() } }));
import { pool } from "../src/db";
import app from "../src/app";
import { requireRole } from "../src/requireRole";

const query = pool.query as jest.Mock;
process.env.JWT_SECRET = "test-secret";

let adminRow: { id: number; email: string; password_hash: string; role: string };

beforeAll(async () => {
  adminRow = {
    id: 1,
    email: "admin@example.com",
    password_hash: await bcrypt.hash("admin123", 4),
    role: "admin",
  };
});

beforeEach(() => query.mockReset());

describe("POST /login", () => {
  test("correct login returns a token with the user's role", async () => {
    query.mockResolvedValue({ rows: [adminRow] });
    const res = await request(app)
      .post("/login")
      .send({ email: "admin@example.com", password: "admin123" });

    expect(res.status).toBe(200);
    const payload = jwt.verify(res.body.token, "test-secret") as any;
    expect(payload).toMatchObject({ sub: "1", email: "admin@example.com", role: "admin" });
  });

  test("wrong password returns 401", async () => {
    query.mockResolvedValue({ rows: [adminRow] });
    const res = await request(app)
      .post("/login")
      .send({ email: "admin@example.com", password: "wrong" });
    expect(res.status).toBe(401);
  });

  test("unknown email returns 401", async () => {
    query.mockResolvedValue({ rows: [] });
    const res = await request(app)
      .post("/login")
      .send({ email: "nobody@example.com", password: "x" });
    expect(res.status).toBe(401);
  });

  test("missing fields return 400", async () => {
    const res = await request(app).post("/login").send({});
    expect(res.status).toBe(400);
  });
});

describe("GET /me", () => {
  test("returns the user from the token", async () => {
    const token = jwt.sign({ sub: "2", email: "editor@example.com", role: "editor" }, "test-secret");
    const res = await request(app).get("/me").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 2, email: "editor@example.com", role: "editor" });
  });

  test("returns 401 without a token", async () => {
    const res = await request(app).get("/me");
    expect(res.status).toBe(401);
  });
});

describe("requireRole", () => {
  // A tiny app with an admin-only route, just to test the middleware.
  const testApp = express();
  testApp.get("/admin-only", requireRole("admin"), (_req, res) => {
    res.json({ ok: true });
  });

  test("returns 403 for the wrong role", async () => {
    const token = jwt.sign({ sub: "2", email: "editor@example.com", role: "editor" }, "test-secret");
    const res = await request(testApp).get("/admin-only").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  test("returns 401 for a token signed with another secret", async () => {
    const token = jwt.sign({ sub: "1", email: "admin@example.com", role: "admin" }, "other-secret");
    const res = await request(testApp).get("/admin-only").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  test("lets the right role through", async () => {
    const token = jwt.sign({ sub: "1", email: "admin@example.com", role: "admin" }, "test-secret");
    const res = await request(testApp).get("/admin-only").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});
