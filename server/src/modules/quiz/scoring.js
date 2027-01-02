import { QUESTIONS } from './questions.js';
import { needsZoneQuestion, ZONE_QUESTION } from '../../../../shared/quizFollowUp.mjs';

const zonePoints = {
  't-zone': { COMBINATION: 4 },
  'all-over': { OILY: 4 },
  'mostly-dry': { DRY: 4 },
};

// answers: { q1: 'a', q2: 'b', ..., concerns: ['acne', 'pores'] }
// Trả về loại da theo luật trong tài liệu thiết kế mục 6.1.
export function scoreQuiz(answers) {
  const score = { DRY: 0, OILY: 0, COMBINATION: 0, SENSITIVE: 0, NORMAL: 0 };
  const signals = [];
  function addSignal(questionId, optionId, points = {}) {
    if (!Object.keys(points).length) return;
    for (const [type, value] of Object.entries(points)) score[type] += value;
    signals.push({ questionId, optionId, points });
  }
  for (const q of QUESTIONS) {
    if (q.multiple) continue;
    const opt = q.options.find((o) => o.id === answers[q.id]);
    if (opt) addSignal(q.id, opt.id, opt.score);
  }
  const clarification = needsZoneQuestion(answers) && zonePoints[answers.oilZone];
  if (clarification) addSignal(ZONE_QUESTION.id, answers.oilZone, clarification);

  const { SENSITIVE, ...base } = score;
  let skinType = Object.entries(base).sort((a, b) => b[1] - a[1])[0][0];
  const nearTie = !clarification && skinType !== 'COMBINATION' &&
    score.OILY > 0 && score.DRY > 0 && Math.abs(score.OILY - score.DRY) < 2;
  if (nearTie) {
    skinType = 'COMBINATION';
  }
  const sensitive = SENSITIVE >= 3;
  if (sensitive && SENSITIVE >= base[skinType]) skinType = 'SENSITIVE';
  const strongest = (type) => signals.filter(({ points }) => points[type])
    .sort((a, b) => b.points[type] - a.points[type]);
  const balanced = nearTie && skinType === 'COMBINATION';
  const evidence = balanced ? [strongest('DRY')[0], strongest('OILY')[0]] : strongest(skinType).slice(0, 2);
  return {
    skinType, sensitive, score, concerns: answers.concerns ?? [],
    balanced,
    evidence: evidence.map(({ questionId, optionId }) => ({ questionId, optionId })),
  };
}
