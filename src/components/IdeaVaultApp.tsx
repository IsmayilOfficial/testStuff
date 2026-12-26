'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Archive,
  FolderOpen,
  Lightbulb,
  FolderKanban,
  Sparkles,
  Settings,
  Search,
  Plus,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import type {
  AiTaskMode,
  AiTone,
  BulkNoteAction,
  IdeaEvaluation,
  ImportSummary,
  Note,
  NoteType,
  PrivacyMode,
  Project,
  ProjectPriority,
  ProjectStatus,
  ThemeMode,
  VaultSnapshot,
  ViewMode,
} from '@/lib/types';
import { DashboardView } from './views/DashboardView';
import { VaultView } from './views/VaultView';
import { CollectionsView } from './views/CollectionsView';
import { IdeaStudioView } from './views/IdeaStudioView';
import { ProjectsView } from './views/ProjectsView';
import { AssistantView } from './views/AssistantView';
import { SettingsView } from './views/SettingsView';
import { QuickCaptureModal } from './QuickCaptureModal';
import { NoteEditorModal } from './NoteEditorModal';
import { SearchPalette } from './SearchPalette';

type NavSection =
  | 'dashboard'
  | 'vault'
  | 'collections'
  | 'studio'
  | 'projects'
  | 'assistant'
  | 'settings';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'vault', label: 'My Vault', icon: Archive },
  { id: 'collections', label: 'Collections', icon: FolderOpen },
  { id: 'studio', label: 'Idea Studio', icon: Lightbulb },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'assistant', label: 'AI Assistant', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface IdeaVaultAppProps {
  initialSnapshot: VaultSnapshot;
}

