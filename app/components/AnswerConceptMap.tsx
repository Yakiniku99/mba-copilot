'use client';

import { Network } from 'lucide-react';
import { useMemo, useState } from 'react';

type Idea = {
  title: string;
  detail: string;
};

function plainText(value: string): string {
  return value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~\x60#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function idea(title: string, detail: string): Idea | null {
  const cleanTitle = plainText(title).replace(/[:\s]+$/g, '');
  if (!cleanTitle) return null;
  return {
    title: cleanTitle,
    detail: plainText(detail) || cleanTitle,
  };
}

function uniqueIdeas(candidates: Array<Idea | null>): Idea[] {
  const seen = new Set<string>();
  return candidates.filter((candidate): candidate is Idea => {
    if (!candidate) return false;
    const key = candidate.title.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);
}

function keyIdeas(answer: string): Idea[] {
  const blocks = answer.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  const labeled = uniqueIdeas(blocks.map((block) => {
    const firstLine = block.split('\n')[0].trim();
    const heading = firstLine.match(/^#{1,6}\s+(.+)$/);
    const boldLabel = firstLine.match(/^\*\*([^*]+)\*\*:?\s*(.*)$/);
    if (!heading && !boldLabel) return null;
    const title = heading?.[1] ?? boldLabel?.[1] ?? '';
    const rest = block.slice(firstLine.length).trim();
    return idea(title, [boldLabel?.[2], rest].filter(Boolean).join(' '));
  }));
  if (labeled.length >= 2) return labeled;

  const bullets = uniqueIdeas(answer.split('\n').map((line) => {
    const match = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (!match) return null;
    const text = plainText(match[1]);
    const colon = text.indexOf(':');
    return idea(colon > 0 && colon < 65 ? text.slice(0, colon) : text, text);
  }));
  if (bullets.length >= 2) return bullets;

  const paragraphs = uniqueIdeas(blocks.map((block) => {
    const text = plainText(block);
    if (text.length < 15) return null;
    return idea(text.split(' ').slice(0, 8).join(' '), text);
  }));
  if (paragraphs.length > 0) return paragraphs;

  return uniqueIdeas(plainText(answer).split(/[.!?]\s+(?=[A-Z])/).map((sentence) =>
    idea(sentence.split(' ').slice(0, 8).join(' '), sentence),
  ));
}

export default function AnswerConceptMap({
  answer,
  question,
}: {
  answer: string;
  question?: string;
}) {
  const [open, setOpen] = useState(false);
  const ideas = useMemo(() => keyIdeas(answer), [answer]);

  if (ideas.length === 0) return null;

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-lg border border-columbia-200 bg-columbia-50 px-3 py-2 text-sm font-medium text-columbia-800 hover:bg-columbia-100 transition-colors"
      >
        <Network className="h-4 w-4" />
        {open ? 'Hide concept map' : 'Visualize answer'}
      </button>
      {open && (
        <div role="region" aria-label="Concept map of this answer" className="mt-3 rounded-xl border border-columbia-200 bg-columbia-50 p-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-columbia-800">
            Key ideas from this answer
          </p>
          <div className="mx-auto max-w-sm rounded-xl bg-columbia-800 px-3 py-2 text-center text-white shadow-sm">
            <p className="text-[9px] font-semibold uppercase tracking-wide text-columbia-100">Question</p>
            <p className="mt-1 text-[11px] leading-tight font-medium break-words">{plainText(question ?? 'This answer')}</p>
          </div>
          <div className="mx-auto h-3 w-px bg-columbia-300" />
          {ideas.length > 1 && <div className="mx-8 h-px bg-columbia-300" />}
          <div className="grid grid-cols-1 gap-x-2 gap-y-1 sm:grid-cols-2 2xl:grid-cols-3">
            {ideas.map((item, index) => (
              <div key={index} className="flex min-w-0 flex-col">
                <div className="mx-auto h-2 w-px bg-columbia-300" />
                <div className="h-full rounded-lg border border-columbia-200 bg-white p-2 shadow-sm">
                  <p className="text-[11px] leading-tight font-semibold text-columbia-900 break-words">{item.title}</p>
                  <p className="mt-1 text-[10px] leading-[1.25] text-slate-700 break-words">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-tight text-columbia-800">
            This map organizes the answer. Check Sources Used for evidence.
          </p>
        </div>
      )}
    </div>
  );
}
