'use client';

import { useState, useRef } from 'react';
import {
  Download,
  Upload,
  Sun,
  Moon,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import type {
  AiTone,
  ImportSummary,
  PrivacyMode,
  ThemeMode,
  VaultSnapshot,
  ViewMode,
} from '@/lib/types';

interface BackupPreview {
  fileName: string;
  sizeBytes: number;
  data: Record<string, unknown>;
  counts: {
    notes: number;
    collections: number;
    categories: number;
    tags: number;
    projects: number;
    tasks: number;
  };
}

interface SettingsViewProps {
  snapshot: VaultSnapshot;
  onSaveSettings: (payload: {
    name: string;
    email: string;
    role: string;
    bio: string;
    theme: ThemeMode;
    defaultView: ViewMode;
    aiTone: AiTone;
    aiIncludeContext: boolean;
    privacyMode: PrivacyMode;
  }) => Promise<boolean>;
  onImportBackup: (mode: 'merge' | 'replace', data: unknown) => Promise<ImportSummary | null>;
}

const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB

export function SettingsView({ snapshot, onSaveSettings, onImportBackup }: SettingsViewProps) {
  const [name, setName] = useState(snapshot.user.name);
  const [email, setEmail] = useState(snapshot.user.email);
  const [role, setRole] = useState(snapshot.user.role);
  const [bio, setBio] = useState(snapshot.user.bio);
  const [theme, setTheme] = useState<ThemeMode>(snapshot.user.theme);
  const [defaultView, setDefaultView] = useState<ViewMode>(snapshot.user.defaultView);
  const [aiTone, setAiTone] = useState<AiTone>(snapshot.user.aiTone);
  const [aiIncludeContext, setAiIncludeContext] = useState(snapshot.user.aiIncludeContext);
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>(snapshot.user.privacyMode);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [backupPreview, setBackupPreview] = useState<BackupPreview | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [importing, setImporting] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSaveSettings({
      name: name.trim(),
      email: email.trim(),
      role: role.trim(),
      bio: bio.trim(),
      theme,
      defaultView,
      aiTone,
      aiIncludeContext,
      privacyMode,
    });
    setSaving(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setImportError(null);
    setImportSummary(null);
    setConfirmReplace(false);
    setBackupPreview(null);
    if (!file) return;

    if (file.size > MAX_IMPORT_BYTES) {
      setImportError('Backup file exceeds the 5 MB limit.');
      return;
    }

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setImportError('Invalid JSON backup: expected a top-level object.');
        return;
      }

      const obj = parsed as Record<string, unknown>;
      const countArray = (key: string) => (Array.isArray(obj[key]) ? obj[key].length : 0);
      const counts = {
        notes: countArray('notes'),
        collections: countArray('collections'),
        categories: countArray('categories'),
        tags: countArray('tags'),
        projects: countArray('projects'),
        tasks: countArray('tasks'),
      };

      const total =
        counts.notes +
        counts.collections +
        counts.categories +
        counts.tags +
        counts.projects +
        counts.tasks;
      if (total === 0) {
        setImportError(
          'No recognizable IDEA VAULT records found (expected notes, collections, categories, tags, projects, or tasks arrays).'
        );
        return;
      }

      setBackupPreview({
        fileName: file.name,
        sizeBytes: file.size,
        data: obj,
        counts,
      });
    } catch {
      setImportError('Could not parse JSON file. Ensure the backup file is valid JSON.');
    }
  };

  const handleRunImport = async () => {
    if (!backupPreview || importing) return;
    if (importMode === 'replace' && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }

    setImporting(true);
    setImportError(null);
    const summary = await onImportBackup(importMode, backupPreview.data);
    setImporting(false);
    setConfirmReplace(false);

    if (summary) {
      setImportSummary(summary);
      setBackupPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="pb-5 border-b border-[#E4E6EC] dark:border-[#252830]">
        <h1 className="text-2xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F8]">
          Settings
        </h1>
        <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1">
          Manage profile details, appearance, AI behavior, privacy, and local backup/restore.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Profile */}
        <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-6 space-y-4">
          <div className="flex items-center gap-4">
            <img
              src={snapshot.user.avatarUrl}
              alt={`${snapshot.user.name} profile portrait`}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border border-[#E4E6EC] dark:border-[#252830]"
            />
            <div>
              <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F8]">
                Profile
              </h2>
              <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2]">
                Personalize how your workspace greets and exports your work.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                Full name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">Role</label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
            />
          </div>
        </section>

        {/* Appearance & Preferences */}
        <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F8]">
            Appearance & Workspace
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-2">Theme</span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F0F1F5] dark:bg-[#0E0F12] border border-[#E4E6EC] dark:border-[#252830] w-fit">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    theme === 'dark'
                      ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                      : 'text-[#5C6270] dark:text-[#9CA3B2]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    theme === 'light'
                      ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                      : 'text-[#5C6270] dark:text-[#9CA3B2]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-2">
                Default vault layout
              </span>
              <select
                value={defaultView}
                onChange={(e) => setDefaultView(e.target.value as ViewMode)}
                className="px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              >
                <option value="grid">Grid view</option>
                <option value="list">List view</option>
              </select>
            </div>
          </div>
        </section>

        {/* AI Preferences & Privacy (no API key fields!) */}
        <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F8]">
            AI Preferences & Privacy
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                Assistant response style
              </label>
              <select
                value={aiTone}
                onChange={(e) => setAiTone(e.target.value as AiTone)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              >
                <option value="concise">Concise</option>
                <option value="analytical">Analytical</option>
                <option value="creative">Creative</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                Privacy mode
              </label>
              <select
                value={privacyMode}
                onChange={(e) => setPrivacyMode(e.target.value as PrivacyMode)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              >
                <option value="private">Private workspace</option>
                <option value="local-only">Local-only storage</option>
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-sm text-[#111318] dark:text-[#F4F5F8] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={aiIncludeContext}
              onChange={(e) => setAiIncludeContext(e.target.checked)}
              className="mt-0.5 rounded accent-[#7C5CFF]"
            />
            <span>
              Ground AI responses in my saved notes and projects
              <span className="block text-xs text-[#5C6270] dark:text-[#9CA3B2]">
                Disable to use the assistant without sending vault entries as context.
              </span>
            </span>
          </label>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white disabled:opacity-60 transition-colors"
          >
            {saving ? 'Saving…' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Import / Restore JSON Backup */}
      <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F8]">
            Import / Restore JSON Backup
          </h2>
          <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Upload a previously exported <code className="font-mono">idea-vault-export.json</code>{' '}
            file (max 5 MB). Choose Merge to safely add records with remapped IDs, or Replace to
            restore the entire local vault.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            aria-label="Choose JSON backup file"
            className="text-xs text-[#5C6270] dark:text-[#9CA3B2] file:mr-3 file:px-3.5 file:py-2 file:rounded-lg file:border file:border-[#E4E6EC] dark:file:border-[#252830] file:bg-[#F7F7F9] dark:file:bg-[#0E0F12] file:text-xs file:font-medium file:text-[#111318] dark:file:text-[#F4F5F8] hover:file:bg-[#F0F1F5] dark:hover:file:bg-[#1C1F26] file:cursor-pointer"
          />

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F0F1F5] dark:bg-[#0E0F12] border border-[#E4E6EC] dark:border-[#252830]">
            <button
              type="button"
              onClick={() => {
                setImportMode('merge');
                setConfirmReplace(false);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                importMode === 'merge'
                  ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                  : 'text-[#5C6270] dark:text-[#9CA3B2]'
              }`}
            >
              Merge with existing
            </button>
            <button
              type="button"
              onClick={() => {
                setImportMode('replace');
                setConfirmReplace(false);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                importMode === 'replace'
                  ? 'bg-white dark:bg-[#1C1F26] text-red-600 dark:text-red-400 shadow-sm'
                  : 'text-[#5C6270] dark:text-[#9CA3B2]'
              }`}
            >
              Replace vault
            </button>
          </div>
        </div>

        {importError ? (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{importError}</span>
          </div>
        ) : null}

        {backupPreview ? (
          <div className="rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                {backupPreview.fileName}
              </span>
              <span className="text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
                {(backupPreview.sizeBytes / 1024).toFixed(1)} KB
              </span>
            </div>

            <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
              {backupPreview.counts.notes} notes · {backupPreview.counts.collections} collections ·{' '}
              {backupPreview.counts.categories} categories · {backupPreview.counts.tags} tags ·{' '}
              {backupPreview.counts.projects} projects · {backupPreview.counts.tasks} tasks
            </div>

            {importMode === 'replace' && confirmReplace ? (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-red-600 dark:text-red-400">
                  This will replace all current notes, collections, projects, and tasks with the
                  uploaded backup.
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReplace(false)}
                    className="px-2.5 py-1.5 text-xs text-[#5C6270] dark:text-[#9CA3B2]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleRunImport}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
                  >
                    {importing ? 'Restoring…' : 'Confirm Replace'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBackupPreview(null);
                    setConfirmReplace(false);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="px-3 py-1.5 text-xs text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={importing}
                  onClick={handleRunImport}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg text-white disabled:opacity-50 transition-colors ${
                    importMode === 'replace'
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-[#7C5CFF] hover:bg-[#6A49F0]'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {importing
                    ? 'Importing…'
                    : importMode === 'replace'
                      ? 'Restore & Replace Vault'
                      : 'Import Backup'}
                </button>
              </div>
            )}
          </div>
        ) : null}

        {importSummary ? (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300 tabular-nums">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {importSummary.mode === 'replace' ? 'Restored vault' : 'Merged backup'}:{' '}
              {importSummary.notesImported} notes, {importSummary.collectionsImported} collections,{' '}
              {importSummary.categoriesImported} categories, {importSummary.tagsImported} tags,{' '}
              {importSummary.projectsImported} projects, {importSummary.tasksImported} tasks.
            </span>
          </div>
        ) : null}
      </section>

      {/* Data Export */}
      <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F8]">
            Export Data & Legacy API
          </h2>
          <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Download your entire workspace or inspect the backward-compatible testStuff API routes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/api/export?format=json"
            download="idea-vault-export.json"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] text-[#111318] dark:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON Backup
          </a>
          <a
            href="/api/export?format=markdown"
            download="idea-vault-export.md"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] text-[#111318] dark:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
          >
            <Download className="w-3.5 h-3.5" />
            Export Markdown
          </a>
        </div>

        <div className="pt-3 border-t border-[#E4E6EC] dark:border-[#252830] flex flex-wrap gap-4 text-xs">
          <a
            href="/api/whatever"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#5B9BF8] hover:underline font-mono"
          >
            /api/whatever (JSON)
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="/api/whatever?format=xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#5B9BF8] hover:underline font-mono"
          >
            /api/whatever?format=xml
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="/add"
            className="inline-flex items-center gap-1 text-[#5B9BF8] hover:underline font-mono"
          >
            /add (Legacy form)
          </a>
        </div>
      </section>
    </div>
  );
}

