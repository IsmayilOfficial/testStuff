import { z } from 'zod';

const safeHttpUrl = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL must start with http:// or https://' }
  );

export const evaluationSchema = z.object({
  impact: z.number().int().min(1).max(5),
  feasibility: z.number().int().min(1).max(5),
  clarity: z.number().int().min(1).max(5),
  urgency: z.number().int().min(1).max(5),
  notes: z.string().trim().max(2000).default(''),
});

export const createNoteSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title must be 200 characters or fewer'),
  body: z.string().trim().min(1, 'Content is required').max(50000),
  type: z.enum(['note', 'idea', 'link', 'snippet']).default('note'),
  url: safeHttpUrl.optional().nullable(),
  categoryId: z.number().int().positive().optional().nullable(),
  collectionId: z.number().int().positive().optional().nullable(),
  tagNames: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  tagIds: z.array(z.number().int().positive()).max(30).optional(),
  isFavorite: z.boolean().optional(),
  evaluation: evaluationSchema.optional().nullable(),
});

export const updateNoteSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  body: z.string().trim().min(1).max(50000).optional(),
  type: z.enum(['note', 'idea', 'link', 'snippet']).optional(),
  url: safeHttpUrl.optional().nullable(),
  categoryId: z.number().int().positive().optional().nullable(),
  collectionId: z.number().int().positive().optional().nullable(),
  tagNames: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  tagIds: z.array(z.number().int().positive()).max(30).optional(),
  isFavorite: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  evaluation: evaluationSchema.optional().nullable(),
});

export const createCollectionSchema = z.object({
  name: z.string().trim().min(1, 'Collection name is required').max(80),
  description: z.string().trim().max(400).default(''),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a valid hex code')
    .default('#7C5CFF'),
});

export const updateCollectionSchema = createCollectionSchema.partial();

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(60),
  description: z.string().trim().max(300).default(''),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#5B9BF8'),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(1, 'Project title is required').max(200),
  description: z.string().trim().max(5000).default(''),
  status: z.enum(['planning', 'active', 'paused', 'completed']).default('planning'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  deadline: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Deadline must use YYYY-MM-DD')
    .optional()
    .nullable(),
  sourceNoteId: z.number().int().positive().optional().nullable(),
  collectionId: z.number().int().positive().optional().nullable(),
  initialTasks: z.array(z.string().trim().min(1).max(240)).max(20).optional(),
});

export const updateProjectSchema = createProjectSchema.omit({ initialTasks: true }).partial();

export const createTaskSchema = z.object({
  projectId: z.number().int().positive(),
  parentTaskId: z.number().int().positive().optional().nullable(),
  title: z.string().trim().min(1, 'Task title is required').max(240),
  dueDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(240).optional(),
  isCompleted: z.boolean().optional(),
  dueDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
});

export const updateSettingsSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email().max(160).optional(),
  role: z.string().trim().max(100).optional(),
  bio: z.string().trim().max(500).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  defaultView: z.enum(['grid', 'list']).optional(),
  aiTone: z.enum(['concise', 'analytical', 'creative']).optional(),
  aiIncludeContext: z.boolean().optional(),
  privacyMode: z.enum(['private', 'local-only']).optional(),
});

export const aiRequestSchema = z.object({
  mode: z.enum([
    'ask',
    'summarize',
    'suggest_tags',
    'find_connections',
    'action_plan',
    'brainstorm',
    'develop_concept',
  ]),
  prompt: z.string().trim().max(4000).default(''),
  noteIds: z.array(z.number().int().positive()).max(15).optional(),
});

export const bulkNotesSchema = z.object({
  noteIds: z.array(z.number().int().positive()).min(1, 'Select at least one note').max(500),
  action: z.enum([
    'archive',
    'restore',
    'favorite',
    'unfavorite',
    'add_tags',
    'set_category',
    'set_collection',
    'delete',
  ]),
  tagNames: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  collectionId: z.number().int().positive().nullable().optional(),
});

const importCategorySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1).max(60),
  slug: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().max(300).default(''),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#5B9BF8'),
  createdAt: z.string().optional(),
});

const importCollectionSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(400).default(''),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#7C5CFF'),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const importTagSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1).max(40),
  slug: z.string().trim().min(1).max(60).optional(),
  createdAt: z.string().optional(),
});

const importNoteSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().trim().min(1).max(200),
  body: z.string().max(50000),
  type: z.enum(['note', 'idea', 'link', 'snippet']).default('note'),
  url: safeHttpUrl.optional().nullable(),
  categoryId: z.number().int().positive().optional().nullable(),
  collectionId: z.number().int().positive().optional().nullable(),
  tagIds: z.array(z.number().int().positive()).max(30).default([]),
  isFavorite: z.boolean().default(false),
  isArchived: z.boolean().default(false),
  legacySource: z.boolean().default(false),
  evaluation: evaluationSchema.optional().nullable(),
  linkedProjectId: z.number().int().positive().optional().nullable(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const importProjectSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).default(''),
  status: z.enum(['planning', 'active', 'paused', 'completed']).default('planning'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  deadline: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  sourceNoteId: z.number().int().positive().optional().nullable(),
  collectionId: z.number().int().positive().optional().nullable(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

const importTaskSchema = z.object({
  id: z.number().int().positive(),
  projectId: z.number().int().positive(),
  parentTaskId: z.number().int().positive().optional().nullable(),
  title: z.string().trim().min(1).max(240),
  isCompleted: z.boolean().default(false),
  dueDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  sortOrder: z.number().int().min(0).default(0),
  createdAt: z.string().optional(),
});

export const importVaultSchema = z.object({
  mode: z.enum(['merge', 'replace']).default('merge'),
  data: z.object({
    categories: z.array(importCategorySchema).max(200).default([]),
    collections: z.array(importCollectionSchema).max(200).default([]),
    tags: z.array(importTagSchema).max(500).default([]),
    notes: z.array(importNoteSchema).max(5000).default([]),
    projects: z.array(importProjectSchema).max(500).default([]),
    tasks: z.array(importTaskSchema).max(5000).default([]),
    user: z
      .object({
        name: z.string().trim().min(1).max(100).optional(),
        email: z.string().trim().email().max(160).optional(),
        role: z.string().trim().max(100).optional(),
        bio: z.string().trim().max(500).optional(),
        theme: z.enum(['dark', 'light']).optional(),
        defaultView: z.enum(['grid', 'list']).optional(),
        aiTone: z.enum(['concise', 'analytical', 'creative']).optional(),
        aiIncludeContext: z.boolean().optional(),
        privacyMode: z.enum(['private', 'local-only']).optional(),
      })
      .optional(),
  }),
});

