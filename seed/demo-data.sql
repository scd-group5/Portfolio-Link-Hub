-- Fake demo data: 6 links and about 200 clicks spread over the last 30 days.
-- The demo users and the profile are created by the auth and profile services themselves.
-- Run with the stack up:  docker compose exec -T db psql -U app -d linkhub < seed/demo-data.sql
-- Running it again replaces the old links and clicks.

BEGIN;

TRUNCATE links, clicks RESTART IDENTITY;  -- empty both tables; ids start again at 1

INSERT INTO links (title, url, position) VALUES
  ('GitHub',           'https://github.com/example',          0),
  ('LinkedIn',         'https://www.linkedin.com/in/example', 1),
  ('Personal blog',    'https://example.com/blog',            2),
  ('CV (PDF)',         'https://example.com/cv.pdf',          3),
  ('YouTube channel',  'https://www.youtube.com/@example',    4),
  ('Book a call',      'https://example.com/book',            5);

-- Same random numbers on every run, so the report looks the same each demo.
SELECT setseed(0.42);

-- 200 clicks: a random time in the last 30 days, and a random link 1-6.
-- power(random(), 2) leans towards small numbers, so the top links get more clicks.
INSERT INTO clicks (link_id, clicked_at)
SELECT
  1 + floor(power(random(), 2) * 6)::int,
  now() - random() * interval '30 days'
FROM generate_series(1, 200);

COMMIT;

-- Show what was created.
SELECT l.id, l.title, count(c.id) AS clicks
FROM links l LEFT JOIN clicks c ON c.link_id = l.id
GROUP BY l.id, l.title ORDER BY l.id;
