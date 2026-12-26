'use client';

import { useState, useRef, useMemo } from 'react';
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
  Link2,
  Columns2,
  Eye,
  PenLine,
} from 'lucide-react';
import type { Category, Collection, Note, NoteType, Tag } from '@/lib/types';
import {
  extractWikiLinkRefs,
  formatShortDate,
  isSafeHttpUrl,
  resolveNoteRef,
} from '@/lib/utils';
import { MarkdownPreview } from './MarkdownPreview';

type EditorMode = 'write' | 'split' | 'preview';

interface NoteEditorModalProps {
  note: Note | null;
  allNotes: Note[];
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
  onOpenNoteById: (id: number) => void;
}

export function NoteEditorModal({
  note,
  allNotes,
  categories,
  collections,
  tags,
  onClose,
  onSave,
  onDelete,
  onConvertToProject,
  onSendToAi,
  onOpenNoteById,
}: NoteEditorModalProps) {
  if (!note) return null;

  return (
    <NoteEditorInner
      key={note.id}
      note={note}
      allNotes={allNotes}
      categories={categories}
      collections={collections}
      tags={tags}
      onClose={onClose}
      onSave={onSave}
      onDelete={onDelete}
      onConvertToProject={onConvertToProject}
      onSendToAi={onSendToAi}
      onOpenNoteById={onOpenNoteById}
    />
  );
}

