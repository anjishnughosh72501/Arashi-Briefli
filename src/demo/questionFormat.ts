import type { Question } from '../engine/types';

export function formatClientQuestionsMessage(questions: Question[]): string {
  const lines = questions.map((q, idx) => `${idx + 1}. ${q.text}`);
  return [
    'Hi! Thanks for sharing the project details.',
    '',
    'Before I prepare a scope and quote, could you clarify a few points?',
    '',
    ...lines,
    '',
    "Once these points are clarified, I'll prepare a more accurate project scope and quote.",
  ].join('\n');
}
