'use client';

import { useState } from 'react';
import { X, Link as LinkIcon, Lightbulb, FileText, Code2 } from 'lucide-react';
import type { Category, Collection, NoteType } from '@/lib/types';

interface QuickCaptureModalProps {
  open: boolean;
  defaultType?: NoteType;
  categories: Category[];
  collections: Collection[];
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    body: string;
    type: NoteType;
    url?: string | null;
    categoryId?: number | null;
    collectionId?: number | null;
    tagNames?: string[];
    isFavorite?: boolean;
  }) => Promise<boolean>;
}

const TYPE_OPTIONS: { value: NoteType; label: string; icon: typeof FileText }[] = [
  { value: 'idea', label: 'Idea', icon: Lightbulb },
  { value: 'note', label: 'Note', icon: FileText },
  { value: 'link', label: 'Link', icon: LinkIcon },
  { value: 'snippet', label: 'Snippet', icon: Code2 },
];

export function QuickCaptureModal({
  open,
  defaultType = 'idea',
  categories,
  collections,
  onClose,
  onCreate,
}: QuickCaptureModalProps) {
  const [type, setType] = useState<NoteType>(defaultType);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [collectionId, setCollectionId] = useState<string>('');
  const [tagsInput, setTagsInput] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !body.trim()) {
      setError('Enter both a title and content.');
      return;
    }

    setSubmitting(true);
    const tagNames = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const ok = await onCreate({
      title: title.trim(),
      body: body.trim(),
      type,
      url: url.trim() || null,
      categoryId: categoryId ? Number(categoryId) : null,
      collectionId: collectionId ? Number(collectionId) : null,
      tagNames,
      isFavorite,
    });

    setSubmitting(false);
    if (ok) {
      setTitle('');
      setBody('');
      setUrl('');
      setTagsInput('');
      setIsFavorite(false);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-capture-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E6EC] dark:border-[#252830]">
          <h2
            id="quick-capture-title"
            className="text-base font-semibold text-[#111318] dark:text-[#F4F5F8]"
          >
            Quick Capture
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick capture"
            className="p-1.5 rounded-lg text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F0F1F5] dark:bg-[#0E0F12] border border-[#E4E6EC] dark:border-[#252830] w-fit">
            {TYPE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                      : 'text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give this thought a clear title…"
              maxLength={200}
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] placeholder:text-[#8A919E] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/50 focus:border-[#7C5CFF]"
            />

            {type === 'link' ? (
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/resource"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] placeholder:text-[#8A919E] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/50 focus:border-[#7C5CFF]"
              />
            ) : null}

            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Capture details, context, quotes, or next questions…"
              rows={5}
              className="w-full px-3.5 py-2.5 text-sm leading-relaxed rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] placeholder:text-[#8A919E] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/50 focus:border-[#7C5CFF] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/50"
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
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/50"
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

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Tags (comma-separated, e.g. design, strategy)"
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] placeholder:text-[#8A919E] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/50"
            />
            <label className="inline-flex items-center gap-2 text-xs text-[#5C6270] dark:text-[#9CA3B2] cursor-pointer whitespace-nowrap shrink-0">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="rounded border-[#252830] text-[#7C5CFF] focus:ring-[#7C5CFF]"
              />
              Mark favorite
            </label>
          </div>

          {error ? (
            <p className="text-xs text-red-500" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E6EC] dark:border-[#252830]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Saving…' : 'Save to Vault'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
