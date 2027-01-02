import { expect, it } from 'vitest';
import { scoreQuiz } from '../src/modules/quiz/scoring.js';
import { recommend } from '../src/modules/quiz/routine.js';
import { needsZoneQuestion } from '../../shared/quizFollowUp.mjs';
import { budgetPlan, priceOf, visibleSteps } from '../../client/src/pages/shop/quiz/routine.js';

const mixed = { q1: 'b', q2: 'c', q3: 'c', q4: 'a', q5: 'c', q6: 'a', q7: 'a' };

it('asks about oil distribution only when oil and dry signs conflict', () => {
  expect(needsZoneQuestion(mixed)).toBe(true);
  expect(needsZoneQuestion({ q1: 'a', q4: 'c' })).toBe(true);
  const consistent = { ...mixed, q4: 'b' };
  expect(needsZoneQuestion(consistent)).toBe(false);
  expect(scoreQuiz({ ...consistent, oilZone: 't-zone' })).toEqual(scoreQuiz(consistent));
  expect(scoreQuiz({ ...mixed, oilZone: 'unsure' })).toEqual(scoreQuiz(mixed));
});

it('uses the clarification for scoring and quotes the actual contributing choices', () => {
  expect(scoreQuiz({ ...mixed, oilZone: 't-zone' })).toMatchObject({
    skinType: 'COMBINATION',
    evidence: [{ questionId: 'oilZone', optionId: 't-zone' }, { questionId: 'q2', optionId: 'c' }],
  });
  expect(scoreQuiz({ ...mixed, oilZone: 'all-over' }).skinType).toBe('OILY');
  expect(scoreQuiz({ ...mixed, oilZone: 'mostly-dry' }).skinType).toBe('DRY');
});

it('keeps the cheapest eligible product available alongside the top recommendations', async () => {
  const products = Array.from({ length: 27 }, (_, i) => ({
    id: i + 1, category: { slug: 'serum' }, concerns: ['acne'],
    price: 150_000, salePrice: i === 26 ? 75_000 : null, ratingAvg: 5 - i / 10, ratingCount: 1,
  }));
  const routine = await recommend({ product: { findMany: async () => products } }, { concerns: ['acne'] });
  const { items } = routine.find(step => step.slug === 'serum');
  expect(items).toHaveLength(25);
  expect(items[0].id).toBe(1);
  expect(items.at(-1).id).toBe(27);
});

it('uses sale prices and reserves the budget for essentials before optional steps', () => {
  const steps = [
    { slug: 'cleanser', items: [{ id: 1, price: 120 }, { id: 2, price: 100, salePrice: 60 }] },
    { slug: 'serum', optional: true, items: [{ id: 3, price: 50 }] },
    { slug: 'cream', items: [{ id: 4, price: 80 }] },
    { slug: 'spf', dayOnly: true, items: [{ id: 5, price: 90 }] },
  ];
  const included = (plan) => plan.steps.filter(step => step.included).map(step => step.product);
  expect(included(budgetPlan(steps, 230)).map(item => item.id)).toEqual([2, 4, 5]);
  expect(included(budgetPlan(steps, 140)).map(item => item.id)).toEqual([2, 4]);
  expect(included(budgetPlan(steps, 59))).toEqual([]);
  const night = budgetPlan(visibleSteps(steps, { day: false, simple: true }), 200);
  expect(night.minimum).toBe(140);
  expect(included(night).map(item => item.id)).toEqual([1, 4]);
  expect(included(night).reduce((sum, item) => sum + priceOf(item), 0)).toBe(200);
});
