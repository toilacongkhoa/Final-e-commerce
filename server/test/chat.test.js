import { describe, it, expect } from 'vitest';
import { analyze, emptyCriteria } from '../src/modules/chat/criteria.js';
import { shortlist } from '../src/modules/chat/chat.routes.js';

const analysis = (criteria, action = 'search', reply = '') => ({
  generateContent: async () => ({ response: { text: () => JSON.stringify({ criteria, action, reply }) } }),
});
const profile = { concerns: ['acne'] };
const serum = { ...emptyCriteria, primaryNeed: 'serum', skinType: 'OILY', secondaryNeeds: profile.concerns };
const previousCriteria = { ...serum, budgetKnown: true, maxPriceVnd: 499999 };
const history = [{ role: 'assistant', text: 'Hai gợi ý', productIds: [2, 1] }];
const products = [238000, 390000, 500000, 200000].map((price, index) => ({
  id: index + 1, price, salePrice: index === 1 ? 332000 : null, category: { slug: index === 3 ? 'toner' : 'serum' },
  concerns: ['acne'], ratingAvg: 4.5, ratingCount: 1,
}));

describe('GlowLab shopping chat', () => {
  it('asks for a missing budget or need before recommending even if Gemini asks to search', async () => {
    const budget = await analyze({ question: 'serum' }, analysis(serum));
    expect(budget.products).toEqual([]);
    expect(budget.answer).toContain('ngân sách');
    const need = await analyze({ question: '500k' }, analysis({ ...emptyCriteria, budgetKnown: true, targetPriceVnd: 500000 }));
    expect(need.products).toEqual([]);
    expect(need.answer).toContain('sản phẩm');
  });
  it('retains no-limit consent as a valid budget', async () => {
    const result = await analyze({ question: 'không giới hạn', previousCriteria: serum }, null);
    expect(result).toMatchObject({ criteria: { budgetKnown: true, primaryNeed: 'serum', maxPriceVnd: null } });
    expect(result.answer).toBeUndefined();
  });
  it('preserves the last valid criteria on unrelated requests and contradictory limits', async () => {
    const request = { question: 'viết thơ', previousCriteria };
    expect(await analyze(request, analysis(emptyCriteria, 'out_of_scope', 'Chỉ hỗ trợ mỹ phẩm.')))
      .toMatchObject({ products: [], criteria: previousCriteria });
    expect(await analyze({ ...request, question: 'từ 600k' }, analysis({ ...previousCriteria, minPriceVnd: 600000 })))
      .toMatchObject({ products: [], criteria: previousCriteria });
  });
  it('remembers a price limit across turns, including an omitted budget from the model', async () => {
    const result = await analyze({ previousCriteria, history, question: 'co loai nao re hon kh' },
      analysis(serum, 'clarify', 'Ngân sách?'));
    expect(result.answer).toBeUndefined();
    expect(result.criteria).toEqual(previousCriteria);
    expect(shortlist(products, result.criteria, profile, history, result.comparePrice).map(p => p.id)).toEqual([1]);
  });
  it('keeps target independent from bounds and uses the effective discounted price', () => {
    const criteria = { ...previousCriteria, minPriceVnd: 238000, targetPriceVnd: 330000 };
    expect(shortlist(products, criteria, profile).map(p => p.id)).toEqual([2, 1]);
    expect(shortlist(products, { ...criteria, maxPriceVnd: 332000 }, profile)).toHaveLength(2);
  });
  it('can still handle a strict budget in an offline follow-up', async () => {
    const first = await analyze({ question: 'serum cho da dầu mụn' }, null);
    const next = await analyze({ question: 'dưới 500k', previousCriteria: first.criteria }, null);
    expect(next.criteria).toEqual(previousCriteria);
  });
});
