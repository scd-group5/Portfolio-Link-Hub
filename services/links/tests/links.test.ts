import request from "supertest";
import jwt from "jsonwebtoken";

// Replace the real database with a fake, so tests run without PostgreSQL.
jest.mock("../src/db", () => ({ pool: { query: jest.fn(), connect: jest.fn() } }));
import { pool } from "../src/db";
import app from "../src/app";

const query = pool.query as jest.Mock;
const connect = pool.connect as jest.Mock;
process.env.JWT_SECRET = "test-secret";

const editorToken = jwt.sign({ sub: "2", email: "editor@example.com", role: "editor" }, "test-secret");
const auth = { Authorization: `Bearer ${editorToken}` };

beforeEach(() => {
  query.mockReset();
  connect.mockReset();
});

describe("GET /links", () => {
  test("public request returns only visible links", async () => {
    query.mockResolvedValue({ rows: [{ id: 1, title: "GitHub", url: "https://github.com", position: 0, visible: true }] });
    const res = await request(app).get("/links");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(query.mock.calls[0][0]).toContain("WHERE visible = TRUE");
  });

  test("?all=true without a token returns 401", async () => {
    const res = await request(app).get("/links?all=true");
    expect(res.status).toBe(401);
  });

  test("?all=true with a token includes hidden links", async () => {
    query.mockResolvedValue({ rows: [] });
    const res = await request(app).get("/links?all=true").set(auth);
    expect(res.status).toBe(200);
    expect(query.mock.calls[0][0]).not.toContain("WHERE visible");
  });
});

describe("POST /links", () => {
  test("without a token returns 401", async () => {
    const res = await request(app).post("/links").send({ title: "Blog", url: "https://example.com" });
    expect(res.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  test("with an editor token creates the link", async () => {
    const row = { id: 7, title: "Blog", url: "https://example.com", position: 3, visible: true };
    query.mockResolvedValue({ rows: [row] });
    const res = await request(app).post("/links").set(auth).send({ title: "Blog", url: "https://example.com" });
    expect(res.status).toBe(201);
    expect(res.body).toEqual(row);
  });

  test("an invalid url returns 400", async () => {
    const res = await request(app).post("/links").set(auth).send({ title: "Bad", url: "javascript:alert(1)" });
    expect(res.status).toBe(400);
  });
});

describe("PUT and DELETE /links/:id", () => {
  test("PUT on a missing link returns 404", async () => {
    query.mockResolvedValue({ rowCount: 0, rows: [] });
    const res = await request(app).put("/links/99").set(auth).send({ visible: false });
    expect(res.status).toBe(404);
  });

  test("DELETE removes the link", async () => {
    query.mockResolvedValue({ rowCount: 1 });
    const res = await request(app).delete("/links/1").set(auth);
    expect(res.status).toBe(204);
  });
});

describe("GET /go/:id", () => {
  process.env.REPORT_URL = "http://report.test";
  process.env.INTERNAL_KEY = "test-internal-key";
  let fetchMock: jest.SpyInstance;

  beforeEach(() => {
    fetchMock = jest.spyOn(global, "fetch");
    jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  test("records the click in Report and redirects to the link", async () => {
    query.mockResolvedValue({ rows: [{ url: "https://github.com" }] });
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));

    const res = await request(app).get("/go/5");

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://github.com");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://report.test/clicks",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ linkId: 5 }),
        headers: expect.objectContaining({ "X-Internal-Key": "test-internal-key" }),
      })
    );
  });

  test("still redirects when Report is down", async () => {
    query.mockResolvedValue({ rows: [{ url: "https://github.com" }] });
    fetchMock.mockRejectedValue(new Error("connect ECONNREFUSED"));

    const res = await request(app).get("/go/5");

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("https://github.com");
  });

  test("unknown or hidden link returns 404 and records nothing", async () => {
    query.mockResolvedValue({ rows: [] });
    const res = await request(app).get("/go/99");
    expect(res.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("PATCH /links/reorder", () => {
  test("sets each link's position to its place in the array", async () => {
    const client = { query: jest.fn().mockResolvedValue({}), release: jest.fn() };
    connect.mockResolvedValue(client);

    const res = await request(app).patch("/links/reorder").set(auth).send({ ids: [3, 1, 2] });

    expect(res.status).toBe(200);
    expect(client.query.mock.calls).toEqual([
      ["BEGIN"],
      ["UPDATE links SET position = $1 WHERE id = $2", [0, 3]],
      ["UPDATE links SET position = $1 WHERE id = $2", [1, 1]],
      ["UPDATE links SET position = $1 WHERE id = $2", [2, 2]],
      ["COMMIT"],
    ]);
    expect(client.release).toHaveBeenCalled();
  });

  test("a bad body returns 400", async () => {
    const res = await request(app).patch("/links/reorder").set(auth).send({ ids: "1,2" });
    expect(res.status).toBe(400);
  });
});
