'use client';

import { useState } from 'react';
import { FolderOpen, Plus, Trash2, ArrowRight } from 'lucide-react';
import type { VaultSnapshot } from '@/lib/types';

interface CollectionsViewProps {
  snapshot: VaultSnapshot;
  onCreateCollection: (payload: {
    name: string;
    description: string;
    color: string;
  }) => Promise<boolean>;
  onDeleteCollection: (id: number) => Promise<boolean>;
  onCreateCategory: (payload: {
    name: string;
    description: string;
    color: string;
  }) => Promise<boolean>;
  onBrowseCollection: (collectionId: number) => void;
}

const COLOR_OPTIONS = ['#7C5CFF', '#5B9BF8', '#34D399', '#F59E0B', '#F43F5E', '#6B7280'];

export function CollectionsView({
  snapshot,
  onCreateCollection,
  onDeleteCollection,
  onCreateCategory,
  onBrowseCollection,
}: CollectionsViewProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#7C5CFF');
  const [showNewCol, setShowNewCol] = useState(false);

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catColor, setCatColor] = useState('#5B9BF8');

  const handleCollectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const ok = await onCreateCollection({
      name: name.trim(),
      description: description.trim(),
      color,
    });
    if (ok) {
      setName('');
      setDescription('');
      setShowNewCol(false);
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const ok = await onCreateCategory({
      name: catName.trim(),
      description: catDesc.trim(),
      color: catColor,
    });
    if (ok) {
      setCatName('');
      setCatDesc('');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E6EC] dark:border-[#252830]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F8]">
            Collections & Categories
          </h1>
          <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Group related notes, research threads, and projects into structured spaces.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewCol((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Collection
        </button>
      </div>

      {showNewCol ? (
        <form
          onSubmit={handleCollectionSubmit}
          className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
            Create Collection
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Collection name"
              required
              className="px-3.5 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
              className="px-3.5 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#5C6270] dark:text-[#9CA3B2]">Color</span>
              {COLOR_OPTIONS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    color === hex ? 'ring-2 ring-offset-2 ring-[#7C5CFF] scale-110' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowNewCol(false)}
                className="px-3 py-1.5 text-xs font-medium text-[#5C6270] dark:text-[#9CA3B2]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[#7C5CFF] text-white hover:bg-[#6A49F0]"
              >
                Create
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* Collections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {snapshot.collections.map((col) => {
          const noteCount = snapshot.notes.filter((n) => n.collectionId === col.id).length;
          const projectCount = snapshot.projects.filter((p) => p.collectionId === col.id).length;
          return (
            <div
              key={col.id}
              className="flex flex-col rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <FolderOpen className="w-5 h-5 shrink-0" style={{ color: col.color }} />
                <button
                  type="button"
                  onClick={() => onDeleteCollection(col.id)}
                  aria-label={`Delete ${col.name}`}
                  className="p-1.5 rounded-md text-[#8A919E] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F8] mt-3">
                {col.name}
              </h2>
              <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1 flex-1 leading-relaxed">
                {col.description || 'No description yet.'}
              </p>
              <div className="mt-4 pt-3 border-t border-[#E4E6EC] dark:border-[#252830] flex items-center justify-between text-xs">
                <span className="text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
                  {noteCount} notes · {projectCount} projects
                </span>
                <button
                  type="button"
                  onClick={() => onBrowseCollection(col.id)}
                  className="inline-flex items-center gap-1 font-medium text-[#6443F0] dark:text-[#9B85FF] hover:underline"
                >
                  View
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Categories Section */}
      <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C]">
        <div className="px-5 py-4 border-b border-[#E4E6EC] dark:border-[#252830]">
          <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
            Categories
          </h2>
        </div>

        <div className="divide-y divide-[#E4E6EC] dark:divide-[#252830]">
          {snapshot.categories.map((cat) => {
            const count = snapshot.notes.filter((n) => n.categoryId === cat.id).length;
            return (
              <div
                key={cat.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8]">
                    {cat.name}
                  </div>
                  <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2]">
                    {cat.description || 'General knowledge category'}
                  </div>
                </div>
                <span className="text-xs text-[#5C6270] dark:text-[#9CA3B2] tabular-nums shrink-0">
                  {count} entries
                </span>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleCategorySubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-4 border-t border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9]/60 dark:bg-[#0E0F12]/60"
        >
          <input
            type="text"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="New category name"
            className="px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] text-[#111318] dark:text-[#F4F5F8]"
          />
          <input
            type="text"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Description (optional)"
            className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] text-[#111318] dark:text-[#F4F5F8]"
          />
          <select
            value={catColor}
            onChange={(e) => setCatColor(e.target.value)}
            aria-label="Category color"
            className="px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] text-[#111318] dark:text-[#F4F5F8]"
          >
            <option value="#7C5CFF">Violet</option>
            <option value="#5B9BF8">Blue</option>
            <option value="#34D399">Green</option>
            <option value="#F59E0B">Amber</option>
            <option value="#F43F5E">Rose</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] whitespace-nowrap"
          >
            Add Category
          </button>
        </form>
      </section>
    </div>
  );
}
