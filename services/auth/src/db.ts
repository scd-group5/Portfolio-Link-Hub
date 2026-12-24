import { Pool } from "pg";

// One shared connection pool for the whole service.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Create the users table if it does not exist yet (run on start-up).
export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'editor'))
    )
  `);
}
