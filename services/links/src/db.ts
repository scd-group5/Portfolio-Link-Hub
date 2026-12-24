import { Pool } from "pg";

// One shared connection pool for the whole service.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Create the links table if it does not exist yet (run on start-up).
export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS links (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      position INT NOT NULL DEFAULT 0,
      visible BOOLEAN NOT NULL DEFAULT TRUE
    )
  `);
}
