import "dotenv/config";
import bcrypt from "bcrypt";
import { pool, initDb } from "./db";

// Fake demo accounts only.
const users = [
  { email: "admin@example.com", password: "admin123", role: "admin" },
  { email: "editor@example.com", password: "editor123", role: "editor" },
];

async function seed() {
  await initDb();
  for (const u of users) {
    const hash = await bcrypt.hash(u.password, 10);
    // If the user already exists, reset the password and role instead of failing.
    await pool.query(
      `INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET password_hash = $2, role = $3`,
      [u.email, hash, u.role]
    );
    console.log(`Seeded ${u.email} (${u.role})`);
  }
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
