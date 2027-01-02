import { Router } from 'express';
import { z } from 'zod';
import { ah } from '../../lib/httpError.js';
import { prisma } from '../../lib/prisma.js';
import { optionalAuth } from '../../middlewares/auth.js';
import { chatLimiter } from '../../middlewares/rateLimit.js';
import { validate } from '../../middlewares/validate.js';
import { categories, generateJson, getModel } from '../../services/gemini.js';
import { cardSelect } from '../products/card.js';
import { eligible, rank } from '../quiz/routine.js';
import { scoreQuiz } from '../quiz/scoring.js';
import { CONCERN_IDS } from '../quiz/questions.js';
import { analyze, criteriaSchema } from './criteria.js';

const body = z.object({
  question: z.string().trim().min(1).max(500),
  sessionId: z.string().uuid(),
  previousCriteria: criteriaSchema.optional(),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']), text: z.string().max(1200),
    productIds: z.array(z.number().int().positive()).max(5).optional(),
  })).max(6).default([]),
});
const response = z.object({
  reply: z.string().trim().min(1).max(1200),
  recommendations: z.array(z.object({
    productId: z.number().int().positive(), reason: z.string().trim().min(1).max(300),
  }).strict()).max(5),
}).strict();
const priceOf = p => p.salePrice ?? p.price;

export function shortlist(data, criteria, profile, history = [], comparePrice = false) {
  const { primaryNeed, secondaryNeeds, minPriceVnd, maxPriceVnd, targetPriceVnd } = criteria;
  const requested = [primaryNeed, ...secondaryNeeds].filter(need => categories.includes(need));
  const previous = history.findLast(turn => turn.role === 'assistant' && turn.productIds?.length)?.productIds ?? [];
  const reference = comparePrice && data.find(p => p.id === previous[0]);
  const filtered = data.filter(p =>
    (!requested.length || requested.includes(p.category.slug)) &&
    (!comparePrice || (reference && priceOf(p) < priceOf(reference))) &&
    (minPriceVnd == null || priceOf(p) >= minPriceVnd) &&
    (maxPriceVnd == null || priceOf(p) <= maxPriceVnd));
  const ranked = rank(filtered, profile.concerns);
  // Giữ sản phẩm để so sánh nếu chúng vẫn nằm trong giới hạn mới.
  const distance = p => targetPriceVnd == null ? 0 : Math.abs(priceOf(p) - targetPriceVnd);
  return ranked.sort((a, b) =>
    Number(b.category.slug === primaryNeed) - Number(a.category.slug === primaryNeed) ||
    distance(a) - distance(b) || Number(previous.includes(b.id)) - Number(previous.includes(a.id))
  ).slice(0, 20);
}

async function candidates({ criteria, comparePrice }, history, userId, sessionId) {
  const quiz = await prisma.quizResult.findFirst({
    where: userId ? { userId } : { userId: null, sessionId }, orderBy: { createdAt: 'desc' },
    select: { skinType: true, concerns: true, answers: true },
  });
  const concerns = [criteria.primaryNeed, ...criteria.secondaryNeeds].filter(need => CONCERN_IDS.includes(need));
  const profile = {
    skinType: criteria.skinType ?? quiz?.skinType,
    sensitive: criteria.skinType === 'SENSITIVE' || !!(quiz && scoreQuiz(quiz.answers ?? {}).sensitive),
    concerns: concerns.length ? concerns : quiz?.concerns ?? [],
  };
  const data = await prisma.product.findMany({
    where: eligible(profile),
    select: { ...cardSelect, ingredients: { select: { ingredient: { select: { name: true } } } } },
  });
  return { products: shortlist(data, criteria, profile, history, comparePrice), criteria, history, profile, comparePrice };
}

export async function advise(question, { products, profile, criteria, history = [], comparePrice }, model = getModel()) {
  if (!products.length) return { source: 'catalog', criteria, products: [],
    answer: comparePrice ? 'Chưa tìm thấy lựa chọn rẻ hơn sản phẩm đầu tiên với các tiêu chí hiện tại. Bạn muốn đổi loại sản phẩm không?' :
      'Chưa tìm được sản phẩm khớp các tiêu chí này. Bạn muốn đổi khoảng giá hay loại sản phẩm?' };
  if (model) {
    try {
      const context = products.map(p => ({
        productId: p.id, name: p.name, brand: p.brand.name, category: p.category.name,
        priceVnd: priceOf(p), concerns: p.concerns, skinTypes: p.skinTypes,
        ingredients: p.ingredients?.map(row => row.ingredient.name),
      }));
      const parsed = response.parse(await generateJson(model, { question, history, criteria, profile, products: context }));
      const selected = [];
      for (const { productId, reason } of parsed.recommendations) {
        const item = products.find(p => p.id === productId);
        if (!item || selected.some(p => p.id === productId)) throw new Error('Invalid recommendation');
        selected.push({ ...item, reason });
      }
      return { source: model.provider ?? 'gemini', answer: parsed.reply, products: selected, criteria };
    } catch { /* Không ghi câu hỏi hoặc khóa API vào nhật ký. */ }
  }
  return { source: 'catalog', criteria, products: products.slice(0, 3),
    answer: 'Mình tìm được vài sản phẩm theo tiêu chí của bạn. Bạn có muốn lọc thêm theo hãng hoặc thành phần không?' };
}

export const chatRouter = Router();
chatRouter.post('/', chatLimiter, optionalAuth, validate({ body }), ah(async (req, res) => {
  const input = req.valid.body;
  const result = await analyze(input);
  res.set('Cache-Control', 'no-store');
  if (result.answer) return res.json(result);
  const context = await candidates(result, input.history, req.user?.id, input.sessionId);
  res.json(await advise(input.question, context, result.source === 'catalog' ? null : getModel()));
}));
