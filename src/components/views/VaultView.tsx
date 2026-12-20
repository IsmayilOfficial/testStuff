'use client';

import { useState, useMemo } from 'react';
import {
  Search,
  LayoutGrid,
  List,
  Star,
  Archive,
  Plus,
  ArrowUpRight,
} from 'lucide-react';
import type { Note, VaultSnapshot, ViewMode } from '@/lib/types';
import { formatShortDate, isSafeHttpUrl, truncateText } from '@/lib/utils';

type VaultScope = 'active' | 'favorites' | 'ideas' | 'links' | 'legacy' | 'archived' | 'all';
type SortKey = 'updated_desc' | 'created_desc' | 'title_asc';

interface VaultViewProps {
  snapshot: VaultSnapshot;
  initialCollectionFilter?: number | null;
  onQuickCapture: () => void;
  onOpenNote: (note: Note) => void;
  onToggleFavorite: (note: Note) => Promise<void>;
  onToggleArchive: (note: Note) => Promise<void>;
}

const SCOPES: { id: VaultScope; label: string }[] = [
  { id: 'active', label: 'Active' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'ideas', label: 'Ideas' },
  { id: 'links', label: 'Links' },
  { id: 'legacy', label: 'Legacy' },
  { id: 'archived', label: 'Archived' },
  { id: 'all', label: 'All' },
];

