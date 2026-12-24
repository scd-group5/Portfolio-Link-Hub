import request from "supertest";
import jwt from "jsonwebtoken";

// Fake database and fake mailer: tests need neither PostgreSQL nor Mailtrap.
jest.mock("../src/db", () => ({ pool: { query: jest.fn() } }));
jest.mock("../src/mailer", () => ({ sendToOwner: jest.fn() }));
import { pool } from "../src/db";
import { sendToOwner } from "../src/mailer";
import app from "../src/app";

const query = pool.query as jest.Mock;
const mailer = sendToOwner as jest.Mock;
process.env.JWT_SECRET = "test-secret";

const token = (role: string) =>
  `Bearer ${jwt.sign({ sub: "1", email: `${role}@example.com`, role }, "test-secret")}`;

const valid = { name: "Sam Visitor", email: "sam@example.com", message: "Hello!" };

beforeEach(() => {
  query.mockReset().mockResolvedValue({ rows: [] });
  mailer.mockReset().mockResolvedValue(undefined);
});

describe("POST /contact", () => {
  test("a missing field returns 400 and sends nothing", async () => {
    const res = await request(app).post("/contact").send({ name: "Sam", email: "sam@example.com" });
    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
    expect(mailer).not.toHaveBeenCalled();
  });

  test("an invalid e-mail returns 400", async () => {
    const res = await request(app).post("/contact").send({ ...valid, email: "not-an-email" });
    expect(res.status).toBe(400);
  });

  test("a valid request saves the message, calls the mailer and returns 201", async () => {
    const res = await request(app).post("/contact").send(valid);
    expect(res.status).toBe(201);
    expect(query).toHaveBeenCalledWith(expect.stringContaining("INSERT INTO messages"), [
      "Sam Visitor",
      "sam@example.com",
      "Hello!",
    ]);
    expect(mailer).toHaveBeenCalledWith(valid);
  });

  test("still returns 201 if the mail server fails (message is saved)", async () => {
    mailer.mockRejectedValue(new Error("SMTP down"));
    jest.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app).post("/contact").send(valid);
    expect(res.status).toBe(201);
    expect(query).toHaveBeenCalled();
  });
});

describe("GET /messages", () => {
  test("admin gets the messages", async () => {
    query.mockResolvedValue({ rows: [{ id: 1, ...valid }] });
    const res = await request(app).get("/messages").set("Authorization", token("admin"));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  test("editor gets 403", async () => {
    const res = await request(app).get("/messages").set("Authorization", token("editor"));
    expect(res.status).toBe(403);
  });
});
