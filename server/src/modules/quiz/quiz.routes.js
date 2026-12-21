// Chủ sở hữu: SV1 (API) + SV2 (giao diện).
import { Router } from 'express';
import { z } from 'zod';
import { QUESTIONS, CONCERN_IDS } from './questions.js';
import { scoreQuiz } from './scoring.js';
import { ah } from '../../lib/httpError.js';
import { optionalAuth } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import { prisma } from '../../lib/prisma.js';

const router = Router();

router.get('/questions', (_req, res) => {
  // Không gửi điểm số xuống client
  res.json(QUESTIONS.map(({ id, text, multiple, options }) => ({
    id, text, multiple: !!multiple, options: options.map(({ id: oid, text: t }) => ({ id: oid, text: t })),
  })));
});

const submitSchema = z.object({
  sessionId: z.string().min(8).max(64),
  answers: z.object({ concerns: z.array(z.enum(CONCERN_IDS)).max(6).default([]) }).catchall(z.string().max(2)),
});

router.post('/submit', optionalAuth, validate({ body: submitSchema }), ah(async (req, res) => {
  const { sessionId, answers } = req.valid.body;
  const result = scoreQuiz(answers);

  // TODO(SV1, tuần 2): chọn sản phẩm cho từng bước routine theo mục 6.1
  // (khớp skin_type, giao nhiều concerns nhất, rating cao, còn hàng, loại thành phần irritant nếu da nhạy cảm).
  const routine = [];

  const saved = await prisma.quizResult.create({
    data: { userId: req.user?.id ?? null, sessionId, answers, skinType: result.skinType, concerns: result.concerns, routine },
  });
  if (req.user) await prisma.user.update({ where: { id: req.user.id }, data: { skinType: result.skinType } });
  res.json({ id: saved.id, ...result, routine });
}));

export default router;
