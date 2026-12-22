# Disha Parmar Portfolio

This workspace contains the active React + Vite portfolio and its authoritative Supabase backend.

## Structure

- `frontend/` — public portfolio, Admin CMS, Vite configuration, public assets, and frontend dependencies
- `supabase/` — migrations, Edge Functions, and Supabase CLI configuration
- `package.json` / `package-lock.json` — root Supabase CLI tooling

## Frontend

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Production build:

```powershell
npm.cmd run build
```

See `frontend/README.md` for model replacement, environment, and frontend details.

## Supabase CLI

The root package keeps the Supabase CLI available:

```powershell
npx supabase --help
```

Use the authoritative `supabase/` directory for migrations and function deployment.

## Environment

Copy `frontend/.env.example` to `frontend/.env.local` only when configuring a new environment. Never commit real credentials or service-role keys.
