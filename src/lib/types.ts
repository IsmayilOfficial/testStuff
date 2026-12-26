export type NoteType = 'note' | 'idea' | 'link' | 'snippet';
export type ProjectStatus = 'planning' | 'active' | 'paused' | 'completed';
export type ProjectPriority = 'low' | 'medium' | 'high';
export type ThemeMode = 'dark' | 'light';
export type ViewMode = 'grid' | 'list';
export type AiTone = 'concise' | 'analytical' | 'creative';
export type PrivacyMode = 'private' | 'local-only';
export type ActivityEntityType =
  | 'note'
  | 'idea'
  | 'collection'
  | 'category'
  | 'project'
  | 'task'
  | 'ai'
  | 'settings'
  | 'export';

export interface IdeaEvaluation {
  impact: number; // 1-5
  feasibility: number; // 1-5
  clarity: number; // 1-5
  urgency: number; // 1-5
  notes: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  bio: string;
  avatarUrl: string;
  theme: ThemeMode;
  defaultView: ViewMode;
  aiTone: AiTone;
  aiIncludeContext: boolean;
  privacyMode: PrivacyMode;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  userId: string;
  name: string;
  slug: string;
  description: string;
  color: string;
  createdAt: string;
}

export interface Collection {
  id: number;
  userId: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface Tag {
  id: number;
  userId: string;
  name: string;
  slug: string;
  createdAt: string;
}

export interface Note {
  id: number;
  userId: string;
  title: string;
  body: string;
  type: NoteType;
  url: string | null;
  categoryId: number | null;
  collectionId: number | null;
  tagIds: number[];
  isFavorite: boolean;
  isArchived: boolean;
  legacySource: boolean;
  evaluation: IdeaEvaluation | null;
  linkedProjectId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: number;
  userId: string;
  title: string;
  description: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  deadline: string | null;
  sourceNoteId: number | null;
  collectionId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: number;
  userId: string;
  projectId: number;
  parentTaskId: number | null;
  title: string;
  isCompleted: boolean;
  dueDate: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface ActivityEntry {
  id: number;
  userId: string;
  action: string;
  entityType: ActivityEntityType;
  entityId: number | null;
  summary: string;
  createdAt: string;
}

export interface VaultState {
  version: number;
  user: UserProfile;
  categories: Category[];
  collections: Collection[];
  tags: Tag[];
  notes: Note[];
  projects: Project[];
  tasks: Task[];
  activity: ActivityEntry[];
  counters: {
    category: number;
    collection: number;
    tag: number;
    note: number;
    project: number;
    task: number;
    activity: number;
  };
}

export interface VaultSnapshot {
  user: UserProfile;
  categories: Category[];
  collections: Collection[];
  tags: Tag[];
  notes: Note[];
  projects: Project[];
  tasks: Task[];
  activity: ActivityEntry[];
  meta: {
    storageMode: 'local' | 'postgres';
    aiConfigured: boolean;
    authMode: 'development-local' | 'firebase' | 'supabase';
    legacyCount: number;
  };
}

export type AiTaskMode =
  | 'ask'
  | 'summarize'
  | 'suggest_tags'
  | 'find_connections'
  | 'action_plan'
  | 'brainstorm'
  | 'develop_concept';

export interface AiSuggestedTagsResult {
  kind: 'suggest_tags';
  summary: string;
  suggestedTags: string[];
  suggestedCategory: string | null;
}

export interface AiActionPlanResult {
  kind: 'action_plan';
  summary: string;
  projectTitle: string;
  projectDescription: string;
  priority: ProjectPriority;
  tasks: string[];
}

export type AiStructuredResult = AiSuggestedTagsResult | AiActionPlanResult;

export type BulkNoteAction =
  | 'archive'
  | 'restore'
  | 'favorite'
  | 'unfavorite'
  | 'add_tags'
  | 'set_category'
  | 'set_collection'
  | 'delete';

export interface ImportSummary {
  mode: 'merge' | 'replace';
  notesImported: number;
  collectionsImported: number;
  categoriesImported: number;
  tagsImported: number;
  projectsImported: number;
  tasksImported: number;
}

