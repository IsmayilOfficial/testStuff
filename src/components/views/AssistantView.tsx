'use client';

import { useState, useMemo } from 'react';
import { Sparkles, Send, BookmarkPlus, AlertCircle } from 'lucide-react';
import type { AiTaskMode, VaultSnapshot } from '@/lib/types';

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  mode?: AiTaskMode;
  text: string;
  referencedNoteIds?: number[];
}

interface AssistantViewProps {
  snapshot: VaultSnapshot;
  initialMode?: AiTaskMode;
  initialNoteIds?: number[];
  initialPrompt?: string;
  onOpenNoteById: (id: number) => void;
  onSaveAsNote: (title: string, body: string) => Promise<void>;
  onRefreshSnapshot: (snapshot: VaultSnapshot) => void;
}

const MODES: { id: AiTaskMode; label: string; description: string }[] = [
  { id: 'ask', label: 'Ask Vault', description: 'Answer questions grounded in saved notes' },
  { id: 'summarize', label: 'Summarize', description: 'Condense takeaways and themes' },
  { id: 'suggest_tags', label: 'Suggest Tags', description: 'Recommend tags and categories' },
  { id: 'find_connections', label: 'Find Connections', description: 'Discover links across entries' },
  { id: 'action_plan', label: 'Action Plan', description: 'Turn ideas into execution steps' },
  { id: 'brainstorm', label: 'Brainstorm', description: 'Explore new angles and experiments' },
  { id: 'develop_concept', label: 'Develop Concept', description: 'Shape a brief from a raw thought' },
];

