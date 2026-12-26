import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AiStructuredResult,
  AiTaskMode,
  AiTone,
  Category,
  Note,
  Project,
  Tag,
} from './types';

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

  const categoryList = categories.map((c) => c.name).join(', ');
  const existingTagList = tags.map((t) => t.name).join(', ');

  return [
    `=== AVAILABLE CATEGORIES ===\n${categoryList || 'None'}`,
    `=== EXISTING TAGS ===\n${existingTagList || 'None'}`,
    '',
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
  | {
      ok: true;
      text: string;
      referencedNoteIds: number[];
      structured: AiStructuredResult | null;
    }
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
      'Recommend 3–6 concise lowercase tags and the single best category for the selected note(s). Prefer reusing existing tags/categories when appropriate. Cite source entries using [Note #ID] in the summary.',
    find_connections:
      'Identify non-obvious conceptual links, overlapping themes, and complementary ideas across the provided notes and projects. Always cite pairs using [Note #ID].',
    action_plan:
      'Turn the selected idea or request into a real executable project with a clear projectTitle, concise projectDescription, priority (low, medium, or high), and 5–7 concrete actionable tasks. Cite source [Note #ID] inside the summary.',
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
    if (params.mode === 'suggest_tags') {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userContent,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Brief explanation citing relevant [Note #ID] entries.',
              },
              suggestedTags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 6 concise lowercase tags without leading #.',
              },
              suggestedCategory: {
                type: Type.STRING,
                description: 'Best matching category name.',
              },
              referencedNoteIds: {
                type: Type.ARRAY,
                items: { type: Type.INTEGER },
                description: 'Numeric IDs of referenced notes.',
              },
            },
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      const parsed = JSON.parse(rawJson) as {
        summary?: string;
        suggestedTags?: string[];
        suggestedCategory?: string;
        referencedNoteIds?: number[];
      };

      const cleanedTags = Array.from(
        new Set(
          (parsed.suggestedTags ?? [])
            .map((t) => String(t).trim().replace(/^#/, '').toLowerCase())
            .filter((t) => t.length > 0 && t.length <= 40)
        )
      ).slice(0, 8);

      const categoryName = parsed.suggestedCategory?.trim() || null;
      const summary = parsed.summary?.trim() || 'Suggested tags and category based on your notes.';
      const text = [
        summary,
        '',
        `Suggested tags: ${cleanedTags.join(', ') || 'None'}`,
        categoryName ? `Suggested category: ${categoryName}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const refIds = Array.from(
        new Set([
          ...(parsed.referencedNoteIds ?? []),
          ...Array.from(summary.matchAll(/\[Note #(\d+)\]/g)).map((m) => Number(m[1])),
        ])
      ).filter((id) => params.notes.some((n) => n.id === id));

      return {
        ok: true,
        text,
        referencedNoteIds: refIds,
        structured: {
          kind: 'suggest_tags',
          summary,
          suggestedTags: cleanedTags,
          suggestedCategory: categoryName,
        },
      };
    }

    if (params.mode === 'action_plan') {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userContent,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Concise phased plan rationale citing [Note #ID].',
              },
              projectTitle: {
                type: Type.STRING,
                description: 'Clear project title under 100 characters.',
              },
              projectDescription: {
                type: Type.STRING,
                description: 'One-paragraph outcome-oriented project description.',
              },
              priority: {
                type: Type.STRING,
                enum: ['low', 'medium', 'high'],
                description: 'Recommended project priority.',
              },
              tasks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '5 to 7 concrete actionable tasks.',
              },
              referencedNoteIds: {
                type: Type.ARRAY,
                items: { type: Type.INTEGER },
                description: 'Numeric IDs of referenced notes.',
              },
            },
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      const parsed = JSON.parse(rawJson) as {
        summary?: string;
        projectTitle?: string;
        projectDescription?: string;
        priority?: string;
        tasks?: string[];
        referencedNoteIds?: number[];
      };

      const projectTitle = (parsed.projectTitle ?? 'Action Plan Project').trim().slice(0, 200);
      const projectDescription = (parsed.projectDescription ?? '').trim().slice(0, 5000);
      const priority: 'low' | 'medium' | 'high' =
        parsed.priority === 'low' || parsed.priority === 'high' ? parsed.priority : 'medium';
      const tasks = (parsed.tasks ?? [])
        .map((t) => String(t).trim().slice(0, 240))
        .filter(Boolean)
        .slice(0, 12);
      const summary = parsed.summary?.trim() || `Generated an executable action plan for "${projectTitle}".`;

      const text = [
        summary,
        '',
        `Project: ${projectTitle} (${priority} priority)`,
        projectDescription,
        '',
        ...tasks.map((task, idx) => `${idx + 1}. ${task}`),
      ]
        .filter(Boolean)
        .join('\n');

      const refIds = Array.from(
        new Set([
          ...(parsed.referencedNoteIds ?? []),
          ...Array.from(summary.matchAll(/\[Note #(\d+)\]/g)).map((m) => Number(m[1])),
        ])
      ).filter((id) => params.notes.some((n) => n.id === id));

      return {
        ok: true,
        text,
        referencedNoteIds: refIds,
        structured: {
          kind: 'action_plan',
          summary,
          projectTitle,
          projectDescription,
          priority,
          tasks,
        },
      };
    }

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
      new Set(Array.from(text.matchAll(/\[Note #(\d+)\]/g)).map((m) => Number(m[1])))
    ).filter((id) => params.notes.some((n) => n.id === id));

    return { ok: true, text, referencedNoteIds: referencedIds, structured: null };
  } catch (error: unknown) {
    console.error('Gemini API request failed:', error);
    const message =
      error instanceof Error && error.message.includes('API_KEY')
        ? 'The configured GEMINI_API_KEY was rejected. Check Settings > Secrets.'
        : 'Unable to reach Gemini right now. Please try again shortly.';
    return { ok: false, status: 502, error: message };
  }
}

