'use client';

import { useState, useMemo } from 'react';
import {
  Plus,
  CheckSquare,
  Square,
  Trash2,
  FolderKanban,
  CornerDownRight,
} from 'lucide-react';
import type { Project, ProjectPriority, ProjectStatus, VaultSnapshot } from '@/lib/types';

interface ProjectsViewProps {
  snapshot: VaultSnapshot;
  initialProjectId?: number | null;
  onCreateProject: (payload: {
    title: string;
    description: string;
    status: ProjectStatus;
    priority: ProjectPriority;
    deadline: string | null;
  }) => Promise<boolean>;
  onUpdateProject: (
    id: number,
    payload: Partial<Pick<Project, 'title' | 'description' | 'status' | 'priority' | 'deadline'>>
  ) => Promise<boolean>;
  onDeleteProject: (id: number) => Promise<boolean>;
  onCreateTask: (payload: {
    projectId: number;
    parentTaskId?: number | null;
    title: string;
  }) => Promise<boolean>;
  onToggleTask: (id: number, isCompleted: boolean) => Promise<boolean>;
  onDeleteTask: (id: number) => Promise<boolean>;
  onOpenNoteById: (id: number) => void;
}

const STATUS_TABS: { id: 'all' | ProjectStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'planning', label: 'Planning' },
  { id: 'active', label: 'Active' },
  { id: 'paused', label: 'Paused' },
  { id: 'completed', label: 'Completed' },
];

