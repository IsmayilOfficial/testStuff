# IDEA VAULT

**Your ideas deserve a future.**

> *Capture ideas. Organize knowledge. Discover possibilities. Build something meaningful.*

**IDEA VAULT** is a full-stack personal knowledge management and creativity platform evolved from the legacy `testStuff` Django 1.5 tutorial repository into a modern **Next.js 16 (App Router) + TypeScript** application. All 17 original `testStuff` entries and legacy JSON/XML API routes are preserved and unified with an intelligent workspace for capturing notes, organizing collections, evaluating ideas, executing projects, and querying your knowledge base with Gemini AI.

---

## Key Features

### 1. Dashboard
- Personalized workspace overview with active notes, ideas, projects, and task completion counters.
- Interactive **Knowledge by Category** bar chart powered by Recharts.
- Starred **Favorite Ideas & Notes** quick access, **Active Projects** progress bars, and a chronological **Recent Activity** feed.
- One-click **Quick Capture** entry point.

### 2. My Vault
- Unified repository for **Notes**, **Ideas**, **Links**, and **Code/Text Snippets** (including all 17 migrated `testStuff` records).
- Switchable **Grid** and **List** views (`defaultView` persisted in user preferences).
- Scoped tabs (**Active**, **Favorites**, **Ideas**, **Links**, **Legacy**, **Archived**, **All**), full-text search across titles, bodies, and tags, category/collection/tag dropdown filters, and sorting (recently updated, newest created, title A–Z).
- Slide-over **Note Editor Drawer** with Markdown formatting toolbar, metadata assignment, reference URL validation (`http://`/`https://` only), favorite/archive toggles, permanent delete confirmation, AI handoff, and **Convert to Project**.

### 3. Collections & Categories
- Create, color-code, browse, and delete **Collections** that group related notes and projects.
- Add and track custom **Categories** with entry counts across the vault.

### 4. Idea Studio
- Dedicated space for developing raw `idea`-type entries.
- Interactive **4-dimension self-evaluation** (Potential Impact, Feasibility, Problem Clarity, Timeliness on a 1–5 scale) plus evaluation notes and average rating calculation.
- Automatic **Related Notes & Ideas** discovery using tag, category, and keyword overlap.
- Direct **Brainstorm with AI**, **Develop Concept Brief**, and one-click **Convert to Project** promotion.

### 5. Projects
- Status workflow (**Planning**, **Active**, **Paused**, **Completed**), priority levels (**Low**, **Medium**, **High**), and target deadlines.
- Hierarchical **Tasks & Subtasks** with completion toggles, automatic progress percentage calculation, and links back to originating ideas.

### 6. AI Assistant
- Server-side **Gemini** integration (`@google/genai`, `gemini-4-hydrogen`) grounded in your actual saved notes and projects.
- Seven specialized modes: **Ask Vault**, **Summarize**, **Suggest Tags**, **Find Connections**, **Action Plan**, **Brainstorm**, and **Develop Concept**.
- Select specific notes as context or query all active entries, inspect cited `[Note #ID]` sources, and save AI outputs directly back into your vault as notes.
- Explicit error reporting (HTTP `503`) if `GEMINI_API_KEY` is not yet configured—never fabricates answers.

