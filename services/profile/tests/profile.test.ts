import request from "supertest";
import jwt from "jsonwebtoken";

// Replace the real database with a fake, so tests run without PostgreSQL.
jest.mock("../src/db", () => ({ pool: { query: jest.fn() } }));
import { pool } from "../src/db";
import app from "../src/app";

const query = pool.query as jest.Mock;
process.env.JWT_SECRET = "test-secret";

const auth = {
  Authorization: `Bearer ${jwt.sign({ sub: "2", email: "editor@example.com", role: "editor" }, "test-secret")}`,
};

const profile = {
  name: "Alex Example",
  title: "Software Engineering Student",
  bio: "Bio",
  cv_text: "CV",
  projects: [{ name: "Link Hub", description: "A project", url: "https://example.com" }],
};

beforeEach(() => query.mockReset());

test("GET /profile returns the profile", async () => {
  query.mockResolvedValue({ rows: [profile] });
  const res = await request(app).get("/profile");
  expect(res.status).toBe(200);
  expect(res.body).toEqual(profile);
});

test("PUT /profile without a token returns 401", async () => {
  const res = await request(app).put("/profile").send(profile);
  expect(res.status).toBe(401);
  expect(query).not.toHaveBeenCalled();
});

test("PUT /profile with an empty name returns 400", async () => {
  const res = await request(app).put("/profile").set(auth).send({ ...profile, name: "  " });
  expect(res.status).toBe(400);
  expect(query).not.toHaveBeenCalled();
});

test("PUT /profile with an editor token saves the profile", async () => {
  query.mockResolvedValue({ rows: [profile] });
  const res = await request(app).put("/profile").set(auth).send(profile);
  expect(res.status).toBe(200);
  expect(res.body).toEqual(profile);
  // projects is stored as JSON text in the jsonb column
  expect(query.mock.calls[0][1][4]).toBe(JSON.stringify(profile.projects));
});

test("PUT /profile with a project without a name returns 400", async () => {
  const res = await request(app).put("/profile").set(auth).send({ ...profile, projects: [{ url: "x" }] });
  expect(res.status).toBe(400);
});
