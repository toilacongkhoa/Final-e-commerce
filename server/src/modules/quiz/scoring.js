import { QUESTIONS } from './questions.js';

// answers: { q1: 'a', q2: 'b', ..., concerns: ['acne', 'pores'] }
// Trả về loại da theo luật trong tài liệu thiết kế mục 6.1.
export function scoreQuiz(answers) {
  const score = { DRY: 0, OILY: 0, COMBINATION: 0, SENSITIVE: 0, NORMAL: 0 };
  for (const q of QUESTIONS) {
    if (q.multiple) continue;
    const opt = q.options.find((o) => o.id === answers[q.id]);
    for (const [k, v] of Object.entries(opt?.score ?? {})) score[k] += v;
  }
  const { SENSITIVE, ...base } = score;
  let skinType = Object.entries(base).sort((a, b) => b[1] - a[1])[0][0];
  if (skinType !== 'COMBINATION' && score.OILY > 0 && score.DRY > 0 && Math.abs(score.OILY - score.DRY) < 2) {
    skinType = 'COMBINATION';
  }
  const sensitive = SENSITIVE >= 3;
  if (sensitive && SENSITIVE >= base[skinType]) skinType = 'SENSITIVE';
  return { skinType, sensitive, score, concerns: answers.concerns ?? [] };
}