export function AssistantView({
  snapshot,
  initialMode = 'ask',
  initialNoteIds = [],
  initialPrompt = '',
  onOpenNoteById,
  onSaveAsNote,
  onRefreshSnapshot,
}: AssistantViewProps) {
  const [mode, setMode] = useState<AiTaskMode>(initialMode);
  const [selectedNoteIds, setSelectedNoteIds] = useState<number[]>(initialNoteIds);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const activeNotes = useMemo(
    () => snapshot.notes.filter((n) => !n.isArchived),
    [snapshot.notes]
  );

  const toggleNote = (id: number) => {
    setSelectedNoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt && mode === 'ask') return;

    const modeLabel = MODES.find((m) => m.id === mode)?.label ?? mode;
    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      mode,
      text: trimmedPrompt || `Run ${modeLabel} on ${selectedNoteIds.length || activeNotes.length} saved notes.`,
    };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: trimmedPrompt,
          noteIds: selectedNoteIds.length > 0 ? selectedNoteIds : undefined,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'error',
            text: data.error ?? 'AI request failed.',
          },
        ]);
      } else {
        if (data.snapshot) onRefreshSnapshot(data.snapshot);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            mode,
            text: data.text,
            referencedNoteIds: data.referencedNoteIds ?? [],
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text: 'Network error communicating with the AI endpoint.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E4E6EC] dark:border-[#252830]">
        <h1 className="text-2xl font-semibold tracking-tight text-[#111318] dark:text-[#F4F5F8]">
          AI Assistant
        </h1>
        <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1">
          Powered by server-side Gemini · grounded in your saved notes and projects · tone:{' '}
          {snapshot.user.aiTone}
        </p>
      </div>

      {!snapshot.meta.aiConfigured ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-[#111318] dark:text-[#F4F5F8]">
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium">Gemini API key not yet connected</p>
            <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] leading-relaxed">
              Live AI calls require <code className="font-mono">GEMINI_API_KEY</code> in the
              server environment (<strong>Settings &gt; Secrets</strong>). No simulated answers
              will be fabricated while disconnected.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Context Selector Sidebar */}
        <aside className="lg:col-span-4 rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E6EC] dark:border-[#252830]">
            <h2 className="text-xs font-semibold text-[#111318] dark:text-[#F4F5F8]">
              Note Context
            </h2>
            {selectedNoteIds.length > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedNoteIds([])}
                className="text-xs text-[#6443F0] dark:text-[#9B85FF] hover:underline"
              >
                Clear ({selectedNoteIds.length})
              </button>
            ) : (
              <span className="text-[11px] text-[#5C6270] dark:text-[#9CA3B2]">
                All active ({activeNotes.length})
              </span>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto vault-scroll divide-y divide-[#E4E6EC] dark:divide-[#252830]">
            {activeNotes.map((note) => {
              const checked = selectedNoteIds.includes(note.id);
              return (
                <label
                  key={note.id}
                  className="flex items-start gap-2.5 px-4 py-3 hover:bg-[#F7F7F9] dark:hover:bg-[#1C1F26] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleNote(note.id)}
                    className="mt-0.5 rounded accent-[#7C5CFF]"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#111318] dark:text-[#F4F5F8] truncate">
                      {note.title}
                    </div>
                    <div className="text-[11px] text-[#5C6270] dark:text-[#9CA3B2] tabular-nums">
                      #{note.id} · {note.type}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </aside>

        {/* Main Conversation Area */}
        <section className="lg:col-span-8 rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] flex flex-col min-h-[520px]">
          {/* Mode Segmented Bar */}
          <div className="p-3 border-b border-[#E4E6EC] dark:border-[#252830] flex flex-wrap gap-1.5">
            {MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                title={item.description}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === item.id
                    ? 'bg-[#7C5CFF] text-white'
                    : 'bg-[#F0F1F5] dark:bg-[#0E0F12] text-[#5C6270] dark:text-[#9CA3B2] hover:text-[#111318] dark:hover:text-[#F4F5F8]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 p-5 space-y-4 overflow-y-auto vault-scroll">
            {messages.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Sparkles className="w-6 h-6 mx-auto text-[#7C5CFF]" />
                <p className="text-sm font-medium text-[#111318] dark:text-[#F4F5F8]">
                  Ask anything about your saved knowledge
                </p>
                <p className="text-xs text-[#5C6270] dark:text-[#9CA3B2] max-w-md mx-auto leading-relaxed">
                  Select notes on the left or leave unselected to analyze all active entries.
                  Answers cite source entries directly using <code className="font-mono">[Note #ID]</code>.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg p-4 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#7C5CFF]/10 dark:bg-[#7C5CFF]/15 text-[#111318] dark:text-[#F4F5F8] ml-8'
                      : msg.role === 'error'
                        ? 'bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400'
                        : 'bg-[#F7F7F9] dark:bg-[#0E0F12] border border-[#E4E6EC] dark:border-[#252830] text-[#111318] dark:text-[#F4F5F8]'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.text}</div>

                  {msg.role === 'assistant' ? (
                    <div className="mt-3 pt-3 border-t border-[#E4E6EC] dark:border-[#252830] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {(msg.referencedNoteIds ?? []).map((id) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => onOpenNoteById(id)}
                            className="text-[#5B9BF8] hover:underline font-mono"
                          >
                            Note #{id}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveAsNote(
                            `AI ${msg.mode?.replace('_', ' ') ?? 'Insight'}`,
                            msg.text
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#6443F0] dark:text-[#9B85FF] hover:underline"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        Save as Note
                      </button>
                    </div>
                  ) : null}
                </div>
              ))
            )}

            {loading ? (
              <div className="rounded-lg p-4 bg-[#F7F7F9] dark:bg-[#0E0F12] border border-[#E4E6EC] dark:border-[#252830] text-xs text-[#5C6270] dark:text-[#9CA3B2]">
                Analyzing your vault with Gemini…
              </div>
            ) : null}
          </div>

          {/* Prompt Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-[#E4E6EC] dark:border-[#252830] flex items-center gap-2"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                mode === 'ask'
                  ? 'e.g. What themes connect my data visualization and sentiment notes?'
                  : `Optional instructions for ${MODES.find((m) => m.id === mode)?.label}…`
              }
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-[#E4E6EC] dark:border-[#252830] bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8] placeholder:text-[#8A919E] focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/40"
            />
            <button
              type="submit"
              disabled={loading || (mode === 'ask' && !prompt.trim())}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#7C5CFF] hover:bg-[#6A49F0] text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              Run
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
