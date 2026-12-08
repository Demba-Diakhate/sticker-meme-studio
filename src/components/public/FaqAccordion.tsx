'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { messages, type MessageKey } from '@/config/messages.fr.ts';

const FAQ: ReadonlyArray<{ question: MessageKey; answer: MessageKey }> = [
  { question: 'home.faq.q1', answer: 'home.faq.a1' },
  { question: 'home.faq.q2', answer: 'home.faq.a2' },
  { question: 'home.faq.q3', answer: 'home.faq.a3' },
  { question: 'home.faq.q4', answer: 'home.faq.a4' },
  { question: 'home.faq.q5', answer: 'home.faq.a5' },
];

/** Une seule réponse ouverte à la fois (UI_SPEC.md §21.3). */
export function FaqAccordion() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {FAQ.map((item, index) => {
        const expanded = open === index;
        return (
          <div key={item.question}>
            <h3>
              <button
                type="button"
                data-testid="faq-item"
                aria-expanded={expanded}
                aria-controls={`faq-answer-${index}`}
                onClick={() => setOpen(expanded ? null : index)}
                className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3 text-left text-base font-medium text-ink hover:bg-surface-hover"
              >
                {messages[item.question]}
                <ChevronDown
                  aria-hidden="true"
                  className={`size-5 shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
                />
              </button>
            </h3>
            {expanded ? (
              <p id={`faq-answer-${index}`} className="px-4 pb-4 text-base text-muted">
                {messages[item.answer]}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
