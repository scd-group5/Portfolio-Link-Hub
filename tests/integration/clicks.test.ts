// Integration test: Auth + Link Hub + Report working together, over real HTTP.
// Needs the whole system running first:  docker compose up -d
const AUTH = process.env.AUTH_URL || "http://localhost:4001";
const LINKS = process.env.LINKS_URL || "http://localhost:4002";
const REPORT = process.env.REPORT_URL || "http://localhost:4005";

async function login(email: string, password: string): Promise<string> {
  const res = await fetch(`${AUTH}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  expect(res.status).toBe(200);
  return (await res.json()).token;
}

// Total clicks the Report service has for one link (all days added together).
async function clickCount(linkId: number, token: string): Promise<number> {
  const res = await fetch(`${REPORT}/reports/clicks?linkId=${linkId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(res.status).toBe(200);
  const rows: { count: number }[] = await res.json();
  return rows.reduce((sum, row) => sum + row.count, 0);
}

let adminToken: string;
let linkId: number;

beforeAll(async () => {
  adminToken = await login("admin@example.com", "admin123");

  // Create our own link so the test doesn't depend on the seed data.
  const res = await fetch(`${LINKS}/links`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ title: "Integration test link", url: "https://example.com/integration" }),
  });
  expect(res.status).toBe(201);
  linkId = (await res.json()).id;
});

afterAll(async () => {
  // Remove the test link again.
  await fetch(`${LINKS}/links/${linkId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  });
});

test("clicking a link through Link Hub adds 1 to its count in Report", async () => {
  const before = await clickCount(linkId, adminToken);

  // redirect: "manual" stops fetch from following the 302 to example.com.
  const res = await fetch(`${LINKS}/go/${linkId}`, { redirect: "manual" });
  expect(res.status).toBe(302);
  expect(res.headers.get("location")).toBe("https://example.com/integration");

  const after = await clickCount(linkId, adminToken);
  expect(after).toBe(before + 1);
});

test("a token from Auth with the editor role is refused by Report", async () => {
  const editorToken = await login("editor@example.com", "editor123");
  const res = await fetch(`${REPORT}/reports/clicks`, {
    headers: { Authorization: `Bearer ${editorToken}` },
  });
  expect(res.status).toBe(403);
});