function NoteEditorInner({
  note,
  allNotes,
  categories,
  collections,
  tags,
  onClose,
  onSave,
  onDelete,
  onConvertToProject,
  onSendToAi,
  onOpenNoteById,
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
  const [editorMode, setEditorMode] = useState<EditorMode>('write');
  const [linkPickerOpen, setLinkPickerOpen] = useState(false);
  const [linkQuery, setLinkQuery] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const linkCandidates = useMemo(() => {
    const q = linkQuery.trim().toLowerCase();
    return allNotes
      .filter((n) => n.id !== note.id)
      .filter((n) => !q || n.title.toLowerCase().includes(q) || String(n.id) === q)
      .slice(0, 12);
  }, [allNotes, note.id, linkQuery]);

  const outgoingLinks = useMemo(() => {
    const refs = extractWikiLinkRefs(body);
    return refs.map((ref) => ({
      ref,
      target: resolveNoteRef(ref, allNotes) ?? null,
    }));
  }, [body, allNotes]);

  const backlinks = useMemo(() => {
    return allNotes.filter((other) => {
      if (other.id === note.id) return false;
      const refs = extractWikiLinkRefs(other.body);
      return refs.some((ref) => resolveNoteRef(ref, allNotes)?.id === note.id);
    });
  }, [allNotes, note.id]);

  const insertSnippet = (before: string, after = '') => {
    const el = textareaRef.current;
    if (!el) {
      setBody((prev) => `${prev}${prev.endsWith('\n') || !prev ? '' : ' '}${before}${after}`);
      return;
    }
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

  const handleInsertWikiLink = (targetTitle: string) => {
    insertSnippet(`[[${targetTitle}]]`);
    setLinkPickerOpen(false);
    setLinkQuery('');
    if (editorMode === 'preview') setEditorMode('split');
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
      <div
        className={`w-full h-full flex flex-col bg-white dark:bg-[#15171C] border-l border-[#E4E6EC] dark:border-[#252830] shadow-2xl transition-[max-width] duration-150 ${
          editorMode === 'split' ? 'max-w-5xl' : 'max-w-2xl'
        }`}
      >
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

          {/* Formatting Toolbar & View Mode Switch */}
          <div className="space-y-2 relative">
            <div className="flex items-center justify-between gap-2 flex-wrap py-1.5 px-2 rounded-lg bg-[#F0F1F5] dark:bg-[#0E0F12] border border-[#E4E6EC] dark:border-[#252830]">
              <div className="flex items-center gap-0.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => insertSnippet('## ')}
                  title="Heading"
                  disabled={editorMode === 'preview'}
                  className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26] disabled:opacity-40"
                >
                  <Heading2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('**', '**')}
                  title="Bold"
                  disabled={editorMode === 'preview'}
                  className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26] disabled:opacity-40"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('*', '*')}
                  title="Italic"
                  disabled={editorMode === 'preview'}
                  className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26] disabled:opacity-40"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('- ')}
                  title="Bullet list"
                  disabled={editorMode === 'preview'}
                  className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26] disabled:opacity-40"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('- [ ] ')}
                  title="Checklist item"
                  disabled={editorMode === 'preview'}
                  className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26] disabled:opacity-40"
                >
                  <CheckSquare className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('> ')}
                  title="Quote"
                  disabled={editorMode === 'preview'}
                  className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26] disabled:opacity-40"
                >
                  <Quote className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('```\n', '\n```')}
                  title="Code block"
                  disabled={editorMode === 'preview'}
                  className="p-1.5 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26] disabled:opacity-40"
                >
                  <Code className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLinkPickerOpen((v) => !v)}
                  title="Insert wiki-link to another note"
                  className={`inline-flex items-center gap-1 px-2 py-1 ml-1 rounded text-xs font-medium transition-colors ${
                    linkPickerOpen
                      ? 'bg-white dark:bg-[#1C1F26] text-[#6443F0] dark:text-[#B4A3FF]'
                      : 'text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-white dark:hover:bg-[#1C1F26]'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Link Note
                </button>
              </div>

              <div
                className="flex items-center gap-0.5 p-0.5 rounded-md bg-[#E4E6EC]/70 dark:bg-[#15171C]"
                role="tablist"
                aria-label="Editor view mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'write'}
                  onClick={() => setEditorMode('write')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    editorMode === 'write'
                      ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                      : 'text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8]'
                  }`}
                >
                  <PenLine className="w-3 h-3" />
                  Write
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'split'}
                  onClick={() => setEditorMode('split')}
                  className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    editorMode === 'split'
                      ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                      : 'text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8]'
                  }`}
                >
                  <Columns2 className="w-3 h-3" />
                  Split
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorMode === 'preview'}
                  onClick={() => setEditorMode('preview')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    editorMode === 'preview'
                      ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                      : 'text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8]'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  Preview
                </button>
              </div>
            </div>

            {linkPickerOpen ? (
              <div className="rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#1C1F26] shadow-lg p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={linkQuery}
                    onChange={(e) => setLinkQuery(e.target.value)}
                    placeholder="Filter notes by title or #ID to insert [[Link]]…"
                    autoFocus
                    className="flex-1 px-3 py-1.5 text-xs rounded-md border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setLinkPickerOpen(false)}
                    aria-label="Close note link picker"
                    className="p-1 text-[#8A919E] hover:text-[#111318] dark:hover:text-[#F4F5F8]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {linkCandidates.length === 0 ? (
                  <p className="text-xs text-[#8A919E] px-1 py-1">No matching notes found.</p>
                ) : (
                  <ul className="max-h-44 overflow-y-auto vault-scroll divide-y divide-[#E4E6EC] dark:divide-[#252830]">
                    {linkCandidates.map((candidate) => (
                      <li key={candidate.id}>
                        <button
                          type="button"
                          onClick={() => handleInsertWikiLink(candidate.title)}
                          className="w-full text-left px-2 py-1.5 hover:bg-[#F0F1F5] dark:hover:bg-[#15171C] flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate text-[#111318] dark:text-[#F4F5F8]">
                            {candidate.title}
                          </span>
                          <span className="font-mono text-[11px] text-[#8A919E] shrink-0">
                            #{candidate.id}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {/* Write / Split / Preview Body */}
            <div
              className={
                editorMode === 'split'
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch'
                  : 'block'
              }
            >
              {editorMode !== 'preview' ? (
                <textarea
                  ref={textareaRef}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={editorMode === 'split' ? 16 : 12}
                  placeholder="Write using Markdown. Reference other notes with [[Note Title]] or [[#ID]]…"
                  className="w-full p-4 text-[15px] leading-relaxed rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/40 font-sans resize-y min-h-[280px]"
                />
              ) : null}

              {editorMode !== 'write' ? (
                <div className="w-full p-4 rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] overflow-y-auto vault-scroll min-h-[280px] max-h-[520px]">
                  <MarkdownPreview
                    content={body}
                    allNotes={allNotes}
                    onOpenNoteById={onOpenNoteById}
                  />
                </div>
              ) : null}
            </div>
            <p className="text-[11px] text-[#8A919E]">
              Supports headings, checklists, code blocks, safe links, and{' '}
              <code className="font-mono">[[Note Title]]</code> wiki-links.
            </p>
          </div>

          {/* Outgoing Links & Backlinks */}
          {outgoingLinks.length > 0 || backlinks.length > 0 ? (
            <div className="rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] p-4 space-y-3">
              {outgoingLinks.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
                    Linked Notes ({outgoingLinks.length})
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                    {outgoingLinks.map(({ ref, target }) =>
                      target ? (
                        <button
                          key={ref}
                          type="button"
                          onClick={() => onOpenNoteById(target.id)}
                          className="inline-flex items-center gap-1 text-[#6443F0] dark:text-[#A491FF] hover:underline"
                        >
                          <Link2 className="w-3 h-3 shrink-0" />
                          <span>{target.title}</span>
                          <span className="font-mono text-[10px] opacity-70">#{target.id}</span>
                        </button>
                      ) : (
                        <span
                          key={ref}
                          className="inline-flex items-center gap-1 text-[#8A919E]"
                          title="No matching note found in your vault"
                        >
                          <span>[[{ref}]] (unresolved)</span>
                        </span>
                      )
                    )}
                  </div>
                </div>
              ) : null}

              {backlinks.length > 0 ? (
                <div
                  className={
                    outgoingLinks.length > 0
                      ? 'space-y-1.5 pt-2.5 border-t border-[#E4E6EC] dark:border-[#252830]'
                      : 'space-y-1.5'
                  }
                >
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
                    Backlinks ({backlinks.length})
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                    {backlinks.map((refNote) => (
                      <button
                        key={refNote.id}
                        type="button"
                        onClick={() => onOpenNoteById(refNote.id)}
                        className="inline-flex items-center gap-1 text-[#5B9BF8] hover:underline"
                      >
                        <span>{refNote.title}</span>
                        <span className="font-mono text-[10px] opacity-70">#{refNote.id}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Workflow Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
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

