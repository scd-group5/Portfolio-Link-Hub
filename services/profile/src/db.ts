import { Pool } from "pg";

// One shared connection pool for the whole service.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Fake demo profile, inserted the first time the service starts.
const demoProjects = [
  { name: "Portfolio Link Hub", description: "Personal site and link hub built with Node.js microservices.", url: "https://example.com/link-hub" },
  { name: "Campus Event Finder", description: "Web app for browsing university events.", url: "https://example.com/events" },
];

// Create the profile table and its single row if they do not exist yet.
export async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS profile (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      cv_text TEXT NOT NULL DEFAULT '',
      projects JSONB NOT NULL DEFAULT '[]'
    )
  `);
  // Only insert when the table is empty, so restarts don't add more rows.
  await pool.query(
    `INSERT INTO profile (name, title, bio, cv_text, projects)
     SELECT $1, $2, $3, $4, $5
     WHERE NOT EXISTS (SELECT 1 FROM profile)`,
    [
      "Alex Example",
      "Software Engineering Student",
      "Final-year student who enjoys building web services.",
      "Education: BSc Software Engineering (2022-2027)\nSkills: TypeScript, Node.js, PostgreSQL, Docker",
      JSON.stringify(demoProjects),
    ]
  );
}
