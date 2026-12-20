'use client';

import { useMemo } from 'react';
import {
  Plus,
  Star,
  ArrowRight,
  FolderKanban,
  Lightbulb,
  BookOpen,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import type { VaultSnapshot, Note } from '@/lib/types';
import { formatRelativeTime, formatShortDate, truncateText } from '@/lib/utils';

interface DashboardViewProps {
  snapshot: VaultSnapshot;
  isDark: boolean;
  onQuickCapture: () => void;
  onOpenNote: (note: Note) => void;
  onNavigate: (section: 'vault' | 'collections' | 'studio' | 'projects' | 'assistant' | 'settings') => void;
  onSelectProject: (projectId: number) => void;
}

export function DashboardView({
  snapshot,
  isDark,
  onQuickCapture,
  onOpenNote,
  onNavigate,
  onSelectProject,
}: DashboardViewProps) {
  const activeNotes = useMemo(
    () => snapshot.notes.filter((n) => !n.isArchived),
    [snapshot.notes]
  );
  const favoriteIdeas = useMemo(
    () => snapshot.notes.filter((n) => n.isFavorite && !n.isArchived).slice(0, 4),
    [snapshot.notes]
  );
  const activeProjects = useMemo(
    () => snapshot.projects.filter((p) => p.status !== 'completed').slice(0, 4),
    [snapshot.projects]
  );
  const ideaCount = useMemo(
    () => activeNotes.filter((n) => n.type === 'idea').length,
    [activeNotes]
  );
  const completedTasks = useMemo(
    () => snapshot.tasks.filter((t) => t.isCompleted).length,
    [snapshot.tasks]
  );

  const categoryChartData = useMemo(() => {
    return snapshot.categories
      .map((cat) => ({
        name: cat.name.length > 14 ? `${cat.name.slice(0, 14)}…` : cat.name,
        fullName: cat.name,
        count: snapshot.notes.filter((n) => n.categoryId === cat.id).length,
        color: cat.color,
      }))
      .filter((item) => item.count > 0);
  }, [snapshot.categories, snapshot.notes]);

  const firstName = snapshot.user.name.split(' ')[0] || 'Creator';

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E6EC] dark:border-[#252830]">
        <div>
          <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
            Personal workspace · {snapshot.meta.legacyCount} legacy records migrated
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F8]">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Capture ideas. Organize knowledge. Discover possibilities. Build something meaningful.
          </p>
        </div>

        <button
          type="button"
          onClick={onQuickCapture}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Quick Capture
        </button>
      </div>

      {/* Knowledge Statistics Strip — flat single-elevation row with hairline dividers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E4E6EC] dark:border-[#252830] rounded-xl bg-white dark:bg-[#15171C] overflow-hidden">
        <div className="p-5 border-b lg:border-b-0 border-r border-[#E4E6EC] dark:border-[#252830]">
          <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2]">Active Notes</div>
          <div className="text-3xl font-semibold text-[#111318] dark:text-[#F4F5F8] mt-1 tabular-nums">
            {activeNotes.length}
          </div>
          <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1 tabular-nums">
            {snapshot.notes.length} total incl. archived
          </div>
        </div>
        <div className="p-5 border-b lg:border-b-0 lg:border-r border-[#E4E6EC] dark:border-[#252830]">
          <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2]">Ideas in Studio</div>
          <div className="text-3xl font-semibold text-[#111318] dark:text-[#F4F5F8] mt-1 tabular-nums">
            {ideaCount}
          </div>
          <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1 tabular-nums">
            {favoriteIdeas.length} starred favorites
          </div>
        </div>
        <div className="p-5 border-r border-[#E4E6EC] dark:border-[#252830]">
          <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2]">Projects</div>
          <div className="text-3xl font-semibold text-[#111318] dark:text-[#F4F5F8] mt-1 tabular-nums">
            {snapshot.projects.length}
          </div>
          <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1 tabular-nums">
            {activeProjects.length} active or planning
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2]">Tasks Completed</div>
          <div className="text-3xl font-semibold text-[#111318] dark:text-[#F4F5F8] mt-1 tabular-nums">
            {completedTasks}
            <span className="text-base font-normal text-[#5C6270] dark:text-[#9CA3B2]">
              {' '}
              / {snapshot.tasks.length}
            </span>
          </div>
          <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1 tabular-nums">
            {snapshot.collections.length} collections
          </div>
        </div>
      </div>

      {/* Main 2-column Asymmetric Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Favorite Ideas + Knowledge Distribution */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E6EC] dark:border-[#252830]">
              <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
                Favorite Ideas & Notes
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('vault')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6443F0] dark:text-[#9B85FF] hover:underline whitespace-nowrap"
              >
                Open Vault
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {favoriteIdeas.length === 0 ? (
              <div className="p-8 text-center">
                <Star className="w-5 h-5 mx-auto text-[#8A919E] mb-2" />
                <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2]">
                  Star your most important notes or ideas to keep them here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E4E6EC] dark:divide-[#252830]">
                {favoriteIdeas.map((note) => {
                  const category = snapshot.categories.find((c) => c.id === note.categoryId);
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => onOpenNote(note)}
                      className="w-full text-left px-5 py-4 hover:bg-[#F7F7F9] dark:hover:bg-[#1C1F26] transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                            {note.title}
                          </h3>
                          <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1 line-clamp-2 leading-relaxed">
                            {truncateText(note.body, 150)}
                          </p>
                          <div className="mt-2 text-xs text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
                            {note.type}
                            {category ? ` · ${category.name}` : ''}
                            {` · ${formatShortDate(note.updatedAt)}`}
                          </div>
                        </div>
                        <Star className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="currentColor" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
                  Knowledge by Category
                </h2>
                <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-0.5">
                  Includes archived legacy entries from testStuff
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('collections')}
                className="text-xs font-medium text-[#6443F0] dark:text-[#9B85FF] hover:underline whitespace-nowrap"
              >
                Manage
              </button>
            </div>

            {categoryChartData.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#5C6270] dark:text-[#9CA3B2]">
                Assign categories to your notes to visualize distribution.
              </p>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryChartData}
                    margin={{ top: 4, right: 8, left: -20, bottom: 4 }}
                  >
                    <XAxis
                      dataKey="name"
                      tick={{ fill: isDark ? '#9CA3B2' : '#5C6270', fontSize: 11 }}
                      axisLine={{ stroke: isDark ? '#252830' : '#E4E6EC' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: isDark ? '#9CA3B2' : '#5C6270', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                      contentStyle={{
                        backgroundColor: isDark ? '#15171C' : '#FFFFFF',
                        borderColor: isDark ? '#252830' : '#E4E6EC',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: isDark ? '#F4F5F8' : '#111318',
                      }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={42}>
                      {categoryChartData.map((entry) => (
                        <Cell key={entry.fullName} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>

        {/* Right: Active Projects + Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E4E6EC] dark:border-[#252830]">
              <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
                Active Projects
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6443F0] dark:text-[#9B85FF] hover:underline whitespace-nowrap"
              >
                All Projects
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {activeProjects.length === 0 ? (
              <div className="p-8 text-center">
                <FolderKanban className="w-5 h-5 mx-auto text-[#8A919E] mb-2" />
                <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2]">
                  Convert an idea from Idea Studio to start your first project.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E4E6EC] dark:divide-[#252830]">
                {activeProjects.map((project) => {
                  const projectTasks = snapshot.tasks.filter((t) => t.projectId === project.id);
                  const done = projectTasks.filter((t) => t.isCompleted).length;
                  const pct =
                    projectTasks.length > 0
                      ? Math.round((done / projectTasks.length) * 100)
                      : 0;
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => onSelectProject(project.id)}
                      className="w-full text-left px-5 py-4 hover:bg-[#F7F7F9] dark:hover:bg-[#1C1F26] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                          {project.title}
                        </span>
                        <span className="text-xs text-[#5C6270] dark:text-[#9CA3B2] tabular-nums shrink-0">
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
                        {project.status} · {project.priority} priority
                        {project.deadline ? ` · due ${project.deadline}` : ''}
                      </div>
                      <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#E4E6EC] dark:bg-[#252830] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#7C5CFF] transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C]">
            <div className="px-5 py-4 border-b border-[#E4E6EC] dark:border-[#252830]">
              <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
                Recent Activity
              </h2>
            </div>
            <div className="divide-y divide-[#E4E6EC] dark:divide-[#252830] max-h-80 overflow-y-auto vault-scroll">
              {snapshot.activity.slice(0, 8).map((entry) => (
                <div key={entry.id} className="px-5 py-3">
                  <p className="text-xs text-[#111318] dark:text-[#F4F5F8] leading-relaxed">
                    {entry.summary}
                  </p>
                  <p className="text-[11px] text-[#5C6270] dark:text-[#9CA3B2] mt-0.5 tabular-nums">
                    {entry.entityType} · {formatRelativeTime(entry.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Compact Next-Action Prompts */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="flex items-center gap-2.5 p-3.5 rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] hover:bg-[#F7F7F9] dark:hover:bg-[#1C1F26] text-left transition-colors"
            >
              <Lightbulb className="w-4 h-4 text-[#7C5CFF] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                  Idea Studio
                </div>
                <div className="text-[11px] text-[#5C6270] dark:text-[#9CA3B2] truncate">
                  Evaluate & refine
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="flex items-center gap-2.5 p-3.5 rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] hover:bg-[#F7F7F9] dark:hover:bg-[#1C1F26] text-left transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#5B9BF8] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                  AI Assistant
                </div>
                <div className="text-[11px] text-[#5C6270] dark:text-[#9CA3B2] truncate">
                  Ask your vault
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