### 7. Settings, Search & Exports
- **Dark / Light Theme** toggle persisted to your profile (dark charcoal default with electric violet `#7C5CFF` and soft blue `#5B9BF8` accents).
- Profile settings, default vault layout, AI tone (`concise`, `analytical`, `creative`), context-grounding toggle, and privacy preferences.
- Global `⌘K` / `Ctrl+K` **Search Palette** jumping directly to notes, collections, or projects.
- Full workspace backups via **Export JSON Backup** and **Export Markdown**.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, `output: 'standalone'`) & React 19
- **Language:** Strict TypeScript 5.8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`, `@custom-variant dark`) with Plus Jakarta Sans, DM Sans, and JetBrains Mono
- **Validation:** Zod (`src/lib/validation.ts`)
- **Charts & Icons:** Recharts & Lucide React
- **AI SDK:** `@google/genai` (server-side only)
- **Database Schema:** PostgreSQL DDL & Row Level Security migrations (`db/migrations/`), paired with zero-config atomic local JSON persistence (`.data/idea-vault.json`) for immediate local/preview development

---

## Project Structure

```text
├── db/
│   └── migrations/
│       ├── 0001_initial_idea_vault.sql      # PostgreSQL schema, indexes & RLS policies
│       └── 0002_legacy_whatever_migration.sql # SQL migration for 17 legacy testStuff rows
├── public/
│   ├── images/avatar.jpg                    # Generated profile portrait
│   └── static/assets/                       # Preserved legacy static files
├── src/
│   ├── app/
│   │   ├── add/                             # Preserved legacy /add form & Server Action
│   │   ├── admin/                           # Legacy /admin stub (HTTP 501)
│   │   ├── api/
│   │   │   ├── ai/route.ts                  # Grounded Gemini AI endpoint
│   │   │   ├── categories/route.ts          # Category CRUD
│   │   │   ├── collections/                 # Collection CRUD
│   │   │   ├── export/route.ts              # JSON & Markdown export
│   │   │   ├── notes/                       # Notes CRUD & search filters
│   │   │   ├── projects/                    # Project CRUD
│   │   │   ├── settings/route.ts            # User profile & preferences
│   │   │   ├── tasks/                       # Task & subtask CRUD
│   │   │   ├── vault/route.ts               # Full workspace snapshot
│   │   │   └── whatever/                    # Backward-compatible Tastypie JSON/XML API
│   │   ├── globals.css                      # Tailwind v4 theme tokens & scrollbars
│   │   ├── layout.tsx                       # Root layout & Google Fonts
│   │   └── page.tsx                         # Main IDEA VAULT server entry
│   ├── components/
│   │   ├── views/                           # Dashboard, Vault, Collections, IdeaStudio, Projects, Assistant, Settings
│   │   ├── IdeaVaultApp.tsx                 # Client workspace shell & state coordinator
│   │   ├── NoteEditorModal.tsx              # Slide-over rich editor drawer
│   │   ├── QuickCaptureModal.tsx            # Fast capture modal
│   │   └── SearchPalette.tsx                # Cmd/Ctrl+K global search modal
│   └── lib/
│       ├── gemini.ts                        # Server-side @google/genai client & prompts
│       ├── seed-data.ts                     # Initial workspace & 17 legacy testStuff records
│       ├── types.ts                         # Domain TypeScript interfaces
│       ├── utils.ts                         # Formatting, slugify, XML escape & URL safety
│       └── vault-store.ts                   # Persistent server-side store
├── .env.example                             # Environment variable template
├── SETUP.md                                 # Database migration & testing guide
└── package.json
```

---

## Backward Compatibility (`testStuff` Legacy Support)

All core functionality from the original Django 1.5 `testStuff` project remains intact and writes directly to the unified Idea Vault store:

- **17 Migrated Entries:** Original `whatever_whatever` rows (IDs `1–17`) from `test.db` are preserved verbatim with their original timestamps and flagged with `legacySource: true` (visible in **My Vault → Legacy** and **Archived**).
- **Legacy Quick Add (`/add`):** Preserves `#id_title`, `#id_body`, and `#submit` form controls via Next.js Server Action (`src/app/add/actions.ts`).
- **Tastypie-Compatible REST API (`/api/whatever` & `/api/whatever/[id]`):**
  - Supports **JSON** (default) and **XML** (`?format=xml` or `Accept: application/xml`).
  - Supports pagination (`?limit=20&offset=0`) and `meta` envelope (`limit`, `next`, `offset`, `previous`, `total_count`).
  - Supports Tastypie `title` filter operators: `title`, `title__exact`, `title__iexact`, `title__contains`, `title__icontains`, `title__startswith`, `title__istartswith`, `title__endswith`, `title__iendswith`.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/vault` | Fetch full workspace snapshot (user, categories, collections, tags, notes, projects, tasks, activity, runtime meta) |
| `GET`, `POST` | `/api/notes` | Search/filter notes (`q`, `type`, `categoryId`, `collectionId`, `tagId`, `favorite`, `archived`, `legacy`) or create a new entry |
| `GET`, `PATCH`, `DELETE` | `/api/notes/[id]` | Retrieve, update, star, archive, evaluate, or delete a single note |
| `GET`, `POST` | `/api/collections` | List or create collections |
| `PATCH`, `DELETE` | `/api/collections/[id]` | Update or delete a collection |
| `GET`, `POST` | `/api/categories` | List or create categories |
| `GET`, `POST` | `/api/projects` | List or create projects (optionally linked to a `sourceNoteId` and `initialTasks`) |
| `PATCH`, `DELETE` | `/api/projects/[id]` | Update project status/priority/deadline or delete a project |
| `POST` | `/api/tasks` | Create a task or nested subtask (`parentTaskId`) |
| `PATCH`, `DELETE` | `/api/tasks/[id]` | Toggle completion, edit, or remove a task |
| `GET`, `PATCH` | `/api/settings` | Read or update profile, theme, layout, AI tone, and privacy preferences |
| `GET` | `/api/export` | Download workspace backup (`?format=json` or `?format=markdown`) |
| `POST` | `/api/ai` | Run grounded Gemini AI modes (`ask`, `summarize`, `suggest_tags`, `find_connections`, `action_plan`, `brainstorm`, `develop_concept`) |
| `GET`, `POST` | `/api/whatever` | Legacy Tastypie-compatible JSON/XML collection endpoint |
| `GET` | `/api/whatever/[id]` | Legacy Tastypie-compatible JSON/XML item endpoint |

---

## Getting Started

### 1. Install Dependencies & Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. In development mode, state persists automatically to `.data/idea-vault.json` (git-ignored) with no external database required.

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and supply any credentials you want to enable:

```bash
cp .env.example .env.local
```

| Variable | Purpose |
| :--- | :--- |
| `GEMINI_API_KEY` | Enables live server-side Gemini AI responses in **AI Assistant** and **Idea Studio** |
| `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` | Managed PostgreSQL / Cloud SQL connection parameters |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Optional Supabase PostgreSQL, Auth, and Storage integration |
| `VAULT_STORAGE_MODE` | Storage mode indicator (`local` by default, or `postgres`) |

> Never expose `GEMINI_API_KEY`, `SQL_PASSWORD`, or `SUPABASE_SERVICE_ROLE_KEY` to client code.

### 3. PostgreSQL & Legacy Data Migration

Apply the SQL migrations in `db/migrations/` to any PostgreSQL or Supabase instance:

```bash
psql "$CONNECTION_URI" -f db/migrations/0001_initial_idea_vault.sql
# Replace ':owner_user_id' with a UUID from your users table first:
psql "$CONNECTION_URI" -f db/migrations/0002_legacy_whatever_migration.sql
```

`0001_initial_idea_vault.sql` provisions `users`, `categories`, `collections`, `tags`, `notes`, `note_tags`, `favorites`, `projects`, `tasks`, and `activity_history` with foreign keys, search indexes, and Row Level Security (`RLS`) policies isolating private user data.

---

## Verification & Testing

Run strict TypeScript type-checking, ESLint, and production build verification:

```bash
npm run lint
npm run build
```

For end-to-end API and feature smoke-test instructions, see [`SETUP.md`](./SETUP.md).