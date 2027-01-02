// Chủ sở hữu: SV1 (API) + SV2 (giao diện).
import { Router } from 'express';
import { z } from 'zod';
import { QUESTIONS, CONCERN_IDS } from './questions.js';
import { recommend } from './routine.js';
import { scoreQuiz } from './scoring.js';
import { ah } from '../../lib/httpError.js';
import { optionalAuth } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { prisma } from '../../lib/prisma.js';
import { needsZoneQuestion, ZONE_QUESTION } from '../../../../shared/quizFollowUp.mjs';

const router = Router();

router.get('/questions', (_req, res) => {
  // Không gửi điểm số xuống client
  res.json(QUESTIONS.map(({ id, text, multiple, options }) => ({
    id, text, multiple: !!multiple, options: options.map(({ id: oid, text: t }) => ({ id: oid, text: t })),
  })));
});

const submitSchema = z.object({
  sessionId: z.string().min(8).max(64),
  answers: z.object({
    ...Object.fromEntries(QUESTIONS.filter(q => !q.multiple).map(q => [q.id, z.enum(q.options.map(o => o.id))])),
    oilZone: z.enum(ZONE_QUESTION.options.map(({ id }) => id)).optional(),
    concerns: z.array(z.enum(CONCERN_IDS)).max(6).default([]).transform(values => [...new Set(values)]),
  }).strict(),
});

router.post('/submit', optionalAuth, validate({ body: submitSchema }), ah(async (req, res) => {
  const { sessionId, answers: { oilZone, ...baseAnswers } } = req.valid.body;
  const answers = oilZone && needsZoneQuestion(baseAnswers) ? { ...baseAnswers, oilZone } : baseAnswers;
  const result = scoreQuiz(answers);

  const routine = await recommend(prisma, result);
  const saved = await prisma.$transaction(async db => {
    if (req.user) await db.user.update({ where: { id: req.user.id }, data: { skinType: result.skinType } });
    return db.quizResult.create({
      data: { userId: req.user?.id ?? null, sessionId, answers, skinType: result.skinType,
        concerns: result.concerns, routine: routine.map(({ slug, items }) => ({
          slug, productId: items[0]?.id ?? null, alternatives: items.slice(1).map(item => item.id),
        })) },
      select: { id: true },
    });
  });
  res.json({ id: saved.id, ...result, routine });
}));

export default router;
