'use client';

import { useState, useRef } from 'react';
import {
  X,
  Star,
  Archive,
  Trash2,
  Bold,
  Italic,
  List,
  CheckSquare,
  Heading2,
  Quote,
  Code,
  ArrowUpRight,
  FolderKanban,
} from 'lucide-react';
import type { Category, Collection, Note, NoteType, Tag } from '@/lib/types';
import { formatShortDate, isSafeHttpUrl } from '@/lib/utils';

interface NoteEditorModalProps {
  note: Note | null;
  categories: Category[];
  collections: Collection[];
  tags: Tag[];
  onClose: () => void;
  onSave: (
    id: number,
    payload: {
      title: string;
      body: string;
      type: NoteType;
      url: string | null;
      categoryId: number | null;
      collectionId: number | null;
      tagNames: string[];
      isFavorite: boolean;
      isArchived: boolean;
    }
  ) => Promise<boolean>;
  onDelete: (id: number) => Promise<boolean>;
  onConvertToProject: (note: Note) => void;
  onSendToAi: (note: Note) => void;
}

export function NoteEditorModal({
  note,
  categories,
  collections,
  tags,
  onClose,
  onSave,
  onDelete,
  onConvertToProject,
  onSendToAi,
}: NoteEditorModalProps) {
  if (!note) return null;

  return (
    <NoteEditorInner
      key={note.id}
      note={note}
      categories={categories}
      collections={collections}
      tags={tags}
      onClose={onClose}
      onSave={onSave}
      onDelete={onDelete}
      onConvertToProject={onConvertToProject}
      onSendToAi={onSendToAi}
    />
  );
}

function NoteEditorInner({
  note,
  categories,
  collections,
  tags,
  onClose,
  onSave,
  onDelete,
  onConvertToProject,
  onSendToAi,
}: Omit<NoteEditorModalProps, 'note'> & { note: Note }) {
  const initialTagText = note.tagIds
    .map((tid) => tags.find((t) => t.id === tid)?.name)
    .filter(Boolean)
    .join(', ');

  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [type, setType] = useState<NoteType>(note.type);
  const [url, setUrl] = useState(note.url ?? '');
  const [categoryId, setCategoryId] = useState(note.categoryId ? String(note.categoryId) : '');
  const [collectionId, setCollectionId] = useState(
    note.collectionId ? String(note.collectionId) : ''
  );
  const [tagText, setTagText] = useState(initialTagText);
  const [isFavorite, setIsFavorite] = useState(note.isFavorite);
  const [isArchived, setIsArchived] = useState(note.isArchived);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertSnippet = (before: string, after = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.slice(start, end);
    const next = `${body.slice(0, start)}${before}${selected}${after}${body.slice(end)}`;
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + before.length + selected.length + after.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleSave = async () => {
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    const tagNames = tagText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const ok = await onSave(note.id, {
      title: title.trim(),
      body: body.trim(),
      type,
      url: url.trim() || null,
      categoryId: categoryId ? Number(categoryId) : null,
      collectionId: collectionId ? Number(collectionId) : null,
      tagNames,
      isFavorite,
      isArchived,
    });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Edit note"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl h-full flex flex-col bg-white dark:bg-[#15171C] border-l border-[#E4E6EC] dark:border-[#252830] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#E4E6EC] dark:border-[#252830]">
          <div className="flex items-center gap-2 text-xs text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
            <span className="font-mono">#{note.id}</span>
            <span aria-hidden="true">·</span>
            <span>Updated {formatShortDate(note.updatedAt)}</span>
            {note.legacySource ? (
              <>
                <span aria-hidden="true">·</span>
                <span>Migrated from testStuff</span>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsFavorite((v) => !v)}
              title={isFavorite ? 'Remove favorite' : 'Add favorite'}
              className={`p-2 rounded-lg transition-colors ${
                isFavorite
                  ? 'text-amber-500 bg-amber-500/10'
                  : 'text-[#5C6270] dark:text-[#9CA3B2] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]'
              }`}
            >
              <Star className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => setIsArchived((v) => !v)}
              title={isArchived ? 'Restore from archive' : 'Archive note'}
              className={`p-2 rounded-lg transition-colors ${
                isArchived
                  ? 'text-[#5B9BF8] bg-[#5B9BF8]/10'
                  : 'text-[#5C6270] dark:text-[#9CA3B2] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]'
              }`}
            >
              <Archive className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close editor"
              className="p-2 rounded-lg text-[#5C6270] dark:text-[#9CA3B2] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto vault-scroll px-6 py-5 space-y-5">
          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="Note title"
              className="w-full text-2xl font-semibold tracking-tight bg-transparent text-[#111318] dark:text-[#F4F5F8] placeholder:text-[#8A919E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-4 border-b border-[#E4E6EC] dark:border-[#252830]">
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as NoteType)}
                className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              >
                <option value="note">Note</option>
                <option value="idea">Idea</option>
                <option value="link">Link</option>
                <option value="snippet">Snippet</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              >
                <option value="">Uncategorized</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                Collection
              </label>
              <select
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
                className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              >
                <option value="">No collection</option>
                {collections.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagText}
                onChange={(e) => setTagText(e.target.value)}
                placeholder="strategy, research, roadmap"
                className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                Reference URL
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
                />
                {isSafeHttpUrl(url) ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open reference URL"
                    className="p-2 rounded-lg border border-[#E4E6EC] dark:border-[#252830] text-[#5B9BF8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          {/* Formatting Toolbar */}
          <div className="space-y-2">
            <div className="flex items-center gap-1 flex-wrap py-1.5 px-2 rounded-lg bg-[#F0F1F5] dark:bg-[#0E0F12] border border-[#E4E6EC] dark:border-[#252830]">
              <button
                type="button"
                onClick={() => insertSnippet('## ')}
                title="Heading"
                className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26]"
              >
                <Heading2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('**', '**')}
                title="Bold"
                className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26]"
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('*', '*')}
                title="Italic"
                className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26]"
              >
                <Italic className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('- ')}
                title="Bullet list"
                className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26]"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('- [ ] ')}
                title="Checklist item"
                className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26]"
              >
                <CheckSquare className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('> ')}
                title="Quote"
                className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26]"
              >
                <Quote className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => insertSnippet('```\n', '\n```')}
                title="Code block"
                className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26]"
              >
                <Code className="w-4 h-4" />
              </button>
            </div>

            <textarea
              ref={textareaRef}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              placeholder="Write your note using plain text or Markdown…"
              className="w-full p-4 text-[15px] leading-relaxed rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/40 font-sans resize-y"
            />
          </div>

          {/* Workflow Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSendToAi(note);
              }}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] text-[#111318] dark:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] transition-colors whitespace-nowrap"
            >
              Ask AI About This Note
            </button>
            {!note.linkedProjectId ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConvertToProject(note);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] text-[#111318] dark:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] transition-colors whitespace-nowrap"
              >
                <FolderKanban className="w-3.5 h-3.5" />
                Convert to Project
              </button>
            ) : null}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-[#E4E6EC] dark:border-[#252830]">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-500">Delete permanently?</span>
              <button
                type="button"
                onClick={async () => {
                  const ok = await onDelete(note.id);
                  if (ok) onClose();
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg text-[#5C6270] dark:text-[#9CA3B2] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-[#5C6270] dark:text-[#9CA3B2] hover:text-red-500 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg text-[#5C6270] dark:text-[#9CA3B2] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !title.trim() || !body.trim()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white disabled:opacity-50 transition-colors"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
