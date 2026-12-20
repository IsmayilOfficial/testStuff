'use client';

import { useState, useMemo } from 'react';
import { Lightbulb, Plus, FolderKanban, Sparkles, Link2 } from 'lucide-react';
import type { IdeaEvaluation, Note, VaultSnapshot } from '@/lib/types';
import { computeEvaluationAverage, truncateText } from '@/lib/utils';

interface IdeaStudioViewProps {
  snapshot: VaultSnapshot;
  onQuickCaptureIdea: () => void;
  onSaveEvaluation: (noteId: number, evaluation: IdeaEvaluation) => Promise<boolean>;
  onConvertToProject: (note: Note) => Promise<void>;
  onOpenNote: (note: Note) => void;
  onBrainstormWithAi: (note: Note, mode: 'brainstorm' | 'develop_concept') => void;
}

const DEFAULT_EVAL: IdeaEvaluation = {
  impact: 3,
  feasibility: 3,
  clarity: 3,
  urgency: 3,
  notes: '',
};

function findRelatedNotes(target: Note, allNotes: Note[]): Note[] {
  const stopWords = new Set(['this', 'that', 'with', 'from', 'your', 'about', 'what', 'have', 'will', 'into', 'more', 'there', 'their']);
  const tokens = new Set(
    `${target.title} ${target.body}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4 && !stopWords.has(w))
  );

  return allNotes
    .filter((n) => n.id !== target.id && !n.isArchived)
    .map((candidate) => {
      let overlap = 0;
      for (const tid of candidate.tagIds) {
        if (target.tagIds.includes(tid)) overlap += 3;
      }
      if (candidate.categoryId && candidate.categoryId === target.categoryId) {
        overlap += 2;
      }
      const words = `${candidate.title} ${candidate.body}`.toLowerCase().split(/[^a-z0-9]+/);
      const matchedTokens = new Set<string>();
      for (const w of words) {
        if (tokens.has(w) && !matchedTokens.has(w)) {
          matchedTokens.add(w);
          overlap += 1;
        }
      }
      return { note: candidate, overlap };
    })
    .filter((item) => item.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 4)
    .map((item) => item.note);
}

export function IdeaStudioView({
  snapshot,
  onQuickCaptureIdea,
  onSaveEvaluation,
  onConvertToProject,
  onOpenNote,
  onBrainstormWithAi,
}: IdeaStudioViewProps) {
  const ideas = useMemo(
    () => snapshot.notes.filter((n) => n.type === 'idea' && !n.isArchived),
    [snapshot.notes]
  );

  const [selectedId, setSelectedId] = useState<number | null>(ideas[0]?.id ?? null);
  const selected = ideas.find((i) => i.id === selectedId) ?? ideas[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E6EC] dark:border-[#252830]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F8]">
            Idea Studio
          </h1>
          <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Evaluate raw concepts, discover related knowledge, and promote strong ideas into projects.
          </p>
        </div>
        <button
          type="button"
          onClick={onQuickCaptureIdea}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Idea
        </button>
      </div>

      {ideas.length === 0 ? (
        <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-12 text-center">
          <Lightbulb className="w-6 h-6 mx-auto text-[#7C5CFF] mb-2" />
          <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8]">
            No active ideas yet
          </p>
          <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Capture an idea to evaluate it and turn it into an actionable project.
          </p>
          <button
            type="button"
            onClick={onQuickCaptureIdea}
            className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-[#7C5CFF] text-white hover:bg-[#6A49F0]"
          >
            Create First Idea
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Idea List */}
          <div className="lg:col-span-4 rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E6EC] dark:border-[#252830] text-xs font-medium text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
              {ideas.length} active ideas
            </div>
            <div className="divide-y divide-[#E4E6EC] dark:divide-[#252830]">
              {ideas.map((idea) => {
                const avg = computeEvaluationAverage(idea.evaluation);
                const isSelected = selected?.id === idea.id;
                return (
                  <button
                    key={idea.id}
                    type="button"
                    onClick={() => setSelectedId(idea.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors ${
                      isSelected
                        ? 'bg-[#7C5CFF]/10 dark:bg-[#7C5CFF]/15'
                        : 'hover:bg-[#F7F7F9] dark:hover:bg-[#1C1F26]'
                    }`}
                  >
                    <div className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8] line-clamp-1">
                      {idea.title}
                    </div>
                    <div className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-1 tabular-nums">
                      {avg !== null ? `Self-rating ${avg}/5` : 'Not evaluated'}
                      {idea.linkedProjectId ? ' · Promoted' : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Workspace Detail */}
          {selected ? (
            <IdeaDetailPanel
              key={`${selected.id}-${selected.updatedAt}`}
              idea={selected}
              allNotes={snapshot.notes}
              onSaveEvaluation={onSaveEvaluation}
              onConvertToProject={onConvertToProject}
              onOpenNote={onOpenNote}
              onBrainstormWithAi={onBrainstormWithAi}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

function IdeaDetailPanel({
  idea,
  allNotes,
  onSaveEvaluation,
  onConvertToProject,
  onOpenNote,
  onBrainstormWithAi,
}: {
  idea: Note;
  allNotes: Note[];
  onSaveEvaluation: (noteId: number, evaluation: IdeaEvaluation) => Promise<boolean>;
  onConvertToProject: (note: Note) => Promise<void>;
  onOpenNote: (note: Note) => void;
  onBrainstormWithAi: (note: Note, mode: 'brainstorm' | 'develop_concept') => void;
}) {
  const [evalState, setEvalState] = useState<IdeaEvaluation>(idea.evaluation ?? DEFAULT_EVAL);
  const [saving, setSaving] = useState(false);

  const related = useMemo(() => findRelatedNotes(idea, allNotes), [idea, allNotes]);
  const average = computeEvaluationAverage(evalState) ?? 0;

  const dimensions: { key: 'impact' | 'feasibility' | 'clarity' | 'urgency'; label: string }[] = [
    { key: 'impact', label: 'Potential Impact' },
    { key: 'feasibility', label: 'Feasibility' },
    { key: 'clarity', label: 'Problem Clarity' },
    { key: 'urgency', label: 'Timeliness' },
  ];

  const handleSave = async () => {
    setSaving(true);
    await onSaveEvaluation(idea.id, evalState);
    setSaving(false);
  };

  return (
    <div className="lg:col-span-8 space-y-6">
      <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-[#111318] dark:text-[#F4F5F8]">
              {idea.title}
            </h2>
            <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-2 leading-relaxed">
              {idea.body}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenNote(idea)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] text-[#111318] dark:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26] whitespace-nowrap shrink-0"
          >
            Edit Note
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E4E6EC] dark:border-[#252830]">
          <button
            type="button"
            onClick={() => onBrainstormWithAi(idea, 'brainstorm')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] text-[#111318] dark:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#7C5CFF]" />
            Brainstorm with AI
          </button>
          <button
            type="button"
            onClick={() => onBrainstormWithAi(idea, 'develop_concept')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4E6EC] dark:border-[#252830] text-[#111318] dark:text-[#F4F5F8] hover:bg-[#F0F1F5] dark:hover:bg-[#1C1F26]"
          >
            Develop Concept Brief
          </button>
          {idea.linkedProjectId ? (
            <span className="text-xs text-[#5B9BF8] px-2">Linked to Project #{idea.linkedProjectId}</span>
          ) : (
            <button
              type="button"
              onClick={() => onConvertToProject(idea)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white sm:ml-auto"
            >
              <FolderKanban className="w-3.5 h-3.5" />
              Convert to Project
            </button>
          )}
        </div>
      </div>

      {/* Self-Evaluation Matrix */}
      <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
              Idea Evaluation
            </h3>
            <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-0.5">
              Your own assessment across four dimensions (1 = low, 5 = high)
            </p>
          </div>
          <div className="text-right tabular-nums">
            <div className="text-xl font-semibold text-[#111318] dark:text-[#F4F5F8]">
              {average}/5
            </div>
            <div className="text-[11px] text-[#5C6270] dark:text-[#9CA3B2]">Average</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {dimensions.map((dim) => (
            <div key={dim.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor={`eval-${dim.key}`}
                  className="font-medium text-[#111318] dark:text-[#F4F5F8]"
                >
                  {dim.label}
                </label>
                <span className="text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
                  {evalState[dim.key]} / 5
                </span>
              </div>
              <input
                id={`eval-${dim.key}`}
                type="range"
                min={1}
                max={5}
                step={1}
                value={evalState[dim.key]}
                onChange={(e) =>
                  setEvalState((prev) => ({
                    ...prev,
                    [dim.key]: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#7C5CFF] cursor-pointer"
              />
            </div>
          ))}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111318] dark:text-[#F4F5F8] mb-1.5">
            Evaluation notes & open risks
          </label>
          <textarea
            value={evalState.notes}
            onChange={(e) => setEvalState((prev) => ({ ...prev, notes: e.target.value }))}
            rows={3}
            placeholder="What assumption must hold true for this idea to succeed?"
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-[#111318] dark:bg-[#F4F5F8] text-white dark:text-[#111318] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {saving ? 'Saving…' : 'Save Evaluation'}
          </button>
        </div>
      </div>

      {/* Related Idea Discovery */}
      <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C]">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-[#E4E6EC] dark:border-[#252830]">
          <Link2 className="w-4 h-4 text-[#5B9BF8]" />
          <h3 className="text-sm font-semibold text-[#111318] dark:text-[#F4F5F8]">
            Related Notes & Ideas
          </h3>
        </div>
        {related.length === 0 ? (
          <p className="p-5 text-xs text-[#5C6270] dark:text-[#9CA3B2]">
            Add shared tags or categories to surface connections across your vault.
          </p>
        ) : (
          <div className="divide-y divide-[#E4E6EC] dark:divide-[#252830]">
            {related.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenNote(item)}
                className="w-full text-left px-5 py-3.5 hover:bg-[#F7F7F9] dark:hover:bg-[#1C1F26] transition-colors"
              >
                <div className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8]">
                  {item.title}
                </div>
                <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] mt-0.5 line-clamp-1">
                  {truncateText(item.body, 120)}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
