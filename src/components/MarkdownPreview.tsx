'use client';

import type { ReactNode } from 'react';
import { ArrowUpRight, CheckSquare, Square } from 'lucide-react';
import type { Note } from '@/lib/types';
import { isSafeHttpUrl, resolveNoteRef } from '@/lib/utils';

interface MarkdownPreviewProps {
  content: string;
  allNotes: Note[];
  onOpenNoteById: (id: number) => void;
}

function renderInline(
  text: string,
  allNotes: Note[],
  onOpenNoteById: (id: number) => void,
  keyPrefix: string
): ReactNode[] {
  const tokenRegex =
    /(\[\[[^\]\r\n]{1,120}\]\]|`[^`\r\n]+`|\*\*[^*\r\n]+\*\*|\*[^*\r\n]+\*|\[[^\]\r\n]+\]\([^)\s]+\))/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith('[[') && token.endsWith(']]')) {
      const ref = token.slice(2, -2).trim();
      const target = resolveNoteRef(ref, allNotes);
      if (target) {
        parts.push(
          <button
            key={key}
            type="button"
            onClick={() => onOpenNoteById(target.id)}
            className="inline font-medium text-[#6443F0] dark:text-[#A491FF] hover:underline decoration-[#7C5CFF]/60 underline-offset-2"
            title={`Open note #${target.id}: ${target.title}`}
          >
            {target.title}
          </button>
        );
      } else {
        parts.push(
          <span
            key={key}
            className="inline text-[#8A919E] underline decoration-dotted underline-offset-2"
            title="No matching note found"
          >
            {ref}
          </span>
        );
      }
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded text-[12px] font-mono bg-[#F0F1F5] dark:bg-[#1C1F26] text-[#111318] dark:text-[#E2E6F0]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key} className="font-semibold text-[#111318] dark:text-[#F4F5F8]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]\r\n]+)\]\(([^)\s]+)\)$/);
      if (linkMatch && isSafeHttpUrl(linkMatch[2])) {
        parts.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[#5B9BF8] hover:underline"
          >
            <span>{linkMatch[1]}</span>
            <ArrowUpRight className="w-3 h-3 shrink-0" />
          </a>
        );
      } else {
        parts.push(token);
      }
    } else {
      parts.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function MarkdownPreview({
  content,
  allNotes,
  onOpenNoteById,
}: MarkdownPreviewProps) {
  if (!content.trim()) {
    return (
      <p className="text-sm text-[#8A919E] italic py-4">
        Nothing to preview yet. Switch to Write or Split mode to add content.
      </p>
    );
  }

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre
          key={`code-${i}`}
          className="p-3.5 rounded-lg bg-[#0E0F12] text-[#E4E7EE] border border-[#252830] overflow-x-auto text-xs font-mono leading-relaxed"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push(
        <hr key={`hr-${i}`} className="border-t border-[#E4E6EC] dark:border-[#252830] my-4" />
      );
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const inline = renderInline(text, allNotes, onOpenNoteById, `h-${i}`);
      if (level === 1) {
        blocks.push(
          <h1
            key={`h1-${i}`}
            className="text-xl font-semibold text-[#111318] dark:text-[#F4F5F8] pt-2"
          >
            {inline}
          </h1>
        );
      } else if (level === 2) {
        blocks.push(
          <h2
            key={`h2-${i}`}
            className="text-lg font-semibold text-[#111318] dark:text-[#F4F5F8] pt-2"
          >
            {inline}
          </h2>
        );
      } else {
        blocks.push(
          <h3
            key={`h3-${i}`}
            className="text-base font-semibold text-[#111318] dark:text-[#F4F5F8] pt-1"
          >
            {inline}
          </h3>
        );
      }
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className="px-4 py-2.5 rounded-lg bg-[#F0F1F5] dark:bg-[#0E0F12] border border-[#E4E6EC] dark:border-[#252830] text-sm text-[#5C6270] dark:text-[#B3BAC7] italic"
        >
          {renderInline(quoteLines.join(' '), allNotes, onOpenNoteById, `q-in-${i}`)}
        </blockquote>
      );
      continue;
    }

    // Task list
    if (/^\s*[-*]\s+\[( |x|X)\]\s+/.test(line)) {
      const taskItems: { checked: boolean; text: string }[] = [];
      while (i < lines.length && /^\s*[-*]\s+\[( |x|X)\]\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*[-*]\s+\[( |x|X)\]\s+(.+)$/);
        if (m) {
          taskItems.push({ checked: m[1].toLowerCase() === 'x', text: m[2] });
        }
        i++;
      }
      blocks.push(
        <ul key={`tl-${i}`} className="space-y-1.5">
          {taskItems.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2 text-sm">
              {item.checked ? (
                <CheckSquare className="w-4 h-4 text-[#7C5CFF] shrink-0 mt-0.5" />
              ) : (
                <Square className="w-4 h-4 text-[#8A919E] shrink-0 mt-0.5" />
              )}
              <span
                className={
                  item.checked
                    ? 'line-through text-[#8A919E]'
                    : 'text-[#111318] dark:text-[#E2E6F0]'
                }
              >
                {renderInline(item.text, allNotes, onOpenNoteById, `tl-${i}-${idx}`)}
              </span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Bullet list
    if (/^\s*[-*]\s+/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        listItems.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc pl-5 space-y-1 text-sm text-[#111318] dark:text-[#E2E6F0]">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item, allNotes, onOpenNoteById, `ul-${i}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        listItems.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal pl-5 space-y-1 text-sm text-[#111318] dark:text-[#E2E6F0]">
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInline(item, allNotes, onOpenNoteById, `ol-${i}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('> ') &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,})$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p
        key={`p-${i}`}
        className="text-[15px] leading-relaxed text-[#111318] dark:text-[#E2E6F0] whitespace-pre-wrap"
      >
        {renderInline(paraLines.join('\n'), allNotes, onOpenNoteById, `p-${i}`)}
      </p>
    );
  }

  return <div className="space-y-3">{blocks}</div>;
}
