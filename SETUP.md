# IDEA VAULT — Setup & Architecture Guide

**Tagline:** *Your ideas deserve a future.*

## 1. Local Development Mode (Out of the Box)

The application runs immediately with zero external setup:
- Data persists locally on disk at `.data/idea-vault.json` (git-ignored) and initializes with the 17 legacy `testStuff` records (`whatever_whatever` IDs `1..17`) plus starter collections, categories, tags, ideas, and projects.
- All legacy endpoints remain active and synchronized with **My Vault**:
  - `GET /api/whatever` (JSON or XML via `?format=xml` or `Accept: application/xml`)
  - `GET /api/whatever?title__icontains=Charting&limit=10&offset=0`
  - `POST /api/whatever`
  - `GET /api/whatever/[id]` (JSON or XML)
  - `/add` (direct quick-capture page)

## 2. Environment Variables

Copy `.env.example` to `.env.local` and configure only the services you plan to connect:

```bash
cp .env.example .env.local
```

- `GEMINI_API_KEY` — Enables live server-side AI features (`gemini-4-hydrogen` via `@google/genai`) in **AI Assistant** and **Idea Studio**. Without it, AI endpoints clearly report HTTP 503 with instructions rather than returning simulated answers.
- `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — Managed PostgreSQL / Cloud SQL credentials.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Optional Supabase PostgreSQL + Auth + Storage configuration.

## 3. PostgreSQL Schema & Legacy Data Migration

Run the included SQL migrations in order against your PostgreSQL / Supabase database:

```bash
psql "$CONNECTION_URI" -f db/migrations/0001_initial_idea_vault.sql
# Replace ':owner_user_id' with a real UUID from users before running:
psql "$CONNECTION_URI" -f db/migrations/0002_legacy_whatever_migration.sql
```

Row Level Security (RLS) policies in `0001_initial_idea_vault.sql` isolate every user's notes, collections, categories, tags, favorites, projects, tasks, and activity history.

## 4. Verification & Testing Checklist

```bash
npm run lint    # Strict TypeScript (tsc --noEmit) + ESLint
npm run build   # Production Next.js standalone build
```

Smoke-test the live server on `http://127.0.0.1:3000`:

1. `GET /api/whatever` returns HTTP 200 JSON with `meta.total_count >= 17`.
2. `GET /api/whatever?format=xml` returns HTTP 200 valid XML (`Content-Type: application/xml`).
3. `GET /api/whatever?title__icontains=Charting` filters matching legacy entries.
4. `GET /api/whatever/2` returns the specific Data Visualization entry.
5. `POST /api/notes` creates a note, persists to `.data/idea-vault.json`, and appears in both **My Vault** and `GET /api/whatever`.
6. Toggle **Dark / Light** theme in **Settings** and reload to verify persistence.
7. Export vault data from **Settings → Export Data** (JSON and Markdown bundles).
8. Test **Idea Studio** evaluation, brainstorming, and **Convert to Project**.
9. Test **Projects** task/subtask creation, completion toggles, priority, and progress tracking.
10. Test **AI Assistant** grounding against your saved notes (requires `GEMINI_API_KEY` set in server environment).
