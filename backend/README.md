# PMS — Backend

Node.js + Express + TypeScript + Prisma + PostgreSQL.

## Run

```bash
docker compose up -d          # from repo root — starts Postgres on :5434
cp .env.example .env
npm install
npm run prisma:migrate        # apply schema
npm run seed                  # admin@pms.dev / Admin@123 + sample data
npm run dev                   # http://localhost:3000
```

## API

All routes are under `/api`. All except `POST /auth/login` require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/login` | Login → `{ token, user }` |
| GET | `/auth/me` | Current user |
| GET/POST | `/users` | List / create user |
| GET/PUT/DELETE | `/users/:id` | Read / update / delete user |
| GET/POST | `/categories` | List (`?search=`) / create |
| GET/PUT/DELETE | `/categories/:id` | Read / update / delete |
| GET | `/products` | **List** — `?page&pageSize&sort=asc\|desc&search=<name>&category=<name>` |
| POST | `/products` | Create (multipart, optional `image`) |
| PUT | `/products/:id` | Update (multipart) |
| DELETE | `/products/:id` | Delete |
| POST | `/products/bulk-upload` | Upload CSV (multipart `file`) → `{ jobId }` |
| POST | `/reports` | Start report `{ format: csv\|xlsx, search?, category?, sort? }` → `{ jobId }` |
| GET | `/jobs/:id` | Job status + progress (poll this) |
| GET | `/jobs/:id/download` | Download report (auth) |

Generated report files are also served statically at `/uploads/reports/<file>` (used by the UI download link).

## How 504s are avoided

`bulk-upload` and `reports` create a `Job` row and return its id immediately (HTTP 202). The heavy work runs on an in-process worker (`src/jobs/jobRunner.ts`), streaming the CSV / DB pages and writing progress into the `Job` row. The client polls `GET /jobs/:id`. No single request stays open for the whole operation.

## CSV format (bulk upload)

Header row required (case-insensitive): `name, price, category, image`. Unknown categories are created automatically. See `sample-products.csv`.
