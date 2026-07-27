# Product Management System

A full-stack product management system built with **Angular**, **Node.js (Express + TypeScript)**, **Prisma**, and **PostgreSQL**.

Theme: **Butter `#ffefb3`** + **Green `#013e37`**.

## Features

- **User CRUD** — email + encrypted (bcrypt) password. JWT auth.
- **Category CRUD** — name + auto-generated UniqueID.
- **Product CRUD** — name, image, price, auto-generated UniqueID, belongs to a category.
- **Bulk Upload** — CSV upload processed as an async background job with progress polling (no 504 timeouts).
- **Report Generation** — CSV / XLSX product reports generated as async jobs, downloaded when ready (no 504 timeouts).
- **Product List API** — server-side pagination, sort by price (asc/desc), search by product name and category name.

## Prerequisites

- Node.js 20+
- Docker (for PostgreSQL)

## Quick start

```bash
# 1. Start PostgreSQL
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env
npm install
npm run prisma:migrate      # creates tables
npm run seed                # creates admin user + sample data
npm run dev                 # http://localhost:3000

# 3. Frontend (new terminal)
cd frontend
npm install
npm start                   # http://localhost:4200
```

### Default login

- **Email:** `admin@pms.dev`
- **Password:** `Admin@123`

## Architecture notes

- **Async jobs**: Bulk upload and report generation return a `jobId` immediately and run on an in-process worker. The DB `Job` table tracks `status` + `progress`; the frontend polls `GET /api/jobs/:id`. No Redis required.
- **UniqueID**: categories (`CAT-XXXXXXXX`) and products (`PRD-XXXXXXXX`) get a collision-checked human-readable id in addition to their DB primary key.
- **Images**: product images are stored on disk under `backend/uploads/` and served statically.

See `backend/README.md` and `frontend/README.md` for details.
