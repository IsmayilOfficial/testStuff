import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { AiTaskMode, AiTone, Note, Project, Tag, Category } from './types';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function toneInstruction(tone: AiTone): string {
  switch (tone) {
    case 'concise':
      return 'Keep responses crisp, structured, and concise with clear bullet points.';
    case 'creative':
      return 'Encourage lateral thinking, unexpected combinations, and bold product angles while staying grounded in the user notes.';
    default:
      return 'Use a calm, analytical, executive tone highlighting evidence, trade-offs, and next actions.';
  }
}

function formatNoteContext(
  notes: Note[],
  categories: Category[],
  tags: Tag[],
  projects: Project[]
): string {
  if (notes.length === 0) return 'No saved notes matched or were selected.';

  const noteLines = notes.slice(0, 30).map((note) => {
    const cat = categories.find((c) => c.id === note.categoryId)?.name ?? 'Uncategorized';
    const noteTags = note.tagIds
      .map((id) => tags.find((t) => t.id === id)?.name)
      .filter(Boolean)
      .join(', ');
    const snippet = note.body.length > 900 ? `${note.body.slice(0, 900)}…` : note.body;
    return `[Note #${note.id}] Title: "${note.title}" | Type: ${note.type} | Category: ${cat}${
      noteTags ? ` | Tags: ${noteTags}` : ''
    }\nContent: ${snippet}`;
  });

  const projectLines = projects.slice(0, 10).map((project) => {
    return `[Project #${project.id}] "${project.title}" (${project.status}, ${project.priority} priority): ${project.description}`;
  });

  return [
    '=== USER SAVED NOTES ===',
    noteLines.join('\n\n'),
    '',
    '=== USER PROJECTS ===',
    projectLines.length > 0 ? projectLines.join('\n') : 'No active projects yet.',
  ].join('\n');
}

export interface RunAiParams {
  mode: AiTaskMode;
  prompt: string;
  notes: Note[];
  categories: Category[];
  tags: Tag[];
  projects: Project[];
  tone: AiTone;
  includeContext: boolean;
}

export async function runVaultAi(params: RunAiParams): Promise<
  | { ok: true; text: string; referencedNoteIds: number[] }
  | { ok: false; status: number; error: string }
> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false,
      status: 503,
      error:
        'AI Assistant is not configured yet. Set GEMINI_API_KEY in Settings > Secrets to enable live Gemini responses.',
    };
  }

  const contextBlock = params.includeContext
    ? formatNoteContext(params.notes, params.categories, params.tags, params.projects)
    : 'Note context sharing is disabled in Settings.';

  const modeTaskMap: Record<AiTaskMode, string> = {
    ask: 'Answer the user question strictly using the provided saved notes and projects. Cite relevant entries using [Note #ID] or [Project #ID]. If the vault does not contain enough information, state that explicitly—never fabricate facts.',
    summarize:
      'Summarize the selected or most relevant saved notes clearly: Core Takeaways, Recurring Themes, and Open Questions. Cite each entry using [Note #ID].',
    suggest_tags:
      'Recommend 3–6 practical tags and the best category for the selected note(s) based on the user’s existing categories and tags. Explain briefly why each fits.',
    find_connections:
      'Identify non-obvious conceptual links, overlapping themes, and complementary ideas across the provided notes and projects. Always cite pairs using [Note #ID].',
    action_plan:
      'Turn the selected idea or request into a concrete, phased action plan with clear deliverables, 5–7 actionable tasks, key risks, and success criteria. Reference the source [Note #ID].',
    brainstorm:
      'Brainstorm 4–6 differentiated angles, features, or product experiments building directly on the provided idea and related vault notes.',
    develop_concept:
      'Expand this incomplete concept into a coherent mini-brief: Problem Statement, Target Audience, Core Value Proposition, MVP Scope, and First Validation Experiment.',
  };

  const systemInstruction = [
    'You are the intelligence engine inside IDEA VAULT, a personal knowledge management and creativity platform.',
    toneInstruction(params.tone),
    modeTaskMap[params.mode],
    'Never claim you saved, edited, or deleted database records unless explicitly performed outside your reply. Never fabricate notes or quotes that are not in the supplied context.',
  ].join('\n\n');

  const userContent = [
    contextBlock,
    '',
    '=== USER REQUEST ===',
    params.prompt || `Perform the "${params.mode.replace('_', ' ')}" task on the notes above.`,
  ].join('\n');

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userContent,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const text = (response.text ?? '').trim();
    if (!text) {
      return {
        ok: false,
        status: 502,
        error: 'The AI model returned an empty response. Please try again.',
      };
    }

    const referencedIds = Array.from(
      new Set(
        Array.from(text.matchAll(/\[Note #(\d+)\]/g)).map((m) => Number(m[1]))
      )
    ).filter((id) => params.notes.some((n) => n.id === id));

    return { ok: true, text, referencedNoteIds: referencedIds };
  } catch (error: unknown) {
    console.error('Gemini API request failed:', error);
    const message =
      error instanceof Error && error.message.includes('API_KEY')
        ? 'The configured GEMINI_API_KEY was rejected. Check Settings > Secrets.'
        : 'Unable to reach Gemini right now. Please try again shortly.';
    return { ok: false, status: 502, error: message };
  }
}
