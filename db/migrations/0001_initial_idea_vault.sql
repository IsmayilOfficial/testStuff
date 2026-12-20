-- IDEA VAULT — Initial PostgreSQL Schema Migration
-- Compatible with Cloud SQL for PostgreSQL and Supabase PostgreSQL (with RLS).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_auth_uid TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  bio TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  default_view TEXT NOT NULL DEFAULT 'grid' CHECK (default_view IN ('grid', 'list')),
  ai_tone TEXT NOT NULL DEFAULT 'analytical' CHECK (ai_tone IN ('concise', 'analytical', 'creative')),
  ai_include_context BOOLEAN NOT NULL DEFAULT TRUE,
  privacy_mode TEXT NOT NULL DEFAULT 'private' CHECK (privacy_mode IN ('private', 'local-only')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Categories
CREATE TABLE IF NOT EXISTS categories (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#7C5CFF',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, slug)
);

-- 3. Collections
CREATE TABLE IF NOT EXISTS collections (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#5B9BF8',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tags
CREATE TABLE IF NOT EXISTS tags (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, slug)
);

-- 5. Notes (unified store backing both My Vault and legacy /api/whatever)
CREATE TABLE IF NOT EXISTS notes (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'note' CHECK (type IN ('note', 'idea', 'link', 'snippet')),
  url TEXT,
  category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
  collection_id BIGINT REFERENCES collections(id) ON DELETE SET NULL,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  legacy_source BOOLEAN NOT NULL DEFAULT FALSE,
  eval_impact SMALLINT CHECK (eval_impact BETWEEN 1 AND 5),
  eval_feasibility SMALLINT CHECK (eval_feasibility BETWEEN 1 AND 5),
  eval_clarity SMALLINT CHECK (eval_clarity BETWEEN 1 AND 5),
  eval_urgency SMALLINT CHECK (eval_urgency BETWEEN 1 AND 5),
  eval_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notes_user_created ON notes(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_title_lower ON notes(LOWER(title));
CREATE INDEX IF NOT EXISTS idx_notes_collection ON notes(collection_id);
CREATE INDEX IF NOT EXISTS idx_notes_category ON notes(category_id);

-- 6. Note <-> Tag junction
CREATE TABLE IF NOT EXISTS note_tags (
  note_id BIGINT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  tag_id BIGINT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (note_id, tag_id)
);

-- 7. Favorites (dedicated table for fast lookup & multi-entity extensibility)
CREATE TABLE IF NOT EXISTS favorites (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note_id BIGINT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, note_id)
);

-- 8. Projects
CREATE TABLE IF NOT EXISTS projects (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'planning' CHECK (status IN ('planning', 'active', 'paused', 'completed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  deadline DATE,
  source_note_id BIGINT REFERENCES notes(id) ON DELETE SET NULL,
  collection_id BIGINT REFERENCES collections(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_user_status ON projects(user_id, status);

-- 9. Tasks & Subtasks
CREATE TABLE IF NOT EXISTS tasks (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  parent_task_id BIGINT REFERENCES tasks(id) ON DELETE CASCADE,
  title VARCHAR(240) NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  due_date DATE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id, sort_order);

-- 10. Activity History
CREATE TABLE IF NOT EXISTS activity_history (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id BIGINT,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_user_created ON activity_history(user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- Row Level Security (Supabase / multi-tenant PostgreSQL enforcement)
-- ---------------------------------------------------------------------------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_history ENABLE ROW LEVEL SECURITY;

-- Policies assume auth.uid() matches users.external_auth_uid (Supabase Auth).
-- For Firebase Auth + Cloud SQL, enforce ownership via server-side queries filtering user_id.
CREATE POLICY users_self_access ON users
  FOR ALL USING (external_auth_uid = auth.uid()::text);

CREATE POLICY categories_owner_access ON categories
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE external_auth_uid = auth.uid()::text));

CREATE POLICY collections_owner_access ON collections
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE external_auth_uid = auth.uid()::text));

CREATE POLICY tags_owner_access ON tags
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE external_auth_uid = auth.uid()::text));

CREATE POLICY notes_owner_access ON notes
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE external_auth_uid = auth.uid()::text));

CREATE POLICY note_tags_owner_access ON note_tags
  FOR ALL USING (
    note_id IN (
      SELECT n.id FROM notes n
      JOIN users u ON u.id = n.user_id
      WHERE u.external_auth_uid = auth.uid()::text
    )
  );

CREATE POLICY favorites_owner_access ON favorites
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE external_auth_uid = auth.uid()::text));

CREATE POLICY projects_owner_access ON projects
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE external_auth_uid = auth.uid()::text));

CREATE POLICY tasks_owner_access ON tasks
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE external_auth_uid = auth.uid()::text));

CREATE POLICY activity_owner_access ON activity_history
  FOR ALL USING (user_id IN (SELECT id FROM users WHERE external_auth_uid = auth.uid()::text));