export function IdeaVaultApp({ initialSnapshot }: IdeaVaultAppProps) {
  const [snapshot, setSnapshot] = useState<VaultSnapshot>(initialSnapshot);
  const [section, setSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [quickCaptureType, setQuickCaptureType] = useState<NoteType>('idea');
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const [vaultCollectionFilter, setVaultCollectionFilter] = useState<number | null>(null);
  const [focusedProjectId, setFocusedProjectId] = useState<number | null>(null);

  const [assistantSeed, setAssistantSeed] = useState<{
    key: number;
    mode: AiTaskMode;
    noteIds: number[];
    prompt: string;
  }>({ key: 0, mode: 'ask', noteIds: [], prompt: '' });

  const [toast, setToast] = useState<{ message: string; kind: 'ok' | 'err' } | null>(null);

  const isDark = snapshot.user.theme === 'dark';

  const showToast = useCallback((message: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ message, kind });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3200);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setQuickCaptureOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleToggleTheme = async () => {
    const nextTheme: ThemeMode = isDark ? 'light' : 'dark';
    setSnapshot((prev) => ({ ...prev, user: { ...prev.user, theme: nextTheme } }));
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: nextTheme }),
      });
      const data = await res.json();
      if (res.ok && data.snapshot) setSnapshot(data.snapshot);
    } catch {
      showToast('Failed to persist theme preference.', 'err');
    }
  };

  const handleCreateNote = async (payload: {
    title: string;
    body: string;
    type: NoteType;
    url?: string | null;
    categoryId?: number | null;
    collectionId?: number | null;
    tagNames?: string[];
    isFavorite?: boolean;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Could not save entry.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      showToast(`Saved "${data.note.title}" to Vault.`);
      return true;
    } catch {
      showToast('Network error saving entry.', 'err');
      return false;
    }
  };

  const handleUpdateNote = async (
    id: number,
    payload: {
      title?: string;
      body?: string;
      type?: NoteType;
      url?: string | null;
      categoryId?: number | null;
      collectionId?: number | null;
      tagNames?: string[];
      isFavorite?: boolean;
      isArchived?: boolean;
      evaluation?: IdeaEvaluation | null;
    }
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/notes/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to update note.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      showToast('Changes saved.');
      return true;
    } catch {
      showToast('Network error updating note.', 'err');
      return false;
    }
  };

  const handleDeleteNote = async (id: number): Promise<boolean> => {
    try {
      const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to delete note.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      showToast('Entry deleted.');
      return true;
    } catch {
      showToast('Network error deleting note.', 'err');
      return false;
    }
  };

  const handleConvertNoteToProject = async (note: Note) => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: note.title,
          description: note.body,
          status: 'planning',
          priority: 'medium',
          sourceNoteId: note.id,
          collectionId: note.collectionId,
          initialTasks: ['Define scope and success criteria', 'Outline first deliverable'],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to convert idea.', 'err');
        return;
      }
      setSnapshot(data.snapshot);
      setFocusedProjectId(data.project.id);
      setSection('projects');
      showToast(`Promoted "${note.title}" to Projects.`);
    } catch {
      showToast('Network error creating project.', 'err');
    }
  };

  const handleCreateCollection = async (payload: {
    name: string;
    description: string;
    color: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Could not create collection.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      showToast(`Created collection "${data.collection.name}".`);
      return true;
    } catch {
      showToast('Network error creating collection.', 'err');
      return false;
    }
  };

  const handleDeleteCollection = async (id: number): Promise<boolean> => {
    try {
      const res = await fetch(`/api/collections/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to delete collection.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      showToast('Collection deleted.');
      return true;
    } catch {
      showToast('Network error deleting collection.', 'err');
      return false;
    }
  };

  const handleCreateCategory = async (payload: {
    name: string;
    description: string;
    color: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to add category.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      showToast(`Added category "${data.category.name}".`);
      return true;
    } catch {
      showToast('Network error adding category.', 'err');
      return false;
    }
  };

  const handleCreateProject = async (payload: {
    title: string;
    description: string;
    status: ProjectStatus;
    priority: ProjectPriority;
    deadline: string | null;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to create project.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      setFocusedProjectId(data.project.id);
      showToast(`Created project "${data.project.title}".`);
      return true;
    } catch {
      showToast('Network error creating project.', 'err');
      return false;
    }
  };

  const handleUpdateProject = async (
    id: number,
    payload: Partial<Pick<Project, 'title' | 'description' | 'status' | 'priority' | 'deadline'>>
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to update project.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      return true;
    } catch {
      showToast('Network error updating project.', 'err');
      return false;
    }
  };

  const handleDeleteProject = async (id: number): Promise<boolean> => {
    try {
      const res = await fetch(`/api/projects/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to delete project.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      setFocusedProjectId(null);
      showToast('Project deleted.');
      return true;
    } catch {
      showToast('Network error deleting project.', 'err');
      return false;
    }
  };

  const handleCreateTask = async (payload: {
    projectId: number;
    parentTaskId?: number | null;
    title: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to add task.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      return true;
    } catch {
      showToast('Network error adding task.', 'err');
      return false;
    }
  };

  const handleToggleTask = async (id: number, isCompleted: boolean): Promise<boolean> => {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCompleted }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to update task.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      return true;
    } catch {
      showToast('Network error updating task.', 'err');
      return false;
    }
  };

  const handleDeleteTask = async (id: number): Promise<boolean> => {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to delete task.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      return true;
    } catch {
      showToast('Network error deleting task.', 'err');
      return false;
    }
  };

  const handleSaveSettings = async (payload: {
    name: string;
    email: string;
    role: string;
    bio: string;
    theme: ThemeMode;
    defaultView: ViewMode;
    aiTone: AiTone;
    aiIncludeContext: boolean;
    privacyMode: PrivacyMode;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to save preferences.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      showToast('Preferences saved.');
      return true;
    } catch {
      showToast('Network error saving preferences.', 'err');
      return false;
    }
  };

  const handleBulkAction = async (payload: {
    noteIds: number[];
    action: BulkNoteAction;
    tagNames?: string[];
    categoryId?: number | null;
    collectionId?: number | null;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/notes/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Bulk update failed.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      const count = data.affected ?? payload.noteIds.length;
      showToast(`Updated ${count} note${count === 1 ? '' : 's'}.`);
      return true;
    } catch {
      showToast('Network error running bulk update.', 'err');
      return false;
    }
  };

  const handleApplyAiTags = async (payload: {
    noteIds: number[];
    tagNames: string[];
    categoryName: string | null;
  }): Promise<boolean> => {
    try {
      let latestSnapshot = snapshot;

      if (payload.tagNames.length > 0) {
        const res = await fetch('/api/notes/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            noteIds: payload.noteIds,
            action: 'add_tags',
            tagNames: payload.tagNames,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error ?? 'Failed to apply AI tags.', 'err');
          return false;
        }
        latestSnapshot = data.snapshot;
      }

      if (payload.categoryName) {
        const lower = payload.categoryName.trim().toLowerCase();
        let category = latestSnapshot.categories.find((c) => c.name.toLowerCase() === lower);

        if (!category) {
          const catRes = await fetch('/api/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: payload.categoryName.trim(),
              description: 'Created from AI suggestion',
              color: '#5B9BF8',
            }),
          });
          const catData = await catRes.json();
          if (catRes.ok && catData.category) {
            category = catData.category;
            latestSnapshot = catData.snapshot;
          }
        }

        if (category) {
          const catBulkRes = await fetch('/api/notes/bulk', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              noteIds: payload.noteIds,
              action: 'set_category',
              categoryId: category.id,
            }),
          });
          const catBulkData = await catBulkRes.json();
          if (!catBulkRes.ok) {
            showToast(catBulkData.error ?? 'Tags added, but setting category failed.', 'err');
            setSnapshot(latestSnapshot);
            return false;
          }
          latestSnapshot = catBulkData.snapshot;
        }
      }

      setSnapshot(latestSnapshot);
      showToast(
        `Applied AI suggestions to ${payload.noteIds.length} note${payload.noteIds.length === 1 ? '' : 's'}.`
      );
      return true;
    } catch {
      showToast('Network error applying AI suggestions.', 'err');
      return false;
    }
  };

  const handleCreateProjectFromAi = async (payload: {
    title: string;
    description: string;
    priority: ProjectPriority;
    tasks: string[];
    sourceNoteId: number | null;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: payload.title,
          description: payload.description,
          status: 'planning',
          priority: payload.priority,
          sourceNoteId: payload.sourceNoteId,
          initialTasks: payload.tasks,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? 'Failed to create project from AI plan.', 'err');
        return false;
      }
      setSnapshot(data.snapshot);
      setFocusedProjectId(data.project.id);
      setSection('projects');
      showToast(`Created project "${data.project.title}" with ${payload.tasks.length} tasks.`);
      return true;
    } catch {
      showToast('Network error creating project.', 'err');
      return false;
    }
  };

  const handleImportBackup = async (
    mode: 'merge' | 'replace',
    data: unknown
  ): Promise<ImportSummary | null> => {
    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, data }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error ?? 'Backup import failed.', 'err');
        return null;
      }
      setSnapshot(json.snapshot);
      const summary = json.summary as ImportSummary;
      showToast(
        `${summary.mode === 'replace' ? 'Restored' : 'Merged'} ${summary.notesImported} notes.`
      );
      return summary;
    } catch {
      showToast('Network error importing backup.', 'err');
      return null;
    }
  };

  const openNoteById = (id: number) => {
    const found = snapshot.notes.find((n) => n.id === id);
    if (found) setEditingNote(found);
  };

  const sendToAi = (note: Note, mode: AiTaskMode = 'summarize') => {
    setAssistantSeed({
      key: Date.now(),
      mode,
      noteIds: [note.id],
      prompt: '',
    });
    setSection('assistant');
  };

  const currentNavLabel = NAV_ITEMS.find((i) => i.id === section)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen flex bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] sticky top-0 h-screen">
        <div className="px-5 h-16 flex items-center border-b border-[#E4E6EC] dark:border-[#252830]">
          <button
            type="button"
            onClick={() => setSection('dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="w-7 h-7 rounded-lg bg-[#7C5CFF] flex items-center justify-center text-white font-semibold text-xs shrink-0">
              IV
            </span>
            <span className="font-semibold tracking-tight text-sm text-[#111318] dark:text-[#F4F5F8] whitespace-nowrap">
              IDEA VAULT
            </span>
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto vault-scroll" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'vault') setVaultCollectionFilter(null);
                  setSection(item.id);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#7C5CFF]/12 text-[#6443F0] dark:bg-[#7C5CFF]/20 dark:text-[#B4A3FF]'
                    : 'text-[#5C6270] dark:text-[#9CA3B2] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] hover:text-[#111318] dark:hover:text-[#F4F5F8]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E4E6EC] dark:border-[#252830]">
          <button
            type="button"
            onClick={() => setSection('settings')}
            className="w-full flex items-center gap-3 text-left rounded-lg p-1.5 hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] transition-colors"
          >
            <img
              src={snapshot.user.avatarUrl}
              alt={snapshot.user.name}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#E4E6EC] dark:border-[#252830]"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                {snapshot.user.name}
              </div>
              <div className="text-[11px] text-[#5C6270] dark:text-[#9CA3B2] truncate">
                {snapshot.user.role}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="w-64 h-full bg-white dark:bg-[#15171C] border-r border-[#E4E6EC] dark:border-[#252830] flex flex-col">
            <div className="px-5 h-16 flex items-center justify-between border-b border-[#E4E6EC] dark:border-[#252830]">
              <span className="font-semibold tracking-tight text-sm">IDEA VAULT</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-[#5C6270] dark:text-[#9CA3B2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'vault') setVaultCollectionFilter(null);
                      setSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active
                        ? 'bg-[#7C5CFF]/15 text-[#6443F0] dark:text-[#B4A3FF]'
                        : 'text-[#5C6270] dark:text-[#9CA3B2]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 border-b border-[#E4E6EC] dark:border-[#252830] bg-white/90 dark:bg-[#0E0F12]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-[#5C6270] dark:text-[#9CA3B2] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-sm text-[#5C6270] dark:text-[#9CA3B2] truncate">
              IDEA VAULT <span aria-hidden="true">/</span>{' '}
              <span className="font-medium text-[#111318] dark:text-[#F4F5F8]">
                {currentNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#15171C] text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
              <span className="hidden md:inline font-mono text-[10px] opacity-70">⌘K</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#15171C] text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setQuickCaptureType('idea');
                setQuickCaptureOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Capture</span>
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {section === 'dashboard' ? (
            <DashboardView
              snapshot={snapshot}
              isDark={isDark}
              onQuickCapture={() => {
                setQuickCaptureType('idea');
                setQuickCaptureOpen(true);
              }}
              onOpenNote={(note) => setEditingNote(note)}
              onNavigate={(next) => {
                if (next === 'vault') setVaultCollectionFilter(null);
                setSection(next);
              }}
              onSelectProject={(projectId) => {
                setFocusedProjectId(projectId);
                setSection('projects');
              }}
            />
          ) : null}

          {section === 'vault' ? (
            <VaultView
              key={`vault-${vaultCollectionFilter ?? 'all'}`}
              snapshot={snapshot}
              initialCollectionFilter={vaultCollectionFilter}
              onQuickCapture={() => {
                setQuickCaptureType('note');
                setQuickCaptureOpen(true);
              }}
              onOpenNote={(note) => setEditingNote(note)}
              onToggleFavorite={async (note) => {
                await handleUpdateNote(note.id, { isFavorite: !note.isFavorite });
              }}
              onToggleArchive={async (note) => {
                await handleUpdateNote(note.id, { isArchived: !note.isArchived });
              }}
              onBulkAction={handleBulkAction}
            />
          ) : null}

          {section === 'collections' ? (
            <CollectionsView
              snapshot={snapshot}
              onCreateCollection={handleCreateCollection}
              onDeleteCollection={handleDeleteCollection}
              onCreateCategory={handleCreateCategory}
              onBrowseCollection={(collectionId) => {
                setVaultCollectionFilter(collectionId);
                setSection('vault');
              }}
            />
          ) : null}

          {section === 'studio' ? (
            <IdeaStudioView
              snapshot={snapshot}
              onQuickCaptureIdea={() => {
                setQuickCaptureType('idea');
                setQuickCaptureOpen(true);
              }}
              onSaveEvaluation={async (noteId, evaluation) =>
                handleUpdateNote(noteId, { evaluation })
              }
              onConvertToProject={handleConvertNoteToProject}
              onOpenNote={(note) => setEditingNote(note)}
              onBrainstormWithAi={(note, mode) => sendToAi(note, mode)}
            />
          ) : null}

          {section === 'projects' ? (
            <ProjectsView
              key={`proj-${focusedProjectId ?? 'default'}`}
              snapshot={snapshot}
              initialProjectId={focusedProjectId}
              onCreateProject={handleCreateProject}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
              onCreateTask={handleCreateTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onOpenNoteById={openNoteById}
            />
          ) : null}

          {section === 'assistant' ? (
            <AssistantView
              key={`ai-${assistantSeed.key}`}
              snapshot={snapshot}
              initialMode={assistantSeed.mode}
              initialNoteIds={assistantSeed.noteIds}
              initialPrompt={assistantSeed.prompt}
              onOpenNoteById={openNoteById}
              onSaveAsNote={async (title, body) => {
                await handleCreateNote({ title, body, type: 'note' });
              }}
              onRefreshSnapshot={setSnapshot}
              onApplyAiTags={handleApplyAiTags}
              onCreateProjectFromAi={handleCreateProjectFromAi}
            />
          ) : null}

          {section === 'settings' ? (
            <SettingsView
              snapshot={snapshot}
              onSaveSettings={handleSaveSettings}
              onImportBackup={handleImportBackup}
            />
          ) : null}
        </main>
      </div>

      {/* Modals */}
      <QuickCaptureModal
        key={`qc-${quickCaptureType}-${quickCaptureOpen ? '1' : '0'}`}
        open={quickCaptureOpen}
        defaultType={quickCaptureType}
        categories={snapshot.categories}
        collections={snapshot.collections}
        onClose={() => setQuickCaptureOpen(false)}
        onCreate={handleCreateNote}
      />

      <NoteEditorModal
        note={editingNote}
        allNotes={snapshot.notes}
        categories={snapshot.categories}
        collections={snapshot.collections}
        tags={snapshot.tags}
        onClose={() => setEditingNote(null)}
        onSave={handleUpdateNote}
        onDelete={handleDeleteNote}
        onConvertToProject={handleConvertNoteToProject}
        onSendToAi={(note) => sendToAi(note, 'summarize')}
        onOpenNoteById={openNoteById}
      />

      <SearchPalette
        open={searchOpen}
        notes={snapshot.notes}
        collections={snapshot.collections}
        projects={snapshot.projects}
        onClose={() => setSearchOpen(false)}
        onSelectNote={(note) => setEditingNote(note)}
        onSelectCollection={(collectionId) => {
          setVaultCollectionFilter(collectionId);
          setSection('vault');
        }}
        onSelectProject={(projectId) => {
          setFocusedProjectId(projectId);
          setSection('projects');
        }}
      />

      {/* Toast Notification */}
      {toast ? (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-xs font-medium shadow-lg border transition-opacity ${
            toast.kind === 'err'
              ? 'bg-red-600 text-white border-red-500'
              : 'bg-[#111318] dark:bg-[#F4F5F8] text-white dark:text-[#111318] border-[#252830] dark:border-[#E4E6EC]'
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
