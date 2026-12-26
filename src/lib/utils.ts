export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function isSafeHttpUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatShortDate(iso);
}

export function computeEvaluationAverage(
  evaluation: { impact: number; feasibility: number; clarity: number; urgency: number } | null
): number | null {
  if (!evaluation) return null;
  const total = evaluation.impact + evaluation.feasibility + evaluation.clarity + evaluation.urgency;
  return Math.round((total / 4) * 10) / 10;
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '…';
}

export function extractWikiLinkRefs(text: string): string[] {
  const refs: string[] = [];
  const seen = new Set<string>();
  const regex = /\[\[([^\]\r\n]{1,120})\]\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[1].trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      refs.push(raw);
    }
  }
  return refs;
}

export function resolveNoteRef<T extends { id: number; title: string }>(
  ref: string,
  notes: T[]
): T | undefined {
  const trimmed = ref.trim();
  const idMatch = trimmed.match(/^#?(\d+)$/);
  if (idMatch) {
    const id = Number(idMatch[1]);
    return notes.find((n) => n.id === id);
  }
  const lower = trimmed.toLowerCase();
  return notes.find((n) => n.title.toLowerCase() === lower);
}

