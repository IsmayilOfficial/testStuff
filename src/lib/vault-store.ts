import fs from 'node:fs';
import path from 'node:path';
import { buildSeedVaultState, DEFAULT_USER_ID } from './seed-data';
import type {
  ActivityEntityType,
  ActivityEntry,
  BulkNoteAction,
  Category,
  Collection,
  IdeaEvaluation,
  ImportSummary,
  Note,
  NoteType,
  Project,
  ProjectPriority,
  ProjectStatus,
  Tag,
  Task,
  UserProfile,
  VaultSnapshot,
  VaultState,
} from './types';
import { slugify } from './utils';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'idea-vault.json');

const globalForVault = globalThis as unknown as {
  __ideaVaultState?: VaultState;
};

function readFromDisk(): VaultState | null {
  try {
    if (!fs.existsSync(DATA_FILE)) return null;
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as VaultState;
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.notes)) {
      return parsed;
    }
    return null;
  } catch (error) {
    console.warn('Unable to read local vault file; falling back to seed state:', error);
    return null;
  }
}

function writeToDisk(state: VaultState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tempFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tempFile, DATA_FILE);
  } catch (error) {
    console.warn('Unable to persist local vault file (running in memory):', error);
  }
}

function getState(): VaultState {
  if (!globalForVault.__ideaVaultState) {
    const existing = readFromDisk();
    if (existing) {
      globalForVault.__ideaVaultState = existing;
    } else {
      const seeded = buildSeedVaultState();
      globalForVault.__ideaVaultState = seeded;
      writeToDisk(seeded);
    }
  }
  return globalForVault.__ideaVaultState;
}

function commit(state: VaultState): void {
  globalForVault.__ideaVaultState = state;
  writeToDisk(state);
}

function logActivity(
  state: VaultState,
  action: string,
  entityType: ActivityEntityType,
  entityId: number | null,
  summary: string
): ActivityEntry {
  const entry: ActivityEntry = {
    id: state.counters.activity++,
    userId: state.user.id,
    action,
    entityType,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  };
  state.activity.unshift(entry);
  if (state.activity.length > 150) {
    state.activity = state.activity.slice(0, 150);
  }
  return entry;
}

