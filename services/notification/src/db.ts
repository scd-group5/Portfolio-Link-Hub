import { Pool } from "pg";

// One shared connection pool for the whole service.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Create the messages table if it does not exist yet (run on start-up).
export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}
