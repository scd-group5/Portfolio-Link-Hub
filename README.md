# Portfolio Link Hub

A personal website and link hub (SWEG5107 group project, option P1). The owner manages a profile, CV and projects and keeps all their links on one public page. Visitors can send a contact message that is e-mailed to the owner, and the owner sees a link-click report that can be filtered and exported to Excel.

All data in this project is fake.

## Features

1. **Profile, CV and projects.** Edited in the admin page and shown on the public page.
2. **Links on one page.** Add, edit, delete, reorder and hide links.
3. **Contact form.** Saves the message and e-mails the owner through Nodemailer (Mailtrap sandbox).
4. **Link-click report.** Clicks per day, filtered by date range and link, exported to Excel.

Login has two roles: **admin** (everything) and **editor** (links and profile only; no report).

## Architecture

Five Node.js/Express services and a Next.js web app. Each runs in its own Docker container and they all share one PostgreSQL database. The services call each other directly over HTTP (sequential composition, direct integration).

```
Browser ──> web (Next.js, :3000)
              │  /api/<service>/<path> is forwarded (Next.js rewrites)
              ├──> auth          :4001  login, JWT, roles
              ├──> links         :4002  links CRUD, reorder, /go/:id ──POST /clicks──> report
              ├──> profile       :4003  profile, CV, projects
              ├──> notification  :4004  contact form ──SMTP (Nodemailer)──> Mailtrap
              └──> report        :4005  clicks per day, Excel export (ExcelJS)
                                  all ──> PostgreSQL 16 (db :5432)
```

| Component | Provides | Requires |
| --- | --- | --- |
| auth | `POST /login`, `GET /me`, `requireRole` middleware | PostgreSQL |
| links | `/links` CRUD, `PATCH /links/reorder`, `GET /go/:id` | PostgreSQL, report `POST /clicks`, JWT from auth |
| profile | `GET/PUT /profile` | PostgreSQL, JWT from auth |
| notification | `POST /contact`, `GET /messages` | PostgreSQL, SMTP server (Mailtrap), JWT from auth |
| report | `POST /clicks`, `GET /reports/clicks`, `GET /reports/clicks/export` | PostgreSQL, JWT from auth |
| web | public page, `/login`, `/admin`, `/admin/report` | all five services |

The full API of each service is in [`contracts/`](contracts/) (OpenAPI 3).

## Run it

You need Docker (with Docker Compose).

```bash
git clone <this repo>
cd Portfolio-Link-Hub
cp .env.example .env          # then set JWT_SECRET to any long random string
docker compose up --build -d
docker compose exec -T db psql -U app -d linkhub < seed/demo-data.sql   # 6 links, ~200 clicks
```

Open http://localhost:3000.

**Demo logins** (created automatically when the auth service starts):

| Role | E-mail | Password |
| --- | --- | --- |
| admin | admin@example.com | admin123 |
| editor | editor@example.com | editor123 |

**E-mail (optional):** to see contact messages arrive, create a free [Mailtrap](https://mailtrap.io) account and put the SMTP username and password of your sandbox inbox in `MAIL_USER` and `MAIL_PASS` in `.env`. Then run `docker compose up -d notification`. Without them, messages are still saved and the e-mail error is only logged.

Stop everything with `docker compose down` (add `-v` to also delete the database).

## Test it

**Unit tests** (no database needed; the database and mailer are replaced by fakes):

```bash
cd services/auth && npm install && npm test    # same for links, profile, notification, report
```

**Integration test.** Auth, Link Hub and Report together, over real HTTP. It clicks a link and checks that the Report count goes up by 1, then checks that an editor token is refused by Report.

```bash
docker compose up -d
cd tests/integration && npm install && npm test
```

**GitHub Actions** (`.github/workflows/test.yml`) runs the unit tests for every service and the integration test on every push and pull request.

## Project structure

```
services/
  template/       starting point copied for each service
  auth/ links/ profile/ notification/ report/
    src/app.ts    Express app (exported, used by the tests)
    src/server.ts creates the table, then starts the app
    tests/        Jest + Supertest unit tests
web/              Next.js + Tailwind CSS (public page, login, admin, report)
contracts/        OpenAPI 3 file per service
seed/             demo data (SQL)
tests/integration Jest integration test
```

## Libraries used

| Library | Version | Used for |
| --- | --- | --- |
| Express | 5.3.0 | HTTP server in every service |
| pg (node-postgres) | 8.23.1 | PostgreSQL client (plain SQL, no ORM) |
| dotenv | 18.0.10 | Loading `.env` files |
| bcrypt | 6.0.0 | Password hashing (auth) |
| jsonwebtoken | 9.0.3 | Creating and checking JWTs |
| Nodemailer | 11.1.0 | Sending contact e-mails over SMTP (reused third-party component) |
| ExcelJS | 4.4.0 | Excel export (report) |
| Next.js | 16.5.3 | Web app and API rewrites |
| React / React DOM | 19.3.1 | Web app UI |
| Tailwind CSS (+ @tailwindcss/turbopack) | 4.3.3 | Web app styling |
| TypeScript | 5.9.3 | Language for all code |
| Jest | 29.7.0 | Test runner |
| ts-jest | 29.4.15 | Running TypeScript tests in Jest |
| Supertest | 7.3.2 | Calling the Express apps in unit tests |
| ts-node-dev | 2.0.0 | Running services in development |
| @types/* (node, express, jest, pg, bcrypt, jsonwebtoken, nodemailer, supertest, react, react-dom) | various | TypeScript type definitions |

Infrastructure: Node.js 20, PostgreSQL 16 (`postgres:16-alpine`), Docker and Docker Compose, GitHub Actions, Mailtrap (e-mail sandbox).