function ensureTagsByNames(state: VaultState, tagNames: string[]): number[] {
  const ids: number[] = [];
  for (const rawName of tagNames) {
    const cleaned = rawName.trim().replace(/^#/, '');
    if (!cleaned) continue;
    const slug = slugify(cleaned);
    if (!slug) continue;
    let existing = state.tags.find((t) => t.slug === slug);
    if (!existing) {
      existing = {
        id: state.counters.tag++,
        userId: state.user.id,
        name: cleaned.toLowerCase(),
        slug,
        createdAt: new Date().toISOString(),
      };
      state.tags.push(existing);
    }
    if (!ids.includes(existing.id)) {
      ids.push(existing.id);
    }
  }
  return ids;
}

export function getVaultSnapshot(): VaultSnapshot {
  const state = getState();
  const hasPostgresConfig = Boolean(
    process.env.SQL_HOST && process.env.SQL_USER && process.env.SQL_DB_NAME
  );
  const hasSupabaseConfig = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  return {
    user: { ...state.user },
    categories: [...state.categories],
    collections: [...state.collections],
    tags: [...state.tags],
    notes: [...state.notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    projects: [...state.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    tasks: [...state.tasks].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id),
    activity: [...state.activity],
    meta: {
      storageMode: hasPostgresConfig ? 'postgres' : 'local',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      authMode: hasSupabaseConfig ? 'supabase' : 'development-local',
      legacyCount: state.notes.filter((n) => n.legacySource).length,
    },
  };
}

// ---------------------------------------------------------------------------
// Notes & Legacy Whatever Compatibility
// ---------------------------------------------------------------------------

export function listAllNotes(): Note[] {
  return [...getState().notes];
}

export function getNoteById(id: number): Note | undefined {
  return getState().notes.find((n) => n.id === id);
}

export interface CreateNoteInput {
  title: string;
  body: string;
  type?: NoteType;
  url?: string | null;
  categoryId?: number | null;
  collectionId?: number | null;
  tagIds?: number[];
  tagNames?: string[];
  isFavorite?: boolean;
  evaluation?: IdeaEvaluation | null;
}

export function createNote(input: CreateNoteInput): Note {
  const state = getState();
  const now = new Date().toISOString();

  const validCategoryId =
    input.categoryId && state.categories.some((c) => c.id === input.categoryId)
      ? input.categoryId
      : null;
  const validCollectionId =
    input.collectionId && state.collections.some((c) => c.id === input.collectionId)
      ? input.collectionId
      : null;

  const mergedTagIds = new Set<number>();
  if (input.tagIds) {
    for (const tid of input.tagIds) {
      if (state.tags.some((t) => t.id === tid)) mergedTagIds.add(tid);
    }
  }
  if (input.tagNames && input.tagNames.length > 0) {
    for (const tid of ensureTagsByNames(state, input.tagNames)) {
      mergedTagIds.add(tid);
    }
  }

  const note: Note = {
    id: state.counters.note++,
    userId: DEFAULT_USER_ID,
    title: input.title,
    body: input.body,
    type: input.type ?? 'note',
    url: input.url?.trim() || null,
    categoryId: validCategoryId,
    collectionId: validCollectionId,
    tagIds: Array.from(mergedTagIds),
    isFavorite: Boolean(input.isFavorite),
    isArchived: false,
    legacySource: false,
    evaluation: input.evaluation ?? null,
    linkedProjectId: null,
    createdAt: now,
    updatedAt: now,
  };

  state.notes.push(note);
  logActivity(
    state,
    'created',
    note.type === 'idea' ? 'idea' : 'note',
    note.id,
    `Created ${note.type} "${note.title}".`
  );
  commit(state);
  return note;
}

export interface UpdateNoteInput {
  title?: string;
  body?: string;
  type?: NoteType;
  url?: string | null;
  categoryId?: number | null;
  collectionId?: number | null;
  tagIds?: number[];
  tagNames?: string[];
  isFavorite?: boolean;
  isArchived?: boolean;
  evaluation?: IdeaEvaluation | null;
}

export function updateNote(id: number, input: UpdateNoteInput): Note | null {
  const state = getState();
  const note = state.notes.find((n) => n.id === id);
  if (!note) return null;

  if (input.title !== undefined) note.title = input.title;
  if (input.body !== undefined) note.body = input.body;
  if (input.type !== undefined) note.type = input.type;
  if (input.url !== undefined) note.url = input.url?.trim() || null;

  if (input.categoryId !== undefined) {
    note.categoryId =
      input.categoryId && state.categories.some((c) => c.id === input.categoryId)
        ? input.categoryId
        : null;
  }

  if (input.collectionId !== undefined) {
    note.collectionId =
      input.collectionId && state.collections.some((c) => c.id === input.collectionId)
        ? input.collectionId
        : null;
  }

  if (input.tagIds !== undefined || input.tagNames !== undefined) {
    const mergedTagIds = new Set<number>();
    if (input.tagIds) {
      for (const tid of input.tagIds) {
        if (state.tags.some((t) => t.id === tid)) mergedTagIds.add(tid);
      }
    }
    if (input.tagNames) {
      for (const tid of ensureTagsByNames(state, input.tagNames)) {
        mergedTagIds.add(tid);
      }
    }
    note.tagIds = Array.from(mergedTagIds);
  }

  if (input.isFavorite !== undefined) note.isFavorite = input.isFavorite;
  if (input.isArchived !== undefined) note.isArchived = input.isArchived;
  if (input.evaluation !== undefined) note.evaluation = input.evaluation;

  note.updatedAt = new Date().toISOString();

  const summary =
    input.isArchived !== undefined && Object.keys(input).length === 1
      ? `${input.isArchived ? 'Archived' : 'Restored'} "${note.title}".`
      : input.isFavorite !== undefined && Object.keys(input).length === 1
        ? `${input.isFavorite ? 'Starred' : 'Unstarred'} "${note.title}".`
        : input.evaluation !== undefined && Object.keys(input).length === 1
          ? `Updated evaluation for "${note.title}".`
          : `Updated "${note.title}".`;

  logActivity(state, 'updated', note.type === 'idea' ? 'idea' : 'note', note.id, summary);
  commit(state);
  return note;
}

export function deleteNote(id: number): boolean {
  const state = getState();
  const idx = state.notes.findIndex((n) => n.id === id);
  if (idx === -1) return false;
  const [removed] = state.notes.splice(idx, 1);
  for (const project of state.projects) {
    if (project.sourceNoteId === id) {
      project.sourceNoteId = null;
    }
  }
  logActivity(state, 'deleted', removed.type === 'idea' ? 'idea' : 'note', id, `Deleted "${removed.title}".`);
  commit(state);
  return true;
}

// ---------------------------------------------------------------------------
// Collections & Categories
// ---------------------------------------------------------------------------

export function createCollection(input: {
  name: string;
  description: string;
  color: string;
}): Collection {
  const state = getState();
  const now = new Date().toISOString();
  const col: Collection = {
    id: state.counters.collection++,
    userId: state.user.id,
    name: input.name,
    description: input.description,
    color: input.color,
    createdAt: now,
    updatedAt: now,
  };
  state.collections.push(col);
  logActivity(state, 'created', 'collection', col.id, `Created collection "${col.name}".`);
  commit(state);
  return col;
}

export function updateCollection(
  id: number,
  input: { name?: string; description?: string; color?: string }
): Collection | null {
  const state = getState();
  const col = state.collections.find((c) => c.id === id);
  if (!col) return null;
  if (input.name !== undefined) col.name = input.name;
  if (input.description !== undefined) col.description = input.description;
  if (input.color !== undefined) col.color = input.color;
  col.updatedAt = new Date().toISOString();
  logActivity(state, 'updated', 'collection', col.id, `Updated collection "${col.name}".`);
  commit(state);
  return col;
}

export function deleteCollection(id: number): boolean {
  const state = getState();
  const idx = state.collections.findIndex((c) => c.id === id);
  if (idx === -1) return false;
  const [removed] = state.collections.splice(idx, 1);
  for (const note of state.notes) {
    if (note.collectionId === id) note.collectionId = null;
  }
  for (const project of state.projects) {
    if (project.collectionId === id) project.collectionId = null;
  }
  logActivity(state, 'deleted', 'collection', id, `Deleted collection "${removed.name}".`);
  commit(state);
  return true;
}

export function createCategory(input: {
  name: string;
  description: string;
  color: string;
}): Category {
  const state = getState();
  const slug = slugify(input.name) || `category-${state.counters.category}`;
  const existing = state.categories.find((c) => c.slug === slug);
  if (existing) return existing;

  const category: Category = {
    id: state.counters.category++,
    userId: state.user.id,
    name: input.name,
    slug,
    description: input.description,
    color: input.color,
    createdAt: new Date().toISOString(),
  };
  state.categories.push(category);
  logActivity(state, 'created', 'category', category.id, `Added category "${category.name}".`);
  commit(state);
  return category;
}

export function createTag(name: string): Tag {
  const state = getState();
  const ids = ensureTagsByNames(state, [name]);
  commit(state);
  return state.tags.find((t) => t.id === ids[0])!;
}

// ---------------------------------------------------------------------------
// Projects & Tasks
// ---------------------------------------------------------------------------

export function createProject(input: {
  title: string;
  description: string;
  status?: ProjectStatus;
  priority?: ProjectPriority;
  deadline?: string | null;
  sourceNoteId?: number | null;
  collectionId?: number | null;
  initialTasks?: string[];
}): Project {
  const state = getState();
  const now = new Date().toISOString();

  const sourceNote =
    input.sourceNoteId ? state.notes.find((n) => n.id === input.sourceNoteId) : undefined;

  const project: Project = {
    id: state.counters.project++,
    userId: state.user.id,
    title: input.title,
    description: input.description,
    status: input.status ?? 'planning',
    priority: input.priority ?? 'medium',
    deadline: input.deadline ?? null,
    sourceNoteId: sourceNote?.id ?? null,
    collectionId: input.collectionId ?? sourceNote?.collectionId ?? null,
    createdAt: now,
    updatedAt: now,
  };

  state.projects.push(project);

  if (sourceNote) {
    sourceNote.linkedProjectId = project.id;
    sourceNote.updatedAt = now;
  }

  if (input.initialTasks && input.initialTasks.length > 0) {
    input.initialTasks.forEach((taskTitle, index) => {
      state.tasks.push({
        id: state.counters.task++,
        userId: state.user.id,
        projectId: project.id,
        parentTaskId: null,
        title: taskTitle,
        isCompleted: false,
        dueDate: null,
        sortOrder: index,
        createdAt: now,
      });
    });
  }

  logActivity(
    state,
    sourceNote ? 'converted' : 'created',
    'project',
    project.id,
    sourceNote
      ? `Converted idea "${sourceNote.title}" into project "${project.title}".`
      : `Created project "${project.title}".`
  );
  commit(state);
  return project;
}

export function updateProject(
  id: number,
  input: {
    title?: string;
    description?: string;
    status?: ProjectStatus;
    priority?: ProjectPriority;
    deadline?: string | null;
    collectionId?: number | null;
  }
): Project | null {
  const state = getState();
  const project = state.projects.find((p) => p.id === id);
  if (!project) return null;

  if (input.title !== undefined) project.title = input.title;
  if (input.description !== undefined) project.description = input.description;
  if (input.status !== undefined) project.status = input.status;
  if (input.priority !== undefined) project.priority = input.priority;
  if (input.deadline !== undefined) project.deadline = input.deadline;
  if (input.collectionId !== undefined) project.collectionId = input.collectionId;
  project.updatedAt = new Date().toISOString();

  logActivity(state, 'updated', 'project', project.id, `Updated project "${project.title}".`);
  commit(state);
  return project;
}

export function deleteProject(id: number): boolean {
  const state = getState();
  const idx = state.projects.findIndex((p) => p.id === id);
  if (idx === -1) return false;
  const [removed] = state.projects.splice(idx, 1);
  state.tasks = state.tasks.filter((t) => t.projectId !== id);
  for (const note of state.notes) {
    if (note.linkedProjectId === id) note.linkedProjectId = null;
  }
  logActivity(state, 'deleted', 'project', id, `Deleted project "${removed.title}".`);
  commit(state);
  return true;
}

export function createTask(input: {
  projectId: number;
  parentTaskId?: number | null;
  title: string;
  dueDate?: string | null;
}): Task | null {
  const state = getState();
  const project = state.projects.find((p) => p.id === input.projectId);
  if (!project) return null;

  const parentTaskId =
    input.parentTaskId &&
    state.tasks.some((t) => t.id === input.parentTaskId && t.projectId === input.projectId)
      ? input.parentTaskId
      : null;

  const sortOrder = state.tasks.filter((t) => t.projectId === input.projectId).length;
  const task: Task = {
    id: state.counters.task++,
    userId: state.user.id,
    projectId: input.projectId,
    parentTaskId,
    title: input.title,
    isCompleted: false,
    dueDate: input.dueDate ?? null,
    sortOrder,
    createdAt: new Date().toISOString(),
  };

  state.tasks.push(task);
  project.updatedAt = new Date().toISOString();
  logActivity(state, 'created', 'task', task.id, `Added task "${task.title}" to "${project.title}".`);
  commit(state);
  return task;
}

export function updateTask(
  id: number,
  input: { title?: string; isCompleted?: boolean; dueDate?: string | null }
): Task | null {
  const state = getState();
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return null;

  if (input.title !== undefined) task.title = input.title;
  if (input.isCompleted !== undefined) task.isCompleted = input.isCompleted;
  if (input.dueDate !== undefined) task.dueDate = input.dueDate;

  const project = state.projects.find((p) => p.id === task.projectId);
  if (project) project.updatedAt = new Date().toISOString();

  logActivity(
    state,
    'updated',
    'task',
    task.id,
    input.isCompleted !== undefined
      ? `${input.isCompleted ? 'Completed' : 'Reopened'} task "${task.title}".`
      : `Updated task "${task.title}".`
  );
  commit(state);
  return task;
}

export function deleteTask(id: number): boolean {
  const state = getState();
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return false;
  state.tasks = state.tasks.filter((t) => t.id !== id && t.parentTaskId !== id);
  logActivity(state, 'deleted', 'task', id, `Removed task "${task.title}".`);
  commit(state);
  return true;
}

// ---------------------------------------------------------------------------
// Settings, AI Activity & Export
// ---------------------------------------------------------------------------

export function updateUserSettings(input: Partial<UserProfile>): UserProfile {
  const state = getState();
  if (input.name !== undefined) state.user.name = input.name;
  if (input.email !== undefined) state.user.email = input.email;
  if (input.role !== undefined) state.user.role = input.role;
  if (input.bio !== undefined) state.user.bio = input.bio;
  if (input.theme !== undefined) state.user.theme = input.theme;
  if (input.defaultView !== undefined) state.user.defaultView = input.defaultView;
  if (input.aiTone !== undefined) state.user.aiTone = input.aiTone;
  if (input.aiIncludeContext !== undefined) state.user.aiIncludeContext = input.aiIncludeContext;
  if (input.privacyMode !== undefined) state.user.privacyMode = input.privacyMode;
  state.user.updatedAt = new Date().toISOString();

  logActivity(state, 'updated', 'settings', null, 'Updated workspace preferences.');
  commit(state);
  return { ...state.user };
}

export function recordAiActivity(summary: string): void {
  const state = getState();
  logActivity(state, 'ai', 'ai', null, summary);
  commit(state);
}

export function recordExportActivity(format: 'json' | 'markdown'): void {
  const state = getState();
  logActivity(state, 'exported', 'export', null, `Exported full vault backup as ${format.toUpperCase()}.`);
  commit(state);
}

export function exportVaultAsMarkdown(): string {
  const state = getState();
  const lines: string[] = [
    `# IDEA VAULT Export`,
    ``,
    `Owner: ${state.user.name} (${state.user.email})`,
    `Exported: ${new Date().toISOString()}`,
    `Notes: ${state.notes.length} | Collections: ${state.collections.length} | Projects: ${state.projects.length}`,
    ``,
    `---`,
    ``,
    `## Notes & Ideas`,
    ``,
  ];

  for (const note of state.notes) {
    const category = state.categories.find((c) => c.id === note.categoryId)?.name ?? 'Uncategorized';
    const collection = state.collections.find((c) => c.id === note.collectionId)?.name ?? 'Unassigned';
    const tags = note.tagIds
      .map((tid) => state.tags.find((t) => t.id === tid)?.name)
      .filter(Boolean)
      .join(', ');
    lines.push(`### ${note.title}`);
    lines.push(
      `Type: ${note.type} | Category: ${category} | Collection: ${collection}${
        tags ? ` | Tags: ${tags}` : ''
      }${note.isFavorite ? ' | Favorite' : ''}${note.isArchived ? ' | Archived' : ''}`
    );
    if (note.url) lines.push(`Link: ${note.url}`);
    lines.push(``);
    lines.push(note.body);
    lines.push(``);
  }

  lines.push(`---`, ``, `## Projects`, ``);
  for (const project of state.projects) {
    const tasks = state.tasks.filter((t) => t.projectId === project.id);
    lines.push(`### ${project.title} (${project.status}, ${project.priority} priority)`);
    if (project.deadline) lines.push(`Deadline: ${project.deadline}`);
    lines.push(``, project.description, ``);
    for (const task of tasks) {
      lines.push(`- [${task.isCompleted ? 'x' : ' '}] ${task.title}`);
    }
    lines.push(``);
  }

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Bulk Operations & Backup Import / Restore
// ---------------------------------------------------------------------------

export function bulkUpdateNotes(input: {
  noteIds: number[];
  action: BulkNoteAction;
  tagNames?: string[];
  categoryId?: number | null;
  collectionId?: number | null;
}): { affected: number } {
  const state = getState();
  const idSet = new Set(input.noteIds);
  const now = new Date().toISOString();
  let affected = 0;

  if (input.action === 'delete') {
    const before = state.notes.length;
    state.notes = state.notes.filter((n) => !idSet.has(n.id));
    affected = before - state.notes.length;
    for (const project of state.projects) {
      if (project.sourceNoteId && idSet.has(project.sourceNoteId)) {
        project.sourceNoteId = null;
      }
    }
    if (affected > 0) {
      logActivity(
        state,
        'deleted',
        'note',
        null,
        `Bulk deleted ${affected} note${affected === 1 ? '' : 's'}.`
      );
      commit(state);
    }
    return { affected };
  }

  const tagIdsToAdd =
    input.action === 'add_tags' && input.tagNames && input.tagNames.length > 0
      ? ensureTagsByNames(state, input.tagNames)
      : [];

  const validCategoryId =
    input.action === 'set_category' &&
    input.categoryId &&
    state.categories.some((c) => c.id === input.categoryId)
      ? input.categoryId
      : null;

  const validCollectionId =
    input.action === 'set_collection' &&
    input.collectionId &&
    state.collections.some((c) => c.id === input.collectionId)
      ? input.collectionId
      : null;

  for (const note of state.notes) {
    if (!idSet.has(note.id)) continue;

    switch (input.action) {
      case 'archive':
        note.isArchived = true;
        break;
      case 'restore':
        note.isArchived = false;
        break;
      case 'favorite':
        note.isFavorite = true;
        break;
      case 'unfavorite':
        note.isFavorite = false;
        break;
      case 'add_tags':
        for (const tid of tagIdsToAdd) {
          if (!note.tagIds.includes(tid)) note.tagIds.push(tid);
        }
        break;
      case 'set_category':
        note.categoryId = validCategoryId;
        break;
      case 'set_collection':
        note.collectionId = validCollectionId;
        break;
    }

    note.updatedAt = now;
    affected++;
  }

  if (affected > 0) {
    const labelMap: Record<Exclude<BulkNoteAction, 'delete'>, string> = {
      archive: 'Archived',
      restore: 'Restored',
      favorite: 'Starred',
      unfavorite: 'Unstarred',
      add_tags: 'Tagged',
      set_category: 'Updated category for',
      set_collection: 'Moved collection for',
    };
    logActivity(
      state,
      'updated',
      'note',
      null,
      `${labelMap[input.action]} ${affected} note${affected === 1 ? '' : 's'}.`
    );
    commit(state);
  }

  return { affected };
}

interface ImportPayloadData {
  categories: Array<{
    id: number;
    name: string;
    slug?: string;
    description: string;
    color: string;
    createdAt?: string;
  }>;
  collections: Array<{
    id: number;
    name: string;
    description: string;
    color: string;
    createdAt?: string;
    updatedAt?: string;
  }>;
  tags: Array<{
    id: number;
    name: string;
    slug?: string;
    createdAt?: string;
  }>;
  notes: Array<{
    id: number;
    title: string;
    body: string;
    type: NoteType;
    url?: string | null;
    categoryId?: number | null;
    collectionId?: number | null;
    tagIds: number[];
    isFavorite: boolean;
    isArchived: boolean;
    legacySource: boolean;
    evaluation?: IdeaEvaluation | null;
    linkedProjectId?: number | null;
    createdAt?: string;
    updatedAt?: string;
  }>;
  projects: Array<{
    id: number;
    title: string;
    description: string;
    status: ProjectStatus;
    priority: ProjectPriority;
    deadline?: string | null;
    sourceNoteId?: number | null;
    collectionId?: number | null;
    createdAt?: string;
    updatedAt?: string;
  }>;
  tasks: Array<{
    id: number;
    projectId: number;
    parentTaskId?: number | null;
    title: string;
    isCompleted: boolean;
    dueDate?: string | null;
    sortOrder: number;
    createdAt?: string;
  }>;
  user?: Partial<UserProfile>;
}

function nextMaxCounter(items: Array<{ id: number }>): number {
  return items.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
}

export function importVaultData(
  mode: 'merge' | 'replace',
  data: ImportPayloadData
): ImportSummary {
  const state = getState();
  const now = new Date().toISOString();

  if (mode === 'replace') {
    const validCatIds = new Set(data.categories.map((c) => c.id));
    const validColIds = new Set(data.collections.map((c) => c.id));
    const validTagIds = new Set(data.tags.map((t) => t.id));
    const validNoteIds = new Set(data.notes.map((n) => n.id));
    const validProjIds = new Set(data.projects.map((p) => p.id));

    state.categories = data.categories.map((c) => ({
      id: c.id,
      userId: state.user.id,
      name: c.name,
      slug: c.slug || slugify(c.name) || `category-${c.id}`,
      description: c.description,
      color: c.color,
      createdAt: c.createdAt ?? now,
    }));

    state.collections = data.collections.map((c) => ({
      id: c.id,
      userId: state.user.id,
      name: c.name,
      description: c.description,
      color: c.color,
      createdAt: c.createdAt ?? now,
      updatedAt: c.updatedAt ?? now,
    }));

    state.tags = data.tags.map((t) => ({
      id: t.id,
      userId: state.user.id,
      name: t.name.toLowerCase(),
      slug: t.slug || slugify(t.name) || `tag-${t.id}`,
      createdAt: t.createdAt ?? now,
    }));

    state.notes = data.notes.map((n) => ({
      id: n.id,
      userId: state.user.id,
      title: n.title,
      body: n.body,
      type: n.type,
      url: n.url?.trim() || null,
      categoryId: n.categoryId && validCatIds.has(n.categoryId) ? n.categoryId : null,
      collectionId: n.collectionId && validColIds.has(n.collectionId) ? n.collectionId : null,
      tagIds: n.tagIds.filter((tid) => validTagIds.has(tid)),
      isFavorite: n.isFavorite,
      isArchived: n.isArchived,
      legacySource: n.legacySource,
      evaluation: n.evaluation ?? null,
      linkedProjectId:
        n.linkedProjectId && validProjIds.has(n.linkedProjectId) ? n.linkedProjectId : null,
      createdAt: n.createdAt ?? now,
      updatedAt: n.updatedAt ?? now,
    }));

    state.projects = data.projects.map((p) => ({
      id: p.id,
      userId: state.user.id,
      title: p.title,
      description: p.description,
      status: p.status,
      priority: p.priority,
      deadline: p.deadline ?? null,
      sourceNoteId: p.sourceNoteId && validNoteIds.has(p.sourceNoteId) ? p.sourceNoteId : null,
      collectionId: p.collectionId && validColIds.has(p.collectionId) ? p.collectionId : null,
      createdAt: p.createdAt ?? now,
      updatedAt: p.updatedAt ?? now,
    }));

    const validTaskIds = new Set(data.tasks.map((t) => t.id));
    state.tasks = data.tasks
      .filter((t) => validProjIds.has(t.projectId))
      .map((t) => ({
        id: t.id,
        userId: state.user.id,
        projectId: t.projectId,
        parentTaskId: t.parentTaskId && validTaskIds.has(t.parentTaskId) ? t.parentTaskId : null,
        title: t.title,
        isCompleted: t.isCompleted,
        dueDate: t.dueDate ?? null,
        sortOrder: t.sortOrder,
        createdAt: t.createdAt ?? now,
      }));

    if (data.user) {
      if (data.user.name) state.user.name = data.user.name;
      if (data.user.email) state.user.email = data.user.email;
      if (data.user.role !== undefined) state.user.role = data.user.role;
      if (data.user.bio !== undefined) state.user.bio = data.user.bio;
      if (data.user.theme) state.user.theme = data.user.theme;
      if (data.user.defaultView) state.user.defaultView = data.user.defaultView;
      if (data.user.aiTone) state.user.aiTone = data.user.aiTone;
      if (data.user.aiIncludeContext !== undefined)
        state.user.aiIncludeContext = data.user.aiIncludeContext;
      if (data.user.privacyMode) state.user.privacyMode = data.user.privacyMode;
      state.user.updatedAt = now;
    }

    state.counters = {
      category: nextMaxCounter(state.categories),
      collection: nextMaxCounter(state.collections),
      tag: nextMaxCounter(state.tags),
      note: nextMaxCounter(state.notes),
      project: nextMaxCounter(state.projects),
      task: nextMaxCounter(state.tasks),
      activity: state.counters.activity,
    };

    logActivity(
      state,
      'imported',
      'export',
      null,
      `Restored full vault backup (${state.notes.length} notes, ${state.projects.length} projects).`
    );
    commit(state);

    return {
      mode: 'replace',
      notesImported: state.notes.length,
      collectionsImported: state.collections.length,
      categoriesImported: state.categories.length,
      tagsImported: state.tags.length,
      projectsImported: state.projects.length,
      tasksImported: state.tasks.length,
    };
  }

  // Merge mode: remap IDs safely to avoid collisions with existing records
  const categoryMap = new Map<number, number>();
  const collectionMap = new Map<number, number>();
  const tagMap = new Map<number, number>();
  const noteMap = new Map<number, number>();
  const projectMap = new Map<number, number>();
  const taskMap = new Map<number, number>();

  let categoriesImported = 0;
  for (const cat of data.categories) {
    const slug = cat.slug || slugify(cat.name) || `category-${cat.id}`;
    const existing = state.categories.find((c) => c.slug === slug);
    if (existing) {
      categoryMap.set(cat.id, existing.id);
    } else {
      const newId = state.counters.category++;
      state.categories.push({
        id: newId,
        userId: state.user.id,
        name: cat.name,
        slug,
        description: cat.description,
        color: cat.color,
        createdAt: cat.createdAt ?? now,
      });
      categoryMap.set(cat.id, newId);
      categoriesImported++;
    }
  }

  let collectionsImported = 0;
  for (const col of data.collections) {
    const existing = state.collections.find(
      (c) => c.name.toLowerCase() === col.name.toLowerCase()
    );
    if (existing) {
      collectionMap.set(col.id, existing.id);
    } else {
      const newId = state.counters.collection++;
      state.collections.push({
        id: newId,
        userId: state.user.id,
        name: col.name,
        description: col.description,
        color: col.color,
        createdAt: col.createdAt ?? now,
        updatedAt: col.updatedAt ?? now,
      });
      collectionMap.set(col.id, newId);
      collectionsImported++;
    }
  }

  let tagsImported = 0;
  for (const tag of data.tags) {
    const slug = tag.slug || slugify(tag.name) || `tag-${tag.id}`;
    const existing = state.tags.find((t) => t.slug === slug);
    if (existing) {
      tagMap.set(tag.id, existing.id);
    } else {
      const newId = state.counters.tag++;
      state.tags.push({
        id: newId,
        userId: state.user.id,
        name: tag.name.toLowerCase(),
        slug,
        createdAt: tag.createdAt ?? now,
      });
      tagMap.set(tag.id, newId);
      tagsImported++;
    }
  }

  let notesImported = 0;
  for (const note of data.notes) {
    const duplicate = state.notes.find(
      (n) => n.title.toLowerCase() === note.title.toLowerCase() && n.body === note.body
    );
    if (duplicate) {
      noteMap.set(note.id, duplicate.id);
      continue;
    }
    const newId = state.counters.note++;
    state.notes.push({
      id: newId,
      userId: state.user.id,
      title: note.title,
      body: note.body,
      type: note.type,
      url: note.url?.trim() || null,
      categoryId: note.categoryId ? categoryMap.get(note.categoryId) ?? null : null,
      collectionId: note.collectionId ? collectionMap.get(note.collectionId) ?? null : null,
      tagIds: Array.from(
        new Set(note.tagIds.map((tid) => tagMap.get(tid)).filter((v): v is number => v !== undefined))
      ),
      isFavorite: note.isFavorite,
      isArchived: note.isArchived,
      legacySource: note.legacySource,
      evaluation: note.evaluation ?? null,
      linkedProjectId: null,
      createdAt: note.createdAt ?? now,
      updatedAt: note.updatedAt ?? now,
    });
    noteMap.set(note.id, newId);
    notesImported++;
  }

  let projectsImported = 0;
  for (const proj of data.projects) {
    const duplicate = state.projects.find(
      (p) => p.title.toLowerCase() === proj.title.toLowerCase()
    );
    if (duplicate) {
      projectMap.set(proj.id, duplicate.id);
      continue;
    }
    const newId = state.counters.project++;
    const mappedSourceNoteId = proj.sourceNoteId ? noteMap.get(proj.sourceNoteId) ?? null : null;
    state.projects.push({
      id: newId,
      userId: state.user.id,
      title: proj.title,
      description: proj.description,
      status: proj.status,
      priority: proj.priority,
      deadline: proj.deadline ?? null,
      sourceNoteId: mappedSourceNoteId,
      collectionId: proj.collectionId ? collectionMap.get(proj.collectionId) ?? null : null,
      createdAt: proj.createdAt ?? now,
      updatedAt: proj.updatedAt ?? now,
    });
    if (mappedSourceNoteId) {
      const srcNote = state.notes.find((n) => n.id === mappedSourceNoteId);
      if (srcNote && !srcNote.linkedProjectId) srcNote.linkedProjectId = newId;
    }
    projectMap.set(proj.id, newId);
    projectsImported++;
  }

  let tasksImported = 0;
  for (const task of data.tasks) {
    const mappedProjectId = projectMap.get(task.projectId);
    if (!mappedProjectId) continue;
    const duplicate = state.tasks.find(
      (t) =>
        t.projectId === mappedProjectId &&
        t.title.toLowerCase() === task.title.toLowerCase()
    );
    if (duplicate) {
      taskMap.set(task.id, duplicate.id);
      continue;
    }
    const newId = state.counters.task++;
    state.tasks.push({
      id: newId,
      userId: state.user.id,
      projectId: mappedProjectId,
      parentTaskId: null,
      title: task.title,
      isCompleted: task.isCompleted,
      dueDate: task.dueDate ?? null,
      sortOrder: task.sortOrder,
      createdAt: task.createdAt ?? now,
    });
    taskMap.set(task.id, newId);
    tasksImported++;
  }

  // Second pass to link imported subtask parentTaskIds
  for (const task of data.tasks) {
    if (!task.parentTaskId) continue;
    const mappedId = taskMap.get(task.id);
    const mappedParentId = taskMap.get(task.parentTaskId);
    if (!mappedId || !mappedParentId || mappedId === mappedParentId) continue;
    const target = state.tasks.find((t) => t.id === mappedId);
    if (target) target.parentTaskId = mappedParentId;
  }

  logActivity(
    state,
    'imported',
    'export',
    null,
    `Merged backup (${notesImported} new notes, ${projectsImported} new projects, ${tasksImported} new tasks).`
  );
  commit(state);

  return {
    mode: 'merge',
    notesImported,
    collectionsImported,
    categoriesImported,
    tagsImported,
    projectsImported,
    tasksImported,
  };
}

