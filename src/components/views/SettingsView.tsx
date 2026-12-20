'use client';

import { useState } from 'react';
import { Download, Sun, Moon, ExternalLink } from 'lucide-react';
import type { AiTone, PrivacyMode, ThemeMode, VaultSnapshot, ViewMode } from '@/lib/types';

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
}

export function SettingsView({ snapshot, onSaveSettings }: SettingsViewProps) {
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

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="pb-5 border-b border-[#E4E6EC] dark:border-[#252830]">
        <h1 className="text-2xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F8]">
          Settings
        </h1>
        <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1">
          Manage profile details, appearance, AI behavior, privacy, and data exports.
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
