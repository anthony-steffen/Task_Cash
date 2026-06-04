# Task_Cash

Task_Cash is a full-stack family rewards app where guardians create tasks, dependents submit completions, guardians approve or reject them, and approved rewards are consolidated into monthly payment statements.

Copyright 2026 Anthony Steffen. Licensed under Apache-2.0.

## Stack

- Frontend: React, TypeScript, Vite, TailwindCSS, shadcn-style components, Lucide Icons, TanStack Query, Zustand, React Hook Form, Zod, Recharts.
- Backend: NestJS, PostgreSQL, Prisma ORM, JWT access and refresh tokens, bcrypt, RBAC, rate limit and audit logs.
- Local infra: Docker Compose with PostgreSQL, Redis, API and web containers.

## Main Features

- Guardian and dependent profiles with role-based route protection.
- Family management with children/dependent registration.
- Task creation, recurrence, categories, difficulty, due dates and reward values.
- Dependent task submission with notes and optional proof photo URL.
- Guardian approval/rejection with audit logs and optional reward adjustment.
- Monthly reward balance, statement closing, payment record and reopening with explicit confirmation.
- Responsive guardian and dependent dashboards with charts, progress, badges, ranking and history.

## Local Setup

1. Copy the environment file:

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
```

2. Install dependencies:

```bash
npm install
```

3. Start PostgreSQL and Redis:

```bash
docker compose up -d postgres redis
```

4. Run database migrations and seed data:

```bash
npm run db:migrate
npm run db:seed
```

5. Start API and web in separate terminals:

```bash
npm run dev:api
npm run dev:web
```

API: http://localhost:3333

Web: http://localhost:5173

## Demo Accounts

After running the seed:

- Guardian: `responsavel@taskcash.dev` / `TaskCash123!`
- Dependent: `lia@taskcash.dev` / `TaskCash123!`

## Docker

To run the full stack:

```bash
docker compose up --build
```

Run migrations before using a fresh database:

```bash
docker compose run --rm api npm run prisma:migrate
docker compose run --rm api npm run prisma:seed
```

## Project Structure

```text
apps/
  api/   NestJS API, Prisma schema, domain services and tests
  web/   React/Vite app with dashboards and management screens
docs/
  architecture.md
```

## Development Notes

The first implementation block validates the core model, permissions and critical flows in `docs/architecture.md`. Financial operations are append-only through `RewardTransaction`, `MonthlyStatement`, `PaymentRecord` and `AuditLog`; destructive deletion is avoided through soft-delete fields.