export function VaultView({
  snapshot,
  initialCollectionFilter = null,
  onQuickCapture,
  onOpenNote,
  onToggleFavorite,
  onToggleArchive,
}: VaultViewProps) {
  const [scope, setScope] = useState<VaultScope>(initialCollectionFilter ? 'all' : 'active');
  const [viewMode, setViewMode] = useState<ViewMode>(snapshot.user.defaultView);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [collectionFilter, setCollectionFilter] = useState<string>(
    initialCollectionFilter ? String(initialCollectionFilter) : 'all'
  );
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('updated_desc');

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = snapshot.notes.filter((note) => {
      if (scope === 'active' && note.isArchived) return false;
      if (scope === 'favorites' && (!note.isFavorite || note.isArchived)) return false;
      if (scope === 'ideas' && (note.type !== 'idea' || note.isArchived)) return false;
      if (scope === 'links' && (note.type !== 'link' || note.isArchived)) return false;
      if (scope === 'legacy' && !note.legacySource) return false;
      if (scope === 'archived' && !note.isArchived) return false;

      if (categoryFilter !== 'all' && String(note.categoryId ?? '') !== categoryFilter) {
        return false;
      }
      if (collectionFilter !== 'all' && String(note.collectionId ?? '') !== collectionFilter) {
        return false;
      }
      if (tagFilter !== 'all' && !note.tagIds.includes(Number(tagFilter))) {
        return false;
      }

      if (q) {
        const tagText = note.tagIds
          .map((id) => snapshot.tags.find((t) => t.id === id)?.name ?? '')
          .join(' ')
          .toLowerCase();
        return (
          note.title.toLowerCase().includes(q) ||
          note.body.toLowerCase().includes(q) ||
          tagText.includes(q)
        );
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortKey === 'title_asc') return a.title.localeCompare(b.title);
      if (sortKey === 'created_desc') return b.createdAt.localeCompare(a.createdAt);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [snapshot.notes, snapshot.tags, scope, categoryFilter, collectionFilter, tagFilter, query, sortKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E6EC] dark:border-[#252830]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F8]">
            My Vault
          </h1>
          <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1 tabular-nums">
            Showing {filteredNotes.length} of {snapshot.notes.length} saved entries
          </p>
        </div>

        <button
          type="button"
          onClick={onQuickCapture}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Entry
        </button>
      </div>

      {/* Scope Tabs + Search + Controls */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F0F1F5] dark:bg-[#15171C] border border-[#E4E6EC] dark:border-[#252830] overflow-x-auto max-w-full">
            {SCOPES.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  scope === tab.id
                    ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                    : 'text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F0F1F5] dark:bg-[#15171C] border border-[#E4E6EC] dark:border-[#252830]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                  : 'text-[#5C6270] dark:text-[#9CA3B2]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                  : 'text-[#5C6270] dark:text-[#9CA3B2]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 text-[#8A919E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, content, or tags…"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] text-[#111318] dark:text-[#F4F5F8] placeholder:text-[#8A919E] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/40"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="md:col-span-2 px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] text-[#111318] dark:text-[#F4F5F8]"
          >
            <option value="all">All categories</option>
            {snapshot.categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={collectionFilter}
            onChange={(e) => setCollectionFilter(e.target.value)}
            aria-label="Filter by collection"
            className="md:col-span-2 px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] text-[#111318] dark:text-[#F4F5F8]"
          >
            <option value="all">All collections</option>
            {snapshot.collections.map((col) => (
              <option key={col.id} value={col.id}>
                {col.name}
              </option>
            ))}
          </select>

          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            aria-label="Filter by tag"
            className="md:col-span-2 px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] text-[#111318] dark:text-[#F4F5F8]"
          >
            <option value="all">All tags</option>
            {snapshot.tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>

          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            aria-label="Sort entries"
            className="md:col-span-2 px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] text-[#111318] dark:text-[#F4F5F8]"
          >
            <option value="updated_desc">Recently updated</option>
            <option value="created_desc">Newest created</option>
            <option value="title_asc">Title A–Z</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {filteredNotes.length === 0 ? (
        <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-12 text-center">
          <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8]">
            No entries match your current filters
          </p>
          <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Adjust search criteria or capture a new note into your vault.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('all');
              setCollectionFilter('all');
              setTagFilter('all');
              setScope('all');
            }}
            className="mt-4 px-4 py-2 text-xs font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] text-[#111318] dark:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredNotes.map((note) => {
            const category = snapshot.categories.find((c) => c.id === note.categoryId);
            const tagNames = note.tagIds
              .map((tid) => snapshot.tags.find((t) => t.id === tid)?.name)
              .filter(Boolean)
              .slice(0, 3);

            return (
              <article
                key={note.id}
                className="flex flex-col rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] hover:border-[#7C5CFF]/50 transition-colors p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenNote(note)}
                    className="text-left flex-1 min-w-0"
                  >
                    <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F8] line-clamp-2 leading-snug">
                      {note.title}
                    </h2>
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(note)}
                      aria-label={note.isFavorite ? 'Remove favorite' : 'Favorite note'}
                      className={`p-1.5 rounded-md transition-colors ${
                        note.isFavorite
                          ? 'text-amber-500'
                          : 'text-[#8A919E] hover:text-[#111318] dark:hover:text-[#F4F5F8]'
                      }`}
                    >
                      <Star className="w-4 h-4" fill={note.isFavorite ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleArchive(note)}
                      aria-label={note.isArchived ? 'Restore note' : 'Archive note'}
                      className="p-1.5 rounded-md text-[#8A919E] hover:text-[#111318] dark:hover:text-[#F4F5F8] transition-colors"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenNote(note)}
                  className="text-left flex-1 mt-2"
                >
                  <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] line-clamp-3 leading-relaxed">
                    {truncateText(note.body, 180)}
                  </p>
                </button>

                {isSafeHttpUrl(note.url) ? (
                  <a
                    href={note.url!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-xs text-[#5B9BF8] hover:underline truncate"
                  >
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{note.url}</span>
                  </a>
                ) : null}

                <div className="mt-4 pt-3 border-t border-[#E4E6EC] dark:border-[#252830] text-xs text-[#5C6270] dark:text-[#9CA3B2] flex items-center justify-between gap-2 tabular-nums">
                  <span className="truncate">
                    {note.type}
                    {category ? ` · ${category.name}` : ''}
                    {tagNames.length > 0 ? ` · ${tagNames.join(', ')}` : ''}
                  </span>
                  <span className="shrink-0">{formatShortDate(note.updatedAt)}</span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E6EC] dark:border-[#252830] text-xs text-[#5C6270] dark:text-[#9CA3B2]">
                  <th className="py-3 px-4 font-medium">Title</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Updated</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EC] dark:divide-[#252830]">
                {filteredNotes.map((note) => {
                  const category = snapshot.categories.find((c) => c.id === note.categoryId);
                  return (
                    <tr
                      key={note.id}
                      className="hover:bg-[#F7F7F9] dark:hover:bg-[#1C1F26] transition-colors"
                    >
                      <td className="py-3 px-4 max-w-md">
                        <button
                          type="button"
                          onClick={() => onOpenNote(note)}
                          className="text-left block w-full"
                        >
                          <div className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                            {note.title}
                          </div>
                          <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2] truncate">
                            {truncateText(note.body, 85)}
                          </div>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5C6270] dark:text-[#9CA3B2] whitespace-nowrap">
                        {note.type}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5C6270] dark:text-[#9CA3B2] whitespace-nowrap">
                        {category?.name ?? 'Uncategorized'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5C6270] dark:text-[#9CA3B2] whitespace-nowrap tabular-nums">
                        {formatShortDate(note.updatedAt)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(note)}
                          aria-label={note.isFavorite ? 'Remove favorite' : 'Favorite note'}
                          className={`p-1.5 rounded hover:bg-[#E4E6EC]/60 dark:hover:bg-[#252830] ${
                            note.isFavorite ? 'text-amber-500' : 'text-[#8A919E]'
                          }`}
                        >
                          <Star className="w-4 h-4" fill={note.isFavorite ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleArchive(note)}
                          aria-label={note.isArchived ? 'Restore note' : 'Archive note'}
                          className="p-1.5 rounded text-[#8A919E] hover:bg-[#E4E6EC]/60 dark:hover:bg-[#252830]"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
