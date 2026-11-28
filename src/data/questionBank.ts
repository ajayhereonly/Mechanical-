import { PracticeQuestion } from '../types/physics';
import { MECH_QUESTIONS_PART1 } from './mechQuestionsPart1';
import { MECH_QUESTIONS_PART2 } from './mechQuestionsPart2';

export const ALL_PRACTICE_QUESTIONS: PracticeQuestion[] = [
  ...MECH_QUESTIONS_PART1,
  ...MECH_QUESTIONS_PART2,
];

const byChapterMap = new Map<string, PracticeQuestion[]>();
for (const q of ALL_PRACTICE_QUESTIONS) {
  const arr = byChapterMap.get(q.chapterId);
  if (arr) arr.push(q);
  else byChapterMap.set(q.chapterId, [q]);
}

export function getQuestionsByChapter(chapterId: string): PracticeQuestion[] {
  return byChapterMap.get(chapterId) ?? [];
}