export function ProjectsView({
  snapshot,
  initialProjectId = null,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onCreateTask,
  onToggleTask,
  onDeleteTask,
  onOpenNoteById,
}: ProjectsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [selectedId, setSelectedId] = useState<number | null>(
    initialProjectId ?? snapshot.projects[0]?.id ?? null
  );
  const [showCreate, setShowCreate] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState<ProjectPriority>('medium');
  const [newDeadline, setNewDeadline] = useState('');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [subtaskParentId, setSubtaskParentId] = useState<number | null>(null);
  const [subtaskTitle, setSubtaskTitle] = useState('');

  const filteredProjects = useMemo(
    () =>
      snapshot.projects.filter((p) => statusFilter === 'all' || p.status === statusFilter),
    [snapshot.projects, statusFilter]
  );

  const selected =
    filteredProjects.find((p) => p.id === selectedId) ?? filteredProjects[0] ?? null;

  const projectTasks = useMemo(
    () => (selected ? snapshot.tasks.filter((t) => t.projectId === selected.id) : []),
    [snapshot.tasks, selected]
  );

  const rootTasks = projectTasks.filter((t) => !t.parentTaskId);
  const completedCount = projectTasks.filter((t) => t.isCompleted).length;
  const progressPct =
    projectTasks.length > 0 ? Math.round((completedCount / projectTasks.length) * 100) : 0;

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const ok = await onCreateProject({
      title: newTitle.trim(),
      description: newDesc.trim(),
      status: 'planning',
      priority: newPriority,
      deadline: newDeadline || null,
    });
    if (ok) {
      setNewTitle('');
      setNewDesc('');
      setNewDeadline('');
      setShowCreate(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newTaskTitle.trim()) return;
    const ok = await onCreateTask({
      projectId: selected.id,
      parentTaskId: null,
      title: newTaskTitle.trim(),
    });
    if (ok) setNewTaskTitle('');
  };

  const handleAddSubtask = async (parentId: number) => {
    if (!selected || !subtaskTitle.trim()) return;
    const ok = await onCreateTask({
      projectId: selected.id,
      parentTaskId: parentId,
      title: subtaskTitle.trim(),
    });
    if (ok) {
      setSubtaskTitle('');
      setSubtaskParentId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E6EC] dark:border-[#252830]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F8]">
            Projects
          </h1>
          <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Execute your best ideas with tasks, subtasks, priorities, and measurable progress.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {showCreate ? (
        <form
          onSubmit={handleCreateProject}
          className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
            Create Project
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Project title"
              required
              className="px-3.5 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as ProjectPriority)}
                aria-label="Priority"
                className="px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              >
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
              </select>
              <input
                type="date"
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                aria-label="Deadline"
                className="px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
              />
            </div>
          </div>
          <textarea
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            rows={2}
            placeholder="What outcome defines success for this project?"
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-3 py-1.5 text-xs text-[#5C6270] dark:text-[#9CA3B2]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[#7C5CFF] text-white hover:bg-[#6A49F0]"
            >
              Create Project
            </button>
          </div>
        </form>
      ) : null}

      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F0F1F5] dark:bg-[#15171C] border border-[#E4E6EC] dark:border-[#252830] w-fit overflow-x-auto max-w-full">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === tab.id
                ? 'bg-white dark:bg-[#1C1F26] text-[#111318] dark:text-[#F4F5F8] shadow-sm'
                : 'text-[#5C6270] dark:text-[#9CA3B2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-12 text-center">
          <FolderKanban className="w-6 h-6 mx-auto text-[#8A919E] mb-2" />
          <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8]">
            No projects in this view
          </p>
          <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Create a project or promote an idea from Idea Studio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Project List */}
          <div className="lg:col-span-4 rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] overflow-hidden divide-y divide-[#E4E6EC] dark:divide-[#252830]">
            {filteredProjects.map((project) => {
              const pTasks = snapshot.tasks.filter((t) => t.projectId === project.id);
              const done = pTasks.filter((t) => t.isCompleted).length;
              const pct = pTasks.length > 0 ? Math.round((done / pTasks.length) * 100) : 0;
              const active = selected?.id === project.id;

              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setSelectedId(project.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    active
                      ? 'bg-[#7C5CFF]/10 dark:bg-[#7C5CFF]/15'
                      : 'hover:bg-[#F7F7F9] dark:hover:bg-[#1C1F26]'
                  }`}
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
                    {project.status} · {project.priority}
                    {project.deadline ? ` · ${project.deadline}` : ''}
                  </div>
                  <div className="mt-2 h-1 w-full rounded-full bg-[#E4E6EC] dark:bg-[#252830] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7C5CFF]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Project Detail */}
          {selected ? (
            <div className="lg:col-span-8 space-y-5">
              <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-xl font-semibold text-[#111318] dark:text-[#F4F5F8]">
                      {selected.title}
                    </h2>
                    <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1.5 leading-relaxed">
                      {selected.description || 'No description added yet.'}
                    </p>
                    {selected.sourceNoteId ? (
                      <button
                        type="button"
                        onClick={() => onOpenNoteById(selected.sourceNoteId!)}
                        className="mt-2 text-xs font-medium text-[#5B9BF8] hover:underline"
                      >
                        Origin note #{selected.sourceNoteId}
                      </button>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(selected.id)}
                    aria-label="Delete project"
                    className="p-2 rounded-lg text-[#8A919E] hover:text-red-500 hover:bg-red-500/10 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E4E6EC] dark:border-[#252830]">
                  <div>
                    <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                      Status
                    </label>
                    <select
                      value={selected.status}
                      onChange={(e) =>
                        onUpdateProject(selected.id, { status: e.target.value as ProjectStatus })
                      }
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
                    >
                      <option value="planning">Planning</option>
                      <option value="active">Active</option>
                      <option value="paused">Paused</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                      Priority
                    </label>
                    <select
                      value={selected.priority}
                      onChange={(e) =>
                        onUpdateProject(selected.id, {
                          priority: e.target.value as ProjectPriority,
                        })
                      }
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#5C6270] dark:text-[#9CA3B2] mb-1">
                      Deadline
                    </label>
                    <input
                      type="date"
                      value={selected.deadline ?? ''}
                      onChange={(e) =>
                        onUpdateProject(selected.id, { deadline: e.target.value || null })
                      }
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
                    />
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                    <span className="text-[#5C6270] dark:text-[#9CA3B2]">Progress</span>
                    <span className="font-medium text-[#111318] dark:text-[#F4F5F8]">
                      {completedCount} of {projectTasks.length} tasks ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E4E6EC] dark:bg-[#252830] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7C5CFF] transition-all duration-200"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Tasks & Subtasks */}
              <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C]">
                <div className="px-5 py-3.5 border-b border-[#E4E6EC] dark:border-[#252830]">
                  <h3 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
                    Tasks & Subtasks
                  </h3>
                </div>

                <div className="divide-y divide-[#E4E6EC] dark:divide-[#252830]">
                  {rootTasks.length === 0 ? (
                    <p className="p-5 text-xs text-[#5C6270] dark:text-[#9CA3B2]">
                      Add your first task below to break this project into steps.
                    </p>
                  ) : (
                    rootTasks.map((task) => {
                      const children = projectTasks.filter((t) => t.parentTaskId === task.id);
                      return (
                        <div key={task.id} className="p-4 space-y-2">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onToggleTask(task.id, !task.isCompleted)}
                              aria-label={
                                task.isCompleted ? 'Mark incomplete' : 'Mark complete'
                              }
                              className="text-[#7C5CFF] shrink-0"
                            >
                              {task.isCompleted ? (
                                <CheckSquare className="w-4 h-4" />
                              ) : (
                                <Square className="w-4 h-4 text-[#8A919E]" />
                              )}
                            </button>
                            <span
                              className={`text-sm flex-1 ${
                                task.isCompleted
                                  ? 'line-through text-[#8A919E]'
                                  : 'text-[#111318] dark:text-[#F4F5F8]'
                              }`}
                            >
                              {task.title}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setSubtaskParentId(subtaskParentId === task.id ? null : task.id)
                              }
                              className="text-xs text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8] whitespace-nowrap"
                            >
                              + Subtask
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTask(task.id)}
                              aria-label="Delete task"
                              className="p-1 text-[#8A919E] hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {children.length > 0 ? (
                            <div className="pl-7 space-y-1.5">
                              {children.map((sub) => (
                                <div key={sub.id} className="flex items-center gap-2.5">
                                  <CornerDownRight className="w-3.5 h-3.5 text-[#8A919E] shrink-0" />
                                  <button
                                    type="button"
                                    onClick={() => onToggleTask(sub.id, !sub.isCompleted)}
                                    className="text-[#7C5CFF] shrink-0"
                                  >
                                    {sub.isCompleted ? (
                                      <CheckSquare className="w-3.5 h-3.5" />
                                    ) : (
                                      <Square className="w-3.5 h-3.5 text-[#8A919E]" />
                                    )}
                                  </button>
                                  <span
                                    className={`text-xs flex-1 ${
                                      sub.isCompleted
                                        ? 'line-through text-[#8A919E]'
                                        : 'text-[#5C6270] dark:text-[#9CA3B2]'
                                    }`}
                                  >
                                    {sub.title}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteTask(sub.id)}
                                    aria-label="Delete subtask"
                                    className="p-1 text-[#8A919E] hover:text-red-500"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : null}

                          {subtaskParentId === task.id ? (
                            <div className="pl-7 flex items-center gap-2 pt-1">
                              <input
                                type="text"
                                value={subtaskTitle}
                                onChange={(e) => setSubtaskTitle(e.target.value)}
                                placeholder="Subtask description"
                                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddSubtask(task.id);
                                  }
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => handleAddSubtask(task.id)}
                                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#7C5CFF] text-white"
                              >
                                Add
                              </button>
                            </div>
                          ) : null}
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleAddTask}
                  className="flex items-center gap-2 p-4 border-t border-[#E4E6EC] dark:border-[#252830]"
                >
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add a new task…"
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white whitespace-nowrap"
                  >
                    Add Task
                  </button>
                </form>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
