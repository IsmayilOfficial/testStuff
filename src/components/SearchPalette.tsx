'use client';

import { useState, useMemo } from 'react';
import { Search, FileText, FolderKanban, FolderOpen, X } from 'lucide-react';
import type { Collection, Note, Project } from '@/lib/types';

interface SearchPaletteProps {
  open: boolean;
  notes: Note[];
  collections: Collection[];
  projects: Project[];
  onClose: () => void;
  onSelectNote: (note: Note) => void;
  onSelectCollection: (collectionId: number) => void;
  onSelectProject: (projectId: number) => void;
}

export function SearchPalette({
  open,
  notes,
  collections,
  projects,
  onClose,
  onSelectNote,
  onSelectCollection,
  onSelectProject,
}: SearchPaletteProps) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedNotes = notes
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
      .slice(0, 6);
    const matchedCollections = collections
      .filter(
        (c) =>
          !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
      )
      .slice(0, 3);
    const matchedProjects = projects
      .filter(
        (p) =>
          !q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      )
      .slice(0, 3);

    return { matchedNotes, matchedCollections, matchedProjects };
  }, [query, notes, collections, projects]);

  if (!open) return null;

  const totalMatches =
    results.matchedNotes.length +
    results.matchedCollections.length +
    results.matchedProjects.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E4E6EC] dark:border-[#252830]">
          <Search className="w-4 h-4 text-[#5C6270] dark:text-[#9CA3B2] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, ideas, collections, or projects…"
            autoFocus
            className="flex-1 bg-transparent text-sm text-[#111318] dark:text-[#F4F5F8] placeholder:text-[#8A919E] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 rounded text-[#5C6270] dark:text-[#9CA3B2] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto vault-scroll p-2 space-y-3">
          {totalMatches === 0 ? (
            <p className="py-10 text-center text-sm text-[#5C6270] dark:text-[#9CA3B2]">
              No matching records found for “{query}”.
            </p>
          ) : (
            <>
              {results.matchedNotes.length > 0 ? (
                <div>
                  <div className="px-3 py-1.5 text-xs font-medium text-[#5C6270] dark:text-[#9CA3B2]">
                    Notes & Ideas
                  </div>
                  {results.matchedNotes.map((note) => (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        onSelectNote(note);
                        setQuery('');
                        onClose();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-left rounded-lg hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] transition-colors"
                    >
                      <FileText className="w-4 h-4 text-[#5C6270] dark:text-[#9CA3B2] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                          {note.title}
                        </div>
                        <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2] truncate">
                          {note.type} · #{note.id}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : null}

              {results.matchedProjects.length > 0 ? (
                <div>
                  <div className="px-3 py-1.5 text-xs font-medium text-[#5C6270] dark:text-[#9CA3B2]">
                    Projects
                  </div>
                  {results.matchedProjects.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => {
                        onSelectProject(project.id);
                        setQuery('');
                        onClose();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-left rounded-lg hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] transition-colors"
                    >
                      <FolderKanban className="w-4 h-4 text-[#7C5CFF] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                          {project.title}
                        </div>
                        <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2]">
                          {project.status} · {project.priority} priority
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : null}

              {results.matchedCollections.length > 0 ? (
                <div>
                  <div className="px-3 py-1.5 text-xs font-medium text-[#5C6270] dark:text-[#9CA3B2]">
                    Collections
                  </div>
                  {results.matchedCollections.map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        onSelectCollection(col.id);
                        setQuery('');
                        onClose();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-left rounded-lg hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] transition-colors"
                    >
                      <FolderOpen className="w-4 h-4 text-[#5B9BF8] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                          {col.name}
                        </div>
                        <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2] truncate">
                          {col.description}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
